import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { Search, Edit3, Moon, Sun, Globe } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { ScrollArea } from '../components/ui/scroll-area';
import { useTheme } from 'next-themes';

interface Chat {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  time: string;
  unread?: number;
  online?: boolean;
  typing?: boolean;
}

const mockChats: Chat[] = [
  {
    id: '1',
    name: 'Sarah Johnson',
    avatar: 'https://i.pravatar.cc/150?img=1',
    lastMessage: 'See you tomorrow! 👋',
    time: '10:30 AM',
    unread: 2,
    online: true,
  },
  {
    id: '2',
    name: 'Tech Team',
    avatar: 'https://i.pravatar.cc/150?img=2',
    lastMessage: 'Meeting at 3 PM',
    time: '9:15 AM',
    unread: 5,
  },
  {
    id: '3',
    name: 'Alex Martinez',
    avatar: 'https://i.pravatar.cc/150?img=3',
    lastMessage: 'Thanks for your help!',
    time: 'Yesterday',
    online: true,
  },
  {
    id: '4',
    name: 'Design Squad',
    avatar: 'https://i.pravatar.cc/150?img=4',
    lastMessage: 'New mockups are ready',
    time: 'Yesterday',
    unread: 1,
  },
  {
    id: '5',
    name: 'Emma Wilson',
    avatar: 'https://i.pravatar.cc/150?img=5',
    lastMessage: 'Perfect! 🎉',
    time: 'Monday',
    typing: true,
  },
  {
    id: '6',
    name: 'Marketing Team',
    avatar: 'https://i.pravatar.cc/150?img=6',
    lastMessage: 'Campaign results are in',
    time: 'Sunday',
  },
];

export function ChatsList() {
  const navigate = useNavigate();
  const { t, language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredChats = mockChats.filter(chat =>
    chat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'fr' : 'en');
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-primary px-4 py-4 text-primary-foreground"
      >
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl">{t('chats')}</h1>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleLanguage}
              className="text-primary-foreground hover:bg-primary-foreground/10"
            >
              <Globe className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="text-primary-foreground hover:bg-primary-foreground/10"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/profile')}
              className="text-primary-foreground hover:bg-primary-foreground/10"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src="https://i.pravatar.cc/150?img=12" />
                <AvatarFallback>ME</AvatarFallback>
              </Avatar>
            </Button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('searchChats')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-primary-foreground/10 border-none text-primary-foreground placeholder:text-primary-foreground/60"
          />
        </div>
      </motion.div>

      {/* Chats List */}
      <ScrollArea className="flex-1">
        <div className="divide-y divide-border">
          {filteredChats.map((chat, index) => (
            <motion.div
              key={chat.id}
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => navigate(`/chat/${chat.id}`)}
              className="flex items-center gap-3 p-4 hover:bg-muted/50 cursor-pointer transition-colors active:bg-muted"
            >
              <div className="relative">
                <Avatar className="h-14 w-14">
                  <AvatarImage src={chat.avatar} />
                  <AvatarFallback>{chat.name[0]}</AvatarFallback>
                </Avatar>
                {chat.online && (
                  <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-background" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between mb-1">
                  <h3 className="truncate pr-2">{chat.name}</h3>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {chat.time}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground truncate">
                  {chat.typing ? t('typing') : chat.lastMessage}
                </p>
              </div>

              {chat.unread && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="flex-shrink-0 bg-accent text-accent-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs"
                >
                  {chat.unread}
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      </ScrollArea>

      {/* Bottom Navigation */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="border-t border-border bg-card"
      >
        <div className="flex items-center justify-around p-2">
          <Button
            variant="ghost"
            className="flex-1 flex flex-col items-center gap-1 text-primary"
            onClick={() => navigate('/chats')}
          >
            <MessageCircle className="h-5 w-5" />
            <span className="text-xs">{t('chats')}</span>
          </Button>
          <Button
            variant="ghost"
            className="flex-1 flex flex-col items-center gap-1"
            onClick={() => navigate('/contacts')}
          >
            <Users className="h-5 w-5" />
            <span className="text-xs">{t('contacts')}</span>
          </Button>
          <Button
            variant="ghost"
            className="flex-1 flex flex-col items-center gap-1"
            onClick={() => navigate('/channels')}
          >
            <Hash className="h-5 w-5" />
            <span className="text-xs">{t('channels')}</span>
          </Button>
          <Button
            variant="ghost"
            className="flex-1 flex flex-col items-center gap-1"
            onClick={() => navigate('/settings')}
          >
            <Settings className="h-5 w-5" />
            <span className="text-xs">{t('settings')}</span>
          </Button>
        </div>
      </motion.div>

      {/* New Message FAB */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => navigate('/contacts')}
        className="fixed bottom-24 right-6 bg-accent text-accent-foreground rounded-full p-4 shadow-lg hover:shadow-xl transition-shadow"
      >
        <Edit3 className="h-6 w-6" />
      </motion.button>
    </div>
  );
}

// Missing imports
import { MessageCircle, Users, Hash, Settings } from 'lucide-react';
