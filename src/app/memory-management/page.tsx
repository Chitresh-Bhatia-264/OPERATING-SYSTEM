'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, RotateCcw, Zap } from "lucide-react";
import { z } from "zod";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';

// --- TYPE DEFINITIONS ---

type MemoryBlock = {
  id: number;
  size: number;
  processId: string | null;
  allocatedSize: number; // For internal fragmentation
};

type Process = {
  id: string;
  name: string;
  size: number;
  allocatedBlockId: number | null;
};

type AllocationAlgorithm = "First-Fit" | "Best-Fit" | "Worst-Fit";

const blockColors = [
  "bg-blue-500", "bg-green-500", "bg-yellow-500", "bg-purple-500",
  "bg-red-500", "bg-indigo-500", "bg-pink-500", "bg-teal-500"
];

const memoryBlockSchema = z.object({
  size: z.coerce.number().min(1, "Must be > 0"),
});

const processSchema = z.object({
  name: z.string().min(1, "Name required"),
  size: z.coerce.number().min(1, "Must be > 0"),
});

const simulatorSchema = z.object({
  memoryBlocks: z.array(memoryBlockSchema).min(1, "At least one memory block is required."),
  processes: z.array(processSchema).min(1, "At least one process is required."),
  algorithm: z.enum(["First-Fit", "Best-Fit", "Worst-Fit"]),
});

// --- MAIN PAGE COMPONENT ---

