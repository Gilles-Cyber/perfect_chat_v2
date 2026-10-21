import { ReactNode, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, Check, Users, UserPlus, LogOut, Pencil, Loader2 } from 'lucide-react';
import { useChat, Conversation, Participant } from '../contexts/ChatContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Input } from './ui/input';

function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            className="w-full max-w-md bg-card rounded-t-3xl p-5 max-h-[90vh] flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{title}</h2>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Searchable multi-select list of contacts
function MemberPicker({ people, selected, onToggle }: { people: Participant[]; selected: string[]; onToggle: (id: string) => void }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const filtered = people.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="flex flex-col gap-2 min-h-0">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search')} className="pl-9" />
      </div>
      <div className="overflow-y-auto -mx-2 min-h-0 max-h-[40vh]">
        {filtered.map(person => {
          const isSelected = selected.includes(person.id);
          return (
            <button
              key={person.id}
              onClick={() => onToggle(person.id)}
              className="w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-muted transition-colors text-left"
            >
              <Avatar className="h-10 w-10">
                <AvatarImage src={person.avatar} />
                <AvatarFallback>{person.name[0]}</AvatarFallback>
              </Avatar>
              <span className="flex-1 font-medium truncate">{person.name}</span>
              <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                isSelected ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
              }`}>
                {isSelected && <Check className="h-4 w-4" />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CreateGroupSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { contacts, fetchContacts, createGroup } = useChat();
  const [title, setTitle] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (open) {
      fetchContacts();
      setTitle('');
      setSelected([]);
    }
  }, [open, fetchContacts]);

  const toggle = (id: string) =>
    setSelected(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const handleCreate = async () => {
    setCreating(true);
    const id = await createGroup(title, selected);
    setCreating(false);
    if (id) {
      onClose();
      navigate(`/chat/${id}`);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={t('newGroup')}>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-primary-foreground flex-shrink-0">
          <Users className="h-6 w-6" />
        </div>
        <Input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('groupName')}
          maxLength={60}
        />
      </div>

      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
        {t('selectMembers')} {selected.length > 0 && `· ${selected.length}`}
      </p>

      {contacts.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">{t('noContactsYet')}</p>
      ) : (
        <MemberPicker people={contacts} selected={selected} onToggle={toggle} />
      )}

      <Button onClick={handleCreate} disabled={!title.trim() || selected.length === 0 || creating} className="w-full">
        {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : t('createGroup')}
      </Button>
    </BottomSheet>
  );
}

export function GroupInfoSheet({ conversation, open, onClose }: { conversation: Conversation; open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { t, presence } = useLanguage();
  const { user } = useAuth();
  const myId = user?.id;
  const { contacts, fetchContacts, updateGroup, addGroupMembers, removeGroupMember, leaveGroup } = useChat();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(conversation.name);
  const [description, setDescription] = useState(conversation.description || '');
  const [adding, setAdding] = useState(false);
  const [toAdd, setToAdd] = useState<string[]>([]);
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => {
    if (open) {
      fetchContacts();
      setEditing(false);
      setAdding(false);
      setToAdd([]);
      setConfirmLeave(false);
      setTitle(conversation.name);
      setDescription(conversation.description || '');
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const members = conversation.participants || [];
  const me = members.find(m => m.id === myId);
  const iAmAdmin = me?.role === 'owner' || me?.role === 'admin';
  const memberIds = new Set(members.map(m => m.id));
  const addable = useMemo(() => contacts.filter(c => !memberIds.has(c.id)), [contacts, members]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveDetails = async () => {
    const data: { title?: string; description?: string } = {};
    if (title.trim() && title.trim() !== conversation.name) data.title = title.trim();
    if (description !== (conversation.description || '')) data.description = description;
    if (Object.keys(data).length) await updateGroup(conversation.id, data);
    setEditing(false);
  };

  const handleAdd = async () => {
    await addGroupMembers(conversation.id, toAdd);
    setAdding(false);
    setToAdd([]);
  };

  const handleLeave = async () => {
    await leaveGroup(conversation.id);
    onClose();
    navigate('/home');
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={adding ? t('addMembers') : t('groupInfo')}>
      {adding ? (
        <>
          {addable.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              {contacts.length === 0 ? t('noContactsYet') : t('allContactsInGroup')}
            </p>
          ) : (
            <MemberPicker
              people={addable}
              selected={toAdd}
              onToggle={(id) => setToAdd(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))}
            />
          )}
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setAdding(false)}>{t('cancel')}</Button>
            <Button className="flex-1" disabled={toAdd.length === 0} onClick={handleAdd}>{t('addMembers')}</Button>
          </div>
        </>
      ) : (
        <div className="overflow-y-auto -mx-1 px-1 space-y-4">
          <div className="flex flex-col items-center gap-2 text-center">
            <Avatar className="h-20 w-20">
              <AvatarImage src={conversation.avatar} />
              <AvatarFallback>{conversation.name[0]}</AvatarFallback>
            </Avatar>
            {editing ? (
              <div className="w-full space-y-2">
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('groupName')} maxLength={60} />
                <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('groupDescription')} maxLength={200} />
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setEditing(false)}>{t('cancel')}</Button>
                  <Button className="flex-1" onClick={saveDetails}>{t('save')}</Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold">{conversation.name}</h3>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditing(true)} aria-label={t('edit')}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
                {conversation.description && <p className="text-sm text-muted-foreground">{conversation.description}</p>}
                <p className="text-xs text-muted-foreground">{members.length} {t('members')}</p>
              </>
            )}
          </div>

          <button
            onClick={() => setAdding(true)}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-muted transition-colors text-primary"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <UserPlus className="h-5 w-5" />
            </div>
            <span className="font-medium">{t('addMembers')}</span>
          </button>

          <div>
            {members.map(member => {
              const isMe = member.id === myId;
              return (
                <div key={member.id} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-muted/50">
                  <button
                    className="relative flex-shrink-0"
                    onClick={() => { if (!isMe) { onClose(); navigate(`/profile/${member.id}`); } }}
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={member.avatar} />
                      <AvatarFallback>{member.name[0]}</AvatarFallback>
                    </Avatar>
                    {member.online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-card" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{isMe ? t('you') : member.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {presence(member.online, member.lastSeen)}
                    </p>
                  </div>
                  {(member.role === 'owner' || member.role === 'admin') && (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-primary bg-primary/10 rounded-full px-2 py-0.5">
                      {t('admin')}
                    </span>
                  )}
                  {iAmAdmin && !isMe && (
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => removeGroupMember(conversation.id, member.id)}>
                      {t('remove')}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          <Button
            variant={confirmLeave ? 'destructive' : 'outline'}
            className={`w-full ${confirmLeave ? '' : 'text-destructive'}`}
            onClick={confirmLeave ? handleLeave : () => setConfirmLeave(true)}
          >
            <LogOut className="h-4 w-4 mr-2" />
            {confirmLeave ? t('leaveGroupConfirm') : t('leaveGroup')}
          </Button>
        </div>
      )}
    </BottomSheet>
  );
}
