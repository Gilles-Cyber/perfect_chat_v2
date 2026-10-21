import { useState, useRef } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Edit3, Moon, Sun, Globe, Plus, Camera, Image, X, UsersRound } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useChat } from '../contexts/ChatContext';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { ScrollArea } from '../components/ui/scroll-area';
import { useTheme } from 'next-themes';
import { MessageCircle, Users, Settings as SettingsIcon, Hash, CircleDashed } from 'lucide-react';
import { Logo } from '../components/Logo';
import { CreateGroupSheet } from '../components/GroupSheets';

export function Home() {
  const navigate = useNavigate();
  const { t, language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { conversations, statuses, myStatuses, activeUser, postStatus, typingUsers, searchUsers, startConversation } = useChat();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [statusBg, setStatusBg] = useState('#6366f1');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredChats = conversations.filter((chat) =>
    chat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleLanguage = () => setLanguage(language === 'en' ? 'fr' : 'en');
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  const handleMyStatusClick = () => setShowStatusModal(true);

  const handlePostTextStatus = () => {
    if (statusText.trim()) {
      postStatus(undefined, statusText, statusBg);
      setShowStatusModal(false);
      setStatusText('');
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.trim().length > 2) {
      setIsSearching(true);
      const results = await searchUsers(query);
      setSearchResults(results);
      setIsSearching(false);
    } else {
      setSearchResults([]);
    }
  };

  const handleStartChat = async (userId: string) => {
    const convId = await startConversation(userId);
    if (convId) {
      navigate(`/chat/${convId}`);
    }
  };

  const handleImageStatus = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    postStatus(file);
    setShowStatusModal(false);
  };

  const bgColors = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444'];

  // Build status list: my status first, then contacts
  const allStatuses = [
    { id: 'me', name: 'My Status', avatar: activeUser.avatar, hasStatus: !!myStatuses?.statuses?.length, isMyStatus: true },
    ...statuses.map(s => ({ id: s.userId, name: s.userName, avatar: s.userAvatar, hasStatus: true, isMyStatus: false })),
  ];

  const getLastMessage = (chat: typeof conversations[0]) => {
    const msgs = chat.messages;
    if (!msgs.length) return '';
    const last = msgs[msgs.length - 1];
    if (last.deleted) return `🚫 ${t('messageDeleted')}`;
    if (last.system) return last.text;
    const prefix = last.sent
      ? `${t('you')}: `
      : chat.type === 'group'
        ? `${chat.participants?.find(p => p.id === last.senderId)?.name.split(' ')[0] || ''}: `
        : '';
    if (last.media) return `${prefix}📎 ${t('media')}`;
    return prefix + last.text;
  };

  const getUnread = (chat: typeof conversations[0]) =>
    chat.messages.filter(m => !m.sent && !m.system && m.status !== 'read').length;

  const getLastTime = (chat: typeof conversations[0]) => {
    const msgs = chat.messages;
    if (!msgs.length) return '';
    return msgs[msgs.length - 1].time;
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-br from-primary via-primary to-secondary px-4 py-4 text-primary-foreground shadow-lg"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Logo size="sm" showText={false} />
            <motion.h1 initial={{ x: -20 }} animate={{ x: 0 }} className="text-2xl font-bold">
              {t('chats')}
            </motion.h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setShowCreateGroup(true)} title={t('newGroup')} className="text-primary-foreground hover:bg-primary-foreground/10">
              <UsersRound className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={toggleLanguage} className="text-primary-foreground hover:bg-primary-foreground/10">
              <Globe className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={toggleTheme} className="text-primary-foreground hover:bg-primary-foreground/10">
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
          <Input
            placeholder={t('searchChats')}
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10 bg-white/40 dark:bg-black/40 border-none shadow-inner text-white placeholder:text-white/80 focus:bg-white/50 dark:focus:bg-black/50 transition-all backdrop-blur-md"
          />
        </motion.div>
      </motion.div>

      {/* Status Section */}
      <div className="bg-card border-b border-border py-4">
        <div className="flex items-center justify-between px-4 mb-3">
          <h2 className="text-xs font-black text-muted-foreground uppercase tracking-widest">{t('myStatus') || 'Statuses'}</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/statuses')} className="text-primary text-xs font-bold px-0 h-auto hover:bg-transparent">
            See All
          </Button>
        </div>
        <ScrollArea className="w-full">
          <div className="flex gap-4 px-4">
            {allStatuses.map((status, index) => (
              <motion.button
                key={status.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() =>
                  status.isMyStatus
                    ? handleMyStatusClick()
                    : navigate(`/status/${status.id}`)
                }
                className="flex flex-col items-center gap-2 flex-shrink-0"
              >
                <div className="relative">
                  {status.hasStatus ? (
                    <div className="p-0.5 bg-gradient-to-br from-primary to-secondary rounded-full">
                      <Avatar className="h-16 w-16 border-2 border-background">
                        <AvatarImage src={status.avatar} />
                        <AvatarFallback>{status.name[0]}</AvatarFallback>
                      </Avatar>
                    </div>
                  ) : (
                    <Avatar className="h-16 w-16 border-2 border-dashed border-border">
                      <AvatarImage src={status.avatar} />
                      <AvatarFallback>{status.name[0]}</AvatarFallback>
                    </Avatar>
                  )}
                  {status.isMyStatus && (
                    <div className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1">
                      <Plus className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <p className="text-xs max-w-[70px] truncate">
                  {status.isMyStatus ? 'My Status' : status.name}
                </p>
              </motion.button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Search Results (Global) */}
      <AnimatePresence>
        {searchQuery.length > 2 && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-accent/5 overflow-hidden border-b border-border shadow-inner"
          >
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-black text-muted-foreground uppercase tracking-widest">
                  {searchResults.length > 0 ? t('globalSearch') || 'Global Search' : t('noResults') || 'No Matches'}
                </h2>
                {isSearching && (
                  <motion.div 
                    animate={{ rotate: 360 }} 
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full"
                  />
                )}
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                {searchResults.map((user) => (
                  <motion.button
                    key={user.id}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleStartChat(user.id)}
                    className="flex flex-col items-center gap-1.5 flex-shrink-0 bg-card p-3 rounded-2xl border border-border/50 shadow-sm min-w-[100px]"
                  >
                    <Avatar className="h-12 w-12 ring-2 ring-primary/10">
                      <AvatarImage src={user.avatar_url} />
                      <AvatarFallback>{user.full_name[0]}</AvatarFallback>
                    </Avatar>
                    <p className="text-[11px] font-bold truncate max-w-[80px]">{user.full_name}</p>
                    <div className="px-2 py-0.5 bg-primary/10 rounded-full">
                       <p className="text-[9px] text-primary font-bold uppercase tracking-tighter">Message</p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chats List */}
      <ScrollArea className="flex-1">
        <div className="divide-y divide-border">
          {filteredChats.map((chat, index) => {
            const unread = getUnread(chat);
            return (
              <motion.div
                key={chat.id}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ x: 4 }}
                onClick={() => navigate(`/chat/${chat.id}`)}
                className="flex items-center gap-3 p-4 hover:bg-muted/50 cursor-pointer transition-all active:bg-muted relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                <div className="relative z-10 flex items-center gap-3 flex-1 min-w-0">
                  <div className="relative flex-shrink-0">
                    <motion.div whileHover={{ scale: 1.1 }}>
                      <Avatar className="h-14 w-14 ring-2 ring-transparent group-hover:ring-primary/20 transition-all">
                        <AvatarImage src={chat.avatar} />
                        <AvatarFallback>{chat.name[0]}</AvatarFallback>
                      </Avatar>
                    </motion.div>
                    {chat.online && (
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-background" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between mb-1">
                      <h3 className="truncate pr-2 font-semibold">{chat.name}</h3>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{getLastTime(chat)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {typingUsers[chat.id]?.length > 0 ? (
                        <span className="text-primary italic">✍️ {t('typing')}...</span>
                      ) : (
                        getLastMessage(chat)
                      )}
                    </p>
                  </div>

                  {unread > 0 && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      whileHover={{ scale: 1.2 }}
                      className="flex-shrink-0 bg-primary text-primary-foreground rounded-full min-w-[24px] h-6 px-2 flex items-center justify-center text-xs shadow-lg"
                    >
                      {unread}
                    </motion.div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </ScrollArea>

      {/* Bottom Navigation */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="border-t border-border bg-card/95 backdrop-blur-sm shadow-2xl"
      >
        <div className="flex items-center justify-around p-2">
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1 text-primary relative" onClick={() => navigate('/home')}>
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><MessageCircle className="h-5 w-5" /></motion.div>
            <span className="text-[10px] sm:text-xs font-medium">{t('chats')}</span>
            <motion.div layoutId="activeTab" className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-t-full" />
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/statuses')}>
             <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><CircleDashed className="h-5 w-5" /></motion.div>
             <span className="text-[10px] sm:text-xs font-medium">{t('myStatus') || 'Status'}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/channels')}>
             <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><Hash className="h-5 w-5" /></motion.div>
             <span className="text-[10px] sm:text-xs font-medium">{t('channels')}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/contacts')}>
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><Users className="h-5 w-5" /></motion.div>
            <span className="text-[10px] sm:text-xs font-medium">{t('contacts')}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/settings')}>
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><SettingsIcon className="h-5 w-5" /></motion.div>
            <span className="text-[10px] sm:text-xs font-medium">{t('settings')}</span>
          </Button>
        </div>
      </motion.div>

      {/* New Message FAB */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1, rotate: 90 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => navigate('/contacts')}
        className="fixed bottom-24 right-6 bg-gradient-to-br from-primary to-secondary text-primary-foreground rounded-full p-4 shadow-2xl"
        style={{ boxShadow: '0 10px 40px rgba(25, 118, 210, 0.4), 0 0 0 4px rgba(25, 118, 210, 0.1)' }}
      >
        <Edit3 className="h-6 w-6" />
      </motion.button>

      <CreateGroupSheet open={showCreateGroup} onClose={() => setShowCreateGroup(false)} />

      {/* Status Post Modal */}
      <AnimatePresence>
        {showStatusModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
            onClick={(e) => e.target === e.currentTarget && setShowStatusModal(false)}
          >
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="w-full bg-card rounded-t-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Post a Status</h2>
                <Button variant="ghost" size="icon" onClick={() => setShowStatusModal(false)}>
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-3 p-4 rounded-xl bg-muted hover:bg-muted/80 transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Camera className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Photo / Video</p>
                    <p className="text-sm text-muted-foreground">Share a moment from your gallery</p>
                  </div>
                </button>
                <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleImageStatus} />

                <div className="rounded-xl bg-muted p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Image className="h-5 w-5 text-primary flex-shrink-0" />
                    <p className="font-medium">Text Status</p>
                  </div>
                  <Input
                    placeholder="What's on your mind?"
                    value={statusText}
                    onChange={(e) => setStatusText(e.target.value)}
                    className="border-none bg-background"
                    onKeyDown={(e) => e.key === 'Enter' && handlePostTextStatus()}
                  />
                  <div className="flex gap-2">
                    {bgColors.map(color => (
                      <button
                        key={color}
                        onClick={() => setStatusBg(color)}
                        className={`w-8 h-8 rounded-full transition-transform ${statusBg === color ? 'scale-125 ring-2 ring-offset-2 ring-foreground' : ''}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <Button onClick={handlePostTextStatus} className="w-full" disabled={!statusText.trim()}>
                    Post Status
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
