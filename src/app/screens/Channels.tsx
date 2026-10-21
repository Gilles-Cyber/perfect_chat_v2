import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Search, Plus, Hash, Users, X, CheckCircle, MessageCircle, CircleDashed, Settings as SettingsIcon } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useChat } from '../contexts/ChatContext';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ScrollArea } from '../components/ui/scroll-area';
import { Badge } from '../components/ui/badge';

export function Channels() {
  const navigate = useNavigate();
  const { t, presence } = useLanguage();
  const { channels, subscribeChannel, createChannel, conversations } = useChat();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'my' | 'discover'>('my');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const myChannels = channels.filter(c => c.subscribed || c.isAdmin);
  const discoverChannels = channels.filter(c => !c.subscribed && !c.isAdmin);

  // Contacts are derived from conversations for now, but ensured to be unique by user ID
  const contacts = Array.from(new Map(conversations.map(c => [c.id, {
    id: c.id,
    name: c.name,
    avatar: c.avatar,
    status: presence(c.online, c.lastSeen),
    online: c.online,
  }])).values()).sort((a, b) => a.name.localeCompare(b.name));

  const source = activeTab === 'my' ? myChannels : discoverChannels;
  const filtered = source.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const formatSubscribers = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const handleCreate = () => {
    if (!newName.trim()) return;
    createChannel(newName.trim(), newDesc.trim());
    setShowCreateModal(false);
    setNewName('');
    setNewDesc('');
    setActiveTab('my');
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-br from-primary to-secondary px-4 py-4 text-primary-foreground"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/home')} className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">{t('channels')}</h1>
          </div>
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={() => setShowCreateModal(true)}>
            <Plus className="h-5 w-5" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          {(['my', 'discover'] as const).map(tab => (
            <Button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 ${activeTab === tab ? 'bg-primary-foreground/20 text-primary-foreground' : 'text-primary-foreground/70 hover:bg-primary-foreground/10 bg-transparent'}`}
            >
              {tab === 'my' ? t('myChannels') : 'Discover'}
            </Button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={`Search channels...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-primary-foreground/10 border-none text-primary-foreground placeholder:text-primary-foreground/60"
          />
        </div>
      </motion.div>

      {/* List */}
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {filtered.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Hash className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>{activeTab === 'my' ? 'No subscribed channels yet.' : 'No channels to discover.'}</p>
              {activeTab === 'my' && (
                <Button variant="outline" className="mt-4" onClick={() => setActiveTab('discover')}>Browse Channels</Button>
              )}
            </div>
          )}

          {filtered.map((channel, index) => (
            <motion.div
              key={channel.id}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => navigate(`/channel/${channel.id}`)}
              className="bg-card rounded-xl p-4 border border-border hover:border-primary/50 cursor-pointer transition-all hover:shadow-md"
            >
              <div className="flex items-start gap-3">
                <Avatar className="h-14 w-14 rounded-xl flex-shrink-0">
                  <AvatarImage src={channel.avatar} />
                  <AvatarFallback><Hash className="h-6 w-6" /></AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="truncate font-semibold">{channel.name}</h3>
                    {channel.verified && (
                      <Badge variant="secondary" className="bg-accent text-accent-foreground text-xs px-1.5 py-0 flex-shrink-0">✓</Badge>
                    )}
                    {channel.isAdmin && (
                      <Badge variant="outline" className="text-xs px-1.5 py-0 flex-shrink-0">Admin</Badge>
                    )}
                  </div>

                  <p className="text-sm text-muted-foreground mb-2 line-clamp-1">{channel.description}</p>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {formatSubscribers(channel.subscribers)} {t('subscribers')}
                    </span>
                    <Button
                      size="sm"
                      variant={channel.subscribed ? 'secondary' : 'default'}
                      className="h-7 text-xs"
                      onClick={(e) => { e.stopPropagation(); subscribeChannel(channel.id); }}
                    >
                      {channel.subscribed ? (
                        <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Joined</span>
                      ) : 'Join'}
                    </Button>
                  </div>

                  {channel.lastPost && (
                    <div className="mt-2 text-sm bg-muted/50 rounded-lg px-3 py-2">
                      <p className="line-clamp-1 text-muted-foreground">{channel.lastPost}</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </ScrollArea>

      {/* Create Channel FAB */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setShowCreateModal(true)}
        className="fixed bottom-24 right-6 bg-gradient-to-br from-primary to-secondary text-primary-foreground rounded-full p-4 shadow-lg hover:shadow-xl transition-shadow z-40"
      >
        <Plus className="h-6 w-6" />
      </motion.button>

      {/* Bottom Navigation */}
      <div className="border-t border-border bg-card/95 backdrop-blur-sm z-50">
        <div className="flex items-center justify-around p-2">
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/home')}>
            <MessageCircle className="h-5 w-5" />
            <span className="text-[10px] sm:text-xs font-medium">{t('chats')}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/statuses')}>
             <CircleDashed className="h-5 w-5" />
             <span className="text-[10px] sm:text-xs font-medium">{t('myStatus') || 'Status'}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1 text-primary relative" onClick={() => navigate('/channels')}>
             <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><Hash className="h-5 w-5" /></motion.div>
             <span className="text-[10px] sm:text-xs font-medium">{t('channels')}</span>
             <motion.div layoutId="activeTab" className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-t-full" />
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/contacts')}>
            <Users className="h-5 w-5" />
            <span className="text-[10px] sm:text-xs font-medium">{t('contacts')}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/settings')}>
            <SettingsIcon className="h-5 w-5" />
            <span className="text-[10px] sm:text-xs font-medium">{t('settings')}</span>
          </Button>
        </div>
      </div>

      {/* Create Channel Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
            onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}
          >
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="w-full bg-card rounded-t-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Create Channel</h2>
                <Button variant="ghost" size="icon" onClick={() => setShowCreateModal(false)}>
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <Input
                placeholder="Channel name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="text-base"
              />
              <Input
                placeholder="Description (optional)"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="text-base"
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              />
              <Button
                onClick={handleCreate}
                className="w-full"
                disabled={!newName.trim()}
              >
                Create Channel
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}