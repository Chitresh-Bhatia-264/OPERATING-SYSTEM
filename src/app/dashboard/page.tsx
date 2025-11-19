import Link from 'next/link';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Activity,
  Cpu,
  Disc,
  Lock,
  MemoryStick,
  Plug,
  Terminal,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type Feature = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

const features: Feature[] = [
  {
    title: 'CPU Scheduling',
    description: 'Simulate FCFS, SJF, SRTF, Priority, and Round Robin algorithms.',
    href: '/cpu-scheduling',
    icon: Cpu,
  },
  {
    title: 'Memory Management',
    description: 'Visualize Paging, Segmentation, and Contiguous Allocation.',
    href: '/memory-management',
    icon: MemoryStick,
  },
  {
    title: 'Process Management',
    description: 'Explore process states, context switching, and PCB viewer.',
    href: '/process-management',
    icon: Activity,
  },
  {
    title: 'Deadlock Prevention',
    description: "Simulate Banker's algorithm and classic synchronization problems.",
    href: '/deadlock-prevention',
    icon: Lock,
  },
  {
    title: 'Disk Scheduling',
    description: 'Animate FCFS, SSTF, SCAN, and C-SCAN disk head movements.',
    href: '/disk-scheduling',
    icon: Disc,
  },
  {
    title: 'Linux Command Shell',
    description: 'Practice your Linux command-line skills in a safe environment.',
    href: '/linux-command-shell',
    icon: Terminal,
  },
  {
    title: 'I/O Systems',
    description: 'Learn about device drivers, interrupts, DMA, and more.',
    href: '/io-systems',
    icon: Plug,
  },
];

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">OSVerse Dashboard</h1>
        <p className="text-muted-foreground">
          Your interactive gateway to understanding Operating Systems.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, index) => (
          <Link href={feature.href} key={feature.title}>
            <Card
              className="h-full transform-gpu transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-2xl bg-card/60 backdrop-blur-md border-card-foreground/10 animate-in fade-in slide-in-from-bottom-5"
              style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'backwards' }}
            >
              <CardHeader className="flex flex-row items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <CardTitle>{feature.title}</CardTitle>
                  <CardDescription className="mt-1">
                    {feature.description}
                  </CardDescription>
                </div>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
