/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FolderMinus, 
  Search, 
  GitBranch, 
  Blocks, 
  Settings, 
  Sparkles, 
  Play, 
  User, 
  HelpCircle, 
  ChevronRight,
  ChevronLeft,
  X,
  Plus
} from 'lucide-react';
import { 
  WorkspaceItem, 
  ActiveTab, 
  GitFileState, 
  GitCommit, 
  EditorSettings, 
  ExtensionItem, 
  CopilotMessage, 
  TerminalLine, 
  Problem 
} from './types';
import SidebarViewer from './components/SidebarViewer';
import CodeEditor from './components/CodeEditor';
import PreviewTerminal from './components/PreviewTerminal';
import CopilotPanel from './components/CopilotPanel';

export default function App() {
  // Activity bar layout
  const [activeSection, setActiveSection] = useState<'explorer' | 'search' | 'git' | 'extensions' | 'settings'>('explorer');
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCopilotCollapsed, setIsCopilotCollapsed] = useState(false);

  // Filesystem Workspace state
  const [filesTree, setFilesTree] = useState<WorkspaceItem[]>([]);
  const [loadedFilesContent, setLoadedFilesContent] = useState<Record<string, string>>({});
  
  // Editor tabs
  const [tabs, setTabs] = useState<ActiveTab[]>([]);
  const [activeTabPath, setActiveTabPath] = useState<string | null>(null);
  const [activeContent, setActiveContent] = useState('');

  // Search & Replace state
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ path: string; line: number; text: string }[]>([]);

  // Git revisions control state
  const [gitFiles, setGitFiles] = useState<GitFileState[]>([]);
  const [gitCommits, setGitCommits] = useState<GitCommit[]>([]);

  // Extensions list
  const [extensions, setExtensions] = useState<ExtensionItem[]>([
    {
      id: 'theme-synthwave',
      name: "Synthwave '84 Theme",
      description: "A gorgeous, retro neon pink and glowing twilight cyberpunk profile.",
      publisher: "RobbOwen",
      version: "v0.1.2",
      downloads: "1.2M",
      rating: 4.8,
      installed: false,
      category: 'Themes'
    },
    {
      id: 'theme-monokai',
      name: "Monokai Classic",
      description: "Retro dark-brown coding colors with high-contrast pastel green tags.",
      publisher: "MonokaiDev",
      version: "v1.0.4",
      downloads: "840K",
      rating: 4.6,
      installed: false,
      category: 'Themes'
    },
    {
      id: 'eslint-linter',
      name: "ESLint Smart Linter",
      description: "Finds braces mismatched, trailing commas, and style bugs instantly.",
      publisher: "Dirkbaeumer",
      version: "v2.4.0",
      downloads: "4.5M",
      rating: 4.9,
      installed: true,
      category: 'Linter'
    },
    {
      id: 'prettier-formatter',
      name: "Prettier Beautifier",
      description: "Auto-formats javascript structures with a single key press.",
      publisher: "PrettierOrg",
      version: "v3.1.1",
      downloads: "6.1M",
      rating: 4.9,
      installed: true,
      category: 'Formatter'
    },
    {
      id: 'vim-keybindings',
      name: "Vim Keybindings",
      description: "Simulates classic terminal modal keystrokes inside the writing box.",
      publisher: "VimTeam",
      version: "v1.18.0",
      downloads: "920K",
      rating: 4.5,
      installed: false,
      category: 'Language Support'
    }
  ]);

  // Integrated Editor settings
  const [settings, setSettings] = useState<EditorSettings>({
    fontSize: 13,
    wordWrap: true,
    minimap: true,
    tabSize: 2,
    theme: 'vs-dark',
    autoSave: false,
    formatOnSave: false
  });

  // Bottom sheets terminal logging & problems
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [activeSheet, setActiveSheet] = useState<'terminal' | 'problems' | 'preview'>('preview');

  // AI assistant messaging logs
  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>([]);
  const [isCopilotLoading, setIsCopilotLoading] = useState(false);
  const [isCodeExecuting, setIsCodeExecuting] = useState(false);

  // Top Menu Bar active dropdown states
  const [activeDropdown, setActiveDropdown] = useState<'file' | 'edit' | 'selection' | 'view' | 'go' | 'run' | 'terminal' | 'help' | null>(null);

  // Command Palette & Modals
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [isNewPaletteOpen, setIsNewPaletteOpen] = useState(false);
  const [paletteType, setPaletteType] = useState<'file' | 'directory'>('file');
  const [paletteValue, setPaletteValue] = useState('');

  // Load tree and diagnostics on mount
  useEffect(() => {
    fetchWorkspaceTree();
    logTerminalInit();
    diagnoseWorkspaceIssues();
  }, []);

  // Sync settings when themes extension toggle changes
  const handleToggleExtension = (id: string) => {
    setExtensions(prev => prev.map(ext => {
      if (ext.id === id) {
        const nextState = !ext.installed;
        // Side effects for theme extensions
        if (id === 'theme-synthwave' && nextState) {
          setSettings(s => ({ ...s, theme: 'synthwave' }));
          // Disable monokai to avoid clash
          setExtensions(curr => curr.map(e => e.id === 'theme-monokai' ? { ...e, installed: false } : e));
        } else if (id === 'theme-monokai' && nextState) {
          setSettings(s => ({ ...s, theme: 'monokai' }));
          // Disable synthwave to avoid clash
          setExtensions(curr => curr.map(e => e.id === 'theme-synthwave' ? { ...e, installed: false } : e));
        } else if ((id === 'theme-synthwave' || id === 'theme-monokai') && !nextState) {
          setSettings(s => ({ ...s, theme: 'vs-dark' }));
        }
        return { ...ext, installed: nextState };
      }
      return ext;
    }));
  };

  const handleUpdateSettings = (updated: Partial<EditorSettings>) => {
    setSettings(prev => ({ ...prev, ...updated }));
  };

  // 1. Filesystem sync logic
  const fetchWorkspaceTree = async () => {
    try {
      const res = await fetch('/api/workspace/files');
      const data = await res.json();
      if (data.success) {
        setFilesTree(data.tree);
      }
    } catch (err) {
      console.error("Failed to read workspace tree: ", err);
    }
  };

  const loadFileContentOnDemand = async (path: string) => {
    try {
      const res = await fetch(`/api/file?path=${encodeURIComponent(path)}`);
      const data = await res.json();
      if (data.success) {
        setLoadedFilesContent(prev => ({ ...prev, [path]: data.content }));
        return data.content;
      }
      return '';
    } catch (err) {
      console.error("Failed to load file content: ", err);
      return '';
    }
  };

  const handleSelectFile = async (path: string) => {
    const fileName = path.split('/').pop() || path;
    
    // Check if tab is already open
    const existingTab = tabs.find(t => t.path === path);
    if (existingTab) {
      setActiveTabPath(path);
      const cachedContent = loadedFilesContent[path] || '';
      setActiveContent(cachedContent);
      return;
    }

    // load file content from backend
    const contentOnDisk = await loadFileContentOnDemand(path);
    
    // Add tab
    const newTab: ActiveTab = { path, name: fileName, isDirty: false };
    setTabs(prev => [...prev, newTab]);
    setActiveTabPath(path);
    setActiveContent(contentOnDisk);
  };

  const handleSelectTab = (path: string) => {
    setActiveTabPath(path);
    const cachedContent = loadedFilesContent[path] || '';
    setActiveContent(cachedContent);
  };

  const handleCloseTab = (path: string) => {
    const remainingTabs = tabs.filter(t => t.path !== path);
    setTabs(remainingTabs);

    if (activeTabPath === path) {
      if (remainingTabs.length > 0) {
        const nextTab = remainingTabs[remainingTabs.length - 1];
        setActiveTabPath(nextTab.path);
        setActiveContent(loadedFilesContent[nextTab.path] || '');
      } else {
        setActiveTabPath(null);
        setActiveContent('');
      }
    }
  };

  const handleContentChange = (newVal: string) => {
    if (!activeTabPath) return;
    setActiveContent(newVal);
    setLoadedFilesContent(prev => ({ ...prev, [activeTabPath]: newVal }));

    // Mark tab dirty
    setTabs(prev => prev.map(t => t.path === activeTabPath ? { ...t, isDirty: true } : t));

    // Git delta calculation: add to modifications if different
    const gitIndex = gitFiles.findIndex(f => f.path === activeTabPath);
    if (gitIndex === -1) {
      const state: GitFileState = { path: activeTabPath, status: 'modified' };
      setGitFiles(prev => [...prev, state]);
    }

    // Run Auto Save if enabled
    if (settings.autoSave) {
      debouncedSave(activeTabPath, newVal);
    }

    // Run diagnostics
    diagnoseWorkspaceIssues();
  };

  // Simple debounced auto-save simulator
  let saveTimeout: any = null;
  const debouncedSave = (filePath: string, val: string) => {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      saveFileBytesDirectly(filePath, val);
    }, 1500);
  };

  const saveFileBytesDirectly = async (filePath: string, val: string) => {
    try {
      await fetch('/api/file/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: filePath, content: val })
      });
      // Mark as saved
      setTabs(prev => prev.map(t => t.path === filePath ? { ...t, isDirty: false } : t));
    } catch (err) {
      console.error("Autosave hit error: ", err);
    }
  };

  const handleSaveActiveFile = async () => {
    if (!activeTabPath) return;

    // Optional Formatter Extension formatting
    let formattedValue = activeContent;
    const isFormatterEnabled = extensions.find(e => e.id === 'prettier-formatter')?.installed;
    if (settings.formatOnSave && isFormatterEnabled) {
      formattedValue = mockBeautifyCode(activeContent, activeTabPath);
      setActiveContent(formattedValue);
    }

    try {
      const res = await fetch('/api/file/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: activeTabPath, content: formattedValue })
      });
      const data = await res.json();
      if (data.success) {
        setTabs(prev => prev.map(t => t.path === activeTabPath ? { ...t, isDirty: false } : t));
        setLoadedFilesContent(prev => ({ ...prev, [activeTabPath]: formattedValue }));
        
        // Push saving notification in editor footer
        pushTerminalLog(`Saved successfully: /workspace/${activeTabPath}`, 'info');
        fetchWorkspaceTree();
      }
    } catch (err) {
      pushTerminalLog(`Failed write save: ${err}`, 'error');
    }
  };

  // Mock code beautifier
  const mockBeautifyCode = (code: string, path: string) => {
    const ext = path.split('.').pop()?.toLowerCase();
    if (ext === 'js' || ext === 'ts' || ext === 'tsx') {
      // cleans double empty lines and formats loose spaces around elements
      return code.split('\n')
        .map(line => line.trimEnd())
        .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
        .join('\n');
    }
    return code;
  };

  // Create document
  const handleCreateDocument = async (parentPath: string | null, fullName: string, type: 'file' | 'directory') => {
    try {
      const res = await fetch('/api/file/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: fullName, type })
      });
      const data = await res.json();
      if (data.success) {
        pushTerminalLog(`Created successfully: /workspace/${fullName}`, 'info');
        fetchWorkspaceTree();

        // If file, open in editor instantly
        if (type === 'file') {
          handleSelectFile(fullName);
        }
      } else {
        pushTerminalLog(`Create failed: ${data.error}`, 'error');
      }
    } catch (err) {
      pushTerminalLog(`Error creating items: ${err}`, 'error');
    }
  };

  // Delete document
  const handleDeleteDocument = async (path: string) => {
    try {
      const res = await fetch('/api/file/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
      });
      const data = await res.json();
      if (data.success) {
        pushTerminalLog(`Deleted successfully: /workspace/${path}`, 'info');
        handleCloseTab(path);
        fetchWorkspaceTree();
      }
    } catch (err) {
      pushTerminalLog(`Error deleting file path: ${err}`, 'error');
    }
  };

  // Rename document
  const handleRenameDocument = async (oldPath: string, newPath: string) => {
    try {
      const res = await fetch('/api/file/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPath, newPath })
      });
      const data = await res.json();
      if (data.success) {
        pushTerminalLog(`Renamed: ${oldPath} to ${newPath}`, 'info');
        
        // Update loaded content cache
        const oldContent = loadedFilesContent[oldPath];
        if (oldContent !== undefined) {
          const updatedLoaded = { ...loadedFilesContent };
          delete updatedLoaded[oldPath];
          updatedLoaded[newPath] = oldContent;
          setLoadedFilesContent(updatedLoaded);
        }

        // Rename tab mappings
        setTabs(prev => prev.map(t => {
          if (t.path === oldPath) {
            return { ...t, path: newPath, name: newPath.split('/').pop() || newPath };
          }
          return t;
        }));

        if (activeTabPath === oldPath) {
          setActiveTabPath(newPath);
        }

        fetchWorkspaceTree();
      } else {
        pushTerminalLog(`Rename error: ${data.error}`, 'error');
      }
    } catch (err) {
      pushTerminalLog(`Error renaming: ${err}`, 'error');
    }
  };

  // 2. Global search & replaces
  const handleGlobalSearch = () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const matches: { path: string; line: number; text: string }[] = [];
    
    // Recursive search in files cached or on disk 
    Object.entries(loadedFilesContent).forEach(([filePath, contentVal]) => {
      const contentText = String(contentVal);
      const lines = contentText.split('\n');
      lines.forEach((lineText, idx) => {
        if (lineText.toLowerCase().includes(searchQuery.toLowerCase())) {
          matches.push({
            path: filePath,
            line: idx + 1,
            text: lineText
          });
        }
      });
    });

    setSearchResults(matches);
  };

  const handleGlobalReplace = async () => {
    if (!searchQuery.trim()) return;

    let affectedCount = 0;
    const savePromises = Object.entries(loadedFilesContent).map(async ([filePath, codeVal]) => {
      const codeText = String(codeVal);
      if (codeText.toLowerCase().includes(searchQuery.toLowerCase())) {
        affectedCount++;
        // Replace with case-insensitivity or global regex
        const regexText = new RegExp(searchQuery, 'gi');
        const replacedCode = codeText.replace(regexText, replaceQuery);
        
        // Cache update
        setLoadedFilesContent(prev => ({ ...prev, [filePath]: replacedCode }));
        if (activeTabPath === filePath) {
          setActiveContent(replacedCode);
        }

        // Save immediately
        await saveFileBytesDirectly(filePath, replacedCode);
      }
    });

    await Promise.all(savePromises);
    pushTerminalLog(`Replaced matches in ${affectedCount} file(s).`, 'info');
    setSearchQuery('');
    setReplaceQuery('');
    setSearchResults([]);
    fetchWorkspaceTree();
  };

  // 3. Git revisions simulation
  const handleStageFile = (path: string) => {
    setGitFiles(prev => prev.map(f => f.path === path ? { ...f, status: 'staged' } : f));
  };

  const handleUnstageFile = (path: string) => {
    setGitFiles(prev => prev.map(f => f.path === path ? { ...f, status: 'modified' } : f));
  };

  const handleCommitChanges = (message: string) => {
    const staged = gitFiles.filter(f => f.status === 'staged');
    if (staged.length === 0) return;

    const newCommit: GitCommit = {
      id: Math.random().toString(36).substring(2, 8).toUpperCase(),
      message,
      author: 'dwatsongroupofit',
      date: new Date().toLocaleTimeString(),
      files: staged.map(f => ({ path: f.path, status: 'modified' }))
    };

    setGitCommits(prev => [newCommit, ...prev]);
    // Clear staged files in Git tracker
    setGitFiles(prev => prev.filter(f => f.status !== 'staged'));
    pushTerminalLog(`Committed [${newCommit.id}]: ${message}`, 'info');
  };

  // 4. Executing scripts on container server process
  const handleExecuteCode = async () => {
    if (!activeTabPath) return;

    // Force save active file first to execute the latest content
    await handleSaveActiveFile();

    setIsCodeExecuting(true);
    setActiveSheet('terminal'); // Dynamic display focus
    pushTerminalLog(`Running code validation inside Node process: ${activeTabPath}...`, 'info');

    try {
      const res = await fetch('/api/terminal/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: activeTabPath })
      });
      const data = await res.json();
      
      if (data.logs && Array.isArray(data.logs)) {
        data.logs.forEach((logStr: string) => {
          let lineType: 'info' | 'error' | 'output' | 'input' = 'output';
          if (logStr.startsWith('$')) lineType = 'input';
          else if (logStr.startsWith('Error') || logStr.startsWith('System Error')) lineType = 'error';
          else if (logStr.startsWith('Process completed')) lineType = 'info';

          pushTerminalLog(logStr, lineType);
        });
      }
    } catch (err) {
      pushTerminalLog(`Runtime execution crashed: ${err}`, 'error');
    } finally {
      setIsCodeExecuting(false);
    }
  };

  // 5. AI Copilot prompts
  const handleSendCopilotMessage = async (queryText: string) => {
    if (!queryText.trim() || isCopilotLoading) return;

    // Append developer message
    const devMessage: CopilotMessage = {
      id: Math.random().toString(),
      role: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString()
    };
    setCopilotMessages(prev => [...prev, devMessage]);
    setIsCopilotLoading(true);

    try {
      const response = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          activeFile: activeTabPath,
          activeContent: activeContent,
          fullWorkspaceTree: filesTree
        })
      });
      const data = await response.json();

      if (data.reply) {
        const botMessage: CopilotMessage = {
          id: Math.random().toString(),
          role: 'assistant',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString()
        };
        setCopilotMessages(prev => [...prev, botMessage]);
      } else if (data.error) {
        throw new Error(data.error);
      }
    } catch (err: any) {
      const errorMessage: CopilotMessage = {
        id: Math.random().toString(),
        role: 'assistant',
        text: `Error prompting assistant: ${err.message || 'Check connection details.'}`,
        timestamp: new Date().toLocaleTimeString()
      };
      setCopilotMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsCopilotLoading(false);
    }
  };

  // Apply code generated by Copilot to the active tab
  const handleApplyCopilotCode = (generatedSnippet: string) => {
    if (!activeTabPath) return;
    handleContentChange(generatedSnippet);
    pushTerminalLog(`AI generated changes loaded into /workspace/${activeTabPath}. Remember to Save!`, 'info');
  };

  // Explain with AI button trigger in toolbar
  const handleExplainCurrentCodeWithAI = () => {
    if (!activeTabPath) return;
    setIsCopilotCollapsed(false);
    const explainQuery = `Explain the functionalities and data flow in detail for my script file "${activeTabPath}":\n\n\`\`\`\n${activeContent}\n\`\`\``;
    handleSendCopilotMessage(explainQuery);
  };

  // Helper diagnostics linter simulation
  const diagnoseWorkspaceIssues = () => {
    const isLinterEnabled = extensions.find(e => e.id === 'eslint-linter')?.installed;
    if (!isLinterEnabled) {
      setProblems([]);
      return;
    }

    const issuesLine: Problem[] = [];
    if (activeTabPath && activeContent) {
      // Find quick linter failures such as mismatched braces or direct alerts
      const scanLines = activeContent.split('\n');
      scanLines.forEach((text, li) => {
        if (text.includes('alert(')) {
          issuesLine.push({
            file: activeTabPath,
            severity: 'error',
            message: "Avoid using window.alert as it locks client UI sandboxes.",
            line: li + 1,
            column: text.indexOf('alert(') + 1
          });
        }
        if (text.includes('debugger')) {
          issuesLine.push({
            file: activeTabPath,
            severity: 'warning',
            message: "debugger statement should be omitted in optimized production bundles.",
            line: li + 1,
            column: text.indexOf('debugger') + 1
          });
        }
      });
    }
    setProblems(issuesLine);
  };

  // Log builders
  const pushTerminalLog = (text: string, type: 'info' | 'output' | 'error' | 'input' = 'output') => {
    const newLine: TerminalLine = {
      text,
      type,
      timestamp: new Date().toLocaleTimeString()
    };
    setTerminalLines(prev => [...prev, newLine]);
  };

  const logTerminalInit = () => {
    pushTerminalLog("[VS Code Clone Engine] Boot initialized successfully.", "info");
    pushTerminalLog("- Active workspace: /workspace [Node.js Container]", "info");
    pushTerminalLog("- AI Core: Connected to server-side Gemini 3.5 proxy.", "info");
    pushTerminalLog("- Safe sandbox port listener: Active. Split browser preview online.", "info");
  };

  return (
    <div className="w-full h-screen flex flex-col bg-[#1e1e1e] text-[#cccccc] font-sans overflow-hidden select-none select-text" id="master-ide-root">
      
      {/* Click-outside dispatcher for floating dropdowns */}
      {activeDropdown && (
        <div 
          className="fixed inset-0 z-30 bg-transparent cursor-default select-none" 
          onClick={() => setActiveDropdown(null)} 
        />
      )}

      {/* 1. MASTER UPPER TITLE BAR WITH COLLABORATIVE MENUS */}
      <div className="bg-[#323233] px-3 py-1 flex items-center justify-between border-b border-black font-sans text-[12px] select-none shrink-0 relative z-40" id="ide-top-title-bar">
        <div className="flex items-center gap-4">
          {/* macOS window control buttons style */}
          <div className="flex space-x-1.5 items-center select-none">
            <div className="w-3.5 h-3.5 rounded-full bg-[#ff5f56] flex items-center justify-center text-[8px] text-[#ff5f56]/10 hover:text-black cursor-pointer transition-colors">✕</div>
            <div className="w-3.5 h-3.5 rounded-full bg-[#ffbd2e] flex items-center justify-center text-[8px] text-[#ffbd2e]/10 hover:text-black cursor-pointer transition-colors">─</div>
            <div className="w-3.5 h-3.5 rounded-full bg-[#27c93f] flex items-center justify-center text-[8px] text-[#27c93f]/10 hover:text-black cursor-pointer transition-colors">⤢</div>
          </div>
          
          <div className="flex items-center gap-1 bg-[#007acc] text-white px-1.5 py-0.5 rounded shadow-xs text-[10px] font-extrabold tracking-widest font-mono shrink-0">
            IDE:LIVE
          </div>

          {/* Fallback menu containers */}
          <div className="flex items-center space-x-0.5 text-[#cccccc]/85 relative z-50">
            {/* File Dropdown */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'file' ? null : 'file');
                }}
                onMouseEnter={() => {
                  if (activeDropdown) setActiveDropdown('file');
                }}
                className={`px-2.5 py-1 rounded hover:bg-[#4d4d4d]/50 hover:text-white transition-all font-medium outline-none cursor-pointer text-xs ${
                  activeDropdown === 'file' ? 'bg-[#3c3c3c] text-white' : ''
                }`}
              >
                File
              </button>
              {activeDropdown === 'file' && (
                <div className="absolute top-[28px] left-0 mt-0.5 w-[200px] bg-[#252526] border border-[#3e3e3f] rounded shadow-2xl py-1 text-[11px] flex flex-col z-50 text-[#cccccc] bg-opacity-98 backdrop-blur-md">
                  <button 
                    onClick={() => {
                      setPaletteType('file');
                      setPaletteValue('');
                      setIsNewPaletteOpen(true);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>New File...</span>
                    <span className="text-[9px] opacity-65 font-mono">⌘N</span>
                  </button>
                  <button 
                    onClick={() => {
                      setPaletteType('directory');
                      setPaletteValue('');
                      setIsNewPaletteOpen(true);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>New Folder...</span>
                    <span className="text-[9px] opacity-65 font-mono">⌥N</span>
                  </button>
                  <div className="h-px bg-[#3c3c3c] my-1" />
                  <button 
                    onClick={() => {
                      handleSaveActiveFile();
                      setActiveDropdown(null);
                    }}
                    disabled={!activeTabPath}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#555]"
                  >
                    <span>Save File</span>
                    <span className="text-[9px] opacity-65 font-mono">⌘S</span>
                  </button>
                  <button 
                    onClick={() => {
                      fetchWorkspaceTree();
                      setActiveDropdown(null);
                      pushTerminalLog("Refreshing workspace directory files on server container...", "info");
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Refresh Workspace</span>
                    <span className="text-[9px] opacity-65 font-mono">⌥R</span>
                  </button>
                </div>
              )}
            </div>

            {/* Edit Dropdown */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'edit' ? null : 'edit');
                }}
                onMouseEnter={() => {
                  if (activeDropdown) setActiveDropdown('edit');
                }}
                className={`px-2.5 py-1 rounded hover:bg-[#4d4d4d]/50 hover:text-white transition-all font-medium outline-none cursor-pointer text-xs ${
                  activeDropdown === 'edit' ? 'bg-[#3c3c3c] text-white' : ''
                }`}
              >
                Edit
              </button>
              {activeDropdown === 'edit' && (
                <div className="absolute top-[28px] left-0 mt-0.5 w-[200px] bg-[#252526] border border-[#3e3e3f] rounded shadow-2xl py-1 text-[11px] flex flex-col z-50 text-[#cccccc] bg-opacity-98 backdrop-blur-md">
                  <button 
                    onClick={() => {
                      pushTerminalLog("Undo command triggered locally.", "info");
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Undo</span>
                    <span className="text-[9px] opacity-65 font-mono">⌘Z</span>
                  </button>
                  <button 
                    onClick={() => {
                      pushTerminalLog("Redo command triggered locally.", "info");
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Redo</span>
                    <span className="text-[9px] opacity-65 font-mono">⇧⌘Z</span>
                  </button>
                  <div className="h-px bg-[#3c3c3c] my-1" />
                  <button 
                    onClick={() => {
                      if (activeTabPath && activeContent) {
                        const formatted = mockBeautifyCode(activeContent, activeTabPath);
                        handleContentChange(formatted);
                        pushTerminalLog("Code auto-formatted instantly.", "info");
                      }
                      setActiveDropdown(null);
                    }}
                    disabled={!activeTabPath}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <span>Format Document</span>
                    <span className="text-[9px] opacity-65 font-mono">⇧⌥F</span>
                  </button>
                  <button 
                    onClick={() => {
                      setActiveSection('search');
                      setIsSidebarCollapsed(false);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Replace in Files...</span>
                    <span className="text-[9px] opacity-65 font-mono">⇧⌘F</span>
                  </button>
                </div>
              )}
            </div>

            {/* Selection Dropdown */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'selection' ? null : 'selection');
                }}
                onMouseEnter={() => {
                  if (activeDropdown) setActiveDropdown('selection');
                }}
                className={`px-2.5 py-1 rounded hover:bg-[#4d4d4d]/50 hover:text-white transition-all font-medium outline-none cursor-pointer text-xs ${
                  activeDropdown === 'selection' ? 'bg-[#3c3c3c] text-white' : ''
                }`}
              >
                Selection
              </button>
              {activeDropdown === 'selection' && (
                <div className="absolute top-[28px] left-0 mt-0.5 w-[200px] bg-[#252526] border border-[#3e3e3f] rounded shadow-2xl py-1 text-[11px] flex flex-col z-50 text-[#cccccc] bg-opacity-98 backdrop-blur-md">
                  <button 
                    onClick={() => {
                      pushTerminalLog("Selection: Select All text simulation initiated.", "info");
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Select All</span>
                    <span className="text-[9px] opacity-65 font-mono">⌘A</span>
                  </button>
                  <button 
                    onClick={() => {
                      pushTerminalLog("Selection: Expand text span.", "info");
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Expand Selection</span>
                    <span className="text-[9px] opacity-65 font-mono">⌃⇧⌘→</span>
                  </button>
                  <button 
                    onClick={() => {
                      pushTerminalLog("Selection: Shrink text span.", "info");
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Shrink Selection</span>
                    <span className="text-[9px] opacity-65 font-mono">⌃⇧⌘←</span>
                  </button>
                </div>
              )}
            </div>

            {/* View Dropdown */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'view' ? null : 'view');
                }}
                onMouseEnter={() => {
                  if (activeDropdown) setActiveDropdown('view');
                }}
                className={`px-2.5 py-1 rounded hover:bg-[#4d4d4d]/50 hover:text-white transition-all font-medium outline-none cursor-pointer text-xs ${
                  activeDropdown === 'view' ? 'bg-[#3c3c3c] text-white' : ''
                }`}
              >
                View
              </button>
              {activeDropdown === 'view' && (
                <div className="absolute top-[28px] left-0 mt-0.5 w-[200px] bg-[#252526] border border-[#3e3e3f] rounded shadow-2xl py-1 text-[11px] flex flex-col z-50 text-[#cccccc] bg-opacity-98 backdrop-blur-md">
                  <button 
                    onClick={() => {
                      setIsSidebarCollapsed(!isSidebarCollapsed);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Toggle Side Bar</span>
                    <span className="text-[9px] opacity-65 font-mono">⌘B</span>
                  </button>
                  <button 
                    onClick={() => {
                      setIsCopilotCollapsed(!isCopilotCollapsed);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Toggle AI Copilot</span>
                    <span className="text-[9px] opacity-65 font-mono">⌥C</span>
                  </button>
                  <div className="h-px bg-[#3c3c3c] my-1" />
                  <button 
                    onClick={() => {
                      setActiveSection('explorer');
                      setIsSidebarCollapsed(false);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Explorer View</span>
                    <span className="text-[9px] opacity-65 font-mono">⇧⌘E</span>
                  </button>
                  <button 
                    onClick={() => {
                      setActiveSection('search');
                      setIsSidebarCollapsed(false);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Search Index</span>
                    <span className="text-[9px] opacity-65 font-mono">⇧⌘F</span>
                  </button>
                  <button 
                    onClick={() => {
                      setActiveSection('git');
                      setIsSidebarCollapsed(false);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Source Control</span>
                    <span className="text-[9px] opacity-65 font-mono">⌃⇧G</span>
                  </button>
                  <button 
                    onClick={() => {
                      setActiveSection('extensions');
                      setIsSidebarCollapsed(false);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Extensions Hub</span>
                    <span className="text-[9px] opacity-65 font-mono">⇧⌘X</span>
                  </button>
                  <button 
                    onClick={() => {
                      setActiveSection('settings');
                      setIsSidebarCollapsed(false);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Editor Settings</span>
                    <span className="text-[9px] opacity-65 font-mono">⌘,</span>
                  </button>
                </div>
              )}
            </div>

            {/* Go Dropdown */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'go' ? null : 'go');
                }}
                onMouseEnter={() => {
                  if (activeDropdown) setActiveDropdown('go');
                }}
                className={`px-2.5 py-1 rounded hover:bg-[#4d4d4d]/50 hover:text-white transition-all font-medium outline-none cursor-pointer text-xs ${
                  activeDropdown === 'go' ? 'bg-[#3c3c3c] text-white' : ''
                }`}
              >
                Go
              </button>
              {activeDropdown === 'go' && (
                <div className="absolute top-[28px] left-0 mt-0.5 w-[200px] bg-[#252526] border border-[#3e3e3f] rounded shadow-2xl py-1 text-[11px] flex flex-col z-50 text-[#cccccc] bg-opacity-98 backdrop-blur-md">
                  <button 
                    onClick={() => {
                      setActiveSection('explorer');
                      setIsSidebarCollapsed(false);
                      setActiveDropdown(null);
                      pushTerminalLog("Go to File command simulated. Simply browse files in the left workspace drawer.", "info");
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Go to File...</span>
                    <span className="text-[9px] opacity-65 font-mono">⌘P</span>
                  </button>
                  <button 
                    onClick={() => {
                      setActiveSheet('problems');
                      setActiveDropdown(null);
                      pushTerminalLog("Focussed next workspace diagnostic.", "info");
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Next Problem</span>
                    <span className="text-[9px] opacity-65 font-mono">F8</span>
                  </button>
                </div>
              )}
            </div>

            {/* Run Dropdown */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'run' ? null : 'run');
                }}
                onMouseEnter={() => {
                  if (activeDropdown) setActiveDropdown('run');
                }}
                className={`px-2.5 py-1 rounded hover:bg-[#4d4d4d]/50 hover:text-white transition-all font-medium outline-none cursor-pointer text-xs ${
                  activeDropdown === 'run' ? 'bg-[#3c3c3c] text-white' : ''
                }`}
              >
                Run
              </button>
              {activeDropdown === 'run' && (
                <div className="absolute top-[28px] left-0 mt-0.5 w-[200px] bg-[#252526] border border-[#3e3e3f] rounded shadow-2xl py-1 text-[11px] flex flex-col z-50 text-[#cccccc] bg-opacity-98 backdrop-blur-md">
                  <button 
                    onClick={() => {
                      handleExecuteCode();
                      setActiveDropdown(null);
                    }}
                    disabled={!activeTabPath || isCodeExecuting}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <span>Run Without Debugging</span>
                    <span className="text-[9px] opacity-65 font-mono">⌃F5</span>
                  </button>
                  <button 
                    onClick={() => {
                      setActiveSheet('terminal');
                      pushTerminalLog("Initializing server process debugger protocol (inspection port 9229)...", "info");
                      handleExecuteCode();
                      setActiveDropdown(null);
                    }}
                    disabled={!activeTabPath || isCodeExecuting}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <span>Start Debugging</span>
                    <span className="text-[9px] opacity-65 font-mono text-emerald-400">F5</span>
                  </button>
                </div>
              )}
            </div>

            {/* Terminal Dropdown */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'terminal' ? null : 'terminal');
                }}
                onMouseEnter={() => {
                  if (activeDropdown) setActiveDropdown('terminal');
                }}
                className={`px-2.5 py-1 rounded hover:bg-[#4d4d4d]/50 hover:text-white transition-all font-medium outline-none cursor-pointer text-xs ${
                  activeDropdown === 'terminal' ? 'bg-[#3c3c3c] text-white' : ''
                }`}
              >
                Terminal
              </button>
              {activeDropdown === 'terminal' && (
                <div className="absolute top-[28px] left-0 mt-0.5 w-[200px] bg-[#252526] border border-[#3e3e3f] rounded shadow-2xl py-1 text-[11px] flex flex-col z-50 text-[#cccccc] bg-opacity-98 backdrop-blur-md">
                  <button 
                    onClick={() => {
                      setActiveSheet('terminal');
                      setActiveDropdown(null);
                      pushTerminalLog("Spawning sub-process shell environment...", "info");
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>New Terminal</span>
                    <span className="text-[9px] opacity-65 font-mono">⌃⇧`</span>
                  </button>
                  <button 
                    onClick={() => {
                      setTerminalLines([]);
                      setActiveDropdown(null);
                      pushTerminalLog("Terminal history log records cleared.", "info");
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Clear Terminal Console</span>
                    <span className="text-[9px] opacity-65 font-mono">⌘K</span>
                  </button>
                  <div className="h-px bg-[#3c3c3c] my-1" />
                  <button 
                    onClick={() => {
                      setActiveSheet('problems');
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Toggle Problems Sheet</span>
                    <span className="text-[9px] opacity-65 font-mono">⇧⌘M</span>
                  </button>
                  <button 
                    onClick={() => {
                      setActiveSheet('preview');
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Toggle Live Preview</span>
                    <span className="text-[9px] opacity-65 font-mono">⌥P</span>
                  </button>
                </div>
              )}
            </div>

            {/* Help Dropdown */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveDropdown(activeDropdown === 'help' ? null : 'help');
                }}
                onMouseEnter={() => {
                  if (activeDropdown) setActiveDropdown('help');
                }}
                className={`px-2.5 py-1 rounded hover:bg-[#4d4d4d]/50 hover:text-white transition-all font-medium outline-none cursor-pointer text-xs ${
                  activeDropdown === 'help' ? 'bg-[#3c3c3c] text-white' : ''
                }`}
              >
                Help
              </button>
              {activeDropdown === 'help' && (
                <div className="absolute top-[28px] left-0 mt-0.5 w-[200px] bg-[#252526] border border-[#3e3e3f] rounded shadow-2xl py-1 text-[11px] flex flex-col z-50 text-[#cccccc] bg-opacity-98 backdrop-blur-md">
                  <button 
                    onClick={() => {
                      setActiveDropdown(null);
                      pushTerminalLog("=== CLONE USER MANUAL ===", "info");
                      pushTerminalLog("- Leftmost vertical icons guide sidebar tabs.", "info");
                      pushTerminalLog("- Safe code execution uses physical Express APIs.", "info");
                      pushTerminalLog("- Use Command palette ('File' menu) to insert documents.", "info");
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full"
                  >
                    <span>Documentation Guide</span>
                    <span className="text-[9px] opacity-65 font-mono">F1</span>
                  </button>
                  <button 
                    onClick={() => {
                      setIsAboutModalOpen(true);
                      setActiveDropdown(null);
                    }}
                    className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white text-left transition-all flex justify-between items-center w-full font-bold text-sky-400"
                  >
                    <span>About VS Code Clone</span>
                    <span className="text-[9px] opacity-65 font-mono">INFO</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Global Breadcrumb */}
        <div className="hidden lg:block text-[#cccccc]/60 font-semibold text-xs tracking-tight select-none">
          dwatsongroupofit • <span className="text-[#cccccc]/40">workspace</span> {activeTabPath && `• /${activeTabPath}`}
        </div>

        {/* Top Controls right */}
        <div className="flex items-center gap-2 text-zinc-400 hover:text-white transition-all select-none">
          <button 
            onClick={() => {
              setIsCopilotCollapsed(!isCopilotCollapsed);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-all text-[11px] font-bold ${
              !isCopilotCollapsed ? 'bg-gradient-to-r from-blue-600/35 to-indigo-600/35 text-sky-400 border border-blue-500/20' : 'bg-[#3c3c3c] text-zinc-300 hover:bg-[#4d4d4d] hover:text-white border border-[#4d4d4d]'
            }`}
            title="Toggle Copilot visual grid"
            id="btn-toggle-side-copilot"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Copilot Companion
          </button>
        </div>
      </div>

      {/* 2. CORE WORKSPACE ASSEMBLY ROW */}
      <div className="flex-1 flex overflow-hidden w-full relative" id="ide-core-container">
        
        {/* A. LEFTMOST VERTICAL ACTIVITY BAR (VS CODE TRADEMARK) */}
        <div className="w-12 bg-[#333333] border-r border-[#2b2b2b] flex flex-col items-center justify-between py-4 select-none shrink-0" id="activity-bar">
          <div className="space-y-6 w-full flex flex-col items-center">
            {/* Explorer */}
            <button 
              onClick={() => {
                if (activeSection === 'explorer' && !isSidebarCollapsed) {
                  setIsSidebarCollapsed(true);
                } else {
                  setActiveSection('explorer');
                  setIsSidebarCollapsed(false);
                }
              }}
              title="Explorer (File Navigation)"
              className={`relative p-2 rounded transition-all group cursor-pointer ${
                activeSection === 'explorer' && !isSidebarCollapsed ? 'text-white opacity-100 scale-110' : 'text-zinc-500 opacity-40 hover:opacity-90'
              }`}
              id="activity-bar-explorer"
            >
              <FolderMinus className="w-5.5 h-5.5 stroke-[1.8]" />
              <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-white rounded-r-md transition-all ${
                activeSection === 'explorer' && !isSidebarCollapsed ? 'opacity-100' : 'opacity-0'
              }`} />
            </button>

            {/* Global Search */}
            <button 
              onClick={() => {
                if (activeSection === 'search' && !isSidebarCollapsed) {
                  setIsSidebarCollapsed(true);
                } else {
                  setActiveSection('search');
                  setIsSidebarCollapsed(false);
                }
              }}
              title="Search and Replace"
              className={`relative p-2 rounded transition-all group cursor-pointer ${
                activeSection === 'search' && !isSidebarCollapsed ? 'text-white opacity-100 scale-110' : 'text-zinc-500 opacity-40 hover:opacity-90'
              }`}
              id="activity-bar-search"
            >
              <Search className="w-5.5 h-5.5 stroke-[1.8]" />
              <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-white rounded-r-md transition-all ${
                activeSection === 'search' && !isSidebarCollapsed ? 'opacity-100' : 'opacity-0'
              }`} />
            </button>

            {/* Git Source Control */}
            <button 
              onClick={() => {
                if (activeSection === 'git' && !isSidebarCollapsed) {
                  setIsSidebarCollapsed(true);
                } else {
                  setActiveSection('git');
                  setIsSidebarCollapsed(false);
                }
              }}
              title="Source Control"
              className={`relative p-2 rounded transition-all group cursor-pointer ${
                activeSection === 'git' && !isSidebarCollapsed ? 'text-white opacity-100 scale-110' : 'text-zinc-500 opacity-40 hover:opacity-90'
              }`}
              id="activity-bar-git"
            >
              <GitBranch className="w-5.5 h-5.5 stroke-[1.8]" />
              {gitFiles.length > 0 && (
                <span className="absolute right-0 top-0 bg-blue-600 border border-zinc-950 text-[8px] text-white font-extrabold px-1 rounded-full leading-none">
                  {gitFiles.length}
                </span>
              )}
              <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-white rounded-r-md transition-all ${
                activeSection === 'git' && !isSidebarCollapsed ? 'opacity-100' : 'opacity-0'
              }`} />
            </button>

            {/* Extensions Hub */}
            <button 
              onClick={() => {
                if (activeSection === 'extensions' && !isSidebarCollapsed) {
                  setIsSidebarCollapsed(true);
                } else {
                  setActiveSection('extensions');
                  setIsSidebarCollapsed(false);
                }
              }}
              title="Extensions Marketplace"
              className={`relative p-2 rounded transition-all group cursor-pointer ${
                activeSection === 'extensions' && !isSidebarCollapsed ? 'text-white opacity-100 scale-110' : 'text-zinc-500 opacity-40 hover:opacity-90'
              }`}
              id="activity-bar-extensions"
            >
              <Blocks className="w-5.5 h-5.5 stroke-[1.8]" />
              <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-white rounded-r-md transition-all ${
                activeSection === 'extensions' && !isSidebarCollapsed ? 'opacity-100' : 'opacity-0'
              }`} />
            </button>

            {/* Settings Toggles */}
            <button 
              onClick={() => {
                if (activeSection === 'settings' && !isSidebarCollapsed) {
                  setIsSidebarCollapsed(true);
                } else {
                  setActiveSection('settings');
                  setIsSidebarCollapsed(false);
                }
              }}
              title="Editor Settings panel"
              className={`relative p-2 rounded transition-all group cursor-pointer ${
                activeSection === 'settings' && !isSidebarCollapsed ? 'text-white opacity-100 scale-110' : 'text-zinc-500 opacity-40 hover:opacity-90'
              }`}
              id="activity-bar-settings"
            >
              <Settings className="w-5.5 h-5.5 stroke-[1.8]" />
              <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-white rounded-r-md transition-all ${
                activeSection === 'settings' && !isSidebarCollapsed ? 'opacity-100' : 'opacity-0'
              }`} />
            </button>
          </div>

          {/* User profile details bottom */}
          <div className="space-y-5 text-zinc-500 hover:text-white transition-all flex flex-col items-center select-none">
            <User className="w-5 h-5 hover:text-white opacity-50 hover:opacity-100 transition-all cursor-pointer" title="Active Account Profile" />
            <Settings className="w-5 h-5 hover:text-white opacity-50 hover:opacity-100 transition-all cursor-pointer" title="Help Guide" />
          </div>
        </div>

        {/* B. SECONDARY ROW: COLLAPSIBLE SIDEBAR VIEWER */}
        {!isSidebarCollapsed && (
          <div 
            style={{ width: `${sidebarWidth}px` }} 
            className="h-full shrink-0 relative flex flex-col"
            id="collapsible-sidebar-viewer-wrapper"
          >
            <SidebarViewer 
              activeSection={activeSection}
              filesTree={filesTree}
              activeTabPath={activeTabPath}
              onSelectFile={handleSelectFile}
              onCreateItem={handleCreateDocument}
              onDeleteItem={handleDeleteDocument}
              onRenameItem={handleRenameDocument}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              replaceQuery={replaceQuery}
              setReplaceQuery={setReplaceQuery}
              onPerformSearch={handleGlobalSearch}
              searchResults={searchResults}
              onTriggerReplace={handleGlobalReplace}
              gitFiles={gitFiles}
              gitCommits={gitCommits}
              onStageFile={handleStageFile}
              onUnstageFile={handleUnstageFile}
              onCommitChanges={handleCommitChanges}
              extensions={extensions}
              onToggleExtension={handleToggleExtension}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
            />

            {/* Sidebar horizontal resizer handle */}
            <div 
              className="absolute right-0 top-0 w-1 h-full cursor-col-resize hover:bg-blue-500/40 z-30 transition-all"
              onMouseDown={(mouseDownEvent) => {
                const startWidth = sidebarWidth;
                const startX = mouseDownEvent.clientX;
                const onMouseMove = (moveEvent: MouseEvent) => {
                  const calculatedWidth = startWidth + (moveEvent.clientX - startX);
                  if (calculatedWidth > 180 && calculatedWidth < 450) {
                    setSidebarWidth(calculatedWidth);
                  }
                };
                const onMouseUp = () => {
                  document.removeEventListener('mousemove', onMouseMove);
                  document.removeEventListener('mouseup', onMouseUp);
                };
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
              }}
            />
          </div>
        )}

        {/* C. THIRD ROW: MAIN CONTENT SPLIT GRID (Code Writing Area + Bottom Terminal Columns) */}
        <div className="flex-1 flex flex-col overflow-hidden h-full">
          <div className="flex-1 flex overflow-hidden relative">
            <CodeEditor 
              activeTab={tabs.find(t => t.path === activeTabPath) || null}
              tabs={tabs}
              content={activeContent}
              onContentChange={handleContentChange}
              onSave={handleSaveActiveFile}
              onCloseTab={handleCloseTab}
              onSelectTab={handleSelectTab}
              settings={settings}
              onExplainWithAI={handleExplainCurrentCodeWithAI}
              onExecuteCode={handleExecuteCode}
              isExecuting={isCodeExecuting}
            />
          </div>

          {/* Bottom terminal logs and previews */}
          <PreviewTerminal 
            terminalLines={terminalLines}
            onClearTerminal={() => setTerminalLines([])}
            problems={problems}
            activeSheet={activeSheet}
            setActiveSheet={setActiveSheet}
          />
        </div>

        {/* D. FOURTH COL: COPILOT CONVERSATOR SHEET */}
        {!isCopilotCollapsed && (
          <CopilotPanel 
            messages={copilotMessages}
            onSendMessage={handleSendCopilotMessage}
            activeFileName={activeTabPath}
            activeFileContent={activeContent}
            filesTree={filesTree}
            isLoading={isCopilotLoading}
            onApplyCodeSnippet={handleApplyCopilotCode}
          />
        )}

      </div>

      {/* Sleek Command Palette Overlay style for Creating Items */}
      {isNewPaletteOpen && (
        <div className="fixed inset-0 bg-[#000000]/65 z-50 flex items-start justify-center pt-12 backdrop-blur-xs select-none">
          <div className="bg-[#252526] border border-[#007acc] shadow-2xl rounded-lg w-full max-w-lg overflow-hidden flex flex-col text-xs font-sans text-stone-200">
            <div className="bg-[#1e1e1e] p-2.5 flex items-center justify-between border-b border-[#3c3c3c]">
              <span className="font-semibold text-zinc-400">
                Command Palette: Create New {paletteType === 'file' ? 'File' : 'Folder'}
              </span>
              <button 
                onClick={() => setIsNewPaletteOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (paletteValue.trim()) {
                  handleCreateDocument(null, paletteValue.trim(), paletteType);
                  setIsNewPaletteOpen(false);
                }
              }}
              className="p-4 bg-[#252526] space-y-3 flex flex-col"
            >
              <div className="flex flex-col space-y-1.5">
                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                  Relative Workspace Path
                </label>
                <input 
                  autoFocus
                  type="text"
                  value={paletteValue}
                  onChange={(e) => setPaletteValue(e.target.value)}
                  placeholder={paletteType === 'file' ? "e.g., src/utils.ts or test.js" : "e.g., src/components or styles"}
                  className="bg-[#1e1e1e] border border-[#3e3e3f] hover:border-[#007acc] focus:border-[#007acc] outline-none text-[#cccccc] px-3 py-2 rounded text-[12px] font-mono font-medium transition-colors"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
                <span className="italic">Type path and press <span className="font-bold font-mono text-zinc-450">Enter</span> to build.</span>
                <div className="space-x-2">
                  <button 
                    type="button" 
                    onClick={() => setIsNewPaletteOpen(false)}
                    className="px-3 py-1.5 rounded bg-zinc-800 text-zinc-300 hover:bg-zinc-700/80 hover:text-white transition-colors cursor-pointer font-bold"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="px-3 py-1.5 rounded bg-[#007acc] text-white hover:bg-sky-600 transition-colors cursor-pointer font-bold"
                  >
                    Create {paletteType === 'file' ? 'File' : 'Folder'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* About Dialog Modal Overlay */}
      {isAboutModalOpen && (
        <div className="fixed inset-0 bg-[#000000]/70 z-50 flex items-center justify-center p-4 backdrop-blur-xs select-none">
          <div className="bg-[#252526] border border-[#3e3e3f] shadow-2xl rounded-xl w-full max-w-md overflow-hidden flex flex-col text-xs font-sans text-[#cccccc] relative transition-all">
            
            {/* Top decorative accent */}
            <div className="h-1 bg-[#007acc] w-full" />
            
            <div className="p-6 flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 bg-[#007acc]/10 border border-[#007acc]/45 rounded-2xl flex items-center justify-center shadow-lg relative shrink-0">
                <div className="w-10 h-10 bg-gradient-to-tr from-[#007acc] to-sky-400 rounded-xl flex items-center justify-center text-white font-black font-mono text-base shadow-md">
                  VSC
                </div>
                <span className="absolute -bottom-1 -right-1 bg-emerald-600 text-[8px] text-white font-extrabold px-1 rounded">PRO</span>
              </div>

              <div>
                <h3 className="text-base font-bold text-white tracking-wide">IDE:LIVE — Visual Studio Code Clone</h3>
                <p className="text-[11px] text-zinc-500 font-semibold select-all">Professional Web Edition • v1.2.5</p>
              </div>

              {/* Specification table metadata */}
              <div className="w-full bg-[#1e1e1e] border border-[#303031] rounded-lg p-3 text-left space-y-2 font-mono text-[10px] select-text">
                <div className="flex justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-500 font-bold">WORKSPACE ROOT</span>
                  <span className="text-sky-400">/workspace</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-500 font-bold">CONTAINER REPO</span>
                  <span className="text-[#cccccc]">dwatsongroupofit</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-500 font-bold">CLIENT LOGIC</span>
                  <span className="text-emerald-500">React 18 + Tailwind v4</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-500 font-bold">SERVER API</span>
                  <span className="text-purple-400">Express + fs + tsx</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500 font-bold">AI CO-ENGINE</span>
                  <span className="text-orange-400">Gemini 3.5 proxy</span>
                </div>
              </div>

              <div className="text-[11px] text-zinc-400 text-center leading-relaxed">
                A fully operational visual clone of VS Code running natively in a sandboxed Node.js virtualization cloud run. Integrates real file reading, saving, active script running, linting, git commits index, and generative artificial intelligence.
              </div>

              <div className="w-full flex items-center justify-between pt-3 border-t border-zinc-800/50">
                <div className="flex flex-col items-start select-text">
                  <span className="text-[9px] text-zinc-500 font-bold">BUILD ID</span>
                  <span className="text-[9px] font-mono text-zinc-400 underline leading-none">b66f2e35-2989-4652-87df-161d3b51ce0a</span>
                </div>
                <button 
                  onClick={() => setIsAboutModalOpen(false)}
                  className="px-4 py-1.5 rounded bg-[#007acc] text-white hover:bg-sky-600 font-bold tracking-wide transition-all cursor-pointer shadow-md shadow-[#007acc]/20"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
