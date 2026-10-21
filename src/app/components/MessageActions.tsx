import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Reply, Copy, Pencil, Trash2 } from 'lucide-react';
import { Message } from '../contexts/ChatContext';
import { useLanguage } from '../contexts/LanguageContext';

export const QUICK_REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🙏', '🔥'];

interface MessageActionsProps {
  message: Message | null;
  myId: string;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

// Bottom sheet opened by a long press (or right click) on a message bubble
export function MessageActions({ message, myId, onClose, onReact, onReply, onCopy, onEdit, onDelete }: MessageActionsProps) {
  const { t } = useLanguage();
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => setConfirmDelete(false), [message?.id]);
  const myReactions = new Set(
    message?.reactions?.filter(r => r.userIds.includes(myId)).map(r => r.emoji) ?? []
  );
  const canEdit = !!message?.sent && !message.deleted && !message.media && !!message.text;
  const canDelete = !!message?.sent && !message.deleted;

  const actions = [
    { icon: Reply, label: t('reply'), onClick: onReply, show: !message?.deleted },
    { icon: Copy, label: t('copy'), onClick: onCopy, show: !!message?.text },
    { icon: Pencil, label: t('edit'), onClick: onEdit, show: canEdit },
    {
      icon: Trash2,
      label: confirmDelete ? t('deleteMessageConfirm') : t('delete'),
      onClick: confirmDelete ? onDelete : () => setConfirmDelete(true),
      show: canDelete,
      danger: true,
    },
  ].filter(a => a.show);

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end justify-center"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ y: 80 }}
            animate={{ y: 0 }}
            exit={{ y: 80 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            className="w-full max-w-md bg-card rounded-t-3xl p-4 pb-6 space-y-4 shadow-2xl"
          >
            {!message.deleted && (
              <div className="flex justify-between gap-1 bg-muted rounded-full px-2 py-1.5">
                {QUICK_REACTIONS.map(emoji => (
                  <motion.button
                    key={emoji}
                    whileHover={{ scale: 1.25 }}
                    whileTap={{ scale: 0.85 }}
                    onClick={() => onReact(emoji)}
                    className={`text-2xl w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                      myReactions.has(emoji) ? 'bg-primary/20' : ''
                    }`}
                    aria-label={emoji}
                  >
                    {emoji}
                  </motion.button>
                ))}
              </div>
            )}

            {message.text && (
              <p className="text-sm text-muted-foreground line-clamp-2 px-2">{message.text}</p>
            )}

            <div className="divide-y divide-border rounded-2xl bg-muted/50 overflow-hidden">
              {actions.map(({ icon: Icon, label, onClick, danger }) => (
                <button
                  key={Icon.displayName || label}
                  onClick={onClick}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted transition-colors ${
                    danger ? 'text-destructive' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="font-medium">{label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
