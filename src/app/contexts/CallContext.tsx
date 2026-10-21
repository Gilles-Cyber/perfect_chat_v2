import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from './AuthContext';
import { useChat, Message } from './ChatContext';
import { useLanguage } from './LanguageContext';

// ─── Types ────────────────────────────────────────────────────────────────────

export type CallPhase =
  | 'idle'
  | 'outgoing'    // we are calling, waiting for an answer
  | 'incoming'    // someone is calling us
  | 'connecting'  // answered, WebRTC is negotiating
  | 'connected'
  | 'ended';      // short "call ended" screen before closing

export interface ActiveCall {
  id: string;
  conversationId: string;
  peerId: string;
  peerName: string;
  peerAvatar: string;
  video: boolean;
  direction: 'outgoing' | 'incoming';
  ringing?: boolean; // outgoing: the callee's device acknowledged the offer
  offerSent?: boolean; // outgoing: only calls that actually rang go into the history
  endReason?: string; // translation key shown on the "ended" screen
}

type Signal =
  | { type: 'offer'; callId: string; conversationId: string; from: string; fromName: string; fromAvatar: string; video: boolean; sdp: RTCSessionDescriptionInit }
  | { type: 'ringing' | 'busy' | 'decline' | 'hangup'; callId: string; from: string }
  | { type: 'answer'; callId: string; from: string; sdp: RTCSessionDescriptionInit }
  | { type: 'ice'; callId: string; from: string; candidate: RTCIceCandidateInit }
  | { type: 'media'; callId: string; from: string; videoOff: boolean };

type FinalStatus = 'completed' | 'missed' | 'declined';

interface CallContextType {
  phase: CallPhase;
  call: ActiveCall | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  muted: boolean;
  videoOff: boolean;
  remoteVideoOff: boolean;
  duration: number;
  startCall: (conversationId: string, video: boolean) => Promise<void>;
  acceptCall: () => Promise<void>;
  declineCall: () => void;
  hangUp: () => void;
  toggleMute: () => void;
  toggleVideo: () => void;
}

const CallContext = createContext<CallContextType | null>(null);

const NO_ANSWER_TIMEOUT_MS = 30_000;
const DISCONNECT_GRACE_MS = 10_000;
const ENDED_SCREEN_MS = 1_800;

// STUN is enough on most Wi-Fi networks; TURN (optional) relays media on 4G / strict NATs.
function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
  const turnUrl = import.meta.env.VITE_TURN_URL as string | undefined;
  if (turnUrl) {
    servers.push({
      urls: turnUrl.split(',').map(u => u.trim()).filter(Boolean),
      username: import.meta.env.VITE_TURN_USERNAME as string | undefined,
      credential: import.meta.env.VITE_TURN_CREDENTIAL as string | undefined,
    });
  }
  return servers;
}

const callChannelName = (userId: string) => `call:${userId}`;

// ─── Ringtones (generated, no audio files to load) ────────────────────────────

