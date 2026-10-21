import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { useChat } from '../contexts/ChatContext';

export function Status() {
  const navigate = useNavigate();
  const { userId } = useParams();
  const { statuses, myStatuses, markStatusSeen } = useChat();
  
  // Combine all stories: check if viewing "me" or a specific user
  const allStories = [];
  if (myStatuses && myStatuses.statuses.length > 0) {
    allStories.push(myStatuses);
  }
  allStories.push(...statuses);

  const initialUserIndex = allStories.findIndex((s) => s.userId === userId);
  const [currentUserIndex, setCurrentUserIndex] = useState(initialUserIndex === -1 ? 0 : initialUserIndex);
  const [currentStatusIndex, setCurrentStatusIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const currentUser = allStories[currentUserIndex];
  
  useEffect(() => {
    if (!currentUser) {
      navigate('/home');
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    if (currentUser && currentUser.statuses[currentStatusIndex]) {
       // Mark as seen when viewed
       if (currentUser.userId !== 'me') {
         markStatusSeen(currentUser.userId, currentUser.statuses[currentStatusIndex].id);
       }
    }
  }, [currentUserIndex, currentStatusIndex, currentUser, markStatusSeen]);

  // Auto progress logic
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + 1.5; // Tick speed
      });
    }, 50);

    return () => clearInterval(interval);
  }, [currentUserIndex, currentStatusIndex]);

  const handleNext = () => {
    if (!currentUser) return;
    if (currentStatusIndex < currentUser.statuses.length - 1) {
      setCurrentStatusIndex((prev) => prev + 1);
      setProgress(0);
    } else if (currentUserIndex < allStories.length - 1) {
      setCurrentUserIndex((prev) => prev + 1);
      setCurrentStatusIndex(0);
      setProgress(0);
    } else {
      navigate('/home');
    }
  };

  const handlePrevious = () => {
    if (currentStatusIndex > 0) {
      setCurrentStatusIndex((prev) => prev - 1);
      setProgress(0);
    } else if (currentUserIndex > 0) {
      setCurrentUserIndex((prev) => prev - 1);
      const prevUser = allStories[currentUserIndex - 1];
      setCurrentStatusIndex(prevUser.statuses.length - 1);
      setProgress(0);
    }
  };

  if (!currentUser) return null;

  const currentStatus = currentUser.statuses[currentStatusIndex];

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col items-center justify-center overflow-hidden">
      {/* Background Image / Color */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${currentUser.userId}-${currentStatus.id}`}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.4 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {currentStatus.video ? (
            <video
              src={currentStatus.video}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-contain"
              onEnded={handleNext}
            />
          ) : currentStatus.image ? (
            <img
              src={currentStatus.image}
              alt=""
              className="w-full h-full object-contain"
              style={{ backgroundColor: currentStatus.bgColor || 'black' }}
            />
          ) : (
            <div className="p-8 max-w-md text-center" style={{ backgroundColor: currentStatus.bgColor || 'black' }}>
              <h1 className="text-3xl font-bold text-white break-words">
                {currentStatus.text}
              </h1>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/60" />
        </motion.div>
      </AnimatePresence>

      {/* Top Bars (Progress) */}
      <div className="absolute top-0 left-0 right-0 z-20 p-3 pt-6 flex gap-1.5">
        {currentUser.statuses.map((_, index) => (
          <div
            key={index}
            className="flex-1 h-1 bg-white/20 rounded-full overflow-hidden"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width:
                  index < currentStatusIndex
                    ? '100%'
                    : index === currentStatusIndex
                    ? `${progress}%`
                    : '0%',
              }}
              transition={{ duration: 0 }}
              className="h-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            />
          </div>
        ))}
      </div>

      {/* Header Info */}
      <div className="absolute top-10 left-0 right-0 z-20 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="text-white hover:bg-white/20 rounded-full">
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <Avatar className="h-10 w-10 border-2 border-white shadow-lg">
            <AvatarImage src={currentUser.userAvatar} />
            <AvatarFallback className="bg-primary text-white">{currentUser.userName[0]}</AvatarFallback>
          </Avatar>
          <div className="drop-shadow-md">
            <p className="text-white font-semibold">{currentUser.userName}</p>
            <p className="text-white/70 text-xs">{currentStatus.timestamp}</p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/home')}
          className="text-white hover:bg-white/20 rounded-full"
        >
          <X className="h-6 w-6" />
        </Button>
      </div>

      {/* Navigation Touch Zones */}
      <div className="absolute inset-0 flex z-10">
        <div
          onClick={handlePrevious}
          className="flex-1 h-full cursor-pointer group flex items-center"
        >
           <ChevronLeft className="ml-4 h-12 w-12 text-white/0 group-active:text-white/40 transition-colors" />
        </div>
        <div
          onClick={handleNext}
          className="flex-1 h-full cursor-pointer group flex items-center justify-end"
        >
           <ChevronRight className="mr-4 h-12 w-12 text-white/0 group-active:text-white/40 transition-colors" />
        </div>
      </div>
    </div>
  );
}