export default function MemoryManagementPage() {
  const { toast } = useToast();
  const [simulation, setSimulation] = useState<{ memoryState: MemoryBlock[], processes: Process[] } | null>(null);

  const form = useForm<z.infer<typeof simulatorSchema>>({
    resolver: zodResolver(simulatorSchema),
    defaultValues: {
      memoryBlocks: [
        { size: 100 }, { size: 500 }, { size: 200 }, { size: 300 }, { size: 600 }
      ],
      processes: [
        { name: "P1", size: 212 }, { name: "P2", size: 417 }, { name: "P3", size: 112 }, { name: "P4", size: 426 }
      ],
      algorithm: "First-Fit",
    },
  });

  const { fields: memoryFields, append: appendMemory, remove: removeMemory } = useFieldArray({
    control: form.control,
    name: "memoryBlocks",
  });

  const { fields: processFields, append: appendProcess, remove: removeProcess } = useFieldArray({
    control: form.control,
    name: "processes",
  });

  const resetSimulation = () => {
    setSimulation(null);
  }

  const runAllocation = (data: z.infer<typeof simulatorSchema>) => {
    let memory: MemoryBlock[] = data.memoryBlocks.map((block, index) => ({
      id: index,
      size: block.size,
      processId: null,
      allocatedSize: 0,
    }));

    let processes: Process[] = data.processes.map((proc, index) => ({
      id: `p-${index}`,
      name: proc.name,
      size: proc.size,
      allocatedBlockId: null,
    }));

    const algorithm = data.algorithm;

    processes.forEach(process => {
      let bestFitIndex = -1;

      if (algorithm === "First-Fit") {
        for (let i = 0; i < memory.length; i++) {
          if (memory[i].processId === null && memory[i].size >= process.size) {
            bestFitIndex = i;
            break;
          }
        }
      } else if (algorithm === "Best-Fit") {
        let minDiff = Infinity;
        for (let i = 0; i < memory.length; i++) {
          if (memory[i].processId === null && memory[i].size >= process.size) {
            const diff = memory[i].size - process.size;
            if (diff < minDiff) {
              minDiff = diff;
              bestFitIndex = i;
            }
          }
        }
      } else if (algorithm === "Worst-Fit") {
        let maxDiff = -1;
        for (let i = 0; i < memory.length; i++) {
          if (memory[i].processId === null && memory[i].size >= process.size) {
            const diff = memory[i].size - process.size;
            if (diff > maxDiff) {
              maxDiff = diff;
              bestFitIndex = i;
            }
          }
        }
      }
      
      if (bestFitIndex !== -1) {
        memory[bestFitIndex].processId = process.id;
        memory[bestFitIndex].allocatedSize = process.size;
        process.allocatedBlockId = memory[bestFitIndex].id;
      } else {
         toast({
            variant: "destructive",
            title: "Allocation Failed",
            description: `Process ${process.name} (${process.size} KB) could not be allocated.`,
        });
      }
    });

    setSimulation({ memoryState: memory, processes: processes });
  };
  
  const totalMemory = useMemo(() => {
    return simulation?.memoryState.reduce((sum, block) => sum + block.size, 0) ?? 0;
  }, [simulation]);

  const allocatedMemory = useMemo(() => {
     return simulation?.memoryState.reduce((sum, block) => sum + block.allocatedSize, 0) ?? 0;
  }, [simulation]);
  
  const internalFragmentation = useMemo(() => {
    if (!simulation) return 0;
    return simulation.memoryState.reduce((sum, block) => {
        if(block.processId !== null) {
            return sum + (block.size - block.allocatedSize);
        }
        return sum;
    }, 0);
  }, [simulation]);

  return (
    <div className="grid gap-8">
      <Card>
        <CardHeader>
          <CardTitle>Memory Management Simulator</CardTitle>
          <CardDescription>
            Configure memory partitions and processes, then run an allocation algorithm to see the result.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(runAllocation)} className="space-y-8">
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Memory Blocks Configuration */}
                <div>
                  <h3 className="font-semibold text-lg mb-4">Memory Partitions (in KB)</h3>
                  <div className="space-y-4 max-h-72 overflow-y-auto pr-4">
                    {memoryFields.map((field, index) => (
                      <div key={field.id} className="flex items-center gap-4">
                        <Label className="min-w-16">Block {index + 1}</Label>
                        <FormField
                          control={form.control}
                          name={`memoryBlocks.${index}.size`}
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormControl>
                                <Input type="number" placeholder="Size in KB" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button type="button" variant="destructive" size="icon" onClick={() => removeMemory(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    onClick={() => appendMemory({ size: 100 })}
                  >
                    <Plus className="mr-2 h-4 w-4" /> Add Memory Block
                  </Button>
                </div>

                {/* Processes Configuration */}
                <div>
                  <h3 className="font-semibold text-lg mb-4">Processes (in KB)</h3>
                  <div className="space-y-4 max-h-72 overflow-y-auto pr-4">
                    {processFields.map((field, index) => (
                      <div key={field.id} className="grid grid-cols-2 gap-4 items-center">
                        <FormField
                          control={form.control}
                          name={`processes.${index}.name`}
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input placeholder={`Process ${index + 1}`} {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex items-center gap-4">
                           <FormField
                            control={form.control}
                            name={`processes.${index}.size`}
                            render={({ field }) => (
                              <FormItem className="flex-1">
                                <FormControl>
                                  <Input type="number" placeholder="Size in KB" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button type="button" variant="destructive" size="icon" onClick={() => removeProcess(index)}>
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
                    onClick={() => appendProcess({ name: `P${processFields.length + 1}`, size: 50 })}
                  >
                    <Plus className="mr-2 h-4 w-4" /> Add Process
                  </Button>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-6 items-end pt-4 border-t">
                 <FormField
                    control={form.control}
                    name="algorithm"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Allocation Algorithm</FormLabel>
                             <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select an algorithm" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="First-Fit">First-Fit</SelectItem>
                                    <SelectItem value="Best-Fit">Best-Fit</SelectItem>
                                    <SelectItem value="Worst-Fit">Worst-Fit</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                     )}
                    />
                <div className="flex gap-2">
                    <Button type="submit" className="w-full">
                        <Zap className="mr-2 h-4 w-4" /> Run Allocation
                    </Button>
                     {simulation && (
                        <Button type="button" variant="outline" onClick={resetSimulation} className="w-full">
                            <RotateCcw className="mr-2 h-4 w-4" /> Reset
                        </Button>
                    )}
                </div>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {simulation && (
        <Card>
          <CardHeader>
            <CardTitle>Simulation Result</CardTitle>
             <CardDescription>
                Visualization of memory allocation using {form.getValues('algorithm')}.
              </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Memory Visualization */}
            <div>
              <h3 className="font-semibold text-lg mb-2">Memory Visualization</h3>
              <div className="bg-muted rounded-lg p-2 flex flex-col gap-1">
                {simulation.memoryState.map((block, index) => {
                  const process = block.processId ? simulation.processes.find(p => p.id === block.processId) : null;
                  const processIndex = process ? simulation.processes.findIndex(p => p.id === process.id) : -1;
                  const allocatedPercentage = (block.allocatedSize / block.size) * 100;
                  const internalFragPercentage = ((block.size - block.allocatedSize) / block.size) * 100;

                  return (
                    <div key={block.id} className="border bg-background p-2 rounded flex items-center gap-4">
                      <div className="w-24 text-sm font-medium">Block {block.id} ({block.size} KB)</div>
                      <div className="flex-1 h-10 bg-muted rounded flex items-center">
                        {block.processId && process ? (
                          <div
                            className={`h-full ${blockColors[processIndex % blockColors.length]} rounded-l text-white flex items-center justify-center text-xs font-medium`}
                            style={{ width: `${allocatedPercentage}%` }}
                             title={`Process ${process.name} (${process.size} KB)`}
                          >
                             <span className="truncate px-1">{process.name}</span>
                          </div>
                        ) : <div className="h-full w-full flex items-center justify-center text-xs text-muted-foreground">Free</div>}
                         {block.processId && internalFragPercentage > 0 && (
                            <div 
                                className="h-full bg-red-200/50 rounded-r flex items-center justify-center text-xs text-red-900" 
                                style={{ width: `${internalFragPercentage}%` }}
                                title={`Internal Fragmentation (${block.size - block.allocatedSize} KB)`}
                            >
                                Frag.
                            </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Results Table */}
            <div className="mt-8">
              <h3 className="font-semibold text-lg mb-2">Allocation Details</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Process</TableHead>
                    <TableHead>Process Size</TableHead>
                    <TableHead>Allocated Block</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {simulation.processes.map((proc) => (
                    <TableRow key={proc.id}>
                      <TableCell>{proc.name}</TableCell>
                      <TableCell>{proc.size} KB</TableCell>
                      <TableCell>{proc.allocatedBlockId !== null ? `Block ${proc.allocatedBlockId}` : 'N/A'}</TableCell>
                      <TableCell>
                        {proc.allocatedBlockId !== null 
                          ? <span className="text-green-600 font-medium">Allocated</span> 
                          : <span className="text-red-600 font-medium">Waiting</span>
                        }
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            
            {/* Statistics */}
            <div className="mt-6 border-t pt-6">
                <h3 className="font-semibold text-lg mb-2">Statistics</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="bg-muted p-4 rounded-lg">
                        <p className="text-sm text-muted-foreground">Total Memory</p>
                        <p className="text-2xl font-bold">{totalMemory} KB</p>
                    </div>
                    <div className="bg-muted p-4 rounded-lg">
                        <p className="text-sm text-muted-foreground">Allocated Memory</p>
                        <p className="text-2xl font-bold">{allocatedMemory} KB</p>
                    </div>
                    <div className="bg-muted p-4 rounded-lg">
                        <p className="text-sm text-muted-foreground">Memory Utilization</p>
                        <p className="text-2xl font-bold">{totalMemory > 0 ? ((allocatedMemory / totalMemory) * 100).toFixed(1) : 0}%</p>
                    </div>
                     <div className="bg-muted p-4 rounded-lg">
                        <p className="text-sm text-muted-foreground">Internal Fragmentation</p>
                        <p className="text-2xl font-bold text-red-600">{internalFragmentation} KB</p>
                    </div>
                </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