// ringback: what the caller hears; ringtone: what the callee hears
function createTone(kind: 'ringback' | 'ringtone') {
  let ctx: AudioContext | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;

  const beep = (freqs: number[], start: number, length: number, gain: number) => {
    if (!ctx) return;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.02);
    g.gain.setValueAtTime(gain, start + length - 0.05);
    g.gain.linearRampToValueAtTime(0, start + length);
    g.connect(ctx.destination);
    freqs.forEach(f => {
      const o = ctx!.createOscillator();
      o.frequency.value = f;
      o.connect(g);
      o.start(start);
      o.stop(start + length);
    });
  };

  const pattern = () => {
    if (!ctx) return;
    const now = ctx.currentTime + 0.05;
    if (kind === 'ringback') {
      beep([440, 480], now, 1.5, 0.08);
    } else {
      [0, 0.25, 0.5].forEach((d, i) => beep([[784, 988, 1175][i]], now + d, 0.22, 0.15));
      [0, 0.25, 0.5].forEach((d, i) => beep([[784, 988, 1175][i]], now + 1 + d, 0.22, 0.15));
      if ('vibrate' in navigator) navigator.vibrate?.([400, 200, 400]);
    }
  };

  return {
    start() {
      try {
        const Ctor = window.AudioContext || (window as any).webkitAudioContext;
        ctx = new Ctor();
        ctx.resume().catch(() => {});
        pattern();
        timer = setInterval(pattern, kind === 'ringback' ? 4000 : 3000);
      } catch (_e) {}
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
      ctx?.close().catch(() => {});
      ctx = null;
      if (kind === 'ringtone' && 'vibrate' in navigator) navigator.vibrate?.(0);
    },
  };
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function CallProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { conversations, setConversations, activeUser } = useChat();
  const { t } = useLanguage();

  const [phase, setPhaseState] = useState<CallPhase>('idle');
  const [call, setCallState] = useState<ActiveCall | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [remoteVideoOff, setRemoteVideoOff] = useState(false);
  const [duration, setDuration] = useState(0);

  // Refs mirror the state for signaling callbacks, which are registered only once
  const phaseRef = useRef<CallPhase>('idle');
  const callRef = useRef<ActiveCall | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const connectedAtRef = useRef<number | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const disconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toneRef = useRef<ReturnType<typeof createTone> | null>(null);
  const outChannelsRef = useRef<Map<string, Promise<ReturnType<typeof supabase.channel>>>>(new Map());
  const callRowRef = useRef<Promise<unknown> | null>(null);
  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;
  const tRef = useRef(t);
  tRef.current = t;

  const setPhase = (p: CallPhase) => { phaseRef.current = p; setPhaseState(p); };
  const setCall = (c: ActiveCall | null) => { callRef.current = c; setCallState(c); };

  const playTone = (kind: 'ringback' | 'ringtone' | null) => {
    toneRef.current?.stop();
    toneRef.current = null;
    if (kind) {
      toneRef.current = createTone(kind);
      toneRef.current.start();
    }
  };

  // ─── Signaling ──────────────────────────────────────────────────────────────

  // Sending a broadcast needs a subscribed channel on the receiver's topic; keep one per peer.
  const getOutChannel = useCallback((peerId: string) => {
    let ch = outChannelsRef.current.get(peerId);
    if (!ch) {
      ch = new Promise((resolve, reject) => {
        const channel = supabase.channel(callChannelName(peerId), { config: { broadcast: { self: false, ack: true } } });
        channel.subscribe(status => {
          if (status === 'SUBSCRIBED') resolve(channel);
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            outChannelsRef.current.delete(peerId);
            supabase.removeChannel(channel);
            reject(new Error(`Call channel ${status}`));
          }
        });
      });
      outChannelsRef.current.set(peerId, ch);
    }
    return ch;
  }, []);

  const signal = useCallback(async (peerId: string, payload: Signal) => {
    try {
      const channel = await getOutChannel(peerId);
      await channel.send({ type: 'broadcast', event: 'signal', payload });
    } catch (err) {
      console.error('Call signaling failed:', err);
    }
  }, [getOutChannel]);

  // ─── History (calls table + system message), written by the caller ──────────

  const updateCallRow = (callId: string, data: Record<string, unknown>) => {
    const ready = callRowRef.current || Promise.resolve();
    callRowRef.current = ready.then(() => supabase.from('calls').update(data).eq('id', callId)).then(({ error }: any) => {
      if (error) console.error('Error updating call:', error);
    });
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0
      ? tRef.current('callDurationMinSec').replace('{m}', String(m)).replace('{s}', String(s))
      : tRef.current('callDurationSec').replace('{s}', String(s));
  };

  const logCall = async (c: ActiveCall, status: FinalStatus, seconds: number) => {
    if (!user) return;
    updateCallRow(c.id, {
      status,
      duration_seconds: status === 'completed' ? seconds : null,
      ended_at: new Date().toISOString(),
    });

    const kind = c.video ? 'Video' : 'Audio';
    const content = status === 'completed'
      ? `${tRef.current(`callLog${kind}`)} · ${formatDuration(seconds)}`
      : tRef.current(status === 'declined' ? `callLogDeclined${kind}` : `callLogMissed${kind}`);

    const { data, error } = await supabase.from('messages').insert([{
      conversation_id: c.conversationId,
      sender_id: user.id,
      content,
      message_type: 'system',
    }]).select().single();
    if (error || !data) {
      console.error('Error posting call message:', error);
      return;
    }
    // The realtime feed skips our own inserts, so add it here
    const message: Message = {
      id: data.id,
      text: content,
      time: new Date(data.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: data.created_at,
      sent: true,
      senderId: user.id,
      status: 'sent',
      system: true,
    };
    setConversations(prev => prev.map(conv =>
      conv.id === c.conversationId && !conv.messages.some(m => m.id === message.id)
        ? { ...conv, messages: [...conv.messages, message] }
        : conv
    ));
  };

  // ─── Teardown ───────────────────────────────────────────────────────────────

  const cleanup = () => {
    playTone(null);
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    if (disconnectTimerRef.current) clearTimeout(disconnectTimerRef.current);
    disconnectTimerRef.current = null;
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
    }
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach(tr => tr.stop());
    localStreamRef.current = null;
    pendingOfferRef.current = null;
    pendingIceRef.current = [];
    setLocalStream(null);
    setRemoteStream(null);
  };

  /**
   * Ends the current call locally. `notify` tells the peer (hangup/decline);
   * the caller records the outcome in the history.
   */
  const endCall = (opts: { notify?: 'hangup' | 'decline'; status?: FinalStatus; reason?: string } = {}) => {
    const c = callRef.current;
    if (!c || phaseRef.current === 'idle' || phaseRef.current === 'ended') return;
    const seconds = connectedAtRef.current ? Math.round((Date.now() - connectedAtRef.current) / 1000) : 0;
    const status: FinalStatus = opts.status || (connectedAtRef.current ? 'completed' : 'missed');
    connectedAtRef.current = null;

    if (opts.notify && user) signal(c.peerId, { type: opts.notify, callId: c.id, from: user.id });
    if (c.direction === 'outgoing' && c.offerSent) logCall(c, status, seconds);

    cleanup();
    setCall({ ...c, endReason: opts.reason || 'callEnded' });
    setPhase('ended');
    const close = setTimeout(() => {
      if (callRef.current?.id !== c.id) return;
      setCall(null);
      setPhase('idle');
      setDuration(0);
      setMuted(false);
      setVideoOff(false);
      setRemoteVideoOff(false);
    }, ENDED_SCREEN_MS);
    timersRef.current.push(close);
  };
  const endCallRef = useRef(endCall);
  endCallRef.current = endCall;

  // ─── Media & peer connection ────────────────────────────────────────────────

  const getMedia = async (video: boolean): Promise<MediaStream> => {
    const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio,
        video: video ? { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } : false,
      });
    } catch (err: any) {
      // No camera on this device: carry on with audio only
      if (video && (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError')) {
        return navigator.mediaDevices.getUserMedia({ audio, video: false });
      }
      throw err;
    }
  };

  const mediaErrorKey = (err: any) =>
    err?.name === 'NotAllowedError' || err?.name === 'SecurityError' ? 'callPermissionDenied'
      : err?.name === 'NotFoundError' ? 'callNoDevice'
      : 'callMediaError';

  const createPeerConnection = (c: ActiveCall) => {
    const pc = new RTCPeerConnection({ iceServers: iceServers() });
    const remote = new MediaStream();
    setRemoteStream(remote);

    pc.onicecandidate = (e) => {
      if (e.candidate && user) signal(c.peerId, { type: 'ice', callId: c.id, from: user.id, candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      if (!remote.getTracks().includes(e.track)) remote.addTrack(e.track);
      // New MediaStream object so <video>/<audio> elements pick up the added track
      setRemoteStream(new MediaStream(remote.getTracks()));
    };
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === 'connected') {
        if (disconnectTimerRef.current) clearTimeout(disconnectTimerRef.current);
        disconnectTimerRef.current = null;
        if (!connectedAtRef.current) {
          connectedAtRef.current = Date.now();
          setDuration(0);
          if (c.direction === 'outgoing') updateCallRow(c.id, { status: 'in_progress' });
        }
        setPhase('connected');
      } else if (state === 'disconnected') {
        // Often recovers by itself (network switch); give it a few seconds
        if (!disconnectTimerRef.current) {
          disconnectTimerRef.current = setTimeout(() => endCallRef.current({ notify: 'hangup', reason: 'callConnectionLost' }), DISCONNECT_GRACE_MS);
        }
      } else if (state === 'failed') {
        toast.error(tRef.current('callConnectionFailed'));
        endCallRef.current({ notify: 'hangup', reason: 'callConnectionFailed' });
      }
    };
    pcRef.current = pc;
    return pc;
  };

  const flushPendingIce = async (pc: RTCPeerConnection) => {
    const queued = pendingIceRef.current;
    pendingIceRef.current = [];
    for (const cand of queued) {
      try { await pc.addIceCandidate(cand); } catch (err) { console.warn('ICE candidate rejected:', err); }
    }
  };

  // ─── Caller ─────────────────────────────────────────────────────────────────

  const startCall = useCallback(async (conversationId: string, video: boolean) => {
    if (!user) return;
    if (phaseRef.current !== 'idle' && phaseRef.current !== 'ended') {
      toast.error(tRef.current('callAlreadyInCall'));
      return;
    }
    const conv = conversationsRef.current.find(cv => cv.id === conversationId);
    if (!conv || conv.type === 'group' || !conv.otherUserId) return;
    if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia) {
      toast.error(tRef.current('callUnsupported'));
      return;
    }

    cleanup();
    const c: ActiveCall = {
      id: crypto.randomUUID(),
      conversationId,
      peerId: conv.otherUserId,
      peerName: conv.name,
      peerAvatar: conv.avatar,
      video,
      direction: 'outgoing',
    };
    setCall(c);
    setPhase('outgoing');
    setDuration(0);
    setMuted(false);
    setVideoOff(false);
    setRemoteVideoOff(false);
    getOutChannel(c.peerId).catch(() => {}); // start subscribing while the permission prompt is open

    let stream: MediaStream;
    try {
      stream = await getMedia(video);
    } catch (err) {
      console.error('getUserMedia failed:', err);
      toast.error(tRef.current(mediaErrorKey(err)));
      cleanup();
      setCall(null);
      setPhase('idle');
      return;
    }
    if (callRef.current?.id !== c.id) { stream.getTracks().forEach(tr => tr.stop()); return; }
    localStreamRef.current = stream;
    setLocalStream(stream);

    callRowRef.current = supabase.from('calls').insert([{
      id: c.id,
      conversation_id: conversationId,
      caller_id: user.id,
      call_type: video ? 'video' : 'audio',
      status: 'initiated',
    }]).then(({ error }) => {
      if (error) console.error('Error creating call:', error);
    });

    const pc = createPeerConnection(c);
    stream.getTracks().forEach(tr => pc.addTrack(tr, stream));
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    if (callRef.current?.id !== c.id) return;

    playTone('ringback');
    setCall({ ...c, offerSent: true });
    await signal(c.peerId, {
      type: 'offer',
      callId: c.id,
      conversationId,
      from: user.id,
      fromName: activeUser.name,
      fromAvatar: activeUser.avatar,
      video,
      sdp: { type: offer.type, sdp: offer.sdp },
    });

    timersRef.current.push(setTimeout(() => {
      if (callRef.current?.id === c.id && phaseRef.current === 'outgoing') {
        endCallRef.current({ notify: 'hangup', status: 'missed', reason: 'callNoAnswer' });
      }
    }, NO_ANSWER_TIMEOUT_MS));
  }, [user, activeUser.name, activeUser.avatar, getOutChannel, signal]);

  // ─── Callee ─────────────────────────────────────────────────────────────────

  const acceptCall = useCallback(async () => {
    const c = callRef.current;
    const offer = pendingOfferRef.current;
    if (!c || !offer || !user || phaseRef.current !== 'incoming') return;
    playTone(null);
    setPhase('connecting');

    let stream: MediaStream;
    try {
      stream = await getMedia(c.video);
    } catch (err) {
      console.error('getUserMedia failed:', err);
      toast.error(tRef.current(mediaErrorKey(err)));
      endCallRef.current({ notify: 'decline', reason: mediaErrorKey(err) });
      return;
    }
    if (callRef.current?.id !== c.id) { stream.getTracks().forEach(tr => tr.stop()); return; }
    localStreamRef.current = stream;
    setLocalStream(stream);

    try {
      const pc = createPeerConnection(c);
      await pc.setRemoteDescription(offer);
      stream.getTracks().forEach(tr => pc.addTrack(tr, stream));
      await flushPendingIce(pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      pendingOfferRef.current = null;
      await signal(c.peerId, { type: 'answer', callId: c.id, from: user.id, sdp: { type: answer.type, sdp: answer.sdp } });
    } catch (err) {
      console.error('Answering the call failed:', err);
      toast.error(tRef.current('callConnectionFailed'));
      endCallRef.current({ notify: 'hangup', reason: 'callConnectionFailed' });
    }
  }, [user, signal]);

  const declineCall = useCallback(() => {
    if (phaseRef.current !== 'incoming') return;
    endCallRef.current({ notify: 'decline', reason: 'callDeclined' });
  }, []);

  const hangUp = useCallback(() => {
    endCallRef.current({ notify: 'hangup', reason: 'callEnded' });
  }, []);

  // ─── Incoming signals ───────────────────────────────────────────────────────

  const handleSignal = async (s: Signal) => {
    if (!user) return;
    const c = callRef.current;

    if (s.type === 'offer') {
      // Only accept calls from people we actually have a direct chat with
      const conv = conversationsRef.current.find(cv => cv.id === s.conversationId);
      if (!conv || conv.otherUserId !== s.from) return;
      if (c && c.id === s.callId) return; // duplicate
      if (phaseRef.current !== 'idle' && phaseRef.current !== 'ended') {
        signal(s.from, { type: 'busy', callId: s.callId, from: user.id });
        return;
      }
      cleanup();
      const incoming: ActiveCall = {
        id: s.callId,
        conversationId: s.conversationId,
        peerId: s.from,
        peerName: conv.name || s.fromName,
        peerAvatar: conv.avatar || s.fromAvatar,
        video: s.video,
        direction: 'incoming',
      };
      pendingOfferRef.current = s.sdp;
      setCall(incoming);
      setPhase('incoming');
      setDuration(0);
      setMuted(false);
      setVideoOff(false);
      setRemoteVideoOff(false);
      playTone('ringtone');
      signal(s.from, { type: 'ringing', callId: s.callId, from: user.id });
      // Safety net in case the caller's "hangup" never reaches us
      timersRef.current.push(setTimeout(() => {
        if (callRef.current?.id === s.callId && phaseRef.current === 'incoming') {
          endCallRef.current({ reason: 'callMissed' });
        }
      }, NO_ANSWER_TIMEOUT_MS + 5_000));
      return;
    }

    if (!c || c.id !== s.callId || s.from !== c.peerId) return;

    switch (s.type) {
      case 'ringing':
        if (phaseRef.current === 'outgoing') {
          setCall({ ...c, ringing: true });
          updateCallRow(c.id, { status: 'ringing' });
        }
        break;
      case 'busy':
        toast(tRef.current('callBusy'));
        endCallRef.current({ status: 'missed', reason: 'callBusy' });
        break;
      case 'decline':
        endCallRef.current({ status: 'declined', reason: 'callDeclined' });
        break;
      case 'hangup':
        endCallRef.current({ reason: phaseRef.current === 'incoming' ? 'callMissed' : 'callEnded' });
        break;
      case 'answer': {
        const pc = pcRef.current;
        if (!pc || phaseRef.current !== 'outgoing') return;
        playTone(null);
        setPhase('connecting');
        try {
          await pc.setRemoteDescription(s.sdp);
          await flushPendingIce(pc);
        } catch (err) {
          console.error('Applying the answer failed:', err);
          endCallRef.current({ notify: 'hangup', reason: 'callConnectionFailed' });
        }
        break;
      }
      case 'ice': {
        const pc = pcRef.current;
        if (pc && pc.remoteDescription) {
          try { await pc.addIceCandidate(s.candidate); } catch (err) { console.warn('ICE candidate rejected:', err); }
        } else {
          pendingIceRef.current.push(s.candidate);
        }
        break;
      }
      case 'media':
        setRemoteVideoOff(s.videoOff);
        break;
    }
  };
  const handleSignalRef = useRef(handleSignal);
  handleSignalRef.current = handleSignal;

  // Listen on our own call channel for as long as we are signed in
  useEffect(() => {
    if (!user) return;
    const inbox = supabase.channel(callChannelName(user.id), { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'signal' }, ({ payload }) => handleSignalRef.current(payload as Signal))
      .subscribe();
    return () => {
      endCallRef.current({ notify: 'hangup' });
      supabase.removeChannel(inbox);
      outChannelsRef.current.forEach(p => p.then(ch => supabase.removeChannel(ch), () => {}));
      outChannelsRef.current.clear();
    };
  }, [user?.id]);

  // Best effort: tell the other side when the tab is closed mid-call
  useEffect(() => {
    const onPageHide = () => endCallRef.current({ notify: 'hangup' });
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  // Duration timer
  useEffect(() => {
    if (phase !== 'connected') return;
    const interval = setInterval(() => {
      if (connectedAtRef.current) setDuration(Math.round((Date.now() - connectedAtRef.current) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // ─── Controls ───────────────────────────────────────────────────────────────

  const toggleMute = useCallback(() => {
    const next = !muted;
    localStreamRef.current?.getAudioTracks().forEach(tr => { tr.enabled = !next; });
    setMuted(next);
  }, [muted]);

  const toggleVideo = useCallback(() => {
    const next = !videoOff;
    localStreamRef.current?.getVideoTracks().forEach(tr => { tr.enabled = !next; });
    setVideoOff(next);
    const c = callRef.current;
    if (c && user) signal(c.peerId, { type: 'media', callId: c.id, from: user.id, videoOff: next });
  }, [videoOff, user, signal]);

  return (
    <CallContext.Provider
      value={{
        phase,
        call,
        localStream,
        remoteStream,
        muted,
        videoOff,
        remoteVideoOff,
        duration,
        startCall,
        acceptCall,
        declineCall,
        hangUp,
        toggleMute,
        toggleVideo,
      }}
    >
      {children}
    </CallContext.Provider>
  );
}

export function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error('useCall must be used within CallProvider');
  return ctx;
}
