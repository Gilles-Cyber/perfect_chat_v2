import { motion, AnimatePresence } from 'motion/react';
import { X, ZoomIn, ZoomOut, Download, Share2 } from 'lucide-react';
import { Button } from './ui/button';
import { useState } from 'react';

interface MediaViewerProps {
  isOpen: boolean;
  onClose: () => void;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'audio';
}

export function MediaViewer({ isOpen, onClose, mediaUrl, mediaType }: MediaViewerProps) {
  const [scale, setScale] = useState(1);

  const handleZoomIn = () => setScale(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setScale(prev => Math.max(prev - 0.25, 0.5));

  const handleDownload = async () => {
    try {
      const response = await fetch(mediaUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `media-${Date.now()}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (er) {
      console.error('Error downloading file', er);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Shared Media',
          text: 'Check out this media from ChatFlow',
          url: mediaUrl,
        });
      } catch (err) {
        console.error('Error sharing media', err);
      }
    } else {
      console.log('Web Share API not supported on this browser');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 sm:p-10"
        >
          {/* Header */}
          <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between z-[110] bg-gradient-to-b from-black/50 to-transparent">
            <Button variant="ghost" size="icon" onClick={() => { setScale(1); onClose(); }} className="text-white hover:bg-white/20 rounded-full">
              <X className="h-6 w-6" />
            </Button>
            
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handleDownload} className="text-white hover:bg-white/20 rounded-full">
                <Download className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleShare} className="text-white hover:bg-white/20 rounded-full">
                <Share2 className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Media Content */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: scale, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full h-full flex items-center justify-center overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {mediaType === 'image' ? (
              <img
                src={mediaUrl}
                alt="Fullscreen"
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl transition-transform duration-200"
                style={{ transform: `scale(${scale})` }}
              />
            ) : mediaType === 'video' ? (
              <video
                src={mediaUrl}
                controls
                autoPlay
                className="max-w-full max-h-full rounded-lg shadow-2xl"
                style={{ transform: `scale(${scale})` }}
              />
            ) : (
              <div className="bg-white/10 p-10 rounded-3xl backdrop-blur-md" style={{ transform: `scale(${scale})` }}>
                <audio src={mediaUrl} controls autoPlay className="w-64" />
              </div>
            )}
          </motion.div>

          {/* Footer controls */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 px-6 py-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20">
             <Button variant="ghost" size="icon" onClick={handleZoomOut} className="text-white hover:bg-white/20"><ZoomOut className="h-5 w-5" /></Button>
             <div className="w-px h-4 bg-white/20" />
             <Button variant="ghost" size="icon" onClick={handleZoomIn} className="text-white hover:bg-white/20"><ZoomIn className="h-5 w-5" /></Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
