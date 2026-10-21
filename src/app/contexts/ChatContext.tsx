import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, ReactNode } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from './AuthContext';
import { uploadFile } from '../../lib/storage';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MediaAttachment {
  id: string;
  type: 'image' | 'video' | 'audio';
  url: string;
  name: string;
  file?: File;
}

export interface Reaction {
  emoji: string;
  userIds: string[];
}

export interface Message {
  id: string;
  text: string;
  time: string;
  sent: boolean;
  status: 'sent' | 'delivered' | 'read';
  media?: MediaAttachment;
  replyTo?: Message;
  createdAt?: string;
  senderId?: string;
  edited?: boolean;
  deleted?: boolean;
  reactions?: Reaction[];
  system?: boolean; // "X created the group", "Y joined"…
}

export interface Participant {
  id: string;
  name: string;
  avatar: string;
  online: boolean;
  lastSeen?: string; // ISO timestamp
  role?: 'member' | 'admin' | 'owner';
}

export interface Conversation {
  id: string;
  name: string;
  avatar: string;
  messages: Message[];
  online: boolean;
  typing?: boolean;
  lastSeen?: string;
  type?: 'direct' | 'group';
  description?: string;
  otherUserId?: string; // direct chats only
  participants?: Participant[];
  createdBy?: string;
}

export interface StatusItem {
  id: string;
  image?: string;
  video?: string;
  text?: string;
  bgColor?: string;
  timestamp: string;
  seen: boolean;
}

export interface UserStatus {
  userId: string;
  userName: string;
  userAvatar: string;
  statuses: StatusItem[];
}

export interface ChannelPost {
  id: string;
  content: string;
  image?: string;
  video?: string;
  views: number;
  date: string;
}

export interface Channel {
  id: string;
  name: string;
  avatar: string;
  description: string;
  subscribers: number;
  lastPost: string;
  verified?: boolean;
  isAdmin?: boolean;
  subscribed?: boolean;
  posts: ChannelPost[];
}

export interface ActiveUser {
  id: string;
  name: string;
  avatar: string;
  status: string;
  phone: string;
}

// ─── Initial Data ─────────────────────────────────────────────────────────────

const initialUser: ActiveUser = {
  id: 'me',
  name: 'You',
  avatar: 'https://i.pravatar.cc/150?img=12',
  status: 'Hey there! I am using this app.',
  phone: '+1 555 000 0000',
};

const initialConversations: Conversation[] = [
  {
    id: '1',
    name: 'Sarah Johnson',
    avatar: 'https://i.pravatar.cc/150?img=1',
    online: true,
    messages: [
      { id: '1', text: 'Hey! How are you?', time: '10:00 AM', sent: false, status: 'read' },
      { id: '2', text: "I'm good! Working on the new project", time: '10:02 AM', sent: true, status: 'read' },
      { id: '3', text: 'That sounds exciting! Need any help?', time: '10:05 AM', sent: false, status: 'read' },
      { id: '4', text: 'Actually yes! Could you review the designs?', time: '10:07 AM', sent: true, status: 'read' },
      { id: '5', text: 'Of course! Send them over', time: '10:10 AM', sent: false, status: 'read' },
      { id: '6', text: 'Thanks! I really appreciate it 🙏', time: '10:15 AM', sent: true, status: 'delivered' },
      { id: '7', text: 'See you tomorrow! 👋', time: '10:30 AM', sent: false, status: 'read' },
    ],
  },
  {
    id: '2',
    name: 'Tech Team',
    avatar: 'https://i.pravatar.cc/150?img=2',
    online: false,
    messages: [
      { id: '1', text: 'Team, meeting at 3 PM today!', time: '9:00 AM', sent: false, status: 'read' },
      { id: '2', text: "Got it! I'll be there", time: '9:10 AM', sent: true, status: 'read' },
      { id: '3', text: 'Meeting at 3 PM', time: '9:15 AM', sent: false, status: 'read' },
    ],
  },
  {
    id: '3',
    name: 'Alex Martinez',
    avatar: 'https://i.pravatar.cc/150?img=3',
    online: true,
    messages: [
      { id: '1', text: 'Hey man, thanks for your help yesterday!', time: 'Yesterday', sent: false, status: 'read' },
      { id: '2', text: 'No problem at all! Anytime 😊', time: 'Yesterday', sent: true, status: 'read' },
      { id: '3', text: 'Thanks for your help!', time: 'Yesterday', sent: false, status: 'read' },
    ],
  },
  {
    id: '4',
    name: 'Design Squad',
    avatar: 'https://i.pravatar.cc/150?img=4',
    online: false,
    messages: [
      { id: '1', text: 'New mockups are ready! Check the drive 🎨', time: 'Yesterday', sent: false, status: 'read' },
    ],
  },
  {
    id: '5',
    name: 'Emma Wilson',
    avatar: 'https://i.pravatar.cc/150?img=5',
    online: true,
    typing: true,
    messages: [
      { id: '1', text: 'The results look perfect! 🎉', time: 'Monday', sent: false, status: 'read' },
    ],
  },
  {
    id: '6',
    name: 'Marketing Team',
    avatar: 'https://i.pravatar.cc/150?img=6',
    online: false,
    messages: [
      { id: '1', text: 'Campaign results are in! Check your email', time: 'Sunday', sent: false, status: 'read' },
    ],
  },
];

