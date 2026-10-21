import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion } from 'motion/react';
import { ArrowLeft, Camera, Mail, Phone, User, Edit2, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useChat } from '../contexts/ChatContext';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';

export function Profile() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { t } = useLanguage();
  const { activeUser, updateProfile } = useChat();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [editData, setEditData] = useState<{
    name: string;
    status: string;
    phone: string;
    avatar: string | File;
  }>({
    name: '',
    status: '',
    phone: '',
    avatar: '',
  });

  const isMe = !id || id === activeUser.id;

  useEffect(() => {
    if (isMe) {
      setUserData(activeUser);
      setEditData({
        name: activeUser.name,
        status: activeUser.status,
        phone: activeUser.phone,
        avatar: activeUser.avatar,
      });
    } else {
      const fetchOtherUser = async () => {
        setLoading(true);
        const { data } = await supabase.from('profiles').select('*').eq('id', id).single();
        if (data) {
          setUserData({
            id: data.id,
            name: data.full_name,
            avatar: data.avatar_url || 'https://i.pravatar.cc/150?img=12',
            status: data.bio || 'Hey there!',
            phone: data.phone_number || '',
          });
        }
        setLoading(false);
      };
      fetchOtherUser();
    }
  }, [id, activeUser, isMe]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEditData(prev => ({ ...prev, avatar: file }));
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    await updateProfile(editData);
    setIsEditing(false);
    setPreviewUrl(null);
  };

  if (loading) return (
    <div className="h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  if (!userData) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-br from-primary to-secondary px-4 py-4 text-primary-foreground shadow-md"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/home')}
              className="text-primary-foreground hover:bg-primary-foreground/10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-bold">{t('profile')}</h1>
          </div>

          <Button
            variant="ghost"
            onClick={() => {
              if (isEditing) {
                handleSave();
              } else if (isMe) {
                setIsEditing(true);
              }
            }}
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            {isMe ? (isEditing ? t('save') : t('editProfile')) : ''}
          </Button>
        </div>
      </motion.div>

      {/* Profile Content */}
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Avatar Section */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex flex-col items-center mb-8"
        >
          <div className="relative group">
            <Avatar className="h-32 w-32 shadow-xl ring-4 ring-primary/10 transition-transform hover:scale-105">
              <AvatarImage src={previewUrl || userData.avatar} />
              <AvatarFallback className="text-3xl bg-muted text-foreground">{userData.name?.[0] || '?'}</AvatarFallback>
            </Avatar>
            {isEditing && (
              <label className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center cursor-pointer transition-opacity opacity-0 group-hover:opacity-100">
                <Camera className="h-8 w-8 text-white" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-center mt-6"
          >
            <h2 className="text-2xl font-bold mb-1">{isEditing ? editData.name : userData.name}</h2>
            <p className="text-muted-foreground">{isEditing ? editData.phone : userData.phone}</p>
          </motion.div>
        </motion.div>

        {/* Profile Fields */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="space-y-6"
        >
          {/* Display Name */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-muted-foreground font-medium">
              <User className="h-4 w-4" />
              Name
            </Label>
            {isEditing ? (
              <Input
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                className="bg-muted border-none p-4 rounded-xl"
              />
            ) : (
              <div className="bg-muted rounded-xl px-4 py-3">
                <p className="font-medium">{userData.name}</p>
              </div>
            )}
          </div>

          {/* Bio / Status */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-muted-foreground font-medium">
              <Edit2 className="h-4 w-4" />
              Status
            </Label>
            {isEditing ? (
              <Textarea
                value={editData.status}
                onChange={(e) => setEditData({ ...editData, status: e.target.value })}
                className="bg-muted border-none min-h-[80px] p-4 rounded-xl"
              />
            ) : (
              <div className="bg-muted rounded-xl px-4 py-3">
                <p>{userData.status}</p>
              </div>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-muted-foreground font-medium">
              <Phone className="h-4 w-4" />
              {t('phone')}
            </Label>
            {isEditing ? (
              <Input
                type="tel"
                value={editData.phone}
                onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                className="bg-muted border-none p-4 rounded-xl"
              />
            ) : (
              <div className="bg-muted rounded-xl px-4 py-3">
                <p>{userData.phone}</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Media Gallery Button */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-12"
        >
          <Button
            onClick={() => navigate('/gallery')}
            variant="outline"
            className="w-full flex items-center justify-center gap-3 h-14 rounded-xl border-2 hover:bg-muted transition-all"
          >
            <ImageIcon className="h-5 w-5 text-primary" />
            <span className="font-semibold">{t('gallery')}</span>
          </Button>
        </motion.div>
      </div>
    </div>
  );
}