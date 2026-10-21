import { useState, useRef, useEffect } from 'react';
import { Play, Pause } from 'lucide-react';
import { motion } from 'motion/react';

interface AudioPlayerProps {
  url: string;
}

export function AudioPlayer({ url }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Random bars for the visualizer
  const [bars] = useState(() => Array.from({ length: 35 }, () => Math.random() * 60 + 20));

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      setProgress((audio.currentTime / audio.duration) * 100);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setProgress(0);
    };

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center gap-3 w-full min-w-[200px] max-w-[260px] py-1">
      <button 
        onClick={togglePlay}
        className="w-10 h-10 flex-shrink-0 bg-primary rounded-full flex items-center justify-center text-primary-foreground shadow-md transition-transform active:scale-95"
      >
        {isPlaying ? <Pause className="h-5 w-5" fill="currentColor" /> : <Play className="h-5 w-5 ml-0.5" fill="currentColor" />}
      </button>
      
      <div className="flex-1 flex flex-col justify-center gap-1.5 pt-1">
        <div className="flex items-center gap-[2px] h-6 w-full cursor-pointer relative" onClick={(e) => {
             const rect = e.currentTarget.getBoundingClientRect();
             const x = e.clientX - rect.left;
             const clickedProgress = (x / rect.width);
             if (audioRef.current && isFinite(audioRef.current.duration)) {
                 audioRef.current.currentTime = clickedProgress * audioRef.current.duration;
                 setProgress(clickedProgress * 100);
             }
        }}>
           {/* Visualizer bars */}
           {bars.map((height, i) => {
             const isPlayed = (i / bars.length) * 100 <= progress;
             return (
               <motion.div
                 key={i}
                 initial={{ height: `${height}%` }}
                 animate={{ height: isPlaying && !isPlayed ? [`${height}%`, `${Math.random() * 80 + 20}%`, `${height}%`] : `${height}%` }}
                 transition={{ repeat: isPlaying && !isPlayed ? Infinity : 0, duration: 0.3 + Math.random() * 0.4 }}
                 className={`flex-1 rounded-full w-1 ${isPlayed ? 'bg-primary' : 'bg-primary/30'}`}
                 style={{ minHeight: '4px' }}
               />
             );
           })}
        </div>
        
        <div className="flex justify-between text-[10px] text-foreground/60 font-medium px-0.5">
           <span>{formatTime(audioRef.current?.currentTime || 0)}</span>
           <span>{formatTime(duration)}</span>
        </div>
      </div>
      
      <audio ref={audioRef} src={url} className="hidden" preload="metadata" />
    </div>
  );
}
