'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Play, Pause, RotateCcw, ArrowRight, Hourglass, CheckCircle, XCircle, Coffee, Cpu } from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

// --- TYPE DEFINITIONS ---

type ProcessState = 'New' | 'Ready' | 'Running' | 'Blocked' | 'Terminated';

type Process = {
  id: number;
  name: string;
  totalBurstTime: number;
  remainingBurstTime: number;
  state: ProcessState;
  ioFrequency: number; // How often an I/O event occurs (e.g., every N ticks)
  ioDuration: number;  // How long the I/O operation takes
  timeInCurrentState: number;
  ioCountdown: number;
  blockedDuration: number;
};

type EventLog = {
  time: number;
  message: string;
};

const STATE_COLORS: { [key in ProcessState]: string } = {
  New: 'bg-gray-400',
  Ready: 'bg-blue-500',
  Running: 'bg-green-500',
  Blocked: 'bg-yellow-500 text-yellow-900',
  Terminated: 'bg-red-500',
};

const STATE_ICONS: { [key in ProcessState]: React.ElementType } = {
    New: Plus,
    Ready: Hourglass,
    Running: Play,
    Blocked: Coffee,
    Terminated: XCircle,
}

// --- SIMULATION ENGINE ---

const TIME_SLICE = 4; // For Round Robin-like behavior

