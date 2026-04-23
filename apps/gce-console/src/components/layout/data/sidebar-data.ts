import {
  AudioWaveform,
  Bell,
  Bug,
  Command,
  Construction,
  FileX,
  GalleryVerticalEnd,
  HelpCircle,
  LayoutDashboard,
  ListTodo,
  Lock,
  MessagesSquare,
  Monitor,
  Package,
  Palette,
  ServerOff,
  Settings,
  ShieldCheck,
  UserCog,
  UserX,
  Users,
  Wrench,
} from 'lucide-react'
import { ClerkLogo } from '@/assets/clerk-logo'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'satnaing',
    email: 'satnaingdev@gmail.com',
    avatar: '/avatars/shadcn.jpg',
  },
  children: [
    {
      name: 'Gce Console',
      logo: Command,
      plan: 'Vite + ShadcnUI',
    },
    {
      name: 'Acme Inc',
      logo: GalleryVerticalEnd,
      plan: 'Enterprise',
    },
    {
      name: 'Acme Corp.',
      logo: AudioWaveform,
      plan: 'Startup',
    },
  ],
  navGroups: [
    {
      name: 'General',
      children: [
        {
          name: 'Dashboard',
          link_url: '/',
          icon: LayoutDashboard,
        },
        {
          name: 'Tasks',
          link_url: '/tasks',
          icon: ListTodo,
        },
        {
          name: 'Apps',
          link_url: '/apps',
          icon: Package,
        },
        {
          name: 'Chats',
          link_url: '/chats',
          badge: '3',
          icon: MessagesSquare,
        },
        {
          name: 'Users',
          link_url: '/users',
          icon: Users,
        },
        {
          name: 'Secured by Clerk',
          icon: ClerkLogo,
          children: [
            {
              name: 'Sign In',
              link_url: '/clerk/sign-in',
            },
            {
              name: 'Sign Up',
              link_url: '/clerk/sign-up',
            },
            {
              name: 'User Management',
              link_url: '/clerk/user-management',
            },
          ],
        },
      ],
    },
    {
      name: 'Pages',
      children: [
        {
          name: 'Auth',
          icon: ShieldCheck,
          children: [
            {
              name: 'Sign In',
              link_url: '/sign-in',
            },
            {
              name: 'Sign In (2 Col)',
              link_url: '/sign-in-2',
            },
            {
              name: 'Sign Up',
              link_url: '/sign-up',
            },
            {
              name: 'Forgot Password',
              link_url: '/forgot-password',
            },
            {
              name: 'OTP',
              link_url: '/otp',
            },
          ],
        },
        {
          name: 'Errors',
          icon: Bug,
          children: [
            {
              name: 'Unauthorized',
              link_url: '/errors/unauthorized',
              icon: Lock,
            },
            {
              name: 'Forbidden',
              link_url: '/errors/forbidden',
              icon: UserX,
            },
            {
              name: 'Not Found',
              link_url: '/errors/not-found',
              icon: FileX,
            },
            {
              name: 'Internal Server Error',
              link_url: '/errors/internal-server-error',
              icon: ServerOff,
            },
            {
              name: 'Maintenance Error',
              link_url: '/errors/maintenance-error',
              icon: Construction,
            },
          ],
        },
      ],
    },
    {
      name: 'Other',
      children: [
        {
          name: 'Settings',
          icon: Settings,
          children: [
            {
              name: 'Profile',
              link_url: '/settings',
              icon: UserCog,
            },
            {
              name: 'Account',
              link_url: '/settings/account',
              icon: Wrench,
            },
            {
              name: 'Appearance',
              link_url: '/settings/appearance',
              icon: Palette,
            },
            {
              name: 'Notifications',
              link_url: '/settings/notifications',
              icon: Bell,
            },
            {
              name: 'Display',
              link_url: '/settings/display',
              icon: Monitor,
            },
          ],
        },
        {
          name: 'Help Center',
          link_url: '/help-center',
          icon: HelpCircle,
        },
      ],
    },
  ],
}
