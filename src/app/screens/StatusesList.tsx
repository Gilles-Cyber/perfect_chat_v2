import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { ArrowLeft, Plus, Camera, Edit3 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useChat } from '../contexts/ChatContext';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { ScrollArea } from '../components/ui/scroll-area';
import { MessageCircle, Users, Settings as SettingsIcon, Hash, CircleDashed } from 'lucide-react';

export function StatusesList() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { statuses, myStatuses, activeUser } = useChat();

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-br from-primary to-secondary px-4 py-6 text-primary-foreground shadow-lg"
      >
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-white/20 rounded-full" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <h1 className="text-2xl font-black tracking-tight">{t('myStatus') || 'Statuses'}</h1>
        </div>
      </motion.div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* My Status Section */}
          <section>
            <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">My Status</h2>
            <motion.div 
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/status/me')}
              className="flex items-center gap-4 p-3 bg-card rounded-2xl shadow-sm border border-border/50 cursor-pointer"
            >
              <div className="relative">
                <div className={`p-0.5 rounded-full ${myStatuses?.statuses?.length ? 'bg-gradient-to-tr from-primary to-secondary' : 'border-2 border-dashed border-muted-foreground/30'}`}>
                  <Avatar className="h-14 w-14 border-2 border-background">
                    <AvatarImage src={activeUser.avatar} />
                    <AvatarFallback>{activeUser.name[0]}</AvatarFallback>
                  </Avatar>
                </div>
                <div className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1 border-2 border-background">
                  <Plus className="h-4 w-4" />
                </div>
              </div>
              <div className="flex-1">
                <p className="font-bold">My Status</p>
                <p className="text-sm text-muted-foreground">
                  {myStatuses?.statuses?.length ? `Updated ${myStatuses.statuses[myStatuses.statuses.length-1].timestamp}` : 'Tap to add status update'}
                </p>
              </div>
            </motion.div>
          </section>

          {/* Recent Updates */}
          {statuses.length > 0 && (
            <section>
              <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Recent Updates</h2>
              <div className="space-y-2">
                {statuses.map((s, idx) => (
                  <motion.div
                    key={s.userId}
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate(`/status/${s.userId}`)}
                    className="flex items-center gap-4 p-3 hover:bg-muted/50 transition-colors cursor-pointer rounded-2xl border border-transparent hover:border-border/50"
                  >
                    <div className="p-0.5 bg-gradient-to-tr from-primary to-secondary rounded-full">
                      <Avatar className="h-14 w-14 border-2 border-background">
                        <AvatarImage src={s.userAvatar} />
                        <AvatarFallback>{s.userName[0]}</AvatarFallback>
                      </Avatar>
                    </div>
                    <div className="flex-1">
                      <p className="font-bold">{s.userName}</p>
                      <p className="text-sm text-muted-foreground">
                        {s.statuses[s.statuses.length-1].timestamp}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>
          )}

          {!statuses.length && (
            <div className="flex flex-col items-center justify-center py-20 text-center opacity-40">
               <CircleDashed className="h-16 w-16 mb-4 stroke-1" />
               <p className="text-sm">No friend updates yet.</p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* FABs for Status */}
      <div className="fixed bottom-24 right-6 flex flex-col gap-3">
         <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="bg-card text-foreground rounded-full p-3 shadow-xl border border-border"
        >
          <Edit3 className="h-6 w-6" />
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="bg-primary text-primary-foreground rounded-full p-4 shadow-2xl"
        >
          <Camera className="h-7 w-7" />
        </motion.button>
      </div>

      {/* Bottom Navigation */}
      <div className="border-t border-border bg-card/95 backdrop-blur-sm">
        <div className="flex items-center justify-around p-2">
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1" onClick={() => navigate('/home')}>
            <MessageCircle className="h-5 w-5" />
            <span className="text-[10px] sm:text-xs font-medium">{t('chats')}</span>
          </Button>
          <Button variant="ghost" className="flex-1 flex flex-col items-center gap-1 text-primary relative" onClick={() => navigate('/statuses')}>
             <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}><CircleDashed className="h-5 w-5" /></motion.div>
             <span className="text-[10px] sm:text-xs font-medium">{t('myStatus') || 'Status'}</span>
             <motion.div layoutId="activeTab" className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-t-full" />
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
      </div>
    </div>
  );
}