const initialStatuses: UserStatus[] = [
  {
    userId: '1',
    userName: 'Sarah Johnson',
    userAvatar: 'https://i.pravatar.cc/150?img=1',
    statuses: [
      { id: '1', image: 'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=800', timestamp: '2 hours ago', seen: false },
      { id: '2', image: 'https://images.unsplash.com/photo-1682687220063-4742bd7fd538?w=800', timestamp: '1 hour ago', seen: false },
    ],
  },
  {
    userId: '3',
    userName: 'Alex Martinez',
    userAvatar: 'https://i.pravatar.cc/150?img=3',
    statuses: [
      { id: '3', image: 'https://images.unsplash.com/photo-1682687221080-5cb261c645cb?w=800', timestamp: '5 hours ago', seen: false },
    ],
  },
  {
    userId: '7',
    userName: 'Sophie Martin',
    userAvatar: 'https://i.pravatar.cc/150?img=13',
    statuses: [
      { id: '4', image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800', timestamp: '3 hours ago', seen: false },
    ],
  },
];

const initialChannels: Channel[] = [
  {
    id: '1',
    name: 'Tech News',
    avatar: 'https://i.pravatar.cc/150?img=20',
    description: 'Latest updates in technology and innovation.',
    subscribers: 125000,
    lastPost: 'New AI breakthrough announced',
    verified: true,
    subscribed: true,
    posts: [
      { id: '1', content: 'New AI breakthrough announced! Researchers have developed a more efficient neural network.', image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800', views: 45000, date: '2 hours ago' },
      { id: '2', content: 'Apple announces new updates to their developer tools. Xcode brings enhanced AI-powered code completion.', views: 32000, date: '5 hours ago' },
    ],
  },
  {
    id: '2',
    name: 'Design Inspiration',
    avatar: 'https://i.pravatar.cc/150?img=21',
    description: 'Daily design tips and trends.',
    subscribers: 89000,
    lastPost: 'UI/UX trends for 2026',
    verified: true,
    subscribed: true,
    posts: [
      { id: '1', content: "UI/UX trends for 2026: Glassmorphism is back, and it's better than ever. Here's what to expect.", views: 21000, date: '3 hours ago' },
    ],
  },
  {
    id: '3',
    name: 'Startup Stories',
    avatar: 'https://i.pravatar.cc/150?img=22',
    description: 'Entrepreneurship and innovation.',
    subscribers: 56000,
    lastPost: 'How to scale your startup',
    subscribed: false,
    posts: [
      { id: '1', content: 'How to scale your startup from 0 to 1M users without losing your mind or your team.', views: 15000, date: 'Yesterday' },
    ],
  },
  {
    id: '4',
    name: 'Developer Community',
    avatar: 'https://i.pravatar.cc/150?img=24',
    description: 'For developers, by developers.',
    subscribers: 98000,
    lastPost: 'React 19 features overview',
    verified: true,
    subscribed: false,
    posts: [
      { id: '1', content: 'React 19 features overview: Everything you need to know about the new compiler and server actions.', views: 38000, date: 'Yesterday' },
    ],
  },
];

// ─── Context ──────────────────────────────────────────────────────────────────

interface ChatContextType {
  activeUser: ActiveUser;
  setActiveUser: React.Dispatch<React.SetStateAction<ActiveUser>>;
  conversations: Conversation[];
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  statuses: UserStatus[];
  myStatuses: UserStatus | null;
  channels: Channel[];
  unreadCount: (chatId: string) => number;
  totalUnread: number;
  sendMessage: (chatId: string, text: string, media?: MediaAttachment, replyTo?: Message) => void;
  markAsRead: (chatId: string) => void;
  postStatus: (fileOrUrl?: string | File, text?: string, bgColor?: string) => void;
  markStatusSeen: (userId: string, statusId: string) => void;
  createChannel: (name: string, description: string) => void;
  subscribeChannel: (channelId: string) => void;
  postToChannel: (channelId: string, content: string, fileOrUrl?: string | File) => void;
  updateProfile: (data: { name?: string; status?: string; phone?: string; avatar?: string | File }) => void;
  searchUsers: (query: string) => Promise<any[]>;
  startConversation: (targetUserId: string) => Promise<string | null>;
  sendTypingStatus: (conversationId: string) => void;
  typingUsers: Record<string, string[]>; // { conversationId: [userNames] }
  fetchConversations: () => Promise<void>;
  fetchStatuses: () => Promise<void>;
  // Message actions
  toggleReaction: (chatId: string, messageId: string, emoji: string) => void;
  editMessage: (chatId: string, messageId: string, text: string) => void;
  deleteMessage: (chatId: string, messageId: string) => void;
  // Contacts & groups
  contacts: Participant[];
  fetchContacts: () => Promise<void>;
  createGroup: (title: string, memberIds: string[]) => Promise<string | null>;
  updateGroup: (chatId: string, data: { title?: string; description?: string }) => Promise<void>;
  addGroupMembers: (chatId: string, memberIds: string[]) => Promise<void>;
  removeGroupMember: (chatId: string, userId: string) => Promise<void>;
  leaveGroup: (chatId: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextType | null>(null);

const NOTIFICATION_SOUND_URL = 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3';

// ─── Provider ─────────────────────────────────────────────────────────────

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
  } catch (_e) {}
  return fallback;
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });


const defaultAvatar = (seed: string) => `https://i.pravatar.cc/150?u=${seed}`;

const groupAvatar = (seed: string) =>
  `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(seed)}`;

function groupReactions(rows: { user_id: string; reaction: string }[] = []): Reaction[] {
  const byEmoji = new Map<string, string[]>();
  rows.forEach(r => byEmoji.set(r.reaction, [...(byEmoji.get(r.reaction) || []), r.user_id]));
  return Array.from(byEmoji, ([emoji, userIds]) => ({ emoji, userIds }));
}

function applyReaction(reactions: Reaction[] = [], emoji: string, userId: string, add: boolean): Reaction[] {
  const existing = reactions.find(r => r.emoji === emoji);
  if (add) {
    if (existing?.userIds.includes(userId)) return reactions;
    return existing
      ? reactions.map(r => (r.emoji === emoji ? { ...r, userIds: [...r.userIds, userId] } : r))
      : [...reactions, { emoji, userIds: [userId] }];
  }
  return reactions
    .map(r => (r.emoji === emoji ? { ...r, userIds: r.userIds.filter(id => id !== userId) } : r))
    .filter(r => r.userIds.length > 0);
}

// Maps a `messages` row to the UI shape. `siblings` lets replies show the original text.
function mapDbMessage(m: any, myId: string, siblings: any[] = []): Message {
  const original = m.reply_to_message_id ? siblings.find(o => o.id === m.reply_to_message_id) : undefined;
  return {
    id: m.id,
    text: m.deleted_at ? '' : m.content || '',
    time: formatTime(m.created_at),
    createdAt: m.created_at,
    sent: m.sender_id === myId,
    senderId: m.sender_id,
    status: (m.status || 'sent') as Message['status'],
    edited: !!m.is_edited,
    deleted: !!m.deleted_at,
    reactions: groupReactions(m.message_reactions),
    system: m.message_type === 'system',
    media: m.media_url && !m.deleted_at ? ({
      id: m.id,
      type: (m.message_type === 'video' || m.message_type === 'audio') ? m.message_type : 'image',
      url: m.media_url,
      name: m.file_name || 'media'
    } as MediaAttachment) : undefined,
    replyTo: m.reply_to_message_id ? {
      id: m.reply_to_message_id,
      text: original?.deleted_at ? '' : original?.content || '',
      time: '',
      sent: original?.sender_id === myId,
      senderId: original?.sender_id,
      status: 'delivered',
    } : undefined,
  };
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [activeUser, setActiveUser] = useState<ActiveUser>(() =>
    loadFromStorage('chat_user', initialUser)
  );
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadFromStorage('chat_conversations', initialConversations)
  );
  const [statuses, setStatuses] = useState<UserStatus[]>(() =>
    loadFromStorage('chat_statuses', initialStatuses)
  );
  const [myStatuses, setMyStatuses] = useState<UserStatus | null>(() =>
    loadFromStorage('chat_my_statuses', null)
  );
  const [channels, setChannels] = useState<Channel[]>(() =>
    loadFromStorage('chat_channels', initialChannels)
  );
  const [typingUsers, setTypingUsers] = useState<Record<string, string[]>>({});
  // Latest conversations for realtime callbacks, which are registered only once
  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Persist state
  useEffect(() => { localStorage.setItem('chat_user', JSON.stringify(activeUser)); }, [activeUser]);
  useEffect(() => { localStorage.setItem('chat_conversations', JSON.stringify(conversations)); }, [conversations]);
  useEffect(() => { localStorage.setItem('chat_statuses', JSON.stringify(statuses)); }, [statuses]);
  useEffect(() => { localStorage.setItem('chat_my_statuses', JSON.stringify(myStatuses)); }, [myStatuses]);
  useEffect(() => { localStorage.setItem('chat_channels', JSON.stringify(channels)); }, [channels]);

  // Notifications and Sound
  const playNotificationSound = useCallback(() => {
    const audio = new Audio(NOTIFICATION_SOUND_URL);
    audio.play().catch(err => console.log('Audio play failed:', err));
  }, []);

  const establishFriendship = useCallback(async (targetUserId: string) => {
    if (!user) return;
    // Reciprocal contact logic
    await supabase.from('contacts').upsert([
      { user_id: user.id, contact_id: targetUserId },
      { user_id: targetUserId, contact_id: user.id }
    ], { onConflict: 'user_id, contact_id' });
  }, [user]);

  const [contacts, setContacts] = useState<Participant[]>([]);

  // Data fetchers
  const fetchConversations = useCallback(async () => {
    if (!user) return;
    const { data: participantData, error: participantError } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', user.id);

    if (participantError || !participantData) {
      // Offline or misconfigured: keep showing the cached conversations
      console.error('Error fetching conversations:', participantError);
      return;
    }
    if (participantData.length === 0) {
      // New account: drop the demo conversations cached in localStorage
      setConversations([]);
      return;
    }

    const convIds = participantData.map(p => p.conversation_id);

    const { data: convData, error } = await supabase
      .from('conversations')
      .select(`
        id, type, title, description, avatar_url, created_by, last_message_at,
        conversation_participants(user_id, role, profiles(id, full_name, avatar_url, is_online, last_seen)),
        messages(*, message_reactions(user_id, reaction))
      `)
      .in('id', convIds);

    if (error || !convData) {
      console.error('Error fetching conversations:', error);
      return;
    }

    const mappedConvos: Conversation[] = convData.map((dbConv: any) => {
      const participants: Participant[] = (dbConv.conversation_participants || [])
        .filter((p: any) => p.profiles)
        .map((p: any) => ({
          id: p.user_id,
          name: p.profiles.full_name || 'Unknown User',
          avatar: p.profiles.avatar_url || defaultAvatar(p.user_id),
          online: !!p.profiles.is_online,
          lastSeen: p.profiles.last_seen || undefined,
          role: p.role,
        }));
      const other = participants.find(p => p.id !== user.id);
      const isGroup = dbConv.type === 'group';
      const rawMessages = [...(dbConv.messages || [])]
        .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

      return {
        id: dbConv.id,
        type: dbConv.type,
        name: isGroup ? (dbConv.title || 'Group') : (other?.name || 'Unknown User'),
        avatar: isGroup ? (dbConv.avatar_url || groupAvatar(dbConv.id)) : (other?.avatar || defaultAvatar(dbConv.id)),
        description: dbConv.description || undefined,
        online: isGroup ? participants.some(p => p.id !== user.id && p.online) : !!other?.online,
        lastSeen: isGroup ? undefined : other?.lastSeen,
        otherUserId: isGroup ? undefined : other?.id,
        participants,
        createdBy: dbConv.created_by,
        messages: rawMessages.map((m: any) => mapDbMessage(m, user.id, rawMessages)),
      };
    });

    // Most recent conversation first
    const lastActivity = (c: Conversation) => c.messages[c.messages.length - 1]?.createdAt || '';
    mappedConvos.sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)));
    setConversations(mappedConvos);

    // Everything that reached us while we were away is now delivered
    await supabase
      .from('messages')
      .update({ status: 'delivered' })
      .in('conversation_id', convIds)
      .neq('sender_id', user.id)
      .eq('status', 'sent');
  }, [user]);

  const fetchContacts = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('contacts')
      .select('contact_id, is_blocked, profiles!contacts_contact_id_fkey(id, full_name, avatar_url, is_online, last_seen)')
      .eq('user_id', user.id);
    if (!data) return;
    setContacts(
      data
        .filter((c: any) => c.profiles && !c.is_blocked)
        .map((c: any) => ({
          id: c.profiles.id,
          name: c.profiles.full_name || 'Unknown User',
          avatar: c.profiles.avatar_url || defaultAvatar(c.profiles.id),
          online: !!c.profiles.is_online,
          lastSeen: c.profiles.last_seen || undefined,
        }))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
  }, [user]);

  const fetchStatuses = useCallback(async () => {
    if (!user) return;
    
    // 1. Get friends (contacts)
    const { data: contacts } = await supabase
      .from('contacts')
      .select('contact_id')
      .eq('user_id', user.id);
    
    const friendIds = contacts?.map(c => c.contact_id) || [];
    
    // 2. Fetch statuses for me AND my friends
    // We add user.id defensively to ensure we fetch our own statuses from DB
    // However, the contacts table might also be bi-directional.
    const userIdsToFetch = Array.from(new Set([user.id, ...friendIds]));

    const { data } = await supabase
      .from('statuses')
      .select('*, profiles(full_name, avatar_url, id)')
      .in('user_id', userIdsToFetch)
      .order('created_at', { ascending: true });
      
    if (data && data.length > 0) {
      const grouped: Record<string, UserStatus> = {};
      const myActiveStatuses: StatusItem[] = [];
      
      data.forEach(s => {
        const profile = s.profiles;
        if (!profile) return;
        
        const statusItem: StatusItem = {
          id: s.id,
          image: s.media_url,
          text: s.content,
          bgColor: s.bg_color,
          timestamp: new Date(s.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          seen: false // ideally we cross-check status_views here
        };

        if (s.user_id === user.id) {
          myActiveStatuses.push(statusItem);
        } else {
          if (!grouped[s.user_id]) {
            grouped[s.user_id] = {
              userId: profile.id,
              userName: profile.full_name || 'Unknown',
              userAvatar: profile.avatar_url || `https://i.pravatar.cc/150?u=${profile.id}`,
              statuses: []
            };
          }
          grouped[s.user_id].statuses.push(statusItem);
        }
      });
      
      setStatuses(Object.values(grouped));
      if (myActiveStatuses.length > 0) {
        setMyStatuses({
          userId: 'me',
          userName: activeUser.name,
          userAvatar: activeUser.avatar,
          statuses: myActiveStatuses
        });
      } else {
        setMyStatuses(null);
      }
    } else {
      setStatuses([]);
      setMyStatuses(null);
    }
  }, [user, activeUser.name, activeUser.avatar]);

  useEffect(() => {
    if (!user) return;
    
    const fetchProfile = async () => {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (data) {
        setActiveUser({
          id: data.id,
          name: data.full_name,
          avatar: data.avatar_url || 'https://i.pravatar.cc/150?img=12',
          status: data.bio || 'Hey there! I am using this app.',
          phone: data.phone_number || '',
        });
      }
    };
    
    const fetchRealChannels = async () => {
      const { data } = await supabase.from('channels').select(`*, channel_posts(*)`);
      if (data && data.length > 0) {
        const mappedChannels = data.map(dbChannel => ({
          id: dbChannel.id,
          name: dbChannel.name,
          avatar: dbChannel.avatar_url || `https://i.pravatar.cc/150?u=${dbChannel.id}`,
          description: dbChannel.description || '',
          subscribers: 1,
          lastPost: dbChannel.channel_posts?.[0]?.content || 'Channel created',
          verified: dbChannel.is_verified,
          isAdmin: dbChannel.owner_id === user.id,
          subscribed: true,
          posts: dbChannel.channel_posts?.map((p: any) => ({
            id: p.id,
            content: p.content,
            image: p.media_url,
            views: p.views_count || 1,
            date: new Date(p.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
          })).reverse() || []
        }));
        setChannels(mappedChannels);
      } else {
        setChannels([]);
      }
    };

    fetchProfile();
    fetchRealChannels();
    fetchConversations();
    fetchContacts();
    fetchStatuses();
  }, [user?.id, fetchConversations, fetchContacts, fetchStatuses]);

  // Everyone we have a direct chat with becomes a contact (so statuses are shared)
  const directFriendIds = useMemo(
    () => conversations.filter(c => c.type === 'direct' && c.otherUserId).map(c => c.otherUserId!).sort().join(','),
    [conversations]
  );
  useEffect(() => {
    if (!user || !directFriendIds) return;
    const sync = async () => {
      for (const friendId of directFriendIds.split(',')) {
        await establishFriendship(friendId);
      }
      fetchContacts();
    };
    sync();
  }, [user?.id, directFriendIds, establishFriendship, fetchContacts]);

  // Realtime Subscriptions
  useEffect(() => {
    if (!user) return;

    const updateMessage = (conversationId: string, messageId: string, change: (m: Message) => Message) =>
      setConversations(prev => prev.map(c =>
        c.id === conversationId
          ? { ...c, messages: c.messages.map(m => (m.id === messageId ? change(m) : m)) }
          : c
      ));

    // Profiles: my own profile + presence of everyone I talk to
    const profileSub = supabase.channel('public:profiles')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, (payload) => {
        const data = payload.new;
        if (data.id === user.id) {
          setActiveUser(prev => ({
            ...prev,
            name: data.full_name || prev.name,
            avatar: data.avatar_url || prev.avatar,
            status: data.bio || prev.status,
            phone: data.phone_number || prev.phone,
          }));
          return;
        }
        const patch = (p: Participant): Participant => p.id === data.id ? {
          ...p,
          name: data.full_name || p.name,
          avatar: data.avatar_url || p.avatar,
          online: !!data.is_online,
          lastSeen: data.last_seen || undefined,
        } : p;
        setConversations(prev => prev.map(c => {
          if (!c.participants?.some(p => p.id === data.id)) return c;
          const participants = c.participants.map(patch);
          if (c.type === 'group') {
            return { ...c, participants, online: participants.some(p => p.id !== user.id && p.online) };
          }
          return {
            ...c,
            participants,
            name: data.full_name || c.name,
            avatar: data.avatar_url || c.avatar,
            online: !!data.is_online,
            lastSeen: data.last_seen || undefined,
          };
        }));
        setContacts(prev => prev.map(patch));
      }).subscribe();

    // Subscribe to new channel posts
    const postsSub = supabase.channel('public:channel_posts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'channel_posts' }, (payload) => {
        const p = payload.new;
        setChannels(prev => prev.map(c =>
          c.id === p.channel_id ? {
            ...c,
            lastPost: p.content.substring(0, 40),
            posts: [{
              id: p.id,
              content: p.content,
              image: p.media_type === 'image' ? p.media_url : undefined,
              video: p.media_type === 'video' ? p.media_url : undefined,
              views: p.views_count || 1,
              date: new Date(p.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
            }, ...c.posts]
          } : c
        ));
      }).subscribe();

    // Messages: new ones, plus edits / deletions / delivery & read receipts
    const messagesSub = supabase.channel('public:messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const m = payload.new;
        if (m.sender_id === user.id) return; // our own messages are added optimistically
        const known = conversationsRef.current.some(c => c.id === m.conversation_id);
        if (!known) {
          // First message of a chat we don't have yet (e.g. a friend just started it)
          fetchConversations();
        } else {
          setConversations(prev => {
            const updated = prev.map(c => {
              if (c.id !== m.conversation_id || c.messages.some(x => x.id === m.id)) return c;
              const siblings = c.messages.map(x => ({ id: x.id, content: x.text, sender_id: x.senderId, deleted_at: x.deleted ? 'deleted' : null }));
              return { ...c, messages: [...c.messages, mapDbMessage(m, user.id, siblings)] };
            });
            // Move the conversation to the top
            const idx = updated.findIndex(c => c.id === m.conversation_id);
            return idx > 0 ? [updated[idx], ...updated.slice(0, idx), ...updated.slice(idx + 1)] : updated;
          });
        }
        if (m.status === 'sent') {
          supabase.from('messages').update({ status: 'delivered' }).eq('id', m.id).eq('status', 'sent').then();
        }
        if (m.message_type !== 'system') playNotificationSound();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, (payload) => {
        const m = payload.new;
        updateMessage(m.conversation_id, m.id, prev => ({
          ...prev,
          status: m.status,
          text: m.deleted_at ? '' : m.content || '',
          edited: !!m.is_edited,
          deleted: !!m.deleted_at,
          media: m.deleted_at ? undefined : prev.media,
        }));
      })
      .subscribe();

    // Reactions (handlers are idempotent, so our own optimistic changes are safe)
    const findConversationOf = (messageId: string) =>
      conversationsRef.current.find(c => c.messages.some(m => m.id === messageId))?.id;
    const reactionsSub = supabase.channel('public:message_reactions')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'message_reactions' }, (payload) => {
        const r = payload.new;
        const convId = findConversationOf(r.message_id);
        if (convId) updateMessage(convId, r.message_id, m => ({ ...m, reactions: applyReaction(m.reactions, r.reaction, r.user_id, true) }));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'message_reactions' }, (payload) => {
        const r = payload.old;
        const convId = r.message_id && findConversationOf(r.message_id);
        if (convId) updateMessage(convId, r.message_id, m => ({ ...m, reactions: applyReaction(m.reactions, r.reaction, r.user_id, false) }));
      })
      .subscribe();

    // Membership changes: I was added to a chat/group, or someone joined/left one of my groups
    const membershipSub = supabase.channel('public:conversation_participants')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_participants' }, (payload) => {
        const row: any = payload.new && Object.keys(payload.new).length ? payload.new : payload.old;
        if (row?.user_id === user.id || conversationsRef.current.some(c => c.id === row?.conversation_id)) {
          fetchConversations();
        }
      })
      .subscribe();

    return () => {
      profileSub.unsubscribe();
      postsSub.unsubscribe();
      messagesSub.unsubscribe();
      reactionsSub.unsubscribe();
      membershipSub.unsubscribe();
    };
  }, [user?.id, playNotificationSound, fetchConversations]);

  const sendMessage = useCallback((chatId: string, text: string, media?: MediaAttachment, replyTo?: Message) => {
    const tempId = `temp-${Date.now()}`;
    const now = new Date().toISOString();
    const newMsg: Message = {
      id: tempId,
      text,
      time: formatTime(now),
      createdAt: now,
      sent: true,
      senderId: user?.id,
      status: 'sent',
      media,
      replyTo,
    };

    setConversations(prev => {
      const updated = prev.map(c =>
        c.id === chatId ? { ...c, messages: [...c.messages, newMsg], typing: false } : c
      );
      const idx = updated.findIndex(c => c.id === chatId);
      return idx > 0 ? [updated[idx], ...updated.slice(0, idx), ...updated.slice(idx + 1)] : updated;
    });

    if (!user) return;

    const removeOptimistic = () =>
      setConversations(prev => prev.map(c =>
        c.id === chatId ? { ...c, messages: c.messages.filter(m => m.id !== tempId) } : c
      ));

    const runSend = async () => {
      let finalUrl: string | null = null;
      if (media?.file) {
        finalUrl = await uploadFile('chat-media', media.file);
        if (!finalUrl) {
          toast.error('Upload failed, the file was not sent.');
          removeOptimistic();
          return;
        }
      }

      const messageType = media ? (
        media.type === 'video' ? 'video' : (media.type === 'audio' ? 'audio' : 'image')
      ) : 'text';

      const { data, error } = await supabase.from('messages').insert([
        {
          conversation_id: chatId,
          sender_id: user.id,
          content: text,
          media_url: finalUrl,
          message_type: messageType,
          file_name: media?.name || null,
          status: 'sent',
          reply_to_message_id: replyTo && !replyTo.id.startsWith('temp-') ? replyTo.id : null
        }
      ]).select().single();

      if (error || !data) {
        console.error('Error sending message:', error);
        toast.error('Message not sent. Check your connection.');
        removeOptimistic();
        return;
      }

      // Swap the temporary id for the real one so reactions / edits work right away.
      // The local blob URL is kept for media: it is already loaded.
      setConversations(prev => prev.map(c =>
        c.id === chatId ? {
          ...c,
          messages: c.messages.map(m => m.id === tempId ? { ...m, id: data.id, createdAt: data.created_at } : m),
        } : c
      ));
    };
    runSend().catch(console.error);
  }, [user]);

  const toggleReaction = useCallback((chatId: string, messageId: string, emoji: string) => {
    if (!user || messageId.startsWith('temp-')) return;
    const message = conversationsRef.current.find(c => c.id === chatId)?.messages.find(m => m.id === messageId);
    if (!message) return;
    const hasReacted = !!message.reactions?.find(r => r.emoji === emoji)?.userIds.includes(user.id);

    setConversations(prev => prev.map(c => c.id === chatId ? {
      ...c,
      messages: c.messages.map(m => m.id === messageId
        ? { ...m, reactions: applyReaction(m.reactions, emoji, user.id, !hasReacted) }
        : m),
    } : c));

    const query = hasReacted
      ? supabase.from('message_reactions').delete().match({ message_id: messageId, user_id: user.id, reaction: emoji })
      : supabase.from('message_reactions').insert([{ message_id: messageId, user_id: user.id, reaction: emoji }]);
    query.then(({ error }) => {
      if (error) {
        console.error('Reaction error:', error);
        toast.error('Could not save the reaction.');
      }
    });
  }, [user]);

  const editMessage = useCallback(async (chatId: string, messageId: string, text: string) => {
    if (!user || !text.trim() || messageId.startsWith('temp-')) return;
    const previous = conversationsRef.current.find(c => c.id === chatId)?.messages.find(m => m.id === messageId);
    setConversations(prev => prev.map(c => c.id === chatId ? {
      ...c,
      messages: c.messages.map(m => (m.id === messageId ? { ...m, text, edited: true } : m)),
    } : c));

    const { error } = await supabase
      .from('messages')
      .update({ content: text, is_edited: true })
      .eq('id', messageId)
      .eq('sender_id', user.id);
    if (error) {
      console.error('Edit error:', error);
      toast.error('Could not edit the message.');
      if (previous) {
        setConversations(prev => prev.map(c => c.id === chatId
          ? { ...c, messages: c.messages.map(m => (m.id === messageId ? previous : m)) }
          : c));
      }
    }
  }, [user]);

  const deleteMessage = useCallback(async (chatId: string, messageId: string) => {
    if (!user || messageId.startsWith('temp-')) return;
    setConversations(prev => prev.map(c => c.id === chatId ? {
      ...c,
      messages: c.messages.map(m => m.id === messageId
        ? { ...m, text: '', media: undefined, deleted: true, reactions: [] }
        : m),
    } : c));

    // Soft delete: the bubble stays as "message deleted" for everyone
    const { error } = await supabase
      .from('messages')
      .update({ content: null, media_url: null, deleted_at: new Date().toISOString() })
      .eq('id', messageId)
      .eq('sender_id', user.id);
    if (error) {
      console.error('Delete error:', error);
      toast.error('Could not delete the message.');
      fetchConversations();
    }
  }, [user, fetchConversations]);

  // ─── Groups ─────────────────────────────────────────────────────────────────

  const postSystemMessage = useCallback(async (chatId: string, content: string) => {
    if (!user) return;
    await supabase.from('messages').insert([{
      conversation_id: chatId,
      sender_id: user.id,
      content,
      message_type: 'system',
    }]);
  }, [user]);

  const createGroup = useCallback(async (title: string, memberIds: string[]) => {
    if (!user || !title.trim()) return null;
    const { data: conv, error } = await supabase
      .from('conversations')
      .insert([{ type: 'group', title: title.trim(), created_by: user.id }])
      .select()
      .single();
    if (error || !conv) {
      console.error('Error creating group:', error);
      toast.error('Could not create the group.');
      return null;
    }

    // Owner first: the RLS policy lets the creator add the other members
    const { error: ownerError } = await supabase
      .from('conversation_participants')
      .insert([{ conversation_id: conv.id, user_id: user.id, role: 'owner' }]);
    const { error: membersError } = memberIds.length
      ? await supabase.from('conversation_participants').insert(
          memberIds.map(id => ({ conversation_id: conv.id, user_id: id, role: 'member' }))
        )
      : { error: null };
    if (ownerError || membersError) {
      console.error('Error adding group members:', ownerError || membersError);
      toast.error('Group created, but some members could not be added.');
    }

    await postSystemMessage(conv.id, `${activeUser.name} created the group "${title.trim()}"`);
    await fetchConversations();
    return conv.id as string;
  }, [user, activeUser.name, fetchConversations, postSystemMessage]);

  const updateGroup = useCallback(async (chatId: string, data: { title?: string; description?: string }) => {
    if (!user) return;
    setConversations(prev => prev.map(c => c.id === chatId ? {
      ...c,
      name: data.title ?? c.name,
      description: data.description ?? c.description,
    } : c));
    const { error } = await supabase.from('conversations').update(data).eq('id', chatId);
    if (error) {
      toast.error('Could not update the group.');
      fetchConversations();
      return;
    }
    if (data.title) await postSystemMessage(chatId, `${activeUser.name} renamed the group to "${data.title}"`);
  }, [user, activeUser.name, fetchConversations, postSystemMessage]);

  const addGroupMembers = useCallback(async (chatId: string, memberIds: string[]) => {
    if (!user || memberIds.length === 0) return;
    const { error } = await supabase.from('conversation_participants').insert(
      memberIds.map(id => ({ conversation_id: chatId, user_id: id, role: 'member' }))
    );
    if (error) {
      console.error('Error adding members:', error);
      toast.error('Could not add the members.');
      return;
    }
    const names = contacts.filter(c => memberIds.includes(c.id)).map(c => c.name).join(', ');
    await postSystemMessage(chatId, `${activeUser.name} added ${names}`);
    await fetchConversations();
  }, [user, contacts, activeUser.name, fetchConversations, postSystemMessage]);

  const removeGroupMember = useCallback(async (chatId: string, userId: string) => {
    if (!user) return;
    const { data, error } = await supabase
      .from('conversation_participants')
      .delete()
      .match({ conversation_id: chatId, user_id: userId })
      .select();
    if (error || !data?.length) {
      toast.error('Only group admins can remove members.');
      return;
    }
    const name = conversationsRef.current.find(c => c.id === chatId)?.participants?.find(p => p.id === userId)?.name;
    await postSystemMessage(chatId, `${activeUser.name} removed ${name || 'a member'}`);
    await fetchConversations();
  }, [user, activeUser.name, fetchConversations, postSystemMessage]);

  const leaveGroup = useCallback(async (chatId: string) => {
    if (!user) return;
    await postSystemMessage(chatId, `${activeUser.name} left the group`);
    const { error } = await supabase
      .from('conversation_participants')
      .delete()
      .match({ conversation_id: chatId, user_id: user.id });
    if (error) {
      toast.error('Could not leave the group.');
      return;
    }
    setConversations(prev => prev.filter(c => c.id !== chatId));
  }, [user, activeUser.name, postSystemMessage]);



  const unreadCount = useCallback((chatId: string) => {
    const convo = conversations.find(c => c.id === chatId);
    if (!convo) return 0;
    return convo.messages.filter(m => !m.sent && !m.system && m.status !== 'read').length;
  }, [conversations]);

  const totalUnread = useMemo(() => 
    conversations.reduce((acc, chat) => acc + unreadCount(chat.id), 0),
    [conversations, unreadCount]
  );

  useEffect(() => {
    if ('setAppBadge' in navigator) {
      if (totalUnread > 0) {
        navigator.setAppBadge(totalUnread).catch(err => console.error('Badging failed', err));
      } else {
        navigator.clearAppBadge().catch(err => console.error('Clear badge failed', err));
      }
    }
  }, [totalUnread]);

  const postStatus = useCallback(async (fileOrUrl?: string | File, text?: string, bgColor?: string) => {
    // Optimistic UI
    const tempId = Date.now().toString();
    const previewUrl = typeof fileOrUrl === 'string' ? fileOrUrl : (fileOrUrl ? URL.createObjectURL(fileOrUrl) : undefined);
    
    const statusType = fileOrUrl instanceof File 
      ? (fileOrUrl.type.startsWith('video') ? 'video' : 'image')
      : (previewUrl ? 'image' : 'text');

    const newStatus: StatusItem = {
      id: tempId,
      image: statusType === 'image' ? previewUrl : undefined,
      video: statusType === 'video' ? previewUrl : undefined,
      text,
      bgColor,
      timestamp: 'Just now',
      seen: false,
    };
    setMyStatuses(prev => {
      if (prev) return { ...prev, statuses: [...prev.statuses, newStatus] };
      return {
        userId: 'me',
        userName: activeUser.name,
        userAvatar: activeUser.avatar,
        statuses: [newStatus],
      };
    });
    toast('✅ Status posted!', { description: 'Your status is now visible to your contacts.' });

    // Supabase Insert
    if (user) {
      let finalUrl = previewUrl;
      if (fileOrUrl instanceof File) {
        toast.loading('Uploading status...', { id: 'status-upload' });
        finalUrl = await uploadFile('status-media', fileOrUrl) || undefined;
        toast.success('Status uploaded!', { id: 'status-upload' });
      }

      const { data, error } = await supabase.from('statuses').insert([{
        user_id: user.id,
        media_url: finalUrl || null,
        content: text || null,
        bg_color: bgColor || null,
        status_type: statusType
      }]).select().single();
      
      if (data && !error) {
        setMyStatuses(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            statuses: prev.statuses.map(s => s.id === tempId ? { 
              ...s, 
              id: data.id, 
              image: statusType === 'image' ? finalUrl : s.image,
              video: statusType === 'video' ? finalUrl : s.video
            } : s)
          };
        });
      }
    }
  }, [activeUser, user, setMyStatuses]);

  const markStatusSeen = useCallback(async (userId: string, statusId: string) => {
    // Optimistic UI
    setStatuses(prev =>
      prev.map(s =>
        s.userId === userId
          ? { ...s, statuses: s.statuses.map(st => st.id === statusId ? { ...st, seen: true } : st) }
          : s
      )
    );

    // Supabase Insert
    if (user) {
      try {
        await supabase.from('status_views').insert([{
          status_id: statusId,
          viewer_id: user.id
        }]);
      } catch (e) {} // handle silent failure if already viewed
    }
  }, [user, setStatuses]);

  const createChannel = useCallback(async (name: string, description: string) => {
    // Optimistic UI
    const tempId = Date.now().toString();
    const newChannel: Channel = {
      id: tempId,
      name,
      description,
      avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 50)}`,
      subscribers: 1,
      lastPost: 'Channel created',
      isAdmin: true,
      subscribed: true,
      posts: [],
    };
    setChannels(prev => [newChannel, ...prev]);
    toast('📣 Channel created!', { description: `"${name}" is live.` });

    // Supabase Insert
    if (user) {
      const { data, error } = await supabase.from('channels').insert([
        {
          name,
          description,
          owner_id: user.id,
          avatar_url: newChannel.avatar,
        }
      ]).select().single();
      
      if (data && !error) {
        setChannels(prev => prev.map(c => c.id === tempId ? { ...c, id: data.id } : c));
      }
    }
  }, [user, setChannels]);

  const subscribeChannel = useCallback((channelId: string) => {
    setChannels(prev =>
      prev.map(c => {
        if (c.id !== channelId) return c;
        const isSubscribing = !c.subscribed;
        toast(isSubscribing ? '🔔 Subscribed!' : '🔕 Unsubscribed', {
          description: isSubscribing ? `You joined "${c.name}"` : `You left "${c.name}"`,
        });
        return { ...c, subscribed: isSubscribing, subscribers: c.subscribers + (isSubscribing ? 1 : -1) };
      })
    );
  }, [setChannels]);

  const postToChannel = useCallback(async (channelId: string, content: string, fileOrUrl?: string | File) => {
    // Optimistic UI
    const tempId = Date.now().toString();
    const previewUrl = typeof fileOrUrl === 'string' ? fileOrUrl : (fileOrUrl ? URL.createObjectURL(fileOrUrl) : undefined);
    
    const mediaType = fileOrUrl instanceof File 
      ? (fileOrUrl.type.startsWith('video') ? 'video' : 'image')
      : (previewUrl ? 'image' : 'text');

    const newPost: ChannelPost = {
      id: tempId,
      content,
      image: mediaType === 'image' ? previewUrl : undefined,
      video: mediaType === 'video' ? previewUrl : undefined,
      views: 1,
      date: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
    };
    setChannels(prev =>
      prev.map(c =>
        c.id === channelId
          ? { ...c, posts: [newPost, ...c.posts], lastPost: content.substring(0, 40) }
          : c
      )
    );
    toast('📢 Post published!');

    // Supabase Insert
    if (user) {
      let finalUrl = previewUrl || null;
      if (fileOrUrl instanceof File) {
        finalUrl = await uploadFile('channel-media', fileOrUrl);
      }

      await supabase.from('channel_posts').insert([
        {
          channel_id: channelId,
          author_id: user.id,
          content,
          media_url: finalUrl,
          media_type: mediaType
        }
      ]);
    }
  }, [user, setChannels]);

  const searchUsers = useCallback(async (query: string) => {
    if (!query.trim() || !user) return [];
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, is_online')
      .ilike('full_name', `%${query}%`)
      .neq('id', user.id)
      .limit(10);
    
    if (error) {
      console.error('Error searching users:', error);
      return [];
    }
    return data || [];
  }, [user]);



  const startConversation = useCallback(async (targetUserId: string) => {
    if (!user) return null;

    // Direct friendship establishment
    await establishFriendship(targetUserId);

    // Check if direct conversation exists
    const { data: existing } = await supabase
      .rpc('get_direct_conversation', { user_a: user.id, user_b: targetUserId });
    
    if (existing && existing[0]?.conversation_id) {
      return existing[0].conversation_id;
    }

    // Create new conversation
    const { data: newConv, error: convError } = await supabase
      .from('conversations')
      .insert([{ type: 'direct', created_by: user.id }])
      .select()
      .single();

    if (newConv && !convError) {
      const { error: participantsError } = await supabase.from('conversation_participants').insert([
        { conversation_id: newConv.id, user_id: user.id },
        { conversation_id: newConv.id, user_id: targetUserId }
      ]);
      if (participantsError) console.error('Error adding participants:', participantsError);
      await fetchConversations(); // Sync state before returning
      return newConv.id;
    }

    console.error('Error creating conversation:', convError);
    toast.error('Could not start the conversation.');
    return null;
  }, [user, fetchConversations, establishFriendship]);

  const sendTypingStatus = useCallback((conversationId: string) => {
    if (!user) return;
    typingChannelRef.current?.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: user.id, userName: activeUser.name, conversationId },
    });
  }, [user, activeUser.name]);

  useEffect(() => {
    if (!user) return;
    
    const typingChannel = supabase.channel('typing_indicators')
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        const { userId, userName, conversationId } = payload;
        if (userId === user.id) return;
        
        setTypingUsers(prev => {
          const current = prev[conversationId] || [];
          if (current.includes(userName)) return prev;
          return { ...prev, [conversationId]: [...current, userName] };
        });

        // Remove after 3 seconds of inactivity
        const timer = setTimeout(() => {
          setTypingUsers(prev => {
            const current = prev[conversationId] || [];
            return { ...prev, [conversationId]: current.filter(name => name !== userName) };
          });
        }, 3000);
        return () => clearTimeout(timer);
      })
      .subscribe();
    typingChannelRef.current = typingChannel;

    return () => {
      typingChannelRef.current = null;
      typingChannel.unsubscribe();
    };
  }, [user]);


  const updateProfile = useCallback(async (data: { name?: string; status?: string; phone?: string; avatar?: string | File }) => {
    if (!user) return;

    let avatarUrl = typeof data.avatar === 'string' ? data.avatar : activeUser.avatar;
    
    // Handle File upload
    if (data.avatar instanceof File) {
      toast.loading('Uploading avatar...', { id: 'profile-upload' });
      const uploadedUrl = await uploadFile('chat-media', data.avatar); 
      if (uploadedUrl) {
        avatarUrl = uploadedUrl;
      }
      toast.dismiss('profile-upload');
    }

    const updates = {
      full_name: data.name,
      bio: data.status,
      phone_number: data.phone,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString(),
    };

    // Clean undefined keys
    Object.keys(updates).forEach(key => (updates as any)[key] === undefined && delete (updates as any)[key]);

    // Optimistic update
    setActiveUser(prev => ({ 
      ...prev, 
      name: data.name ?? prev.name,
      status: data.status ?? prev.status,
      phone: data.phone ?? prev.phone,
      avatar: avatarUrl
    }));
    
    const { error } = await supabase.from('profiles').update(updates).eq('id', user.id);
    if (error) {
      toast.error('Failed to save profile details');
      console.error(error);
    } else {
      toast.success('Profile updated successfully!');
    }
  }, [user, activeUser, setActiveUser]);

  const markAsRead = useCallback(async (conversationId: string) => {
    if (!user) return;
    const convo = conversationsRef.current.find(c => c.id === conversationId);
    if (!convo?.messages.some(m => !m.sent && m.status !== 'read')) return;

    // Optimistic UI
    setConversations(prev => prev.map(c => 
      c.id === conversationId ? {
        ...c,
        messages: c.messages.map(m => m.sent ? m : { ...m, status: 'read' })
      } : c
    ));

    // Supabase Update
    await supabase
      .from('messages')
      .update({ status: 'read' })
      .eq('conversation_id', conversationId)
      .neq('sender_id', user.id)
      .neq('status', 'read');
  }, [user]);

  return (
    <ChatContext.Provider
      value={{
        activeUser,
        setActiveUser,
        conversations,
        setConversations,
        sendMessage,
        markAsRead,
        statuses,
        myStatuses,
        postStatus,
        markStatusSeen,
        channels,
        subscribeChannel,
        createChannel,
        postToChannel,
        updateProfile,
        unreadCount,
        totalUnread,
        searchUsers,
        startConversation,
        sendTypingStatus,
        typingUsers,
        fetchConversations,
        fetchStatuses,
        toggleReaction,
        editMessage,
        deleteMessage,
        contacts,
        fetchContacts,
        createGroup,
        updateGroup,
        addGroupMembers,
        removeGroupMember,
        leaveGroup,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
}
