import { motion, AnimatePresence } from 'motion/react';
import { Phone, Video, MicOff, Mic, VideoOff, PhoneOff } from 'lucide-react';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface CallOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  callerName: string;
  callerAvatar: string;
  isVideo?: boolean;
}

export function CallOverlay({ isOpen, onClose, callerName, callerAvatar, isVideo = false }: CallOverlayProps) {
  const { t } = useLanguage();
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [callStatus, setCallStatus] = useState<'calling' | 'connected'>('calling');

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (callStatus === 'connected') {
      interval = setInterval(() => setCallDuration((prev) => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [callStatus]);

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (isOpen && callStatus === 'calling') {
      // Simulate connection after 3 seconds
      timeout = setTimeout(() => {
        setCallStatus('connected');
      }, 3000);
    }
    if (!isOpen) {
      setCallStatus('calling');
      setCallDuration(0);
      setIsMuted(false);
      setIsVideoOff(false);
    }
    return () => clearTimeout(timeout);
  }, [isOpen, callStatus]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-between p-8"
        >
          {/* Header Info */}
          <div className="flex flex-col items-center mt-12 w-full text-white space-y-4">
             <motion.div
                animate={callStatus === 'calling' ? { scale: [1, 1.1, 1], opacity: [1, 0.8, 1] } : {}}
                transition={{ repeat: Infinity, duration: 1.5 }}
             >
                <Avatar className="h-32 w-32 border-4 border-white/20 shadow-2xl">
                  <AvatarImage src={callerAvatar} />
                  <AvatarFallback className="text-4xl text-black">{callerName[0]}</AvatarFallback>
                </Avatar>
             </motion.div>
             <h2 className="text-3xl font-bold tracking-tight">{callerName}</h2>
             <p className="text-white/60 font-medium tracking-wide">
               {callStatus === 'calling' 
                 ? (isVideo ? 'Calling Video...' : 'Calling...') 
                 : formatTime(callDuration)}
             </p>
          </div>

          {/* Simulated Video Placeholder */}
          {isVideo && callStatus === 'connected' && !isVideoOff && (
            <div className="absolute inset-0 -z-10 flex items-center justify-center overflow-hidden opacity-30">
               <img src={callerAvatar} className="w-full h-full object-cover blur-3xl scale-150" alt="Video Background" />
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center gap-6 mb-12">
            <Button
              variant="outline"
              size="icon"
              className={`h-16 w-16 rounded-full border-2 ${isMuted ? 'bg-white text-black border-white' : 'bg-transparent text-white border-white/20 hover:bg-white/10'}`}
              onClick={() => setIsMuted(!isMuted)}
            >
              {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
            </Button>

            {isVideo && (
              <Button
                variant="outline"
                size="icon"
                className={`h-16 w-16 rounded-full border-2 ${isVideoOff ? 'bg-white text-black border-white' : 'bg-transparent text-white border-white/20 hover:bg-white/10'}`}
                onClick={() => setIsVideoOff(!isVideoOff)}
              >
                {isVideoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
              </Button>
            )}

            <Button
              variant="destructive"
              size="icon"
              className="h-20 w-20 rounded-full shadow-2xl shadow-red-500/20 hover:scale-105 transition-transform"
              onClick={onClose}
            >
              <PhoneOff className="h-8 w-8" />
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
