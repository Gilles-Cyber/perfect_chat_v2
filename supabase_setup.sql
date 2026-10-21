-- ==========================================================================
-- PERFECT CHAT — script d'installation pour une base Supabase NEUVE
-- A executer en une fois dans : Supabase > SQL Editor > New query > Run
-- Le script peut etre relance sans risque (il ne recree pas ce qui existe deja).
--
-- 1. Cree les tables
-- 2. Cree automatiquement le profil a l'inscription
-- 3. Active la securite (RLS) pour que chacun ne voie que ses conversations
-- 4. Active le temps reel et cree les buckets de stockage (photos, videos, vocaux)
-- 5. Groupes : les admins retirent des membres ; seul l'auteur modifie/supprime son message
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1. TABLES
-- --------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT DEFAULT 'Hey there! I am using this app.',
  phone_number TEXT UNIQUE,
  is_online BOOLEAN DEFAULT false,
  last_seen TIMESTAMPTZ DEFAULT now(),
  preferences JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS contacts (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  contact_alias TEXT,
  is_blocked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  PRIMARY KEY (user_id, contact_id)
);

CREATE TABLE IF NOT EXISTS conversations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('direct', 'group')),
  title TEXT,
  description TEXT,
  avatar_url TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  last_message_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS conversation_participants (
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('member', 'admin', 'owner')),
  joined_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  last_read_message_id UUID,
  is_muted BOOLEAN DEFAULT false,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  content TEXT,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'video', 'audio', 'file', 'location', 'system')),
  media_url TEXT,
  file_name TEXT,
  file_size BIGINT,
  metadata JSONB,
  reply_to_message_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  is_pinned BOOLEAN DEFAULT false,
  is_edited BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read')),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS message_reactions (
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  reaction TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  PRIMARY KEY (message_id, user_id, reaction)
);

CREATE TABLE IF NOT EXISTS statuses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  status_type TEXT DEFAULT 'text' CHECK (status_type IN ('text', 'image', 'video')),
  content TEXT,
  media_url TEXT,
  bg_color TEXT,
  views_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  expires_at TIMESTAMPTZ DEFAULT (now() + interval '24 hours') NOT NULL
);

CREATE TABLE IF NOT EXISTS status_views (
  status_id UUID REFERENCES statuses(id) ON DELETE CASCADE,
  viewer_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  PRIMARY KEY (status_id, viewer_id)
);

