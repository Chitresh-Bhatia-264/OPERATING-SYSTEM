'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Play, Trash2, X } from "lucide-react";
import { z } from "zod";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';

// --- TYPE DEFINITIONS ---

type Process = {
  id: number;
  name: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  color: string;
};

type GanttBlock = {
  processName: string;
  start: number;
  end: number;
  color: string;
};

type ProcessResult = {
  name: string;
  completionTime: number;
  turnaroundTime: number;
  waitingTime: number;
};

type SchedulingAlgorithm = "FCFS" | "SJF" | "Priority" | "Round Robin";

const processColors = [
  "bg-blue-500", "bg-green-500", "bg-yellow-500", "bg-purple-500",
  "bg-red-500", "bg-indigo-500", "bg-pink-500", "bg-teal-500"
];

const processSchema = z.object({
  name: z.string().min(1, "Name is required"),
  arrivalTime: z.coerce.number().min(0, "Must be >= 0"),
  burstTime: z.coerce.number().min(1, "Must be > 0"),
  priority: z.coerce.number().min(0, "Must be >= 0"),
});

const schedulerSchema = z.object({
  processes: z.array(processSchema),
});

// --- SCHEDULING ALGORITHMS ---

const runFCFS = (processes: Process[]): { ganttChart: GanttBlock[], results: ProcessResult[] } => {
  const sortedProcesses = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
  const ganttChart: GanttBlock[] = [];
  const results: ProcessResult[] = [];
  let currentTime = 0;

  for (const process of sortedProcesses) {
    const arrivalTime = process.arrivalTime;
    const burstTime = process.burstTime;

    if (currentTime < arrivalTime) {
      ganttChart.push({ processName: "Idle", start: currentTime, end: arrivalTime, color: "bg-gray-400" });
      currentTime = arrivalTime;
    }

    const completionTime = currentTime + burstTime;
    ganttChart.push({ processName: process.name, start: currentTime, end: completionTime, color: process.color });
    const turnaroundTime = completionTime - arrivalTime;
    const waitingTime = turnaroundTime - burstTime;

    results.push({ name: process.name, completionTime, turnaroundTime, waitingTime });
    currentTime = completionTime;
  }

  return { ganttChart, results };
};

const runSJF = (processes: Process[]): { ganttChart: GanttBlock[], results: ProcessResult[] } => {
  let processesCopy = JSON.parse(JSON.stringify(processes));
  const ganttChart: GanttBlock[] = [];
  const results: ProcessResult[] = [];
  let currentTime = 0;
  const n = processesCopy.length;

  while (results.length < n) {
    const availableProcesses = processesCopy.filter((p: any) => p.arrivalTime <= currentTime && !p.isCompleted);

    if (availableProcesses.length === 0) {
      const nextArrivalTime = Math.min(...processesCopy.filter((p: any) => !p.isCompleted).map((p: any) => p.arrivalTime));
      if(nextArrivalTime > currentTime) {
        ganttChart.push({ processName: "Idle", start: currentTime, end: nextArrivalTime, color: "bg-gray-400" });
        currentTime = nextArrivalTime;
        continue;
      }
    }
    
    availableProcesses.sort((a, b) => a.burstTime - b.burstTime);
    const currentProcess = availableProcesses[0];

    const completionTime = currentTime + currentProcess.burstTime;
    ganttChart.push({ processName: currentProcess.name, start: currentTime, end: completionTime, color: currentProcess.color });
    const turnaroundTime = completionTime - currentProcess.arrivalTime;
    const waitingTime = turnaroundTime - currentProcess.burstTime;

    results.push({ name: currentProcess.name, completionTime, turnaroundTime, waitingTime });
    
    processesCopy = processesCopy.map((p: any) => p.id === currentProcess.id ? {...p, isCompleted: true} : p);
    currentTime = completionTime;
  }

  return { ganttChart, results };
};


const runPriority = (processes: Process[]): { ganttChart: GanttBlock[], results: ProcessResult[] } => {
    let processesCopy = JSON.parse(JSON.stringify(processes));
    const ganttChart: GanttBlock[] = [];
    const results: ProcessResult[] = [];
    let currentTime = 0;
    const n = processesCopy.length;

    while (results.length < n) {
        const availableProcesses = processesCopy.filter((p: any) => p.arrivalTime <= currentTime && !p.isCompleted);

        if (availableProcesses.length === 0) {
            const nextArrivalTime = Math.min(...processesCopy.filter((p: any) => !p.isCompleted).map((p: any) => p.arrivalTime));
             if(nextArrivalTime > currentTime) {
                ganttChart.push({ processName: "Idle", start: currentTime, end: nextArrivalTime, color: "bg-gray-400" });
                currentTime = nextArrivalTime;
                continue;
            }
        }
        
        availableProcesses.sort((a, b) => a.priority - b.priority);
        const currentProcess = availableProcesses[0];

        const completionTime = currentTime + currentProcess.burstTime;
        ganttChart.push({ processName: currentProcess.name, start: currentTime, end: completionTime, color: currentProcess.color });
        const turnaroundTime = completionTime - currentProcess.arrivalTime;
        const waitingTime = turnaroundTime - currentProcess.burstTime;

        results.push({ name: currentProcess.name, completionTime, turnaroundTime, waitingTime });
        
        processesCopy = processesCopy.map((p: any) => p.id === currentProcess.id ? {...p, isCompleted: true} : p);
        currentTime = completionTime;
    }

    return { ganttChart, results };
};

