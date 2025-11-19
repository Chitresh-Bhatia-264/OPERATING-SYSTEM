'use client';

import { useState, useEffect } from 'react';
import { Layers3, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Cpu,
  MemoryStick,
  Activity,
  Lock,
  Disc,
  Terminal,
  Plug,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Feature = {
  title: string;
  description: string;
  icon: LucideIcon;
};

const features: Feature[] = [
  {
    title: 'CPU Scheduling',
    description: 'Simulate various scheduling algorithms.',
    icon: Cpu,
  },
  {
    title: 'Memory Management',
    description: 'Visualize memory allocation techniques.',
    icon: MemoryStick,
  },
  {
    title: 'Process Management',
    description: 'Explore the process lifecycle.',
    icon: Activity,
  },
  {
    title: 'Deadlock Prevention',
    description: "Implement Banker's algorithm.",
    icon: Lock,
  },
  {
    title: 'Disk Scheduling',
    description: 'Animate disk head movements.',
    icon: Disc,
  },
  {
    title: 'Linux Command Shell',
    description: 'Practice CLI skills in a safe environment.',
    icon: Terminal,
  },
  {
    title: 'I/O Systems',
    description: 'Compare Polling, Interrupts, and DMA.',
    icon: Plug,
  },
];

export default function LandingPage() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setStep(1);
    }, 2500); // Duration of the initial splash screen animation

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background">
      {/* Background Gradient Animation */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-background"></div>
        <div className="absolute bottom-0 left-[-20%] right-0 top-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-primary/10 to-accent/5 blur-3xl animate-[spin_20s_linear_infinite]"></div>
        <div className="absolute bottom-[-20%] right-[-20%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-accent/10 to-primary/5 blur-3xl animate-[spin_25s_linear_infinite_reverse]"></div>
        <div className="absolute bottom-[30%] left-[25%] h-[300px] w-[300px] rounded-full bg-gradient-to-br from-primary/5 to-accent/5 blur-3xl animate-[spin_15s_linear_infinite]"></div>
      </div>

      {/* Splash Screen */}
      <div
        className={cn(
          'absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-background transition-opacity duration-1000',
          step > 0 ? 'opacity-0 pointer-events-none' : 'opacity-100'
        )}
      >
        <div className="relative">
          <Layers3 className="h-24 w-24 text-primary animate-pulse" />
           <div className="absolute inset-0 rounded-full bg-primary/20 blur-2xl animate-pulse delay-500"></div>
        </div>
        <h1 className="text-5xl font-bold tracking-tighter text-foreground">
          OSVerse
        </h1>
        <p className="text-lg text-muted-foreground">
          Your universe of Operating Systems.
        </p>
      </div>

      {/* Main Content */}
      <div
        className={cn(
          'relative z-10 flex min-h-screen flex-col items-center justify-center p-4 transition-opacity duration-1000',
          step === 1 ? 'opacity-100' : 'opacity-0'
        )}
      >
        <div className="w-full max-w-5xl">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight md:text-6xl animate-in fade-in slide-in-from-bottom-5 duration-700">
              Discover the Core of Computing
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground animate-in fade-in slide-in-from-bottom-5 duration-700" style={{ animationDelay: '200ms' }}>
              OSVerse ek interactive platform hai jo complex Operating System concepts ko simple aur interesting banata hai
            </p>
          </div>

          <div className="mt-12 animate-in fade-in slide-in-from-bottom-5 duration-700" style={{ animationDelay: '400ms' }}>
            <div className="relative">
              <div className="absolute -top-8 bottom-0 left-0 w-24 z-10 bg-gradient-to-r from-background to-transparent"></div>
              <div className="absolute -top-8 bottom-0 right-0 w-24 z-10 bg-gradient-to-l from-background to-transparent"></div>
              <div className="relative w-full overflow-x-auto pb-8">
                 <div className="inline-flex w-max animate-marquee gap-6">
                    {features.concat(features).map((feature, index) => (
                        <Card key={index} className="w-64 shrink-0 bg-card/60 backdrop-blur-md border-card-foreground/10 hover:-translate-y-1 transition-transform duration-300">
                            <CardHeader>
                                <div className="p-3 rounded-lg bg-primary/10 w-fit">
                                    <feature.icon className="w-6 h-6 text-primary" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <CardTitle className="text-lg">{feature.title}</CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">{feature.description}</p>
                            </CardContent>
                        </Card>
                    ))}
                 </div>
              </div>
            </div>
          </div>

          <div className="mt-12 text-center animate-in fade-in slide-in-from-bottom-5 duration-700" style={{ animationDelay: '600ms' }}>
            <Link href="/dashboard">
              <Button size="lg" className="group">
                Launch Dashboard
                <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