CREATE TABLE IF NOT EXISTS channels (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  username TEXT UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  avatar_url TEXT,
  banner_url TEXT,
  is_verified BOOLEAN DEFAULT false,
  owner_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS channel_subscribers (
  channel_id UUID REFERENCES channels(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'subscriber' CHECK (role IN ('subscriber', 'admin')),
  notifications_enabled BOOLEAN DEFAULT true,
  joined_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  PRIMARY KEY (channel_id, user_id)
);

CREATE TABLE IF NOT EXISTS channel_posts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  channel_id UUID REFERENCES channels(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  content TEXT,
  media_url TEXT,
  media_type TEXT DEFAULT 'text' CHECK (media_type IN ('text', 'image', 'video', 'file')),
  views_count INTEGER DEFAULT 0,
  is_pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS calls (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  caller_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  call_type TEXT CHECK (call_type IN ('audio', 'video')),
  status TEXT DEFAULT 'initiated' CHECK (status IN ('initiated', 'ringing', 'in_progress', 'completed', 'missed', 'declined')),
  duration_seconds INTEGER,
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_user_id ON conversation_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_statuses_expires_at ON statuses(expires_at);
CREATE INDEX IF NOT EXISTS idx_channel_posts_channel_id ON channel_posts(channel_id);

CREATE OR REPLACE FUNCTION update_modified_column() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_profiles_modtime ON profiles;
CREATE TRIGGER update_profiles_modtime BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_modified_column();
DROP TRIGGER IF EXISTS update_conversations_modtime ON conversations;
CREATE TRIGGER update_conversations_modtime BEFORE UPDATE ON conversations FOR EACH ROW EXECUTE FUNCTION update_modified_column();
DROP TRIGGER IF EXISTS update_messages_modtime ON messages;
CREATE TRIGGER update_messages_modtime BEFORE UPDATE ON messages FOR EACH ROW EXECUTE FUNCTION update_modified_column();
DROP TRIGGER IF EXISTS update_channels_modtime ON channels;
CREATE TRIGGER update_channels_modtime BEFORE UPDATE ON channels FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- Remonte la conversation en haut de la liste a chaque nouveau message
CREATE OR REPLACE FUNCTION bump_conversation() RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
DROP TRIGGER IF EXISTS on_message_bump_conversation ON messages;
CREATE TRIGGER on_message_bump_conversation AFTER INSERT ON messages FOR EACH ROW EXECUTE FUNCTION bump_conversation();

-- --------------------------------------------------------------------------
-- 2. PROFIL CREE AUTOMATIQUEMENT A L'INSCRIPTION
--    (fonctionne meme si la confirmation par e-mail est activee)
-- --------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone_number, username)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NULLIF(NEW.raw_user_meta_data->>'phone', ''),
    split_part(NEW.email, '@', 1) || floor(random() * 10000)::text
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- --------------------------------------------------------------------------
-- 3. FONCTIONS UTILITAIRES
-- --------------------------------------------------------------------------
-- Vrai si l'utilisateur connecte participe a la conversation.
-- SECURITY DEFINER evite la recursion infinie dans les policies RLS.
CREATE OR REPLACE FUNCTION is_conversation_member(conv_id UUID) RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_id = conv_id AND user_id = auth.uid()
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION get_direct_conversation(user_a UUID, user_b UUID)
RETURNS TABLE (conversation_id UUID) AS $$
BEGIN
  RETURN QUERY
  SELECT cp1.conversation_id
  FROM conversation_participants cp1
  JOIN conversation_participants cp2 ON cp1.conversation_id = cp2.conversation_id
  JOIN conversations c ON cp1.conversation_id = c.id
  WHERE cp1.user_id = user_a AND cp2.user_id = user_b AND c.type = 'direct'
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- --------------------------------------------------------------------------
-- 4. SECURITE (RLS)
-- --------------------------------------------------------------------------
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE calls ENABLE ROW LEVEL SECURITY;

-- Profils : tout utilisateur connecte peut chercher les autres ; on ne modifie que le sien
DROP POLICY IF EXISTS "profiles_select" ON profiles;
CREATE POLICY "profiles_select" ON profiles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE TO authenticated USING (id = auth.uid());

-- Contacts : l'app cree la relation dans les deux sens
DROP POLICY IF EXISTS "contacts_select" ON contacts;
CREATE POLICY "contacts_select" ON contacts FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR contact_id = auth.uid());
DROP POLICY IF EXISTS "contacts_insert" ON contacts;
CREATE POLICY "contacts_insert" ON contacts FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR contact_id = auth.uid());
DROP POLICY IF EXISTS "contacts_update" ON contacts;
CREATE POLICY "contacts_update" ON contacts FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR contact_id = auth.uid());
DROP POLICY IF EXISTS "contacts_delete_own" ON contacts;
CREATE POLICY "contacts_delete_own" ON contacts FOR DELETE TO authenticated USING (user_id = auth.uid());

-- Conversations
DROP POLICY IF EXISTS "conversations_select" ON conversations;
CREATE POLICY "conversations_select" ON conversations FOR SELECT TO authenticated
  USING (is_conversation_member(id) OR created_by = auth.uid());
DROP POLICY IF EXISTS "conversations_insert" ON conversations;
CREATE POLICY "conversations_insert" ON conversations FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "conversations_update" ON conversations;
CREATE POLICY "conversations_update" ON conversations FOR UPDATE TO authenticated USING (is_conversation_member(id));

-- Participants : je vois les membres de mes conversations ; le createur ajoute les membres
DROP POLICY IF EXISTS "participants_select" ON conversation_participants;
CREATE POLICY "participants_select" ON conversation_participants FOR SELECT TO authenticated
  USING (is_conversation_member(conversation_id));
