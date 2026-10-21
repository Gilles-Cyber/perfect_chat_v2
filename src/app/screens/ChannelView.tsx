import { useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Bell, BellOff, Share2, MoreVertical, Users, Plus, Send, Image, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useChat } from '../contexts/ChatContext';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ScrollArea } from '../components/ui/scroll-area';
import { Badge } from '../components/ui/badge';
import { MediaViewer } from '../components/MediaViewer';
import { Film } from 'lucide-react';

export function ChannelView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { channels, subscribeChannel, postToChannel } = useChat();
  const [showPost, setShowPost] = useState(false);
  const [postText, setPostText] = useState('');
  const [postPreview, setPostPreview] = useState<{ url: string; type: 'image' | 'video' } | null>(null);
  const [postFile, setPostFile] = useState<File | null>(null);
  const [viewerMedia, setViewerMedia] = useState<{ url: string; type: 'image' | 'video' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const channel = channels.find(c => c.id === id);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  if (!channel) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Channel not found.</p>
        <Button onClick={() => navigate('/channels')}>Back to Channels</Button>
      </div>
    );
  }

  const handlePost = () => {
    if (!postText.trim() && !postFile) return;
    postToChannel(id!, postText, postFile || undefined);
    setPostText('');
    setPostPreview(null);
    setPostFile(null);
    setShowPost(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const type = file.type.startsWith('video') ? 'video' : 'image';
    setPostFile(file);
    setPostPreview({ url: URL.createObjectURL(file), type });
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-br from-primary to-secondary px-4 py-3 text-primary-foreground"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => navigate('/channels')} className="text-primary-foreground hover:bg-primary-foreground/10 flex-shrink-0">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold">{channel.name}</h2>
              <p className="text-xs text-primary-foreground/70">{formatNumber(channel.subscribers)} {t('subscribers')}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Button variant="ghost" size="icon" onClick={() => subscribeChannel(channel.id!)} className="text-primary-foreground hover:bg-primary-foreground/10">
              {channel.subscribed ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
            </Button>
            <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10"><Share2 className="h-5 w-5" /></Button>
            <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10"><MoreVertical className="h-5 w-5" /></Button>
          </div>
        </div>
      </motion.div>

      {/* Channel Info */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-card border-b border-border p-4"
      >
        <div className="flex items-start gap-4">
          <Avatar className="h-16 w-16 rounded-xl flex-shrink-0">
            <AvatarImage src={channel.avatar} />
            <AvatarFallback>{channel.name[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-xl font-bold">{channel.name}</h3>
              {channel.verified && <Badge className="bg-accent text-accent-foreground">✓</Badge>}
            </div>
            <p className="text-sm text-muted-foreground mb-3">{channel.description}</p>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => subscribeChannel(channel.id!)}
                className={channel.subscribed
                  ? 'bg-muted text-foreground hover:bg-muted/80'
                  : 'bg-accent text-accent-foreground hover:bg-accent/90'}
              >
                <Users className="h-4 w-4 mr-2" />
                {channel.subscribed ? 'Subscribed' : 'Subscribe'}
              </Button>
              {channel.isAdmin && (
                <Button variant="outline" onClick={() => setShowPost(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Post
                </Button>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Posts */}
      <ScrollArea className="flex-1">
        <div className="max-w-3xl mx-auto">
          {channel.posts.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <p>No posts yet.</p>
              {channel.isAdmin && (
                <Button variant="outline" className="mt-4" onClick={() => setShowPost(true)}>Make your first post</Button>
              )}
            </div>
          )}
          {channel.posts.map((post, index) => (
            <motion.div
              key={post.id}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: index * 0.1 }}
              className="border-b border-border p-4 hover:bg-muted/30 transition-colors"
            >
              <div className="mb-3">
                <p className="leading-relaxed">{post.content}</p>
              </div>
              {post.image && (
                <div 
                  className="mb-3 rounded-xl overflow-hidden cursor-pointer hover:brightness-95 transition-all"
                  onClick={() => setViewerMedia({ url: post.image!, type: 'image' })}
                >
                  <img src={post.image} alt="" className="w-full h-auto" />
                </div>
              )}
              {post.video && (
                <div 
                  className="mb-3 rounded-xl overflow-hidden cursor-pointer relative group"
                  onClick={() => setViewerMedia({ url: post.video!, type: 'video' })}
                >
                  <video src={post.video} className="w-full h-auto" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-all">
                    <Film className="h-12 w-12 text-white drop-shadow-xl" />
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{post.date}</span>
                <span>{formatNumber(post.views)} views</span>
              </div>
            </motion.div>
          ))}
        </div>
      </ScrollArea>

      {/* Admin post FAB */}
      {channel.isAdmin && (
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowPost(true)}
          className="fixed bottom-6 right-6 bg-gradient-to-br from-primary to-secondary text-primary-foreground rounded-full p-4 shadow-lg"
        >
          <Send className="h-6 w-6" />
        </motion.button>
      )}

      {/* Post Modal */}
      <AnimatePresence>
        {showPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
            onClick={(e) => e.target === e.currentTarget && setShowPost(false)}
          >
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="w-full bg-card rounded-t-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">New Post in #{channel.name}</h2>
                <Button variant="ghost" size="icon" onClick={() => setShowPost(false)}><X className="h-5 w-5" /></Button>
              </div>

              <Input
                placeholder="Write a post..."
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                className="text-base min-h-[80px]"
              />

              {postPreview && (
                <div className="relative inline-block">
                  {postPreview.type === 'image' ? (
                    <img src={postPreview.url} alt="preview" className="h-32 rounded-lg object-cover" />
                  ) : (
                    <div className="h-32 w-48 bg-muted rounded-lg flex items-center justify-center">
                      <Film className="h-10 w-10 text-muted-foreground" />
                    </div>
                  )}
                  <button onClick={() => { setPostPreview(null); setPostFile(null); }} className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5"><X className="h-4 w-4" /></button>
                </div>
              )}

              <div className="flex items-center gap-3">
                <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                  <Film className="h-4 w-4 mr-2" /> Add Media
                </Button>
                <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileSelect} />
                <Button onClick={handlePost} className="flex-1" disabled={!postText.trim() && !postFile}>
                  Publish
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <MediaViewer
        isOpen={!!viewerMedia}
        onClose={() => setViewerMedia(null)}
        mediaUrl={viewerMedia?.url || ''}
        mediaType={viewerMedia?.type || 'image'}
      />
    </div>
  );
}