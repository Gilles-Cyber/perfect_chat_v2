# 💬 Perfect Chat — Feature Guide

**Perfect Chat** is a premium, modern messaging application built with React, Vite, Supabase, and Framer Motion. It is designed to feel native and polished on all devices, with real-time features and a beautiful UI.

---

## 🚀 Core Messaging

### Real-Time Chat
- Send and receive messages instantly using **Supabase Realtime** subscriptions.
- Messages show delivery status ticks: **Sent (✓)**, **Delivered (✓✓)**, and **Read (✓✓ blue)**.
- Typing indicators show when the other person is actively typing.

### Swipe-to-Reply
- Simply **swipe a message** left or right to trigger a quick reply to that specific message.
- A reply preview appears above your input box, clearly showing the original content.
- Replies are nested inside the outgoing message bubble for easy context.

### Voice Notes
- Hold the **Mic button** in any chat to start recording a voice note.
- A live animated recording indicator shows the elapsed time.
- An on-screen **Cancel (trash)** button lets you discard a recording before sending.
- Recorded audio is uploaded and stored via Supabase Storage.

### Custom Audio Player
- Voice notes play with a premium **animated waveform visualizer** instead of a plain audio bar.
- Waveform bars pulse and animate in sync with playback.
- Tap anywhere on the waveform to **scrub to that position** in the audio.

### Media Sharing
- Attach and send **images and videos** directly from your gallery.
- A thumbnail preview appears before sending, with an option to cancel.

---

## 🤖 AI Features (ChatFlow AI)

### Smart Replies
- After receiving a message, 3 context-aware **reply suggestions** appear above the input box.
- Powered by pattern matching on the incoming message's content.
- Tap a chip to instantly pre-fill your text reply.

### Chat Summarizer
- Tap the ✨ **Sparkles icon** in the chat header to run an AI summary of the conversation.
- The summary appears as a rich toast notification with an overview of what was discussed.

---

## 🖼️ Media Viewer

When you tap an image or video in a chat, it opens in a full-screen **Media Viewer** with:
- **Zoom In / Out** controls.
- **Download** — saves the file to your local storage.
- **Share** — uses the native OS sharing sheet (Web Share API).

---

## 📱 Progressive Web App (PWA)

- Perfect Chat is fully **installable** as a PWA on Android, iOS, and Desktop.
- Go to **Settings → Support → Install App** to trigger the native browser install prompt.
- After installation, it runs as a standalone app with its own icon and full-screen experience.
- A **Service Worker** caches assets for offline access and fast loads.
- App **badge counts** show unread messages on the icon when installed.

---

## 📞 Calls (Simulated UI)

- Tap the **Phone icon** to start an Audio Call overlay.
- Tap the **Video icon** to start a Video Call overlay.
- The call screen features:
  - Caller name and avatar.
  - Call status ("Calling..." → live duration timer).
  - Controls: **Mute**, **Toggle Video**, and **End Call**.
  - A dynamic blurred backdrop for video calls.

---

## 🗣️ Statuses

- Post **photo, video, or text** statuses for your contacts to see (similar to WhatsApp Stories).
- Statuses auto-advance and display a **progress bar** per item.
- Your contacts' statuses appear in the Home screen and the dedicated Statuses screen.
- Text statuses support custom **background colors**.
- Statuses are uploaded to **Supabase Storage** and are visible to all mutual contacts.
- Uploading shows a live **loading → success toast** notification.

---

## 📣 Channels

- Browse and subscribe to public **Channels** from the Channels screen.
- Channel admins can **create channels** and post media content.
- Posts display a **view count** and chronological feed.
- Real-time subscriptions keep posts up-to-date.

---

## 👤 User Profiles & Contacts

- View a user's full profile tapping their avatar in chat.
- **Search globally** for users by name directly from the Home screen.
- Start a new conversation from the Contacts screen.
- Contacts are synced bidirectionally using Supabase.

---

## ⚙️ Settings

- **Edit Profile**: update your name, bio, phone, and avatar photo.
- **Theme Toggle**: switch between Dark and Light modes instantly.
- **Language**: toggle between English and French app-wide.
- **Privacy** and **Notifications** (UI ready for expansion).
- **Install App**: trigger PWA installation directly from settings.

---

## 🎨 Design & UX

- Built with a **glassmorphism + gradient** design system.
- Smooth **Framer Motion** animations throughout — enter/exit, hover, tap.
- Vibrant primary-to-secondary gradients on all headers and FABs.
- **Micro-interactions** everywhere: scale, hover highlights, shimmer effects.
- Fully **responsive** — works seamlessly on mobile and desktop.
- **Dark/Light** theme with a consistent custom design token system.

---

## 🛠️ Tech Stack

| Technology | Role |
|---|---|
| **React + Vite** | Frontend framework and build tool |
| **TypeScript** | Type safety |
| **Supabase** | Backend: Auth, Database (PostgreSQL), Storage, Realtime |
| **Framer Motion** | Animations |
| **Lucide Icons** | Icon library |
| **vite-plugin-pwa** | PWA Service Worker & Manifest |
| **Sonner** | Toast notifications |
| **Tailwind CSS** | Styling system |

---

*Built with ❤️ — Perfect Chat © 2026*
