import { motion, AnimatePresence } from 'motion/react';
import { Phone, Video, MicOff, Mic, VideoOff, PhoneOff } from 'lucide-react';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useEffect, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useCall } from '../contexts/CallContext';

// <video>/<audio> bound to a MediaStream (srcObject can't be set as a JSX prop)
function StreamMedia({ stream, kind, muted = false, className }: { stream: MediaStream | null; kind: 'video' | 'audio'; muted?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.srcObject !== stream) el.srcObject = stream;
    if (stream) el.play().catch(() => {});
  }, [stream]);
  return kind === 'video'
    ? <video ref={ref} autoPlay playsInline muted={muted} className={className} />
    : <audio ref={ref} autoPlay className="hidden" />;
}

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

/** Global call screen (outgoing, incoming, in call). Mounted once in App. */
export function CallOverlay() {
  const { t } = useLanguage();
  const {
    phase, call, localStream, remoteStream, muted, videoOff, remoteVideoOff, duration,
    acceptCall, declineCall, hangUp, toggleMute, toggleVideo,
  } = useCall();

  const isOpen = phase !== 'idle' && !!call;
  const isVideo = !!call?.video;
  const remoteHasVideo = !!remoteStream?.getVideoTracks().length && !remoteVideoOff;
  const localHasVideo = !!localStream?.getVideoTracks().length && !videoOff;
  const showRemoteVideo = isVideo && phase === 'connected' && remoteHasVideo;
  const pulsing = phase === 'outgoing' || phase === 'incoming' || phase === 'connecting';

  const statusText = (() => {
    if (!call) return '';
    switch (phase) {
      case 'outgoing': return call.ringing ? t('callRinging') : t('callCalling');
      case 'incoming': return t(isVideo ? 'callIncomingVideo' : 'callIncomingAudio');
      case 'connecting': return t('callConnecting');
      case 'connected': return formatTime(duration);
      case 'ended': return t(call.endReason || 'callEnded');
      default: return '';
    }
  })();

  return (
    <AnimatePresence>
      {isOpen && call && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-between p-8 overflow-hidden"
        >
          {/* Remote media. Kept mounted for the whole call so its audio keeps playing. */}
          {remoteStream && (isVideo ? (
            <StreamMedia
              stream={remoteStream}
              kind="video"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity ${showRemoteVideo ? 'opacity-100' : 'opacity-0'}`}
            />
          ) : (
            <StreamMedia stream={remoteStream} kind="audio" />
          ))}

          {/* Before the call connects, a video call shows our own camera full screen */}
          {isVideo && !showRemoteVideo && phase !== 'incoming' && localHasVideo && (
            <StreamMedia stream={localStream} kind="video" muted className="absolute inset-0 w-full h-full object-cover opacity-40 -scale-x-100" />
          )}

          {/* Local preview (picture in picture) once the other side's video is up */}
          {isVideo && showRemoteVideo && (
            <div className="absolute top-6 right-6 z-10 w-28 h-40 sm:w-36 sm:h-52 rounded-2xl overflow-hidden border-2 border-white/30 shadow-2xl bg-neutral-900">
              {localHasVideo ? (
                <StreamMedia stream={localStream} kind="video" muted className="w-full h-full object-cover -scale-x-100" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/70">
                  <VideoOff className="h-6 w-6" />
                </div>
              )}
            </div>
          )}

          {/* Header Info */}
          <div className={`relative z-10 flex flex-col w-full text-white ${showRemoteVideo ? 'items-start mt-2 space-y-1' : 'items-center mt-12 space-y-4'}`}>
            {!showRemoteVideo && (
              <motion.div
                animate={pulsing ? { scale: [1, 1.1, 1], opacity: [1, 0.8, 1] } : {}}
                transition={{ repeat: Infinity, duration: 1.5 }}
              >
                <Avatar className="h-32 w-32 border-4 border-white/20 shadow-2xl">
                  <AvatarImage src={call.peerAvatar} />
                  <AvatarFallback className="text-4xl text-black">{call.peerName[0]}</AvatarFallback>
                </Avatar>
              </motion.div>
            )}
            <h2 className={`font-bold tracking-tight drop-shadow ${showRemoteVideo ? 'text-xl' : 'text-3xl'}`}>{call.peerName}</h2>
            <p className="text-white/70 font-medium tracking-wide drop-shadow">{statusText}</p>
            {isVideo && phase === 'connected' && remoteVideoOff && (
              <p className="text-white/50 text-sm flex items-center gap-2"><VideoOff className="h-4 w-4" />{t('callCameraOff')}</p>
            )}
          </div>

          {/* Controls */}
          <div className="relative z-10 mb-12">
            {phase === 'incoming' ? (
              <div className="flex items-center gap-16">
                <div className="flex flex-col items-center gap-2">
                  <Button
                    variant="destructive"
                    size="icon"
                    className="h-20 w-20 rounded-full shadow-2xl shadow-red-500/20 hover:scale-105 transition-transform"
                    onClick={declineCall}
                    aria-label={t('callDecline')}
                  >
                    <PhoneOff className="h-8 w-8" />
                  </Button>
                  <span className="text-white/70 text-sm">{t('callDecline')}</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}>
                    <Button
                      size="icon"
                      className="h-20 w-20 rounded-full bg-green-500 hover:bg-green-600 text-white shadow-2xl shadow-green-500/30"
                      onClick={acceptCall}
                      aria-label={t('callAccept')}
                    >
                      {isVideo ? <Video className="h-8 w-8" /> : <Phone className="h-8 w-8" />}
                    </Button>
                  </motion.div>
                  <span className="text-white/70 text-sm">{t('callAccept')}</span>
                </div>
              </div>
            ) : (
              <div className={`flex items-center gap-6 transition-opacity ${phase === 'ended' ? 'opacity-40 pointer-events-none' : ''}`}>
                <Button
                  variant="outline"
                  size="icon"
                  className={`h-16 w-16 rounded-full border-2 ${muted ? 'bg-white text-black border-white' : 'bg-transparent text-white border-white/20 hover:bg-white/10'}`}
                  onClick={toggleMute}
                  aria-label={t(muted ? 'callUnmute' : 'callMute')}
                >
                  {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                </Button>

                {isVideo && (
                  <Button
                    variant="outline"
                    size="icon"
                    className={`h-16 w-16 rounded-full border-2 ${videoOff ? 'bg-white text-black border-white' : 'bg-transparent text-white border-white/20 hover:bg-white/10'}`}
                    onClick={toggleVideo}
                    aria-label={t(videoOff ? 'callCameraOn' : 'callCameraOffAction')}
                  >
                    {videoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
                  </Button>
                )}

                <Button
                  variant="destructive"
                  size="icon"
                  className="h-20 w-20 rounded-full shadow-2xl shadow-red-500/20 hover:scale-105 transition-transform"
                  onClick={hangUp}
                  aria-label={t('callHangUp')}
                >
                  <PhoneOff className="h-8 w-8" />
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
