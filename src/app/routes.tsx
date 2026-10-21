import { createBrowserRouter } from 'react-router';
import { Splash } from './screens/Splash';
import { Onboarding } from './screens/Onboarding';
import { Login } from './screens/Login';
import { Signup } from './screens/Signup';
import { Home } from './screens/Home';
import { Chat } from './screens/Chat';
import { Profile } from './screens/Profile';
import { Contacts } from './screens/Contacts';
import { Channels } from './screens/Channels';
import { ChannelView } from './screens/ChannelView';
import { Settings } from './screens/Settings';
import { MediaGallery } from './screens/MediaGallery';
import { Status } from './screens/Status';
import { StatusesList } from './screens/StatusesList';
import { requireAuth } from './components/RequireAuth';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Splash,
  },
  {
    path: '/onboarding',
    Component: Onboarding,
  },
  {
    path: '/login',
    Component: Login,
  },
  {
    path: '/signup',
    Component: Signup,
  },
  {
    path: '/home',
    Component: requireAuth(Home),
  },
  {
    path: '/chat/:id',
    Component: requireAuth(Chat),
  },
  {
    path: '/profile/:id?',
    Component: requireAuth(Profile),
  },
  {
    path: '/contacts',
    Component: requireAuth(Contacts),
  },
  {
    path: '/channels',
    Component: requireAuth(Channels),
  },
  {
    path: '/channel/:id',
    Component: requireAuth(ChannelView),
  },
  {
    path: '/settings',
    Component: requireAuth(Settings),
  },
  {
    path: '/gallery',
    Component: requireAuth(MediaGallery),
  },
  {
    path: '/status/:userId',
    Component: requireAuth(Status),
  },
  {
    path: '/statuses',
    Component: requireAuth(StatusesList),
  },
]);
