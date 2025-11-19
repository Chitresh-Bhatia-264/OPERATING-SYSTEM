'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import {
  Activity,
  Cpu,
  Disc,
  Folder,
  Layers3,
  Lock,
  MemoryStick,
  Plug,
  Terminal,
} from 'lucide-react';

const mainNav = [
  {
    label: 'Simulators',
    items: [
      {
        href: '/cpu-scheduling',
        label: 'CPU Scheduling',
        icon: Cpu,
      },
      {
        href: '/memory-management',
        label: 'Memory Management',
        icon: MemoryStick,
      },
      {
        href: '/process-management',
        label: 'Process Management',
        icon: Activity,
      },
      {
        href: '/deadlock-prevention',
        label: 'Deadlock Prevention',
        icon: Lock,
      },
      {
        href: '/disk-scheduling',
        label: 'Disk Scheduling',
        icon: Disc,
      },
    ],
  },
  {
    label: 'Explorers & Tools',
    items: [
      {
        href: '/linux-command-shell',
        label: 'Linux Command Shell',
        icon: Terminal,
      },
     
    ],
  },
  {
    label: 'Core Concepts',
    items: [
      {
        href: '/io-systems',
        label: 'I/O System',
        icon: Plug,
      },
    ],
  },
];

export default function Sidenav() {
  const pathname = usePathname();

  return (
    <>
      <SidebarHeader>
        <Link href="/dashboard" className="flex items-center gap-2">
          <Layers3 className="w-6 h-6 text-primary" />
          <span className="text-lg font-semibold">OSVerse</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {mainNav.map((group, index) => (
          <SidebarGroup key={group.label}>
            {index > 0 && <SidebarSeparator />}
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <Link href={item.href}>
                    <SidebarMenuButton
                      isActive={pathname.startsWith(item.href)}
                      tooltip={item.label}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </Link>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </>
  );
}