DROP POLICY IF EXISTS "participants_insert" ON conversation_participants;
CREATE POLICY "participants_insert" ON conversation_participants FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    OR is_conversation_member(conversation_id)
    OR EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id AND c.created_by = auth.uid())
  );
DROP POLICY IF EXISTS "participants_update_own" ON conversation_participants;
CREATE POLICY "participants_update_own" ON conversation_participants FOR UPDATE TO authenticated
  USING (user_id = auth.uid());
DROP POLICY IF EXISTS "participants_delete_own" ON conversation_participants;
CREATE POLICY "participants_delete_own" ON conversation_participants FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Messages : uniquement dans mes conversations
DROP POLICY IF EXISTS "messages_select" ON messages;
CREATE POLICY "messages_select" ON messages FOR SELECT TO authenticated
  USING (is_conversation_member(conversation_id));
DROP POLICY IF EXISTS "messages_insert" ON messages;
CREATE POLICY "messages_insert" ON messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND is_conversation_member(conversation_id));
-- update : l'expediteur (modifier/supprimer) ou le destinataire (statut "lu")
DROP POLICY IF EXISTS "messages_update" ON messages;
CREATE POLICY "messages_update" ON messages FOR UPDATE TO authenticated
  USING (is_conversation_member(conversation_id));

-- Reactions
DROP POLICY IF EXISTS "reactions_select" ON message_reactions;
CREATE POLICY "reactions_select" ON message_reactions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM messages m WHERE m.id = message_id AND is_conversation_member(m.conversation_id)));
DROP POLICY IF EXISTS "reactions_insert" ON message_reactions;
CREATE POLICY "reactions_insert" ON message_reactions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "reactions_delete" ON message_reactions;
CREATE POLICY "reactions_delete" ON message_reactions FOR DELETE TO authenticated USING (user_id = auth.uid());

-- Statuts : visibles par moi et mes contacts, non expires
DROP POLICY IF EXISTS "statuses_select" ON statuses;
CREATE POLICY "statuses_select" ON statuses FOR SELECT TO authenticated
  USING (
    expires_at > now() AND (
      user_id = auth.uid()
      OR EXISTS (SELECT 1 FROM contacts c WHERE c.user_id = auth.uid() AND c.contact_id = statuses.user_id)
    )
  );
DROP POLICY IF EXISTS "statuses_insert" ON statuses;
CREATE POLICY "statuses_insert" ON statuses FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "statuses_delete" ON statuses;
CREATE POLICY "statuses_delete" ON statuses FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "status_views_select" ON status_views;
CREATE POLICY "status_views_select" ON status_views FOR SELECT TO authenticated
  USING (viewer_id = auth.uid() OR EXISTS (SELECT 1 FROM statuses s WHERE s.id = status_id AND s.user_id = auth.uid()));
DROP POLICY IF EXISTS "status_views_insert" ON status_views;
CREATE POLICY "status_views_insert" ON status_views FOR INSERT TO authenticated WITH CHECK (viewer_id = auth.uid());

-- Chaines : publiques en lecture, gerees par leur proprietaire
DROP POLICY IF EXISTS "channels_select" ON channels;
CREATE POLICY "channels_select" ON channels FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "channels_insert" ON channels;
CREATE POLICY "channels_insert" ON channels FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS "channels_update" ON channels;
CREATE POLICY "channels_update" ON channels FOR UPDATE TO authenticated USING (owner_id = auth.uid());
DROP POLICY IF EXISTS "channels_delete" ON channels;
CREATE POLICY "channels_delete" ON channels FOR DELETE TO authenticated USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "channel_subs_select" ON channel_subscribers;
CREATE POLICY "channel_subs_select" ON channel_subscribers FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "channel_subs_insert" ON channel_subscribers;
CREATE POLICY "channel_subs_insert" ON channel_subscribers FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "channel_subs_delete" ON channel_subscribers;
CREATE POLICY "channel_subs_delete" ON channel_subscribers FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "channel_posts_select" ON channel_posts;
CREATE POLICY "channel_posts_select" ON channel_posts FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "channel_posts_insert" ON channel_posts;
CREATE POLICY "channel_posts_insert" ON channel_posts FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND EXISTS (SELECT 1 FROM channels ch WHERE ch.id = channel_id AND ch.owner_id = auth.uid()));

