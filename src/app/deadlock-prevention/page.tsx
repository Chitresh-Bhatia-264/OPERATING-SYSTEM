'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, Check, ShieldCheck, ShieldX, Zap } from 'lucide-react';

// --- BANKER'S ALGORITHM LOGIC ---

const isSafe = (
  processes: number,
  resources: number,
  available: number[],
  max: number[][],
  allocation: number[][]
) => {
  const need = Array.from({ length: processes }, (_, p) =>
    Array.from({ length: resources }, (_, r) => max[p][r] - allocation[p][r])
  );

  let work = [...available];
  let finish = Array(processes).fill(false);
  const safeSequence: number[] = [];

  let count = 0;
  while (count < processes) {
    let found = false;
    for (let p = 0; p < processes; p++) {
      if (!finish[p]) {
        let canExecute = true;
        for (let r = 0; r < resources; r++) {
          if (need[p][r] > work[r]) {
            canExecute = false;
            break;
          }
        }

        if (canExecute) {
          for (let r = 0; r < resources; r++) {
            work[r] += allocation[p][r];
          }
          safeSequence.push(p);
          finish[p] = true;
          found = true;
          count++;
        }
      }
    }
    if (!found) {
      // If no process could be executed in a full pass, the system is in an unsafe state
      return { isSafe: false, safeSequence: [], need };
    }
  }

  return { isSafe: true, safeSequence, need };
};

// --- MAIN PAGE COMPONENT ---

