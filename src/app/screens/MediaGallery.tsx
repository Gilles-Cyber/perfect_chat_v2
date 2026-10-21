import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { ArrowLeft, Image, Video, File, Link as LinkIcon, Download, Film } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useChat } from '../contexts/ChatContext';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ScrollArea } from '../components/ui/scroll-area';

export function MediaGallery() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { conversations } = useChat();
  const [activeTab, setActiveTab] = useState('photos');

  // Extract all media from all conversations
  const allMedia: any[] = [];
  conversations.forEach(convo => {
    convo.messages.forEach(msg => {
      if (msg.media) {
        allMedia.push({
          ...msg.media,
          date: msg.time,
          from: convo.name,
        });
      }
    });
  });

  const photos = allMedia.filter((item) => item.type === 'image');
  const videos = allMedia.filter((item) => item.type === 'video');
  // For now we don't have separate files/links in the schema but can be added later
  const files = []; 
  const links = [];

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-primary px-4 py-4 text-primary-foreground shadow-md z-10"
      >
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold">{t('gallery')}</h1>
        </div>
      </motion.div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="border-b border-border bg-card shadow-sm z-10">
          <TabsList className="w-full justify-start rounded-none h-auto p-0 bg-transparent">
            <TabsTrigger
              value="photos"
              className="flex-1 rounded-none h-12 border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent transition-all"
            >
              <Image className="h-4 w-4 mr-2" />
              {t('photos')}
            </TabsTrigger>
            <TabsTrigger
              value="videos"
              className="flex-1 rounded-none h-12 border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent transition-all"
            >
              <Video className="h-4 w-4 mr-2" />
              {t('videos')}
            </TabsTrigger>
            <TabsTrigger
              value="files"
              className="flex-1 rounded-none h-12 border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent transition-all"
            >
              <File className="h-4 w-4 mr-2" />
              {t('files')}
            </TabsTrigger>
          </TabsList>
        </div>

        <ScrollArea className="flex-1">
          {/* Photos Tab */}
          <TabsContent value="photos" className="m-0 focus-visible:ring-0">
            {photos.length === 0 ? (
               <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
                 <Image className="h-12 w-12 mb-3 opacity-20" />
                 <p>No photos shared yet.</p>
               </div>
            ) : (
              <div className="grid grid-cols-3 gap-1 p-1">
                {photos.map((photo, index) => (
                  <motion.div
                    key={photo.id}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: index * 0.03 }}
                    className="aspect-square bg-muted rounded-md overflow-hidden cursor-pointer hover:opacity-90 transition-opacity relative group"
                  >
                    <img
                      src={photo.url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Download className="text-white h-6 w-6" />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Videos Tab */}
          <TabsContent value="videos" className="m-0 focus-visible:ring-0">
             {videos.length === 0 ? (
               <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
                 <Film className="h-12 w-12 mb-3 opacity-20" />
                 <p>No videos shared yet.</p>
               </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 p-2">
                {videos.map((video, index) => (
                  <motion.div
                    key={video.id}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: index * 0.05 }}
                    className="aspect-video bg-muted rounded-xl overflow-hidden cursor-pointer hover:opacity-80 transition-opacity relative group"
                  >
                    <video src={video.url} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center ring-inset ring-1 ring-white/20">
                      <div className="w-12 h-12 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                        <div className="w-0 h-0 border-t-8 border-t-transparent border-l-12 border-l-white border-b-8 border-b-transparent ml-1" />
                      </div>
                    </div>
                    <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-sm text-white text-[10px] px-2 py-0.5 rounded-full">
                      {video.date}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Files Tab */}
          <TabsContent value="files" className="m-0 focus-visible:ring-0">
             <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
               <File className="h-12 w-12 mb-3 opacity-20" />
               <p>No files shared yet.</p>
             </div>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </div>
  );
}