-- Appels
DROP POLICY IF EXISTS "calls_select" ON calls;
CREATE POLICY "calls_select" ON calls FOR SELECT TO authenticated USING (is_conversation_member(conversation_id));
DROP POLICY IF EXISTS "calls_insert" ON calls;
CREATE POLICY "calls_insert" ON calls FOR INSERT TO authenticated
  WITH CHECK (caller_id = auth.uid() AND is_conversation_member(conversation_id));
DROP POLICY IF EXISTS "calls_update" ON calls;
CREATE POLICY "calls_update" ON calls FOR UPDATE TO authenticated USING (is_conversation_member(conversation_id));

-- --------------------------------------------------------------------------
-- 5. TEMPS REEL
-- --------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['messages', 'statuses', 'channels', 'channel_posts', 'conversations', 'conversation_participants', 'profiles', 'message_reactions'] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

-- --------------------------------------------------------------------------
-- 6. STOCKAGE (photos, videos, vocaux, avatars)
-- --------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public) VALUES
  ('chat-media', 'chat-media', true),
  ('status-media', 'status-media', true),
  ('channel-media', 'channel-media', true),
  ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "media_read" ON storage.objects;
CREATE POLICY "media_read" ON storage.objects FOR SELECT
  USING (bucket_id IN ('chat-media', 'status-media', 'channel-media', 'avatars'));
DROP POLICY IF EXISTS "media_upload" ON storage.objects;
CREATE POLICY "media_upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('chat-media', 'status-media', 'channel-media', 'avatars'));
DROP POLICY IF EXISTS "media_delete_own" ON storage.objects;
CREATE POLICY "media_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (owner = auth.uid());

-- --------------------------------------------------------------------------
-- 7. GROUPES + MODIFIER / SUPPRIMER (ancienne migration 002)
-- --------------------------------------------------------------------------
-- Un admin (ou le createur) d'un groupe peut retirer des membres
CREATE OR REPLACE FUNCTION is_conversation_admin(conv_id UUID) RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_id = conv_id AND user_id = auth.uid() AND role IN ('admin', 'owner')
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

DROP POLICY IF EXISTS "participants_delete_admin" ON conversation_participants;
CREATE POLICY "participants_delete_admin" ON conversation_participants FOR DELETE TO authenticated
  USING (is_conversation_admin(conversation_id));

-- Seul l'auteur peut modifier ou supprimer son message.
-- Les autres membres peuvent seulement changer le statut (distribue / lu).
CREATE OR REPLACE FUNCTION guard_message_update() RETURNS TRIGGER AS $$
BEGIN
  IF auth.uid() IS DISTINCT FROM OLD.sender_id AND (
       NEW.content IS DISTINCT FROM OLD.content
    OR NEW.media_url IS DISTINCT FROM OLD.media_url
    OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
    OR NEW.is_edited IS DISTINCT FROM OLD.is_edited
    OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
    OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
  ) THEN
    RAISE EXCEPTION 'Only the author can edit or delete this message';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_message_update_guard ON messages;
CREATE TRIGGER on_message_update_guard BEFORE UPDATE ON messages
  FOR EACH ROW EXECUTE FUNCTION guard_message_update();

-- Les reactions d'un message supprime disparaissent aussi
CREATE OR REPLACE FUNCTION clear_reactions_on_delete() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
    DELETE FROM message_reactions WHERE message_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_message_soft_delete ON messages;
CREATE TRIGGER on_message_soft_delete AFTER UPDATE ON messages
  FOR EACH ROW EXECUTE FUNCTION clear_reactions_on_delete();