const runRoundRobin = (processes: Process[], timeQuantum: number): { ganttChart: GanttBlock[], results: ProcessResult[] } => {
  let processesCopy = JSON.parse(JSON.stringify(processes.map(p => ({...p, remainingTime: p.burstTime}))));
  processesCopy.sort((a:any, b:any) => a.arrivalTime - b.arrivalTime);

  const ganttChart: GanttBlock[] = [];
  const results: ProcessResult[] = [];
  const queue: any[] = [];
  let currentTime = 0;
  let processIndex = 0;
  
  while(processIndex < processesCopy.length || queue.length > 0) {
    while(processIndex < processesCopy.length && processesCopy[processIndex].arrivalTime <= currentTime) {
      queue.push(processesCopy[processIndex]);
      processIndex++;
    }

    if (queue.length === 0) {
      if (processIndex < processesCopy.length) {
        const nextArrivalTime = processesCopy[processIndex].arrivalTime;
        if(nextArrivalTime > currentTime) {
          ganttChart.push({ processName: "Idle", start: currentTime, end: nextArrivalTime, color: "bg-gray-400" });
          currentTime = nextArrivalTime;
        }
      }
      continue;
    }

    const currentProcess = queue.shift();
    const executeTime = Math.min(currentProcess.remainingTime, timeQuantum);
    
    const executionEnd = currentTime + executeTime;
    ganttChart.push({ processName: currentProcess.name, start: currentTime, end: executionEnd, color: currentProcess.color });
    currentTime = executionEnd;
    currentProcess.remainingTime -= executeTime;
    
    // Add newly arrived processes to the queue before re-queueing the current one
    while(processIndex < processesCopy.length && processesCopy[processIndex].arrivalTime <= currentTime) {
      queue.push(processesCopy[processIndex]);
      processIndex++;
    }

    if(currentProcess.remainingTime > 0) {
      queue.push(currentProcess);
    } else {
      const completionTime = currentTime;
      const turnaroundTime = completionTime - currentProcess.arrivalTime;
      const waitingTime = turnaroundTime - currentProcess.burstTime;
      results.push({ name: currentProcess.name, completionTime, turnaroundTime, waitingTime });
    }
  }

  // Sort results by process name for consistency
  results.sort((a,b) => a.name.localeCompare(b.name));

  return { ganttChart, results };
};

// --- UI COMPONENTS ---

const GanttChart = ({ chart }: { chart: GanttBlock[] }) => {
  const totalTime = chart.length > 0 ? chart[chart.length - 1].end : 0;

  return (
    <div className="mt-4">
      <h3 className="font-semibold text-lg mb-2">Gantt Chart</h3>
      <div className="relative w-full bg-muted rounded-lg p-2 h-20 flex items-center">
        {chart.map((block, index) => {
          const width = totalTime > 0 ? ((block.end - block.start) / totalTime) * 100 : 0;
          const left = totalTime > 0 ? (block.start / totalTime) * 100 : 0;
          
          if(width === 0) return null;

          return (
            <div
              key={index}
              className={`absolute h-10 rounded text-white flex items-center justify-center text-sm font-medium ${block.color}`}
              style={{ left: `${left}%`, width: `${width}%` }}
              title={`${block.processName} (${block.start}-${block.end})`}
            >
              <span className="truncate px-1">{block.processName}</span>
            </div>
          );
        })}
        {/* Time markers */}
        {totalTime > 0 && Array.from({ length: Math.floor(totalTime) + 1 }).map((_, time) => {
            const left = (time / totalTime) * 100;
            return (
                <div key={`time-${time}`} className="absolute bottom-[-1.5rem] text-xs" style={{ left: `${left}%`, transform: 'translateX(-50%)' }}>
                  {time}
                </div>
            )
        })}
      </div>
    </div>
  );
};

