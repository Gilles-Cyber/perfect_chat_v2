import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Phone, Video, MoreVertical, Send, Paperclip, Mic, Smile, Film, X, Trash2, StopCircle, Reply, Sparkles, Bot, Pencil, Ban, Info, User } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useChat, Message, Conversation } from '../contexts/ChatContext';
import { useAuth } from '../contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../components/ui/dropdown-menu';
import { MediaViewer } from '../components/MediaViewer';
import { CallOverlay } from '../components/CallOverlay';
import { AudioPlayer } from '../components/AudioPlayer';
import { MessageActions } from '../components/MessageActions';
import { GroupInfoSheet } from '../components/GroupSheets';
import { toast } from 'sonner';

const SENDER_COLORS = ['text-pink-500', 'text-emerald-500', 'text-amber-500', 'text-violet-500', 'text-sky-500', 'text-rose-500', 'text-teal-500'];

const senderColor = (id = '') =>
  SENDER_COLORS[Array.from(id).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % SENDER_COLORS.length];

interface MessageBubbleProps {
  message: Message;
  conversation: Conversation;
  myId: string;
  showSenderName: boolean;
  senderName: (id?: string) => string;
  onReply: () => void;
  onOpenActions: () => void;
  onToggleReaction: (emoji: string) => void;
  onOpenMedia: () => void;
}

