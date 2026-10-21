import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { ArrowLeft, Search, MessageCircle, Users, UsersRound, Settings as SettingsIcon, CircleDashed, Hash } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useChat } from '../contexts/ChatContext';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ScrollArea } from '../components/ui/scroll-area';
import { CreateGroupSheet } from '../components/GroupSheets';

export function Contacts() {
  const navigate = useNavigate();
  const { t, presence } = useLanguage();
  const { contacts: myContacts, fetchContacts, searchUsers, startConversation } = useChat();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);

  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  const contacts = myContacts.map(c => ({
    ...c,
    status: presence(c.online, c.lastSeen),
  }));

  const filteredContacts = contacts.filter((contact) =>
    contact.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

  // Group contacts alphabetically
  const groupedContacts = filteredContacts.reduce((acc, contact) => {
    const firstLetter = contact.name[0].toUpperCase();
    if (!acc[firstLetter]) {
      acc[firstLetter] = [];
    }
    acc[firstLetter].push(contact);
    return acc;
  }, {} as Record<string, typeof contacts>);

  return (
    <div className="h-screen flex flex-col bg-background">

      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-br from-primary to-secondary px-4 py-4 text-primary-foreground shadow-md"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/home')}
              className="text-primary-foreground hover:bg-primary-foreground/10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">{t('contacts')}</h1>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowCreateGroup(true)}
            title={t('newGroup')}
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <UsersRound className="h-5 w-5" />
          </Button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('searchContacts') + '...'}
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10 bg-primary-foreground/10 border-none text-primary-foreground placeholder:text-primary-foreground/60 focus:bg-white/20 transition-colors"
          />
        </div>
      </motion.div>

      {/* Search Results (Global) */}
      {searchResults.length > 0 && (
        <div className="bg-accent/5 p-4 border-b border-border">
          <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Global Search</h2>
          <div className="space-y-3">
            {searchResults.map((user) => (
              <div key={user.id} className="flex items-center justify-between bg-card p-3 rounded-xl shadow-sm border border-border/50">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={user.avatar_url} />
                    <AvatarFallback>{user.full_name[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-sm">{user.full_name}</p>
                    <p className="text-xs text-muted-foreground">{user.is_online ? 'Online' : 'Offline'}</p>
                  </div>
                </div>
                <Button size="sm" onClick={() => handleStartChat(user.id)}>Message</Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Contacts List */}
      <ScrollArea className="flex-1">
        <button
          onClick={() => setShowCreateGroup(true)}
          className="w-full flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors border-b border-border/50 text-left"
        >
          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground flex items-center justify-center">
            <UsersRound className="h-6 w-6" />
          </div>
          <span className="font-semibold">{t('newGroup')}</span>
        </button>
        {contacts.length === 0 && searchResults.length === 0 && (
          <p className="text-sm text-muted-foreground text-center p-8">{t('noContactsYet')}</p>
        )}
        {Object.entries(groupedContacts)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([letter, contacts]) => (
            <div key={letter}>
              <div className="sticky top-0 bg-muted/90 backdrop-blur-md px-4 py-1.5 z-10">
                <span className="text-xs font-bold text-primary tracking-widest uppercase">{letter}</span>
              </div>
              {contacts.map((contact, index) => (
                <motion.div
                  key={contact.id}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: index * 0.03 }}
                  className="flex items-center gap-3 p-4 hover:bg-muted/50 cursor-pointer transition-all border-b border-border/50 group active:bg-muted"
                >
                  <div 
                    className="relative cursor-pointer hover:scale-110 transition-transform"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/profile/${contact.id}`);
                    }}
                  >
                    <Avatar className="h-12 w-12 shadow-sm ring-2 ring-transparent group-hover:ring-primary/20 transition-all">
                      <AvatarImage src={contact.avatar} />
                      <AvatarFallback>{contact.name[0]}</AvatarFallback>
                    </Avatar>
                    {contact.online && (
                      <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-background shadow-sm" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="truncate font-semibold">{contact.name}</h3>
                    <p className={`text-sm truncate ${contact.online ? 'text-primary' : 'text-muted-foreground'}`}>
                      {contact.status}
                    </p>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleStartChat(contact.id)}
                    className="flex-shrink-0 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                  >
                    <MessageCircle className="h-5 w-5" />
                  </Button>
                </motion.div>
              ))}
            </div>
          ))}
      </ScrollArea>

      <CreateGroupSheet open={showCreateGroup} onClose={() => setShowCreateGroup(false)} />

      {/* Bottom Navigation */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="border-t border-border bg-card/95 backdrop-blur-sm shadow-2xl z-50"
      >
        <div className="flex items-center justify-around p-2">
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/home')}>
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><MessageCircle className="h-5 w-5" /></motion.div>
            <span className="text-[10px] sm:text-xs font-medium">{t('chats')}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/statuses')}>
             <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><CircleDashed className="h-5 w-5" /></motion.div>
             <span className="text-[10px] sm:text-xs font-medium">{t('myStatus') || 'Status'}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/channels')}>
             <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><Hash className="h-5 w-5" /></motion.div>
             <span className="text-[10px] sm:text-xs font-medium">{t('channels')}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1 text-primary relative" onClick={() => navigate('/contacts')}>
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><Users className="h-5 w-5" /></motion.div>
            <span className="text-[10px] sm:text-xs font-medium">{t('contacts')}</span>
            <motion.div layoutId="activeTab" className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-t-full" />
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/settings')}>
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><SettingsIcon className="h-5 w-5" /></motion.div>
            <span className="text-[10px] sm:text-xs font-medium">{t('settings')}</span>
          </Button>
        </div>
      </motion.div>
    </div>
  );
}