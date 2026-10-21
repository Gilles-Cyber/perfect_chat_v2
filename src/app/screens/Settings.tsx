import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  Lock,
  Shield,
  Moon,
  Sun,
  Globe,
  ChevronRight,
  Palette,
  Volume2,
  Database,
  HelpCircle,
  Info,
  LogOut,
  User,
  CircleDashed,
  MessageCircle,
  Users,
  Settings as SettingsIcon,
  Hash,
  Download
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useChat } from '../contexts/ChatContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Switch } from '../components/ui/switch';
import { ScrollArea } from '../components/ui/scroll-area';
import { Separator } from '../components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { useTheme } from 'next-themes';
import { useState, useEffect } from 'react';

export function Settings() {
  const navigate = useNavigate();
  const { t, language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { activeUser } = useChat();
  const { signOut } = useAuth();
  
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    }
  };

  const settingsSections = [
    {
      title: t('appearance'),
      items: [
        {
          icon: theme === 'dark' ? Moon : Sun,
          label: t('theme'),
          subtitle: theme === 'dark' ? t('darkMode') : t('lightMode'),
          action: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
          hasToggle: true,
          toggleValue: theme === 'dark',
        },
        {
          icon: Globe,
          label: t('language'),
          subtitle: language === 'en' ? 'English' : 'Français',
          action: () => setLanguage(language === 'en' ? 'fr' : 'en'),
          hasChevron: true,
        },
        {
          icon: Palette,
          label: 'Accent Color',
          subtitle: 'Sky Blue',
          hasChevron: true,
        },
      ],
    },
    {
      title: t('notifications'),
      items: [
        {
          icon: Bell,
          label: 'Message Notifications',
          hasToggle: true,
          toggleValue: true,
        },
        {
          icon: Volume2,
          label: 'Sound',
          hasToggle: true,
          toggleValue: true,
        },
      ],
    },
    {
      title: t('privacy'),
      items: [
        {
          icon: Lock,
          label: 'Privacy Settings',
          hasChevron: true,
        },
        {
          icon: Shield,
          label: t('security'),
          hasChevron: true,
        },
        {
          icon: Database,
          label: 'Data & Storage',
          hasChevron: true,
        },
      ],
    },
    {
      title: 'Support',
      items: [
        {
          icon: Download,
          label: 'Install App',
          subtitle: deferredPrompt ? 'Install ChatFlow to your device' : 'App already installed or not supported',
          action: deferredPrompt ? handleInstallClick : undefined,
          hasChevron: !!deferredPrompt,
        },
        {
          icon: HelpCircle,
          label: 'Help Center',
          hasChevron: true,
        },
        {
          icon: Info,
          label: 'About',
          hasChevron: true,
        },
      ],
    },
  ];

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-br from-primary to-secondary px-4 py-6 text-primary-foreground shadow-lg"
      >
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/home')}
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold">{t('settings')}</h1>
        </div>
      </motion.div>

      {/* Settings Content */}
      <ScrollArea className="flex-1">
        <div className="max-w-2xl mx-auto px-4 py-8">
          
          {/* User Profile Summary */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            onClick={() => navigate('/profile')}
            className="flex items-center gap-4 p-4 bg-card border border-border rounded-2xl mb-8 cursor-pointer hover:bg-muted/50 transition-all group"
          >
            <Avatar className="h-16 w-16 shadow-md ring-2 ring-primary/10">
              <AvatarImage src={activeUser.avatar} />
              <AvatarFallback>{activeUser.name[0]}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold">{activeUser.name}</h2>
              <p className="text-sm text-muted-foreground truncate">{activeUser.phone}</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
          </motion.div>

          {settingsSections.map((section, sectionIndex) => (
            <motion.div
              key={section.title}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: sectionIndex * 0.1 }}
              className="mb-8"
            >
              <h2 className="text-xs font-bold text-primary tracking-widest uppercase mb-3 px-2">
                {section.title}
              </h2>

              <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
                {section.items.map((item: any, itemIndex) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label}>
                      <motion.div
                        whileTap={{ scale: 0.98 }}
                        onClick={item.action}
                        className="flex items-center gap-4 p-4 hover:bg-muted/50 cursor-pointer transition-colors"
                      >
                        <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground">{item.label}</p>
                          {item.subtitle && (
                            <p className="text-[13px] text-muted-foreground leading-tight">
                              {item.subtitle}
                            </p>
                          )}
                        </div>

                        {item.hasToggle && (
                          <Switch 
                            checked={item.toggleValue} 
                            onCheckedChange={() => item.action?.()}
                            className="data-[state=checked]:bg-primary"
                          />
                        )}

                        {item.hasChevron && (
                          <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        )}
                      </motion.div>

                      {itemIndex < section.items.length - 1 && (
                        <Separator className="mx-4 w-auto bg-border/50" />
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ))}

          {/* Logout Button */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <Button
              variant="outline"
              onClick={signOut}
              className="w-full h-14 rounded-2xl flex items-center justify-center gap-2 text-destructive border-destructive/20 hover:bg-destructive hover:text-white transition-all font-semibold"
            >
              <LogOut className="h-5 w-5" />
              Logout
            </Button>
          </motion.div>

          {/* Version */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-8 text-center"
          >
             <p className="text-sm font-medium text-muted-foreground/50">ChatFlow Premium</p>
             <p className="text-[10px] text-muted-foreground/30 mt-1 uppercase tracking-tighter">v1.2.4 • Build 2026</p>
          </motion.div>
        </div>
      </ScrollArea>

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
      </motion.div>
    </div>
  );
}