const ResultsTable = ({ results }: { results: ProcessResult[] }) => {
    const avgTurnaround = useMemo(() => {
        if (results.length === 0) return 0;
        const total = results.reduce((sum, r) => sum + r.turnaroundTime, 0);
        return (total / results.length).toFixed(2);
    }, [results]);

    const avgWaiting = useMemo(() => {
        if (results.length === 0) return 0;
        const total = results.reduce((sum, r) => sum + r.waitingTime, 0);
        return (total / results.length).toFixed(2);
    }, [results]);

  return (
    <div className="mt-8">
      <h3 className="font-semibold text-lg mb-2">Results</h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Process</TableHead>
            <TableHead>Completion Time</TableHead>
            <TableHead>Turnaround Time</TableHead>
            <TableHead>Waiting Time</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {results.map((result) => (
            <TableRow key={result.name}>
              <TableCell>{result.name}</TableCell>
              <TableCell>{result.completionTime}</TableCell>
              <TableCell>{result.turnaroundTime}</TableCell>
              <TableCell>{result.waitingTime}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
       <div className="mt-4 flex justify-end gap-6 font-medium pr-4">
            <span>Average Turnaround Time: <span className="font-bold">{avgTurnaround}</span></span>
            <span>Average Waiting Time: <span className="font-bold">{avgWaiting}</span></span>
        </div>
    </div>
  );
};

// --- MAIN PAGE COMPONENT ---

export default function CpuSchedulingPage() {
  const [algorithm, setAlgorithm] = useState<SchedulingAlgorithm>("FCFS");
  const [timeQuantum, setTimeQuantum] = useState(2);
  const [simulationData, setSimulationData] = useState<{
    ganttChart: GanttBlock[];
    results: ProcessResult[];
  } | null>(null);

  const form = useForm<z.infer<typeof schedulerSchema>>({
    resolver: zodResolver(schedulerSchema),
    defaultValues: {
      processes: [
        { name: "P1", arrivalTime: 0, burstTime: 8, priority: 2 },
        { name: "P2", arrivalTime: 1, burstTime: 4, priority: 1 },
        { name: "P3", arrivalTime: 2, burstTime: 9, priority: 3 },
        { name: "P4", arrivalTime: 3, burstTime: 5, priority: 4 },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "processes",
  });

  const onSubmit = (data: z.infer<typeof schedulerSchema>) => {
    const processesWithIdAndColor: Process[] = data.processes.map((p, index) => ({
      ...p,
      id: index + 1,
      color: processColors[index % processColors.length],
    }));

    let result;
    switch (algorithm) {
      case "FCFS":
        result = runFCFS(processesWithIdAndColor);
        break;
      case "SJF":
        result = runSJF(processesWithIdAndColor);
        break;
      case "Priority":
        result = runPriority(processesWithIdAndColor);
        break;
      case "Round Robin":
        result = runRoundRobin(processesWithIdAndColor, timeQuantum);
        break;
      default:
        result = runFCFS(processesWithIdAndColor);
    }
    setSimulationData(result);
  };

  return (
    <div className="grid gap-8">
      <Card>
        <CardHeader>
          <CardTitle>CPU Scheduling Simulator</CardTitle>
          <CardDescription>
            Add processes, select a scheduling algorithm, and run the simulation to see how it works.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div>
                <h3 className="font-semibold text-lg mb-4">Processes</h3>
                <div className="space-y-4">
                  {fields.map((field, index) => (
                    <div key={field.id} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center p-4 border rounded-lg">
                      <div className="font-medium text-primary">Process {index + 1}</div>
                      <FormField
                        control={form.control}
                        name={`processes.${index}.arrivalTime`}
                        render={({ field }) => (
                          <FormItem>
                            <Label>Arrival Time</Label>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                             <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`processes.${index}.burstTime`}
                        render={({ field }) => (
                          <FormItem>
                            <Label>Burst Time</Label>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                             <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`processes.${index}.priority`}
                        render={({ field }) => (
                          <FormItem>
                            <Label>Priority</Label>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                             <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex items-end justify-end h-full">
                         <Button type="button" variant="destructive" size="icon" onClick={() => remove(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                 <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    onClick={() => append({ name: `P${fields.length + 1}`, arrivalTime: 0, burstTime: 1, priority: 1 })}
                >
                    <Plus className="mr-2 h-4 w-4" /> Add Process
                </Button>
              </div>

              <div className="grid md:grid-cols-3 gap-6 items-end">
                <div className="space-y-2">
                  <Label htmlFor="algorithm">Algorithm</Label>
                  <Select onValueChange={(value: SchedulingAlgorithm) => setAlgorithm(value)} defaultValue={algorithm}>
                    <SelectTrigger id="algorithm">
                      <SelectValue placeholder="Select Algorithm" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FCFS">First-Come, First-Served (FCFS)</SelectItem>
                      <SelectItem value="SJF">Shortest Job First (SJF)</SelectItem>
                      <SelectItem value="Priority">Priority</SelectItem>
                      <SelectItem value="Round Robin">Round Robin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {algorithm === "Round Robin" && (
                  <div className="space-y-2">
                    <Label htmlFor="time-quantum">Time Quantum</Label>
                    <Input
                      id="time-quantum"
                      type="number"
                      value={timeQuantum}
                      onChange={(e) => setTimeQuantum(Math.max(1, parseInt(e.target.value) || 1))}
                      min="1"
                    />
                  </div>
                )}
                 <Button type="submit" className="w-full md:w-auto">
                    <Play className="mr-2 h-4 w-4" /> Run Simulation
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {simulationData && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Simulation Output</CardTitle>
              <CardDescription>
                Results for {algorithm} {algorithm === "Round Robin" && `(Quantum: ${timeQuantum})`}
              </CardDescription>
            </div>
             <Button variant="ghost" size="icon" onClick={() => setSimulationData(null)}>
                <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <GanttChart chart={simulationData.ganttChart} />
            <ResultsTable results={simulationData.results} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
