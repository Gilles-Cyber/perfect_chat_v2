# 🚀 Premium Chat App - User & Technical Guide

Welcome to your premium, real-time communication platform. This guide explains how the application functions, from its sleek UI to its powerful Supabase backend.

## 📱 User Features

### 1. Authentication & Onboarding
- **Sign Up/Login**: Securely enter the app using your email and password. Upon registration, a personalized profile is automatically created in the database.
- **Smart Redirect**: If you're already logged in, the app skips the login/onboarding screens and takes you straight to your chats.

### 2. Live Messaging
- **Real-Time Delivery**: Messages use **Postgres Changes (Websockets)**. When you send a message, it appears instantly on your friend's screen without them needing to refresh.
- **Media Sharing**: You can send **Photos** and **Videos**. 
    - Files are uploaded to secure Supabase Storage buckets.
    - They are served via public URLs, ensuring they load quickly for everyone in the chat.
- **Message Status**: Icons indicate if your message is `Sent` (✓), `Delivered` (✓✓), or `Read` (Blue ✓✓).

### 3. Finding & Adding Friends
- **Global Search**: Navigate to the **Contacts** tab and use the search bar. 
- **Start Chatting**: The app searches the entire database for matching names. Click **"Message"** on a profile to instantly create a new direct conversation.

### 4. Stories (Statuses)
- **Status Tray**: Your status and your friends' statuses appear at the top of the Home screen.
- **Posting**: Share a quick text update with a colorful background or upload a photo/video.
- **Lifecycle**: Statuses are designed to be ephemeral and will expire based on the database `expires_at` logic.

### 5. Channels & Broadcasts
- **Stay Informed**: Join channels to receive updates from admins.
- **Create Your Own**: Admins can broadcast text and images to all subscribers instantly.

---

## 🛠️ Performance & UX

### Real-Time Notifications
While you are active in the app, any incoming message from a contact will trigger a **Toast Notification** at the bottom of the screen. You'll see the sender's name and a snippet of the message.

### Premium Animations
- **Framer Motion**: The app uses sophisticated entering and exiting animations for a "premium" feel.
- **Glassmorphism**: Headers and navigation bars use backdrop blurring to feel modern and integrated with the theme.

---

## 🔒 Technical Infrastructure (Supabase)

The app relies on a robust relational schema:
- **`profiles`**: Stores user identity, avatar, and online status.
- **`conversations` & `participants`**: Manages direct and group chat relationships.
- **`messages`**: Persistent storage for all text and media links.
- **`storage buckets`**: 
    - `chat-media`: For private chat files.
    - `status-media`: For story/status files.
    - `channel-media`: For channel broadcast files.

---

## 🚀 Deployment (Vercel)
When you host this app on Vercel:
1. Ensure your `.env` variables (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) are added to the Vercel project settings.
2. The app will connect to your Supabase project globally, allowing you and your friends to chat from anywhere in the world!