export default function ProcessManagementPage() {
  const { toast } = useToast();
  const [processes, setProcesses] = useState<Process[]>([]);
  const [newProcessName, setNewProcessName] = useState('');
  const [newProcessBurst, setNewProcessBurst] = useState('10');
  const [newProcessIoFreq, setNewProcessIoFreq] = useState('5');
  const [newProcessIoDur, setNewProcessIoDur] = useState('3');
  
  const [simulationTime, setSimulationTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);

  const readyQueue = useMemo(() => processes.filter(p => p.state === 'Ready'), [processes]);
  const runningProcess = useMemo(() => processes.find(p => p.state === 'Running'), [processes]);
  const blockedQueue = useMemo(() => processes.filter(p => p.state === 'Blocked'), [processes]);
  const terminatedProcesses = useMemo(() => processes.filter(p => p.state === 'Terminated'), [processes]);
  
  const addLog = (message: string) => {
    setEventLogs(prev => [{ time: simulationTime, message }, ...prev.slice(0, 99)]);
  };

  const createNewProcess = () => {
    const burst = parseInt(newProcessBurst);
    const ioFreq = parseInt(newProcessIoFreq);
    const ioDur = parseInt(newProcessIoDur);

    if (!newProcessName.trim()) {
      toast({ variant: 'destructive', title: "Process name cannot be empty." });
      return;
    }
    if (isNaN(burst) || burst <= 0) {
      toast({ variant: 'destructive', title: "Burst time must be a positive number." });
      return;
    }
    if (isNaN(ioFreq) || ioFreq <= 0) {
      toast({ variant: 'destructive', title: "I/O Frequency must be a positive number." });
      return;
    }
     if (isNaN(ioDur) || ioDur <= 0) {
      toast({ variant: 'destructive', title: "I/O Duration must be a positive number." });
      return;
    }

    const newProcess: Process = {
      id: Date.now(),
      name: newProcessName,
      totalBurstTime: burst,
      remainingBurstTime: burst,
      state: 'New',
      ioFrequency: ioFreq,
      ioDuration: ioDur,
      timeInCurrentState: 0,
      ioCountdown: ioFreq,
      blockedDuration: 0,
    };

    setProcesses(prev => [...prev, newProcess]);
    addLog(`Process ${newProcess.name} created.`);
    setNewProcessName('');
  };
  
  const resetSimulation = () => {
    setIsRunning(false);
    setSimulationTime(0);
    setProcesses([]);
    setEventLogs([]);
    setNewProcessName('');
    setNewProcessBurst('10');
    setNewProcessIoFreq('5');
    setNewProcessIoDur('3');
  };

  // The core simulation logic tick
  const runSimulationTick = useCallback(() => {
    setSimulationTime(t => t + 1);

    setProcesses(prevProcesses => {
      let processesCopy = JSON.parse(JSON.stringify(prevProcesses)) as Process[];
      let currentRunning = processesCopy.find(p => p.state === 'Running');
      
      // 1. Admit new processes to ready queue
      processesCopy.filter(p => p.state === 'New').forEach(p => {
        p.state = 'Ready';
        addLog(`Process ${p.name} is now Ready.`);
      });

      // 2. Handle blocked processes
      processesCopy.filter(p => p.state === 'Blocked').forEach(p => {
        p.blockedDuration++;
        if (p.blockedDuration >= p.ioDuration) {
          p.state = 'Ready';
          p.blockedDuration = 0;
          addLog(`Process ${p.name} finished I/O and is now Ready.`);
        }
      });

      // 3. Handle the running process
      if (currentRunning) {
        currentRunning.remainingBurstTime--;
        currentRunning.ioCountdown--;
        currentRunning.timeInCurrentState++;

        // Check for termination
        if (currentRunning.remainingBurstTime <= 0) {
          currentRunning.state = 'Terminated';
          currentRunning.remainingBurstTime = 0;
          addLog(`Process ${currentRunning.name} has Terminated.`);
          currentRunning = undefined;
        }
        // Check for I/O request
        else if (currentRunning.ioCountdown <= 0) {
          currentRunning.state = 'Blocked';
          currentRunning.ioCountdown = currentRunning.ioFrequency;
          addLog(`Process ${currentRunning.name} initiated I/O and is Blocked.`);
          currentRunning = undefined;
        }
        // Check for time slice preemption
        else if (currentRunning.timeInCurrentState >= TIME_SLICE) {
           currentRunning.state = 'Ready';
           addLog(`Process ${currentRunning.name} was preempted and is now Ready.`);
           currentRunning = undefined;
        }
      }

      // 4. Dispatch a new process if CPU is idle and ready queue is not empty
      if (!currentRunning) {
        const readyProcs = processesCopy.filter(p => p.state === 'Ready').sort((a,b) => a.id - b.id);
        if (readyProcs.length > 0) {
          const processToRun = readyProcs[0];
          processToRun.state = 'Running';
          processToRun.timeInCurrentState = 0;
          addLog(`Process ${processToRun.name} is now Running.`);
        }
      }
      return processesCopy;
    });
  }, []);

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(runSimulationTick, 1000);
    return () => clearInterval(timer);
  }, [isRunning, runSimulationTick]);


  const renderProcessCard = (process: Process) => {
    const Icon = STATE_ICONS[process.state];
    return (
        <Card key={process.id} className="p-3">
            <div className="flex justify-between items-start">
                <div className="font-bold">{process.name}</div>
                <Badge variant="secondary" className={`${STATE_COLORS[process.state]} text-white`}>
                    <Icon className="w-3 h-3 mr-1" />
                    {process.state}
                </Badge>
            </div>
            <div className="text-xs text-muted-foreground mt-2">
                <p>Time Left: {process.remainingBurstTime}s</p>
                {process.state === 'Running' && <p>I/O in: {process.ioCountdown}s</p>}
                {process.state === 'Blocked' && <p>I/O ends in: {process.ioDuration - process.blockedDuration}s</p>}
            </div>
            <div className="w-full bg-muted rounded-full h-2.5 mt-2">
                <div className={`${STATE_COLORS['Running']} h-2.5 rounded-full`} style={{ width: `${(process.totalBurstTime - process.remainingBurstTime) / process.totalBurstTime * 100}%` }}></div>
            </div>
        </Card>
    );
  };


  return (
    <div className="grid gap-8">
      {/* --- CONTROLS --- */}
      <Card>
        <CardHeader>
          <CardTitle>Process Management Simulator</CardTitle>
          <CardDescription>Create processes and run the simulation to see their lifecycle.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold">Create New Process</h4>
                <div className="grid grid-cols-2 gap-4">
                    <Input placeholder="Process Name" value={newProcessName} onChange={e => setNewProcessName(e.target.value)} />
                    <Input type="number" placeholder="Burst Time" value={newProcessBurst} onChange={e => setNewProcessBurst(e.target.value)} />
                </div>
                 <div className="grid grid-cols-2 gap-4">
                    <Input type="number" placeholder="I/O Frequency" value={newProcessIoFreq} onChange={e => setNewProcessIoFreq(e.target.value)} />
                    <Input type="number" placeholder="I/O Duration" value={newProcessIoDur} onChange={e => setNewProcessIoDur(e.target.value)} />
                </div>
                <Button onClick={createNewProcess} className="w-full"><Plus className="mr-2 h-4 w-4" /> Add Process</Button>
            </div>
             <div className="space-y-4 p-4 border rounded-lg flex flex-col justify-between">
                 <h4 className="font-semibold">Simulation Control</h4>
                 <div className="text-center">
                    <p className="text-sm text-muted-foreground">Simulation Time</p>
                    <p className="text-4xl font-bold">{simulationTime}s</p>
                 </div>
                 <div className="flex gap-2">
                    <Button onClick={() => setIsRunning(!isRunning)} className="w-full">
                        {isRunning ? <><Pause className="mr-2 h-4 w-4" /> Pause</> : <><Play className="mr-2 h-4 w-4" /> Start</>}
                    </Button>
                    <Button onClick={resetSimulation} variant="destructive" className="w-full"><RotateCcw className="mr-2 h-4 w-4" /> Reset</Button>
                 </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* --- VISUALIZATION --- */}
       {processes.length > 0 && (
        <Card>
            <CardHeader>
                <CardTitle>Process States</CardTitle>
                 <CardDescription>Time Slice for Preemption: {TIME_SLICE}s</CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-12 gap-4">
                <div className="md:col-span-8 space-y-6">
                    {/* CPU */}
                    <div className="p-4 rounded-lg bg-muted">
                        <h4 className="font-semibold mb-2 flex items-center"><Cpu className="mr-2"/> CPU</h4>
                        <div className="min-h-[120px] p-2 border-2 border-dashed rounded-lg flex items-center justify-center">
                            {runningProcess ? renderProcessCard(runningProcess) : <p className="text-muted-foreground">Idle</p>}
                        </div>
                    </div>
                    {/* Ready & Blocked Queues */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-lg bg-muted">
                             <h4 className="font-semibold mb-2 flex items-center"><Hourglass className="mr-2"/> Ready Queue</h4>
                            <div className="min-h-[150px] p-2 border-2 border-dashed rounded-lg space-y-2">
                                {readyQueue.length > 0 ? readyQueue.map(renderProcessCard) : <p className="text-muted-foreground text-center pt-10">Empty</p>}
                            </div>
                        </div>
                         <div className="p-4 rounded-lg bg-muted">
                             <h4 className="font-semibold mb-2 flex items-center"><Coffee className="mr-2"/> Blocked Queue</h4>
                            <div className="min-h-[150px] p-2 border-2 border-dashed rounded-lg space-y-2">
                                {blockedQueue.length > 0 ? blockedQueue.map(renderProcessCard) : <p className="text-muted-foreground text-center pt-10">Empty</p>}
                            </div>
                        </div>
                    </div>
                    {/* Terminated */}
                     <div className="p-4 rounded-lg bg-muted">
                        <h4 className="font-semibold mb-2 flex items-center"><XCircle className="mr-2"/> Terminated</h4>
                        <div className="min-h-[50px] p-2 border-2 border-dashed rounded-lg flex flex-wrap gap-2 items-center">
                            {terminatedProcesses.length > 0 ? terminatedProcesses.map(p => (
                                <Badge key={p.id} variant="outline" className="font-mono">{p.name}</Badge>
                            )) : <p className="text-muted-foreground">Empty</p>}
                        </div>
                    </div>
                </div>

                {/* Event Log */}
                <div className="md:col-span-4">
                    <div className="p-4 rounded-lg bg-muted h-full">
                        <h4 className="font-semibold mb-2">Event Log</h4>
                        <Separator />
                        <div className="h-[450px] overflow-y-auto flex flex-col-reverse mt-2 space-y-2 space-y-reverse">
                            {eventLogs.map((log, i) => (
                                <div key={i} className="text-xs p-2 bg-background rounded">
                                    <span className="font-bold text-primary mr-2">T={log.time}:</span>
                                    <span>{log.message}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
      )}
    </div>
  );
}
