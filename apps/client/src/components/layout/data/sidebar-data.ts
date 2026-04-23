import appConfig from '@/config/app'
import {
  AudioWaveform,
  Command,
  GalleryVerticalEnd,
  LayoutDashboard,
  UserCog,
  Users,
  User,
  MenuIcon,
  Orbit,
  Tag,
  Dice1Icon,
  Origami,
  SettingsIcon,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'satnaing',
    email: 'satnaingdev@gmail.com',
    avatar: '/avatars/shadcn.jpg',
  },
  children: [
    {
      name: appConfig.name,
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
      name: '系统管理',
      children: [
        {
          name: '用户管理',
          link_url: '/sys-user',
          icon: Users,
        },
        {
          name: '角色管理',
          link_url: '/sys-role',
          icon: UserCog,
        },
        {
          name: '组织人员管理',
          link_url: '/org-tree',
          icon: Origami,
        },
        {
          name: '字典管理',
          link_url: '/sys-dict',
          icon: Dice1Icon,
        },
        {
          name: '系统配置',
          link_url: '/sys-config',
          icon: SettingsIcon,
        },
        {
          name: '人员标签管理',
          link_url: '/user-tag',
          icon: Tag,
        },
        {
          name: '新建标签',
          link_url: '/user-tag/view',
          icon: Tag,
          show: false,
        },
        {
          name: '标签类型管理',
          link_url: '/tag-type',
          icon: Tag,
        },
        {
          name: '空间管理',
          icon: Orbit,
          children: [
            {
              name: '空间成员管理',
              link_url: '/space/member',
              icon: User,
            },
            {
              name: '空间角色管理',
              link_url: '/space/role',
              icon: User,
            },
          ],
        },
      ],
    },
    {
      name: '运管中心',
      children: [
        {
          name: '菜单管理',
          link_url: '/menu',
          icon: MenuIcon,
        },
        // {
        //   name: '菜单排序',
        //   link_url: '/menu/sort',
        //   icon: MenuIcon,
        // },
        {
          name: '内置用户管理',
          link_url: '/sys-inner-user',
          icon: MenuIcon,
        },
        {
          name: '内置系统角色',
          link_url: '/sys-inner-role',
          icon: MenuIcon,
        },
        {
          name: '内置空间角色',
          link_url: '/inner-space-role',
          icon: MenuIcon,
        },
        {
          name: '可用范围管理',
          link_url: '/visible-range',
          icon: MenuIcon,
        },
        {
          name: '团队空间管理',
          link_url: '/team-space',
          icon: MenuIcon,
        },
      ],
    },
    {
      name: 'General',
      children: [
        {
          name: 'Dashboard',
          link_url: '/',
          icon: LayoutDashboard,
        },
      ],
    },
  ],
}