function MessageBubble({ message, conversation, myId, showSenderName, senderName, onReply, onOpenActions, onToggleReaction, onOpenMedia }: MessageBubbleProps) {
  const { t } = useLanguage();
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isGroup = conversation.type === 'group';

  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };
  const startPress = () => {
    cancelPress();
    pressTimer.current = setTimeout(() => {
      pressTimer.current = null;
      if ('vibrate' in navigator) navigator.vibrate?.(15);
      onOpenActions();
    }, 450);
  };
  useEffect(() => cancelPress, []);

  return (
    <div className={`flex flex-col ${message.sent ? 'items-end' : 'items-start'}`}>
      <div className={`flex relative w-full ${message.sent ? 'justify-end' : 'justify-start'}`}>
        <div className={`absolute top-1/2 -translate-y-1/2 opacity-50 flex items-center justify-center ${message.sent ? 'right-[-40px]' : 'left-[-40px]'}`}>
          <Reply className="h-4 w-4 text-primary" />
        </div>

        <motion.div
          drag={message.deleted ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={{ left: message.sent ? 0.2 : 0, right: message.sent ? 0 : 0.2 }}
          onDragStart={cancelPress}
          onDragEnd={(_e, info) => {
            if ((message.sent && info.offset.x < -50) || (!message.sent && info.offset.x > 50)) onReply();
          }}
          onPointerDown={startPress}
          onPointerUp={cancelPress}
          onPointerLeave={cancelPress}
          onPointerCancel={cancelPress}
          onContextMenu={(e) => {
            e.preventDefault();
            cancelPress();
            onOpenActions();
          }}
          className={`max-w-[80%] sm:max-w-[65%] rounded-2xl px-4 py-2 z-10 select-none ${
            message.sent
              ? 'bg-accent text-accent-foreground rounded-br-sm'
              : 'bg-muted text-foreground rounded-bl-sm'
          }`}
        >
          {isGroup && showSenderName && !message.sent && (
            <p className={`text-xs font-bold mb-0.5 ${senderColor(message.senderId)}`}>{senderName(message.senderId)}</p>
          )}

          {message.deleted ? (
            <p className="flex items-center gap-1.5 italic opacity-70">
              <Ban className="h-4 w-4" />
              {t('messageDeleted')}
            </p>
          ) : (
            <>
              {message.replyTo && (
                <div className={`mb-2 p-2 rounded-lg border-l-4 text-sm ${
                  message.sent ? 'bg-black/10 border-white/40' : 'bg-black/5 border-primary/50'
                }`}>
                  <p className="font-bold text-xs opacity-75">
                    {message.replyTo.sent ? t('you') : senderName(message.replyTo.senderId)}
                  </p>
                  <p className="truncate opacity-90">{message.replyTo.text || t('media')}</p>
                </div>
              )}

              {message.media && (
                <div
                  className="mb-2 rounded-lg overflow-hidden cursor-pointer hover:brightness-90 transition-all active:scale-[0.98]"
                  onClick={() => message.media?.type !== 'audio' && onOpenMedia()}
                >
                  {message.media.type === 'image' ? (
                    <img src={message.media.url} alt="shared" className="w-full max-h-64 object-cover rounded-lg pointer-events-none" />
                  ) : message.media.type === 'video' ? (
                    <div className="relative">
                      <video src={message.media.url} className="w-full max-h-48 rounded-lg" />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <Film className="h-10 w-10 text-white drop-shadow-lg" />
                      </div>
                    </div>
                  ) : (
                    <div className="bg-background/20 backdrop-blur-sm p-2 rounded-xl flex items-center border border-white/10">
                      <AudioPlayer url={message.media.url} />
                    </div>
                  )}
                </div>
              )}
              {message.text && <p className="break-words whitespace-pre-wrap">{message.text}</p>}
            </>
          )}

          <div className={`flex items-center gap-1 mt-1 text-xs ${message.sent ? 'text-accent-foreground/70 justify-end' : 'text-muted-foreground'}`}>
            {message.edited && !message.deleted && <span className="italic">{t('edited')} ·</span>}
            <span>{message.time}</span>
            {message.sent && !message.deleted && (
              <span className={`ml-1 ${message.status === 'read' ? 'text-blue-400' : ''}`}>
                {message.status === 'sent' ? '✓' : '✓✓'}
              </span>
            )}
          </div>
        </motion.div>
      </div>

      {!!message.reactions?.length && (
        <div className={`flex flex-wrap gap-1 -mt-1.5 z-20 ${message.sent ? 'justify-end pr-2' : 'justify-start pl-2'}`}>
          {message.reactions.map(r => {
            const mine = r.userIds.includes(myId);
            return (
              <motion.button
                key={r.emoji}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                whileTap={{ scale: 0.85 }}
                onClick={() => onToggleReaction(r.emoji)}
                title={r.userIds.map(id => (id === myId ? t('you') : senderName(id))).join(', ')}
                className={`flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs border shadow-sm bg-card ${
                  mine ? 'border-primary/60 bg-primary/10' : 'border-border'
                }`}
              >
                <span>{r.emoji}</span>
                {r.userIds.length > 1 && <span className="font-medium">{r.userIds.length}</span>}
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Chat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, presence } = useLanguage();
  const { user } = useAuth();
  const { conversations, sendMessage, markAsRead, sendTypingStatus, typingUsers, toggleReaction, editMessage, deleteMessage } = useChat();
  const [inputText, setInputText] = useState('');
  const [previewMedia, setPreviewMedia] = useState<{ url: string; type: 'image' | 'video'; name: string; file: File } | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [actionMessage, setActionMessage] = useState<Message | null>(null);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [viewerMedia, setViewerMedia] = useState<{ url: string; type: 'image' | 'video' | 'audio' } | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [isVideoCall, setIsVideoCall] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const conversation = conversations.find(c => c.id === id);
  const myId = user?.id || '';
  const isGroup = conversation?.type === 'group';
  const messageCount = conversation?.messages.length ?? 0;

  // Mark as read on open and whenever new messages arrive while the chat is open
  useEffect(() => {
    if (id) markAsRead(id);
  }, [id, messageCount, markAsRead]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messageCount]);

  // Keep the action sheet in sync with realtime changes to the message it shows
  const liveActionMessage = actionMessage
    ? conversation?.messages.find(m => m.id === actionMessage.id) || null
    : null;

  const senderName = (senderId?: string) => {
    if (!conversation) return '';
    if (senderId && senderId === myId) return t('you');
    if (!isGroup) return conversation.name;
    return conversation.participants?.find(p => p.id === senderId)?.name || 'Unknown';
  };

  const handleInputChange = (text: string) => {
    setInputText(text);
    if (id && text.trim().length > 0 && !editing) {
      sendTypingStatus(id);
    }
  };

  const handleSummarize = () => {
    if (!conversation?.messages.length) return;
    setIsSummarizing(true);
    toast.loading('AI analyzing conversation...', { id: 'summary' });
    setTimeout(() => {
      setIsSummarizing(false);
      toast.success(`Summary: Discussed recent updates.`, {
        id: 'summary',
        duration: 5000,
        icon: '🤖',
        description: 'You and ' + conversation.name + ' have been talking about recent projects and updates.'
      });
    }, 2000);
  };

  const lastMessage = conversation?.messages.filter(m => !m.system).at(-1);
  const showSmartReplies = lastMessage && !lastMessage.sent && !lastMessage.deleted && !inputText.trim() && !previewMedia && !isRecording && !editing;

  const smartReplies = useMemo(() => {
    if (!lastMessage || lastMessage.sent) return [];
    const text = lastMessage.text.toLowerCase();
    if (text.includes('?')) return ['Yes, definitely!', 'I am not sure yet.', 'Let me check on that.'];
    if (text.includes('thank')) return ["You're welcome!", 'No problem 😊', 'Anytime!'];
    if (text.includes('ready') || text.includes('done')) return ['Awesome! 🎉', 'Great work!', 'Thanks for the update.'];
    return ['Sounds good.', 'Got it 👍', 'Thanks!'];
  }, [lastMessage]);

  if (!conversation) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-background gap-4">
        <p className="text-muted-foreground">Chat not found.</p>
        <Button onClick={() => navigate('/home')}>Go Home</Button>
      </div>
    );
  }

  const typingNames = typingUsers[id!] || [];
  const otherMembers = (conversation.participants || []).filter(p => p.id !== myId);
  const subtitle = typingNames.length > 0
    ? `✍️ ${typingNames.join(', ')} ${t('typing')}`
    : isGroup
      ? [t('you'), ...otherMembers.map(p => p.name.split(' ')[0])].join(', ')
      : presence(conversation.online, conversation.lastSeen);

  const openDetails = () => {
    if (isGroup) setShowGroupInfo(true);
    else if (conversation.otherUserId) navigate(`/profile/${conversation.otherUserId}`);
  };

  const startEditing = (message: Message) => {
    setEditing(message);
    setReplyTo(null);
    setPreviewMedia(null);
    setInputText(message.text);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const cancelEditing = () => {
    setEditing(null);
    setInputText('');
  };

  const handleSend = () => {
    const text = inputText.trim();
    if (editing) {
      if (text && text !== editing.text) editMessage(id!, editing.id, text);
      cancelEditing();
      return;
    }
    if (!text && !previewMedia) return;

    sendMessage(
      id!,
      text,
      previewMedia
        ? { id: Date.now().toString(), type: previewMedia.type, url: previewMedia.url, name: previewMedia.name, file: previewMedia.file }
        : undefined,
      replyTo || undefined
    );
    setInputText('');
    setPreviewMedia(null);
    setReplyTo(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('video') ? 'video' : 'image';
    setPreviewMedia({ url, type, name: file.name, file });
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        const fileName = `voice-note-${Date.now()}.webm`;
        const audioFile = new File([audioBlob], fileName, { type: 'audio/webm' });

        sendMessage(id!, '', {
          id: Date.now().toString(),
          type: 'audio',
          url: audioUrl,
          name: fileName,
          file: audioFile
        });

        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      toast.error('Could not access microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current!);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      const recorder = mediaRecorderRef.current;
      recorder.onstop = () => recorder.stream.getTracks().forEach(track => track.stop());
      recorder.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current!);
      toast('Recording cancelled');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-br from-primary to-secondary px-4 py-3 text-primary-foreground flex items-center justify-between shadow-lg"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Button variant="ghost" size="icon" onClick={() => navigate('/home')} className="text-primary-foreground hover:bg-primary-foreground/10 flex-shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer" onClick={openDetails}>
            <div className="relative flex-shrink-0">
              <Avatar className="h-10 w-10">
                <AvatarImage src={conversation.avatar} />
                <AvatarFallback>{conversation.name[0]}</AvatarFallback>
              </Avatar>
              {conversation.online && !isGroup && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-primary" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold">{conversation.name}</h2>
              <p className="text-xs text-primary-foreground/70 truncate">{subtitle}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={() => { setIsVideoCall(false); setIsCalling(true); }}><Phone className="h-5 w-5" /></Button>
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={() => { setIsVideoCall(true); setIsCalling(true); }}><Video className="h-5 w-5" /></Button>
          <Button
            variant="ghost"
            size="icon"
            className={`text-primary-foreground transition-all hover:bg-primary-foreground/10 ${isSummarizing ? 'animate-pulse text-yellow-300' : ''}`}
            onClick={handleSummarize}
            title="Summarize Chat with AI"
          >
            <Sparkles className="h-5 w-5" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10"><MoreVertical className="h-5 w-5" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={openDetails}>
                {isGroup ? <Info className="h-4 w-4" /> : <User className="h-4 w-4" />}
                {isGroup ? t('groupInfo') : t('viewProfile')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </motion.div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 overflow-x-hidden">
        {conversation.messages.map((message, index) => {
          if (message.system) {
            return (
              <div key={message.id} className="flex justify-center">
                <span className="text-xs text-muted-foreground bg-muted/70 rounded-full px-3 py-1 text-center">
                  {message.text}
                </span>
              </div>
            );
          }
          const previous = conversation.messages[index - 1];
          const showSenderName = !previous || previous.system || previous.senderId !== message.senderId;
          return (
            <motion.div
              key={message.id}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: Math.min(index * 0.03, 0.3) }}
            >
              <MessageBubble
                message={message}
                conversation={conversation}
                myId={myId}
                showSenderName={showSenderName}
                senderName={senderName}
                onReply={() => { if (!editing) setReplyTo(message); }}
                onOpenActions={() => setActionMessage(message)}
                onToggleReaction={(emoji) => toggleReaction(id!, message.id, emoji)}
                onOpenMedia={() => message.media && setViewerMedia({ url: message.media.url, type: message.media.type })}
              />
            </motion.div>
          );
        })}

        {typingNames.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-start">
            <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1 items-center">
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                  className="w-2 h-2 bg-muted-foreground rounded-full"
                />
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Media / Reply / Edit preview */}
      <AnimatePresence>
        {(previewMedia || replyTo || editing) && (
          <motion.div
            initial={{ opacity: 0, y: 10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: 10, height: 0 }}
            className="border-t border-border bg-card px-4 py-2"
          >
            {editing && (
              <div className="flex items-center justify-between bg-muted/50 p-2 rounded-lg border-l-4 border-amber-500 mb-2">
                <div className="flex-1 overflow-hidden">
                  <p className="text-xs font-bold text-amber-600 flex items-center gap-1"><Pencil className="h-3 w-3" />{t('editingMessage')}</p>
                  <p className="text-sm truncate text-muted-foreground">{editing.text}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={cancelEditing} className="h-6 w-6 rounded-full self-start">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            {replyTo && (
              <div className="flex items-center justify-between bg-muted/50 p-2 rounded-lg border-l-4 border-primary mb-2">
                <div className="flex-1 overflow-hidden">
                  <p className="text-xs font-bold text-primary">{t('replyingTo')} {replyTo.sent ? t('you') : senderName(replyTo.senderId)}</p>
                  <p className="text-sm truncate text-muted-foreground">{replyTo.text || t('media')}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setReplyTo(null)} className="h-6 w-6 rounded-full self-start">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            {previewMedia && (
              <div className="relative inline-block">
                {previewMedia.type === 'image' ? (
                  <img src={previewMedia.url} alt="preview" className="h-20 w-20 object-cover rounded-lg" />
                ) : (
                  <div className="h-20 w-20 bg-muted rounded-lg flex items-center justify-center">
                    <Film className="h-8 w-8 text-muted-foreground" />
                    <span className="sr-only">{previewMedia.name}</span>
                  </div>
                )}
                <button
                  onClick={() => setPreviewMedia(null)}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smart Replies */}
      <AnimatePresence>
        {showSmartReplies && (
          <motion.div
            initial={{ opacity: 0, y: 10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: 10, height: 0 }}
            className="flex gap-2 px-4 pb-2 pt-1 overflow-x-auto scrollbar-none bg-card"
          >
            <div className="flex items-center gap-1.5 mr-1 text-primary">
              <Bot className="h-4 w-4" />
            </div>
            {smartReplies.map((reply, i) => (
              <motion.button
                key={i}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setInputText(reply)}
                className="whitespace-nowrap rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
              >
                {reply}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="border-t border-border bg-card px-4 py-3"
      >
        <div className="flex items-center gap-2">
          {isRecording ? (
            <div className="flex-1 flex items-center gap-4 bg-muted rounded-full px-4 py-2">
              <div className="flex items-center gap-2 text-primary animate-pulse">
                <div className="w-2 h-2 bg-primary rounded-full" />
                <span className="text-sm font-medium">{formatTime(recordingTime)}</span>
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="h-1 bg-primary/20 rounded-full w-full">
                  <motion.div
                    animate={{ x: ["0%", "100%", "0%"] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="h-full bg-primary rounded-full w-1/3"
                  />
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={cancelRecording} className="text-destructive">
                <Trash2 className="h-5 w-5" />
              </Button>
            </div>
          ) : (
            <>
              <Button variant="ghost" size="icon" className="flex-shrink-0"><Smile className="h-5 w-5" /></Button>

              <div className="flex-1 flex items-center gap-2 bg-muted rounded-full px-4 py-2">
                <Input
                  ref={inputRef}
                  placeholder={t('typeMessage')}
                  value={inputText}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSend();
                    if (e.key === 'Escape' && editing) cancelEditing();
                  }}
                  className="border-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 p-0"
                />
                {!editing && (
                  <Button variant="ghost" size="icon" className="flex-shrink-0 h-8 w-8" onClick={() => fileInputRef.current?.click()}>
                    <Paperclip className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </>
          )}

          <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileSelect} />

          {(inputText.trim() || previewMedia || editing) ? (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} whileTap={{ scale: 0.9 }}>
              <Button size="icon" onClick={handleSend} className="flex-shrink-0 rounded-full bg-accent text-accent-foreground">
                <Send className="h-5 w-5" />
              </Button>
            </motion.div>
          ) : (
            <motion.div whileTap={{ scale: 0.9 }}>
              <Button
                variant={isRecording ? "default" : "ghost"}
                size="icon"
                onClick={isRecording ? stopRecording : startRecording}
                className={`flex-shrink-0 rounded-full transition-all ${isRecording ? 'bg-primary text-primary-foreground h-12 w-12 shadow-lg -translate-y-1' : ''}`}
              >
                {isRecording ? <StopCircle className="h-6 w-6" /> : <Mic className="h-5 w-5" />}
              </Button>
            </motion.div>
          )}
        </div>
      </motion.div>

      <MessageActions
        message={liveActionMessage}
        myId={myId}
        onClose={() => setActionMessage(null)}
        onReact={(emoji) => {
          if (liveActionMessage) toggleReaction(id!, liveActionMessage.id, emoji);
          setActionMessage(null);
        }}
        onReply={() => {
          if (liveActionMessage) { setEditing(null); setReplyTo(liveActionMessage); }
          setActionMessage(null);
          inputRef.current?.focus();
        }}
        onCopy={() => {
          if (liveActionMessage?.text) {
            navigator.clipboard?.writeText(liveActionMessage.text).then(() => toast.success(t('copied')));
          }
          setActionMessage(null);
        }}
        onEdit={() => {
          if (liveActionMessage) startEditing(liveActionMessage);
          setActionMessage(null);
        }}
        onDelete={() => {
          if (liveActionMessage) deleteMessage(id!, liveActionMessage.id);
          if (editing?.id === liveActionMessage?.id) cancelEditing();
          setActionMessage(null);
        }}
      />

      {isGroup && (
        <GroupInfoSheet conversation={conversation} open={showGroupInfo} onClose={() => setShowGroupInfo(false)} />
      )}

      <MediaViewer
        isOpen={!!viewerMedia}
        onClose={() => setViewerMedia(null)}
        mediaUrl={viewerMedia?.url || ''}
        mediaType={viewerMedia?.type || 'image'}
      />

      <CallOverlay
        isOpen={isCalling}
        onClose={() => setIsCalling(false)}
        callerName={conversation.name}
        callerAvatar={conversation.avatar}
        isVideo={isVideoCall}
      />
    </div>
  );
}
