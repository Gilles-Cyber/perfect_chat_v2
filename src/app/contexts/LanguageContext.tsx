import { createContext, useContext, useState, ReactNode } from 'react';

type Language = 'en' | 'fr';

interface Translations {
  en: Record<string, string>;
  fr: Record<string, string>;
}

const translations: Translations = {
  en: {
    // Splash & Onboarding
    welcome: 'Welcome',
    getStarted: 'Get Started',
    
    // Navigation
    chats: 'Chats',
    contacts: 'Contacts',
    channels: 'Channels',
    settings: 'Settings',
    profile: 'Profile',
    gallery: 'Media Gallery',
    myStatus: 'My Status',
    
    // Chats
    newMessage: 'New Message',
    searchChats: 'Search chats...',
    typeMessage: 'Type a message...',
    online: 'online',
    typing: 'typing...',
    globalSearch: 'Global Results',
    noResults: 'No Match Found',
    
    // Profile
    editProfile: 'Edit Profile',
    username: 'Username',
    bio: 'Bio',
    phone: 'Phone',
    email: 'Email',
    save: 'Save',
    
    // Contacts
    addContact: 'Add Contact',
    searchContacts: 'Search contacts...',
    
    // Channels
    myChannels: 'My Channels',
    createChannel: 'Create Channel',
    subscribers: 'subscribers',
    
    // Settings
    appearance: 'Appearance',
    theme: 'Theme',
    language: 'Language',
    notifications: 'Notifications',
    privacy: 'Privacy',
    security: 'Security',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    
    // Media
    photos: 'Photos',
    videos: 'Videos',
    files: 'Files',
    links: 'Links',
    
    // Common
    send: 'Send',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    search: 'Search',
    back: 'Back',

    // Messages & groups
    offline: 'offline',
    you: 'You',
    reply: 'Reply',
    copy: 'Copy',
    copied: 'Copied',
    replyingTo: 'Replying to',
    editingMessage: 'Editing message',
    edited: 'edited',
    messageDeleted: 'This message was deleted',
    deleteMessageConfirm: 'Delete this message for everyone?',
    media: 'Media',
    newGroup: 'New group',
    groupName: 'Group name',
    groupDescription: 'Group description',
    createGroup: 'Create group',
    selectMembers: 'Select members',
    addMembers: 'Add members',
    members: 'members',
    groupInfo: 'Group info',
    leaveGroup: 'Leave group',
    leaveGroupConfirm: 'Leave this group?',
    remove: 'Remove',
    admin: 'Admin',
    viewProfile: 'View profile',
    noContactsYet: 'No contacts yet. Search for your friends by name to start chatting.',
    allContactsInGroup: 'All your contacts are already in this group.',
    lastSeenToday: 'last seen at {time}',
    lastSeenDate: 'last seen {date} at {time}',

    // Calls
    callAudio: 'Voice call',
    callVideo: 'Video call',
    callCalling: 'Calling…',
    callRinging: 'Ringing…',
    callIncomingAudio: 'Incoming voice call',
    callIncomingVideo: 'Incoming video call',
    callConnecting: 'Connecting…',
    callEnded: 'Call ended',
    callDeclined: 'Call declined',
    callMissed: 'Missed call',
    callNoAnswer: 'No answer',
    callBusy: 'Already on another call',
    callConnectionLost: 'Connection lost',
    callConnectionFailed: 'Call failed: could not connect',
    callPermissionDenied: 'Allow access to the microphone (and camera) to make calls',
    callNoDevice: 'No microphone or camera found',
    callMediaError: 'Could not start the microphone or camera',
    callUnsupported: 'Calls are not supported in this browser',
    callAlreadyInCall: 'You are already in a call',
    callAccept: 'Accept',
    callDecline: 'Decline',
    callHangUp: 'Hang up',
    callMute: 'Mute',
    callUnmute: 'Unmute',
    callCameraOn: 'Turn camera on',
    callCameraOffAction: 'Turn camera off',
    callCameraOff: 'Camera off',
    callLogAudio: 'Voice call',
    callLogVideo: 'Video call',
    callLogMissedAudio: 'Missed voice call',
    callLogMissedVideo: 'Missed video call',
    callLogDeclinedAudio: 'Declined voice call',
    callLogDeclinedVideo: 'Declined video call',
    callDurationMinSec: '{m} min {s} s',
    callDurationSec: '{s} s',
  },
  fr: {
    // Splash & Onboarding
    welcome: 'Bienvenue',
    getStarted: 'Commencer',
    
    // Navigation
    chats: 'Discussions',
    contacts: 'Contacts',
    channels: 'Chaînes',
    settings: 'Paramètres',
    profile: 'Profil',
    gallery: 'Galerie Média',
    myStatus: 'Mon Statut',
    
    // Chats
    newMessage: 'Nouveau Message',
    searchChats: 'Rechercher des discussions...',
    typeMessage: 'Tapez un message...',
    online: 'en ligne',
    typing: 'écrit...',
    globalSearch: 'Résultats Globaux',
    noResults: 'Aucun Résultat',
    
    // Profile
    editProfile: 'Modifier le Profil',
    username: "Nom d'utilisateur",
    bio: 'Biographie',
    phone: 'Téléphone',
    email: 'E-mail',
    save: 'Enregistrer',
    
    // Contacts
    addContact: 'Ajouter un Contact',
    searchContacts: 'Rechercher des contacts...',
    
    // Channels
    myChannels: 'Mes Chaînes',
    createChannel: 'Créer une Chaîne',
    subscribers: 'abonnés',
    
    // Settings
    appearance: 'Apparence',
    theme: 'Thème',
    language: 'Langue',
    notifications: 'Notifications',
    privacy: 'Confidentialité',
    security: 'Sécurité',
    lightMode: 'Mode Clair',
    darkMode: 'Mode Sombre',
    
    // Media
    photos: 'Photos',
    videos: 'Vidéos',
    files: 'Fichiers',
    links: 'Liens',
    
    // Common
    send: 'Envoyer',
    cancel: 'Annuler',
    delete: 'Supprimer',
    edit: 'Modifier',
    search: 'Rechercher',
    back: 'Retour',

    // Messages & groups
    offline: 'hors ligne',
    you: 'Vous',
    reply: 'Répondre',
    copy: 'Copier',
    copied: 'Copié',
    replyingTo: 'Réponse à',
    editingMessage: 'Modification du message',
    edited: 'modifié',
    messageDeleted: 'Ce message a été supprimé',
    deleteMessageConfirm: 'Supprimer ce message pour tout le monde ?',
    media: 'Média',
    newGroup: 'Nouveau groupe',
    groupName: 'Nom du groupe',
    groupDescription: 'Description du groupe',
    createGroup: 'Créer le groupe',
    selectMembers: 'Choisir les membres',
    addMembers: 'Ajouter des membres',
    members: 'membres',
    groupInfo: 'Infos du groupe',
    leaveGroup: 'Quitter le groupe',
    leaveGroupConfirm: 'Quitter ce groupe ?',
    remove: 'Retirer',
    admin: 'Admin',
    viewProfile: 'Voir le profil',
    noContactsYet: "Pas encore de contacts. Recherche tes amis par leur nom pour commencer à discuter.",
    allContactsInGroup: 'Tous tes contacts sont déjà dans ce groupe.',
    lastSeenToday: 'vu à {time}',
    lastSeenDate: 'vu le {date} à {time}',

    // Appels
    callAudio: 'Appel vocal',
    callVideo: 'Appel vidéo',
    callCalling: 'Appel en cours…',
    callRinging: 'Ça sonne…',
    callIncomingAudio: 'Appel vocal entrant',
    callIncomingVideo: 'Appel vidéo entrant',
    callConnecting: 'Connexion…',
    callEnded: 'Appel terminé',
    callDeclined: 'Appel refusé',
    callMissed: 'Appel manqué',
    callNoAnswer: 'Pas de réponse',
    callBusy: 'Déjà en ligne',
    callConnectionLost: 'Connexion perdue',
    callConnectionFailed: "Échec de l'appel : connexion impossible",
    callPermissionDenied: "Autorise l'accès au micro (et à la caméra) pour passer des appels",
    callNoDevice: 'Aucun micro ou caméra trouvé',
    callMediaError: 'Impossible de démarrer le micro ou la caméra',
    callUnsupported: 'Les appels ne sont pas pris en charge par ce navigateur',
    callAlreadyInCall: 'Tu es déjà en appel',
    callAccept: 'Accepter',
    callDecline: 'Refuser',
    callHangUp: 'Raccrocher',
    callMute: 'Couper le micro',
    callUnmute: 'Activer le micro',
    callCameraOn: 'Activer la caméra',
    callCameraOffAction: 'Couper la caméra',
    callCameraOff: 'Caméra coupée',
    callLogAudio: 'Appel vocal',
    callLogVideo: 'Appel vidéo',
    callLogMissedAudio: 'Appel vocal manqué',
    callLogMissedVideo: 'Appel vidéo manqué',
    callLogDeclinedAudio: 'Appel vocal refusé',
    callLogDeclinedVideo: 'Appel vidéo refusé',
    callDurationMinSec: '{m} min {s} s',
    callDurationSec: '{s} s',
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  // "online" / "last seen at 14:02" / "offline"
  presence: (online: boolean, lastSeenIso?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('language');
      if (saved === 'en' || saved === 'fr') return saved;
    } catch (_e) {}
    return navigator.language?.startsWith('fr') ? 'fr' : 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try { localStorage.setItem('language', lang); } catch (_e) {}
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  const presence = (online: boolean, lastSeenIso?: string) => {
    if (online) return t('online');
    if (!lastSeenIso) return t('offline');
    const d = new Date(lastSeenIso);
    const locale = language === 'fr' ? 'fr-FR' : 'en-US';
    const time = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === new Date().toDateString()) return t('lastSeenToday').replace('{time}', time);
    const date = d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    return t('lastSeenDate').replace('{date}', date).replace('{time}', time);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, presence }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}