export default function DeadlockPreventionPage() {
  const { toast } = useToast();
  const [numProcesses, setNumProcesses] = useState(5);
  const [numResources, setNumResources] = useState(3);

  const [available, setAvailable] = useState<number[]>([3, 3, 2]);
  const [max, setMax] = useState<number[][]>([
    [7, 5, 3],
    [3, 2, 2],
    [9, 0, 2],
    [2, 2, 2],
    [4, 3, 3],
  ]);
  const [allocation, setAllocation] = useState<number[][]>([
    [0, 1, 0],
    [2, 0, 0],
    [3, 0, 2],
    [2, 1, 1],
    [0, 0, 2],
  ]);

  const [simulationResult, setSimulationResult] = useState<{
    isSafe: boolean;
    safeSequence: number[];
    need: number[][];
  } | null>(null);

  const handleMatrixChange = (
    value: string,
    p: number,
    r: number,
    matrix: 'allocation' | 'max'
  ) => {
    const numValue = parseInt(value) || 0;
    const setter = matrix === 'allocation' ? setAllocation : setMax;
    setter((prev) => {
      const newMatrix = JSON.parse(JSON.stringify(prev));
      newMatrix[p][r] = numValue;
      return newMatrix;
    });
  };

  const handleAvailableChange = (value: string, r: number) => {
    const numValue = parseInt(value) || 0;
    setAvailable((prev) => {
      const newAvail = [...prev];
      newAvail[r] = numValue;
      return newAvail;
    });
  };

  const handleDimensionChange = (
    value: string,
    type: 'processes' | 'resources'
  ) => {
    const numValue = Math.max(1, parseInt(value) || 1);
    if (type === 'processes') {
      setNumProcesses(numValue);
    } else {
      setNumResources(numValue);
    }
    // Reset matrices and results
    setSimulationResult(null);
  };
  
   // Effect to resize matrices when dimensions change
  useEffect(() => {
    setAllocation(prev => resizeMatrix(prev, numProcesses, numResources, 0));
    setMax(prev => resizeMatrix(prev, numProcesses, numResources, 0));
    setAvailable(prev => resizeArray(prev, numResources, 0));
  }, [numProcesses, numResources]);

  const resizeMatrix = (matrix: number[][], newRows: number, newCols: number, defaultValue: number): number[][] => {
    const newMatrix: number[][] = [];
    for (let i = 0; i < newRows; i++) {
        newMatrix[i] = [];
        for (let j = 0; j < newCols; j++) {
            newMatrix[i][j] = (matrix[i] && matrix[i][j] !== undefined) ? matrix[i][j] : defaultValue;
        }
    }
    return newMatrix;
  };

  const resizeArray = (arr: number[], newSize: number, defaultValue: number): number[] => {
      const newArr = new Array(newSize).fill(defaultValue);
      for (let i = 0; i < Math.min(arr.length, newSize); i++) {
          newArr[i] = arr[i];
      }
      return newArr;
  };


  const runBankersAlgorithm = () => {
    // Basic validation
    for (let p = 0; p < numProcesses; p++) {
      for (let r = 0; r < numResources; r++) {
        if (allocation[p][r] > max[p][r]) {
          toast({
            variant: 'destructive',
            title: 'Invalid Input',
            description: `Allocation for Process P${p} (Resource R${r}) cannot be greater than its Max need.`,
          });
          return;
        }
      }
    }
    const result = isSafe(numProcesses, numResources, available, max, allocation);
    setSimulationResult(result);
  };

  const resourceLabels = Array.from({ length: numResources }, (_, i) => `R${i}`);

  return (
    <div className="grid gap-8">
      <Card>
        <CardHeader>
          <CardTitle>Deadlock Prevention Simulator</CardTitle>
          <CardDescription>
            Implement the Banker's Algorithm to determine if the system is in a safe state.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-8">
            {/* --- CONFIGURATION --- */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">System Configuration</h3>
              <div className="flex gap-8 items-end">
                <div className="space-y-2">
                  <Label htmlFor="num-processes">Number of Processes</Label>
                  <Input
                    id="num-processes"
                    type="number"
                    value={numProcesses}
                    onChange={(e) => handleDimensionChange(e.target.value, 'processes')}
                    min="1"
                    className="w-32"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="num-resources">Number of Resource Types</Label>
                  <Input
                    id="num-resources"
                    type="number"
                    value={numResources}
                    onChange={(e) => handleDimensionChange(e.target.value, 'resources')}
                    min="1"
                    className="w-32"
                  />
                </div>
              </div>
            </div>

            {/* --- MATRICES --- */}
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Allocation Matrix */}
              <div>
                <h4 className="font-semibold mb-2">Allocation Matrix</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Process</TableHead>
                      {resourceLabels.map((label) => (
                        <TableHead key={label} className="text-center">{label}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Array.from({ length: numProcesses }).map((_, p) => (
                      <TableRow key={`alloc-p${p}`}>
                        <TableCell className="font-medium">P{p}</TableCell>
                        {Array.from({ length: numResources }).map((_, r) => (
                          <TableCell key={`alloc-p${p}-r${r}`}>
                            <Input
                              type="number"
                              value={allocation[p]?.[r] ?? 0}
                              onChange={(e) => handleMatrixChange(e.target.value, p, r, 'allocation')}
                              className="w-16 text-center"
                              min="0"
                            />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Max Matrix */}
              <div>
                <h4 className="font-semibold mb-2">Maximum Need Matrix</h4>
                 <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Process</TableHead>
                      {resourceLabels.map((label) => (
                        <TableHead key={label} className="text-center">{label}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Array.from({ length: numProcesses }).map((_, p) => (
                      <TableRow key={`max-p${p}`}>
                        <TableCell className="font-medium">P{p}</TableCell>
                        {Array.from({ length: numResources }).map((_, r) => (
                          <TableCell key={`max-p${p}-r${r}`}>
                            <Input
                              type="number"
                              value={max[p]?.[r] ?? 0}
                              onChange={(e) => handleMatrixChange(e.target.value, p, r, 'max')}
                              className="w-16 text-center"
                              min="0"
                            />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* --- AVAILABLE & RUN --- */}
            <div className="flex flex-wrap gap-8 items-end pt-4 border-t">
                 <div className="space-y-2">
                    <Label>Available Resources</Label>
                    <div className="flex gap-2">
                     {Array.from({ length: numResources }).map((_, r) => (
                        <Input
                            key={`avail-r${r}`}
                            type="number"
                            value={available[r] ?? 0}
                            onChange={(e) => handleAvailableChange(e.target.value, r)}
                            className="w-20 text-center"
                            min="0"
                            aria-label={`Available Resource R${r}`}
                        />
                     ))}
                    </div>
                </div>
                 <Button onClick={runBankersAlgorithm} className="ml-auto">
                    <Zap className="mr-2" /> Check for Safe State
                 </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* --- RESULTS --- */}
      {simulationResult && (
        <Card>
          <CardHeader>
            <CardTitle>Simulation Result</CardTitle>
          </CardHeader>
          <CardContent>
            {simulationResult.isSafe ? (
              <Alert variant="default" className="bg-green-50 border-green-200 text-green-800">
                <ShieldCheck className="h-4 w-4 !text-green-600" />
                <AlertTitle>System is in a Safe State</AlertTitle>
                <AlertDescription>
                  A safe execution sequence exists, and no deadlock will occur with the current resource allocation.
                  <div className="mt-4">
                    <p className="font-semibold">Safe Sequence:</p>
                    <div className="flex items-center gap-2 mt-1 text-lg font-mono">
                      {simulationResult.safeSequence.map((p, index) => (
                        <React.Fragment key={p}>
                          <span>P{p}</span>
                          {index < simulationResult.safeSequence.length - 1 && <ArrowRight className="h-4 w-4" />}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            ) : (
               <Alert variant="destructive">
                <ShieldX className="h-4 w-4" />
                <AlertTitle>System is in an Unsafe State</AlertTitle>
                <AlertDescription>
                  A safe execution sequence could not be found. The system is at risk of deadlock.
                </AlertDescription>
              </Alert>
            )}

            {/* Need Matrix */}
             <div className="mt-6">
                <h4 className="font-semibold mb-2 text-lg">Calculated Need Matrix (Max - Allocation)</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Process</TableHead>
                       {resourceLabels.map((label) => (
                        <TableHead key={label} className="text-center">{label}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {simulationResult.need.map((row, p) => (
                      <TableRow key={`need-p${p}`}>
                        <TableCell className="font-medium">P{p}</TableCell>
                         {row.map((val, r) => (
                          <TableCell key={`need-p${p}-r${r}`} className="text-center font-mono">{val}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
