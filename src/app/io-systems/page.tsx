'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Cpu, HardDrive, MemoryStick, Play, Pause, RotateCcw } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

// --- TYPE DEFINITIONS ---

type IoTechnique = 'polling' | 'interrupt' | 'dma';

type SimulationState = {
  cpuBusy: boolean;
  cpuTask: string;
  deviceBusy: boolean;
  deviceTask: string;
  transferProgress: number; // 0 to 100
  logs: string[];
  step: number;
  isRunning: boolean;
  isComplete: boolean;
};

const INITIAL_SIMULATION_STATE: SimulationState = {
  cpuBusy: false,
  cpuTask: 'Idle',
  deviceBusy: false,
  deviceTask: 'Idle',
  transferProgress: 0,
  logs: [],
  step: 0,
  isRunning: false,
  isComplete: false,
};

const STEPS_FOR_TRANSFER = 10;
const POLLING_CHECK_INTERVAL = 2;

// --- MAIN PAGE COMPONENT ---

export default function IoSystemsPage() {
  const [technique, setTechnique] = useState<IoTechnique>('polling');
  const [simState, setSimState] = useState<SimulationState>(INITIAL_SIMULATION_STATE);

  const addLog = useCallback((log: string) => {
    setSimState(prev => ({
        ...prev,
        logs: [`[T=${prev.step}] ${log}`, ...prev.logs.slice(0, 14)]
    }));
  }, []);

  const resetSimulation = useCallback(() => {
    setSimState(INITIAL_SIMULATION_STATE);
  }, []);

  const runSimulationTick = useCallback(() => {
    setSimState(prev => {
      if (!prev.isRunning || prev.isComplete) return prev;

      let newState = { ...prev, step: prev.step + 1 };
      
      switch (technique) {
        // --- POLLING LOGIC ---
        case 'polling':
          // Device is processing the "read"
          if (newState.deviceTask === 'Reading Data') {
            newState.transferProgress += 100 / STEPS_FOR_TRANSFER;
            newState.deviceBusy = true;
            if (newState.transferProgress >= 100) {
              newState.deviceTask = 'Data Ready';
              newState.deviceBusy = false;
               addLog('I/O device finished reading. Data is ready.');
            }
          }

          // CPU's turn
          if (newState.deviceTask === 'Data Ready') {
             newState.cpuTask = 'Transferring Data from Device';
             newState.cpuBusy = true;
             newState.transferProgress = 0; // Reset for next phase
             newState.deviceTask = 'Transferring';
             addLog('CPU found data ready, starting transfer.');
          } else if (newState.deviceTask === 'Transferring') {
             newState.transferProgress += 25; // Faster transfer to memory
             newState.cpuTask = `Transferring... ${newState.transferProgress}%`;
             if(newState.transferProgress >= 100) {
                newState.cpuTask = 'Idle';
                newState.cpuBusy = false;
                newState.deviceTask = 'Idle';
                newState.isComplete = true;
                addLog('CPU finished transferring data to memory.');
             }
          }
          // CPU is polling
          else if(newState.deviceTask === 'Reading Data') {
            if (newState.step % POLLING_CHECK_INTERVAL === 0) {
              newState.cpuBusy = true;
              newState.cpuTask = 'Polling I/O Device';
              addLog('CPU polls device: "Are you done yet?"');
            } else {
              newState.cpuBusy = false;
              newState.cpuTask = 'Executing Other Tasks';
            }
          }
          break;

        // --- INTERRUPT LOGIC ---
        case 'interrupt':
           if (newState.deviceTask === 'Reading Data') {
                newState.transferProgress += 100 / STEPS_FOR_TRANSFER;
                newState.deviceBusy = true;
                newState.cpuBusy = false;
                newState.cpuTask = 'Executing Other Tasks'; // CPU is free
                if (newState.transferProgress >= 100) {
                    newState.deviceTask = 'Data Ready';
                    newState.deviceBusy = false;
                    addLog('I/O device finished reading. Sending interrupt...');
                }
            } else if (newState.deviceTask === 'Data Ready') {
                // The interrupt is handled in this tick
                newState.cpuTask = 'Handling Interrupt & Transferring Data';
                newState.cpuBusy = true;
                newState.transferProgress = 0; // Reset for next phase
                newState.deviceTask = 'Transferring';
                addLog('CPU received interrupt, begins data transfer.');
            } else if (newState.deviceTask === 'Transferring') {
                newState.transferProgress += 25;
                newState.cpuTask = `Transferring... ${newState.transferProgress}%`;
                if(newState.transferProgress >= 100) {
                    newState.cpuTask = 'Idle';
                    newState.cpuBusy = false;
                    newState.deviceTask = 'Idle';
                    newState.isComplete = true;
                    addLog('CPU finished data transfer and returns to tasks.');
                }
            }
          break;

        // --- DMA LOGIC ---
        case 'dma':
            if(newState.deviceTask === 'DMA Transfer Active') {
                newState.deviceBusy = true;
                newState.cpuBusy = false; // CPU is free during DMA
                newState.cpuTask = 'Executing Other Tasks';
                newState.transferProgress += 100 / STEPS_FOR_TRANSFER;
                if (newState.transferProgress >= 100) {
                    newState.deviceTask = 'DMA Complete';
                    newState.deviceBusy = false;
                    addLog('DMA controller finished transfer. Sending interrupt...');
                }
            } else if (newState.deviceTask === 'DMA Complete') {
                newState.cpuTask = 'Handling DMA Interrupt';
                newState.cpuBusy = true;
                newState.isComplete = true;
                addLog('CPU acknowledges DMA completion. Data is in memory.');
                 // Keep CPU busy for one tick to show acknowledgment
                setTimeout(() => setSimState(s => ({...s, cpuBusy: false, cpuTask: 'Idle'})), 500);
            }
          break;
      }

      return newState;
    });
  }, [technique, addLog]);

  const startSimulation = () => {
    resetSimulation();
    let initialState = { ...INITIAL_SIMULATION_STATE, isRunning: true, step: 0 };
    
    setSimState(prev => {
      const logs = [`[T=0] Simulation started for ${technique.toUpperCase()}.`];
      switch (technique) {
        case 'polling':
        case 'interrupt':
          addLog('CPU requests data from I/O device.');
          initialState.deviceTask = 'Reading Data';
          initialState.deviceBusy = true;
          break;
        case 'dma':
          addLog('CPU instructs DMA controller to transfer data.');
          initialState.cpuTask = 'Setting up DMA';
          initialState.cpuBusy = true;
          // After one tick, DMA takes over
          setTimeout(() => {
            setSimState(s => {
                addLog('DMA controller takes over the bus.');
                return {...s, cpuTask: 'Idle', cpuBusy: false, deviceTask: 'DMA Transfer Active'}
            });
          }, 1000);
          break;
      }
      return {...initialState, logs: [logs[0]]};
    });
  };

  useEffect(() => {
    if (!simState.isRunning) return;
    const timer = setInterval(runSimulationTick, 1000);
    return () => clearInterval(timer);
  }, [simState.isRunning, runSimulationTick]);
  
  const explanations = {
    polling: "The CPU repeatedly checks the I/O device's status. This is simple but wastes a lot of CPU cycles, as the CPU is stuck in a busy-wait loop.",
    interrupt: "The CPU starts the I/O and then works on other tasks. The I/O device sends an interrupt signal to the CPU when it's finished, only then does the CPU handle the data.",
    dma: "The CPU delegates the data transfer to a special DMA controller. The CPU is free until the entire block of data is transferred, at which point the DMA controller sends a single interrupt."
  };

  return (
    <div className="grid gap-8">
      <Card>
        <CardHeader>
          <CardTitle>I/O Systems Simulator</CardTitle>
          <CardDescription>
            Visualize and compare Polling, Interrupt-driven, and DMA I/O techniques.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-6 items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium">I/O Technique</label>
              <Select onValueChange={(v: IoTechnique) => setTechnique(v)} defaultValue={technique} disabled={simState.isRunning}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a technique" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="polling">Polling</SelectItem>
                  <SelectItem value="interrupt">Interrupt-driven</SelectItem>
                  <SelectItem value="dma">Direct Memory Access (DMA)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
                <Button onClick={startSimulation} disabled={simState.isRunning} className="w-full">
                    <Play className="mr-2 h-4 w-4" /> Start
                </Button>
                 <Button onClick={() => setSimState(s => ({...s, isRunning: !s.isRunning}))} disabled={simState.isComplete || !simState.step} className="w-full">
                   {simState.isRunning ? <><Pause className="mr-2 h-4 w-4" /> Pause</> : <><Play className="mr-2 h-4 w-4" /> Resume</>}
                </Button>
                <Button onClick={resetSimulation} variant="outline" className="w-full">
                    <RotateCcw className="mr-2 h-4 w-4" /> Reset
                </Button>
            </div>
            <div className="text-center md:text-right">
                <p className="text-sm text-muted-foreground">Simulation Time</p>
                <p className="text-3xl font-bold">{simState.step}</p>
            </div>
          </div>
           <Card className="mt-6">
                <CardContent className="p-4">
                    <p className="text-sm text-center text-muted-foreground">{explanations[technique]}</p>
                </CardContent>
            </Card>
        </CardContent>
      </Card>

      {/* --- VISUALIZATION --- */}
      <div className="grid md:grid-cols-3 gap-6 text-center">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-2"><Cpu /> CPU</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center">
             <Badge className={simState.cpuBusy ? 'bg-destructive' : 'bg-green-500'}>
                {simState.cpuBusy ? 'Busy' : 'Idle'}
            </Badge>
            <p className="mt-2 text-sm text-muted-foreground h-10">{simState.cpuTask}</p>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-2"><HardDrive /> I/O Device</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center">
             <Badge className={simState.deviceBusy ? 'bg-blue-500 text-white' : 'bg-muted text-muted-foreground'}>
                {simState.deviceBusy ? 'Busy' : 'Idle'}
            </Badge>
            <p className="mt-2 text-sm text-muted-foreground h-10">{simState.deviceTask}</p>
            {(simState.deviceTask === 'Reading Data' || simState.deviceTask === 'DMA Transfer Active') &&
                 <Progress value={simState.transferProgress} className="mt-2 w-3/4" />
            }
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-2"><MemoryStick /> Memory</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center">
             {(simState.deviceTask === 'Transferring' || simState.deviceTask === 'DMA Transfer Active') ? (
                <>
                    <p className="text-sm">Receiving Data...</p>
                    <Progress value={simState.transferProgress} className="mt-2 w-3/4" />
                </>
             ): simState.isComplete ? (
                 <p className="text-sm text-green-600 font-bold">Data Transfer Complete</p>
             ) : (
                <p className="text-sm text-muted-foreground">Waiting for data...</p>
             )
            }
          </CardContent>
        </Card>
      </div>
      
       {/* --- EVENT LOG --- */}
       <Card>
            <CardHeader>
                <CardTitle>Event Log</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="h-48 overflow-y-auto bg-muted rounded-md p-2 flex flex-col-reverse space-y-1 space-y-reverse font-mono text-sm">
                    {simState.logs.map((log, i) => (
                        <p key={i}>{log}</p>
                    ))}
                </div>
            </CardContent>
       </Card>
    </div>
  );
}
