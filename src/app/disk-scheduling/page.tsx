'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, X } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from '@/components/ui/form';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';

// --- TYPE DEFINITIONS ---
type DiskSchedulingAlgorithm = "FCFS" | "SSTF" | "SCAN" | "C-SCAN";
type Direction = "left" | "right";

type SimulationResult = {
  algorithm: DiskSchedulingAlgorithm;
  seekSequence: number[];
  totalSeekCount: number;
};

const schedulerSchema = z.object({
  initialHeadPosition: z.coerce.number().min(0, "Must be >= 0"),
  requests: z.string().min(1, "Requests are required").refine(
    (val) => val.split(',').every(v => !isNaN(parseInt(v.trim()))),
    "Must be a comma-separated list of numbers"
  ),
  diskSize: z.coerce.number().min(1, "Must be > 0"),
  direction: z.enum(["left", "right"]).optional(),
});

// --- SCHEDULING ALGORITHMS ---

const runFCFS = (initialHead: number, requests: number[]) => {
  let totalSeekCount = 0;
  let currentHead = initialHead;
  const seekSequence = [currentHead];

  for (const request of requests) {
    totalSeekCount += Math.abs(request - currentHead);
    currentHead = request;
    seekSequence.push(currentHead);
  }

  return { seekSequence, totalSeekCount };
};

const runSSTF = (initialHead: number, requests: number[]) => {
  let reqCopy = [...requests];
  let totalSeekCount = 0;
  let currentHead = initialHead;
  const seekSequence = [currentHead];

  while (reqCopy.length > 0) {
    let closestIndex = -1;
    let minDistance = Infinity;

    for (let i = 0; i < reqCopy.length; i++) {
      const distance = Math.abs(reqCopy[i] - currentHead);
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = i;
      }
    }

    const nextRequest = reqCopy[closestIndex];
    totalSeekCount += minDistance;
    currentHead = nextRequest;
    seekSequence.push(currentHead);
    reqCopy.splice(closestIndex, 1);
  }

  return { seekSequence, totalSeekCount };
};

const runSCAN = (initialHead: number, requests: number[], diskSize: number, direction: Direction) => {
  let reqCopy = [...requests].sort((a, b) => a - b);
  let totalSeekCount = 0;
  let currentHead = initialHead;
  const seekSequence = [currentHead];

  if (direction === "right") {
    const rightRequests = reqCopy.filter(r => r >= currentHead);
    for (const req of rightRequests) {
      seekSequence.push(req);
    }
    if (rightRequests.length > 0) {
      totalSeekCount += rightRequests[rightRequests.length - 1] - currentHead;
      currentHead = rightRequests[rightRequests.length - 1];
    }
    
    if (currentHead < diskSize - 1) {
        totalSeekCount += (diskSize - 1) - currentHead;
        currentHead = diskSize - 1;
        seekSequence.push(currentHead);
    }

    const leftRequests = reqCopy.filter(r => r < initialHead).reverse();
    for (const req of leftRequests) {
      seekSequence.push(req);
    }
    if(leftRequests.length > 0){
        totalSeekCount += currentHead - leftRequests[leftRequests.length - 1];
    }

  } else { // direction is "left"
    const leftRequests = reqCopy.filter(r => r <= currentHead).reverse();
     for (const req of leftRequests) {
      seekSequence.push(req);
    }
    if (leftRequests.length > 0) {
        totalSeekCount += currentHead - leftRequests[leftRequests.length - 1];
        currentHead = leftRequests[leftRequests.length-1];
    }

    if (currentHead > 0) {
        totalSeekCount += currentHead;
        currentHead = 0;
        seekSequence.push(currentHead);
    }

    const rightRequests = reqCopy.filter(r => r > initialHead);
    for (const req of rightRequests) {
      seekSequence.push(req);
    }
    if(rightRequests.length > 0){
        totalSeekCount += rightRequests[rightRequests.length - 1] - currentHead;
    }
  }

  return { seekSequence, totalSeekCount };
};

const runCSCAN = (initialHead: number, requests: number[], diskSize: number, direction: Direction) => {
  let reqCopy = [...requests].sort((a, b) => a - b);
  let totalSeekCount = 0;
  let currentHead = initialHead;
  const seekSequence = [currentHead];

  if (direction === "right") {
    const rightRequests = reqCopy.filter(r => r >= currentHead);
    for (const req of rightRequests) {
      seekSequence.push(req);
    }

    if (rightRequests.length > 0) {
      totalSeekCount += rightRequests[rightRequests.length-1] - currentHead;
      currentHead = rightRequests[rightRequests.length-1];
    }
    
    if (currentHead < diskSize - 1) {
        totalSeekCount += (diskSize - 1) - currentHead;
        currentHead = diskSize - 1;
        seekSequence.push(currentHead);
    }
    
    if(reqCopy.some(r => r < initialHead)) {
      totalSeekCount += diskSize - 1;
      currentHead = 0;
      seekSequence.push(currentHead);

      const leftRequests = reqCopy.filter(r => r < initialHead);
      for (const req of leftRequests) {
        seekSequence.push(req);
      }
      totalSeekCount += leftRequests[leftRequests.length - 1] - currentHead;
    }
  } else { // direction is "left"
    const leftRequests = reqCopy.filter(r => r <= currentHead).reverse();
    for (const req of leftRequests) {
      seekSequence.push(req);
    }
     if (leftRequests.length > 0) {
        totalSeekCount += currentHead - leftRequests[leftRequests.length - 1];
        currentHead = leftRequests[leftRequests.length-1];
    }
    
    if (currentHead > 0) {
        totalSeekCount += currentHead;
        currentHead = 0;
        seekSequence.push(currentHead);
    }

    if (reqCopy.some(r => r > initialHead)) {
        totalSeekCount += diskSize - 1;
        currentHead = diskSize - 1;
        seekSequence.push(currentHead);

        const rightRequests = reqCopy.filter(r => r > initialHead).reverse();
        for (const req of rightRequests) {
            seekSequence.push(req);
        }
        totalSeekCount += currentHead - rightRequests[rightRequests.length-1];
    }
  }
  
  return { seekSequence, totalSeekCount };
};

