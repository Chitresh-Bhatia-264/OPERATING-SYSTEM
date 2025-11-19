'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Terminal } from 'lucide-react';

type File = {
  name: string;
  content: string;
  type: 'file';
};

type Directory = {
  name: string;
  children: (File | Directory)[];
  type: 'directory';
};

type FileSystem = Directory;

const initialFileSystem: FileSystem = {
  name: '~',
  type: 'directory',
  children: [
    {
      name: 'README.md',
      type: 'file',
      content: 'Welcome to the Linux Command Shell Simulator!',
    },
    {
      name: 'projects',
      type: 'directory',
      children: [],
    },
  ],
};

// --- Helper Functions ---
const findNodeByPath = (path: string[], fs: Directory): Directory | File | null => {
  let current: Directory | File = fs;
  // Start from 1 because path[0] is always '~' which is our root `fs`
  for (let i = 1; i < path.length; i++) {
    const part = path[i];
    if (current.type === 'directory') {
      const found = current.children.find((child) => child.name === part);
      if (found) {
        current = found;
      } else {
        return null; // Path part not found
      }
    } else {
      return null; // A file was found in the middle of the path
    }
  }
  return current;
};


export default function LinuxCommandShellPage() {
  const [history, setHistory] = useState<string[]>(["Namaste! Aap OSVerse Shell use kar rahe ho. Commands dekhne ke liye ‘list’ likhe"]);
  const [input, setInput] = useState('');
  const [fileSystem, setFileSystem] = useState<FileSystem>(initialFileSystem);
  const [currentPath, setCurrentPath] = useState<string[]>(['~']);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);


  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleCommand = (command: string) => {
    const commandString = command.trim();
    const [cmd, ...args] = commandString.split(' ');
    let output = '';

    const executeCommand = () => {
      // --- Non-file-system commands ---
      switch (cmd) {
        case 'list':
          output = 'Available commands: ls, cd, pwd, cat, echo, mkdir, touch, clear';
          return;
        case 'clear':
          setHistory([]);
          return; // Early return to avoid adding to history
        case 'pwd':
          if (currentPath.length === 1) {
            output = '/home/user';
          } else {
            output = `/home/user/${currentPath.slice(1).join('/')}`;
          }
          return;
        case 'echo': {
            const redirectIndex = args.indexOf('>');
            if (redirectIndex > -1) {
                const contentArgs = args.slice(0, redirectIndex);
                const fileName = args[redirectIndex + 1];
                let content = contentArgs.join(' ');
                if (content.startsWith('"') && content.endsWith('"')) {
                    content = content.substring(1, content.length - 1);
                }

                if (!fileName) {
                    output = 'Error: echo: missing filename for redirection';
                    return;
                }
                
                const newFileSystem = JSON.parse(JSON.stringify(fileSystem));
                const liveCurrentNode = findNodeByPath(currentPath, newFileSystem) as Directory | null;
                
                if (liveCurrentNode?.type !== 'directory') {
                    output = 'Error: Current path is not a valid directory.';
                } else {
                    let file = liveCurrentNode.children.find(c => c.name === fileName);
    
                    if (file && file.type === 'directory') {
                        output = `Error: echo: ${fileName}: Is a directory`;
                    } else {
                        if (file) { // File exists
                            (file as File).content = content;
                        } else { // File does not exist, create it
                            const newFile: File = { name: fileName, type: 'file', content: content };
                            liveCurrentNode.children.push(newFile);
                        }
                        setFileSystem(newFileSystem);
                    }
                }

            } else {
                output = args.join(' ');
            }
            return;
        }
        case '':
          return; // No command entered
      }

      // --- File-system commands ---
      const newFileSystem = JSON.parse(JSON.stringify(fileSystem));
      const liveCurrentNode = findNodeByPath(currentPath, newFileSystem) as Directory | null;

      if (liveCurrentNode?.type !== 'directory') {
          output = `Error: ${cmd}: current path is not a valid directory.`;
      } else {
          switch(cmd) {
            case 'ls': {
              output = liveCurrentNode.children
                .map(child => `${child.name}${child.type === 'directory' ? '/' : ''}`)
                .sort()
                .join('  ');
              break;
            }
            case 'cd': {
              const target = args[0] || '';
              if (!target || target === '~' || target === '~/') {
                setCurrentPath(['~']);
              } else if (target === '..') {
                if (currentPath.length > 1) {
                  setCurrentPath(prev => prev.slice(0, -1));
                }
              } else if (target.startsWith('~/')) {
                const newPath = ['~', ...target.slice(2).split('/').filter(p => p)];
                const targetNode = findNodeByPath(newPath, fileSystem);
                if (targetNode && targetNode.type === 'directory') {
                    setCurrentPath(newPath);
                } else {
                    output = `Error: cd: no such directory: ${target}`;
                }
              } else {
                const targetNode = liveCurrentNode.children.find(c => c.name === target);
                if (targetNode && targetNode.type === 'directory') {
                  setCurrentPath(prev => [...prev, target]);
                } else {
                  output = `Error: cd: no such directory: ${target}`;
                }
              }
              break;
            }
            case 'cat': {
              const fileName = args[0];
              if(!fileName) {
                output = 'Error: cat: missing operand';
                break;
              }
              const file = liveCurrentNode.children.find(c => c.name === fileName && c.type === 'file') as File;
              if (file) {
                output = file.content;
              } else {
                output = `Error: cat: ${fileName}: No such file or directory`;
              }
              break;
            }
            case 'mkdir': {
                const dirName = args[0];
                if (!dirName) {
                    output = 'Error: mkdir: missing operand';
                } else if (liveCurrentNode.children.some(c => c.name === dirName)) {
                    output = `Error: mkdir: cannot create directory '${dirName}': File exists`;
                } else {
                    const newDir: Directory = { name: dirName, type: 'directory', children: [] };
                    liveCurrentNode.children.push(newDir);
                    setFileSystem(newFileSystem);
                }
                break;
            }
            case 'touch': {
              const fileName = args[0];
              if(!fileName) {
                output = 'Error: touch: missing operand';
              } else if (!liveCurrentNode.children.some(c => c.name === fileName)) {
                const newFile: File = { name: fileName, type: 'file', content: '' };
                liveCurrentNode.children.push(newFile);
                setFileSystem(newFileSystem);
              }
              // If file exists, touch does nothing in this sim, so no output.
              break;
            }
            default:
              output = `command not found: ${cmd}`;
          }
      }
    }

    executeCommand();

    // Use a function with setHistory to get the latest path
    setCurrentPath(latestPath => {
      const promptPath = latestPath.length === 1 ? '~' : latestPath.slice(1).join('/');
      const newHistory = [...history, `user@osverse:${promptPath}$ ${commandString}`];
      if (output) {
        newHistory.push(output);
      }
      setHistory(newHistory);
      return latestPath;
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCommand(input);
      setInput('');
    }
  };
  
  const pathString = currentPath.length === 1 ? '~' : currentPath.slice(1).join('/');

  return (
    <Card className="font-code bg-black border-green-900/50 h-[80vh] flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none">
        <Terminal className="w-1/2 h-1/2 text-green-500/10" />
      </div>
      <CardHeader className="relative z-10 flex-row items-center justify-between border-b border-green-900/50 py-2">
        <CardTitle className="text-lg text-green-400 flex items-center">
          <Terminal className="w-4 h-4 mr-2" />
          OSVerse Shell
        </CardTitle>
        <div className="flex gap-1">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
        </div>
      </CardHeader>
      <CardContent
        className="relative z-10 p-4 flex-1 overflow-y-auto text-green-400 text-lg"
        onClick={() => inputRef.current?.focus()}
      >
        <div className="space-y-2">
            {history.map((line, index) => (
            <div key={index} className="whitespace-pre-wrap">
                {line.startsWith('user@osverse:') ? (
                    (() => {
                        const [prompt, ...cmdParts] = line.split('$ ');
                        const command = cmdParts.join('$ ');
                        return (
                            <div>
                                <span className="text-accent">{prompt}</span>
                                <span className="text-primary">$ </span>
                                <span className="text-white">{command}</span>
                            </div>
                        )
                    })()
                ) : (
                <div>{line}</div>
                )}
            </div>
            ))}
        </div>
        <div ref={terminalEndRef} />
      </CardContent>
       <div className="relative z-10 p-2 border-t border-green-900/50 flex items-center text-lg bg-black">
        <span className="text-accent">user@osverse:{pathString}</span>
        <span className="text-primary">$ </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleInputKeyDown}
          className="flex-1 bg-transparent text-white focus:outline-none pl-2"
          autoComplete="off"
          spellCheck="false"
        />
      </div>
    </Card>
  );
}