// --- UI COMPONENTS ---

const SeekChart = ({ data, diskSize }: { data: { step: number, position: number }[], diskSize: number }) => {
  return (
    <div className="mt-8 h-[400px]">
      <h3 className="font-semibold text-lg mb-4">Disk Head Movement</h3>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{
            top: 5,
            right: 30,
            left: 20,
            bottom: 20,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="step" label={{ value: 'Request Sequence', position: 'insideBottom', offset: -10 }} />
          <YAxis domain={[0, diskSize]} label={{ value: 'Track Number', angle: -90, position: 'insideLeft' }} />
          <Tooltip />
          <Legend verticalAlign='top' />
          <Line type="monotone" dataKey="position" stroke="hsl(var(--primary))" strokeWidth={2} name="Head Position" dot={{ r: 4 }} activeDot={{ r: 8 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};


// --- MAIN PAGE COMPONENT ---

export default function DiskSchedulingPage() {
  const [algorithm, setAlgorithm] = useState<DiskSchedulingAlgorithm>("FCFS");
  const [simulationData, setSimulationData] = useState<SimulationResult | null>(null);

  const form = useForm<z.infer<typeof schedulerSchema>>({
    resolver: zodResolver(schedulerSchema),
    defaultValues: {
      initialHeadPosition: 53,
      requests: "98, 183, 37, 122, 14, 124, 65, 67",
      diskSize: 200,
      direction: "right",
    },
  });

  const onSubmit = (data: z.infer<typeof schedulerSchema>) => {
    const requests = data.requests.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
    
    let result;
    switch (algorithm) {
      case "FCFS":
        result = runFCFS(data.initialHeadPosition, requests);
        break;
      case "SSTF":
        result = runSSTF(data.initialHeadPosition, requests);
        break;
      case "SCAN":
        result = runSCAN(data.initialHeadPosition, requests, data.diskSize, data.direction || "right");
        break;
      case "C-SCAN":
        result = runCSCAN(data.initialHeadPosition, requests, data.diskSize, data.direction || "right");
        break;
    }
    
    setSimulationData({
      algorithm: algorithm,
      ...result,
    });
  };
  
  const chartData = useMemo(() => {
    if (!simulationData) return [];
    return simulationData.seekSequence.map((pos, i) => ({
      step: i,
      position: pos
    }));
  }, [simulationData]);

  return (
    <div className="grid gap-8">
      <Card>
        <CardHeader>
          <CardTitle>Disk Scheduling Simulator</CardTitle>
          <CardDescription>
            Enter disk parameters, select an algorithm, and run the simulation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                 <FormField
                  control={form.control}
                  name="requests"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2 lg:col-span-3">
                      <FormLabel>Request Queue</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 98, 183, 37, 122, 14" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="initialHeadPosition"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Initial Head Position</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="diskSize"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Disk Size (Tracks)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 {(algorithm === "SCAN" || algorithm === "C-SCAN") && (
                    <FormField
                    control={form.control}
                    name="direction"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Initial Direction</FormLabel>
                             <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a direction" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="right">Right (towards higher tracks)</SelectItem>
                                    <SelectItem value="left">Left (towards lower tracks)</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                     )}
                    />
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-6 items-end">
                <div className="space-y-2">
                  <Label>Algorithm</Label>
                  <Select onValueChange={(value: DiskSchedulingAlgorithm) => setAlgorithm(value)} defaultValue={algorithm}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Algorithm" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FCFS">First-Come, First-Served (FCFS)</SelectItem>
                      <SelectItem value="SSTF">Shortest Seek Time First (SSTF)</SelectItem>
                      <SelectItem value="SCAN">SCAN (Elevator)</SelectItem>
                      <SelectItem value="C-SCAN">C-SCAN (Circular SCAN)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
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
                Results for {simulationData.algorithm} algorithm.
              </CardDescription>
            </div>
             <Button variant="ghost" size="icon" onClick={() => setSimulationData(null)}>
                <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
                <p><strong>Seek Sequence:</strong> {simulationData.seekSequence.join(' → ')}</p>
                <p><strong>Total Head Movement:</strong> <span className="font-bold text-primary">{simulationData.totalSeekCount} tracks</span></p>
            </div>
            <SeekChart data={chartData} diskSize={form.getValues('diskSize')} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
