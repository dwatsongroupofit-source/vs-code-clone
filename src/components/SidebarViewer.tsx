/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Folder, 
  FileCode, 
  ChevronRight, 
  ChevronDown, 
  Plus, 
  FolderPlus, 
  Trash2, 
  Edit3, 
  Search, 
  RefreshCw, 
  GitBranch, 
  Check, 
  Sparkles, 
  Settings, 
  Sliders, 
  Blocks,
  Clock,
  Code,
  FileText
} from 'lucide-react';
import { 
  WorkspaceItem, 
  GitFileState, 
  GitCommit, 
  ExtensionItem, 
  EditorSettings 
} from '../types';

interface SidebarViewerProps {
  activeSection: 'explorer' | 'search' | 'git' | 'extensions' | 'settings';
  filesTree: WorkspaceItem[];
  activeTabPath: string | null;
  onSelectFile: (path: string) => void;
  onCreateItem: (parentPath: string | null, name: string, type: 'file' | 'directory') => void;
  onDeleteItem: (path: string) => void;
  onRenameItem: (oldPath: string, newPath: string) => void;
  
  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  replaceQuery: string;
  setReplaceQuery: (query: string) => void;
  onPerformSearch: () => void;
  searchResults: { path: string; line: number; text: string }[];
  onTriggerReplace: () => void;

  // Git state
  gitFiles: GitFileState[];
  gitCommits: GitCommit[];
  onStageFile: (path: string) => void;
  onUnstageFile: (path: string) => void;
  onCommitChanges: (message: string) => void;

  // Extensions & Settings
  extensions: ExtensionItem[];
  onToggleExtension: (id: string) => void;
  settings: EditorSettings;
  onUpdateSettings: (settings: Partial<EditorSettings>) => void;
}

export default function SidebarViewer({
  activeSection,
  filesTree,
  activeTabPath,
  onSelectFile,
  onCreateItem,
  onDeleteItem,
  onRenameItem,
  searchQuery,
  setSearchQuery,
  replaceQuery,
  setReplaceQuery,
  onPerformSearch,
  searchResults,
  onTriggerReplace,
  gitFiles,
  gitCommits,
  onStageFile,
  onUnstageFile,
  onCommitChanges,
  extensions,
  onToggleExtension,
  settings,
  onUpdateSettings
}: SidebarViewerProps) {
  // Local toggle states
  const [expandedDirs, setExpandedDirs] = useState<Record<string, boolean>>({ "": true });
  const [createInput, setCreateInput] = useState<{ path: string | null; type: 'file' | 'directory' } | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const [renameInput, setRenameInput] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [commitMsg, setCommitMsg] = useState('');

  const toggleDirectory = (path: string) => {
    setExpandedDirs(prev => ({ ...prev, [path]: !prev[path] }));
  };

  const startCreate = (parentPath: string | null, type: 'file' | 'directory') => {
    setCreateInput({ path: parentPath, type });
    setNewItemName('');
  };

  const submitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const pathPrefix = createInput?.path ? `${createInput.path}/` : '';
    onCreateItem(createInput?.path || null, `${pathPrefix}${newItemName}`, createInput!.type);
    setCreateInput(null);
    setNewItemName('');
  };

  const startRename = (itemPath: string, currentName: string) => {
    setRenameInput(itemPath);
    setRenameValue(currentName);
  };

  const submitRename = (e: React.FormEvent, itemPath: string) => {
    e.preventDefault();
    if (!renameValue.trim()) return;
    const parentDir = itemPath.includes('/') ? itemPath.substring(0, itemPath.lastIndexOf('/')) : null;
    const renamedPath = parentDir ? `${parentDir}/${renameValue.trim()}` : renameValue.trim();
    onRenameItem(itemPath, renamedPath);
    setRenameInput(null);
  };

  // Icon picking utility
  const getFileIcon = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'html': return <FileCode className="w-4 h-4 text-orange-500 shrink-0" />;
      case 'css': return <FileCode className="w-4 h-4 text-blue-400 shrink-0" />;
      case 'js': return <FileCode className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'ts': case 'tsx': return <Code className="w-4 h-4 text-sky-400 shrink-0" />;
      case 'md': return <FileText className="w-4 h-4 text-emerald-400 shrink-0" />;
      default: return <FileCode className="w-4 h-4 text-gray-400 shrink-0" />;
    }
  };

  // Rendering directory structure recursively
  const renderTreeNodes = (nodes: WorkspaceItem[], depth: number = 0) => {
    return nodes.map(node => {
      const isExpanded = expandedDirs[node.path];
      const isSelected = activeTabPath === node.path;
      const isCurrentRenaming = renameInput === node.path;

      if (node.type === 'directory') {
        return (
          <div key={node.path} className="flex flex-col select-none">
            {/* Folder Header */}
            <div 
              className={`group flex items-center justify-between py-1 px-2 hover:bg-white/5 cursor-pointer rounded-sm transition-colors`}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
              onClick={() => toggleDirectory(node.path)}
              id={`dir-${node.path.replace(/\//g, '-')}`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                )}
                <Folder className="w-4 h-4 text-amber-300 shrink-0 fill-amber-300/10" />
                
                {isCurrentRenaming ? (
                  <form onSubmit={(e) => submitRename(e, node.path)} onClick={e => e.stopPropagation()}>
                    <input 
                      type="text"
                      className="bg-zinc-800 text-white border border-blue-500 rounded px-1 text-xs py-0.5 outline-none max-w-[120px]"
                      value={renameValue}
                      onChange={e => setRenameValue(e.target.value)}
                      onBlur={(e) => submitRename(e, node.path)}
                      autoFocus
                    />
                  </form>
                ) : (
                  <span className="text-zinc-200 text-xs font-semibold truncate">{node.name}</span>
                )}
              </div>

              {/* Actions */}
              <div className="hidden group-hover:flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                <button 
                  onClick={() => startCreate(node.path, 'file')} 
                  title="New File"
                  className="p-0.5 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-all"
                  id={`btn-new-file-${node.path.replace(/\//g, '-')}`}
                >
                  <Plus className="w-3 h-3" />
                </button>
                <button 
                  onClick={() => startCreate(node.path, 'directory')} 
                  title="New Folder"
                  className="p-0.5 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-all"
                  id={`btn-new-dir-${node.path.replace(/\//g, '-')}`}
                >
                  <FolderPlus className="w-3 h-3" />
                </button>
                <button 
                  onClick={() => startRename(node.path, node.name)} 
                  title="Rename"
                  className="p-0.5 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-all"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
                <button 
                  onClick={() => onDeleteItem(node.path)} 
                  title="Delete Folder"
                  className="p-0.5 hover:bg-white/10 rounded text-zinc-400 hover:text-red-400 transition-all"
                  id={`btn-del-dir-${node.path.replace(/\//g, '-')}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* In-place Directory Creation Row */}
            {createInput?.path === node.path && (
              <form 
                onSubmit={submitCreate}
                className="flex items-center gap-1.5 py-1 px-2 border-l border-blue-500"
                style={{ paddingLeft: `${(depth + 1) * 12 + 8}px` }}
              >
                {createInput.type === 'directory' ? (
                  <Folder className="w-4 h-4 text-amber-300" />
                ) : (
                  <FileCode className="w-4 h-4 text-emerald-400" />
                )}
                <input 
                  type="text"
                  placeholder={createInput.type === 'directory' ? 'folder name...' : 'file name...'}
                  className="bg-zinc-800 text-white text-xs px-1.5 py-0.5 outline-none rounded border border-blue-500 w-full"
                  value={newItemName}
                  onChange={e => setNewItemName(e.target.value)}
                  onBlur={() => setCreateInput(null)}
                  autoFocus
                />
              </form>
            )}

            {/* Recursion */}
            {isExpanded && node.children && node.children.length > 0 && (
              <div className="flex flex-col">
                {renderTreeNodes(node.children, depth + 1)}
              </div>
            )}
          </div>
        );
      } else {
        // File Leaf Node
        return (
          <div 
            key={node.path}
            className={`group flex items-center justify-between py-1 px-2 cursor-pointer rounded-sm transition-all ${
              isSelected ? 'bg-blue-600/25 border-l-2 border-blue-500' : 'hover:bg-white/5'
            }`}
            style={{ paddingLeft: `${depth * 12 + 14}px` }}
            onClick={() => onSelectFile(node.path)}
            id={`file-item-${node.path.replace(/\//g, '-')}`}
          >
            <div className="flex items-center gap-1.5 min-w-0 select-none">
              {getFileIcon(node.name)}
              {isCurrentRenaming ? (
                <form onSubmit={(e) => submitRename(e, node.path)} onClick={e => e.stopPropagation()}>
                  <input 
                    type="text"
                    className="bg-zinc-800 text-white border border-blue-500 rounded px-1 text-xs py-0.5 outline-none max-w-[120px]"
                    value={renameValue}
                    onChange={e => setRenameValue(e.target.value)}
                    onBlur={(e) => submitRename(e, node.path)}
                    autoFocus
                  />
                </form>
              ) : (
                <span className={`text-xs truncate ${isSelected ? 'text-white font-medium' : 'text-zinc-300'}`}>
                  {node.name}
                </span>
              )}
            </div>

            {/* File Actions */}
            <div className="hidden group-hover:flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
              <button 
                onClick={() => startRename(node.path, node.name)} 
                title="Rename File"
                className="p-0.5 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-all"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => onDeleteItem(node.path)} 
                title="Delete File"
                className="p-0.5 hover:bg-white/10 rounded text-zinc-400 hover:text-red-400 transition-all"
                id={`btn-del-file-${node.path.replace(/\//g, '-')}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      }
    });
  };

  const handleCommitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitMsg.trim()) return;
    onCommitChanges(commitMsg);
    setCommitMsg('');
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#252526] border-r border-[#2b2b2b] text-[#CCCCCC] overflow-hidden" id="sidebar-container">
      
      {/* 1. EXPLORER SECTION */}
      {activeSection === 'explorer' && (
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-3 border-b border-[#2d2d2d]">
            <span className="text-xs font-bold tracking-wider uppercase text-zinc-400">Explorer: Workspace</span>
            <div className="flex items-center gap-1">
              <button 
                onClick={() => startCreate(null, 'file')}
                className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-all"
                title="New File in Root"
                id="btn-new-root-file"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => startCreate(null, 'directory')}
                className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-all"
                title="New Folder in Root"
                id="btn-new-root-dir"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-2">
            {/* Root Creation Inputs */}
            {createInput?.path === null && (
              <form 
                onSubmit={submitCreate}
                className="flex items-center gap-1.5 py-1 px-4 border-l border-blue-500 mb-2"
              >
                {createInput.type === 'directory' ? (
                  <Folder className="w-4 h-4 text-amber-300" />
                ) : (
                  <FileCode className="w-4 h-4 text-emerald-400" />
                )}
                <input 
                  type="text"
                  placeholder={createInput.type === 'directory' ? 'folder name...' : 'file name...'}
                  className="bg-zinc-800 text-white text-xs px-1.5 py-0.5 outline-none rounded border border-blue-500 w-full"
                  value={newItemName}
                  onChange={e => setNewItemName(e.target.value)}
                  onBlur={() => setCreateInput(null)}
                  autoFocus
                />
              </form>
            )}

            {/* Recursive Tree Listing */}
            <div className="space-y-[1px]">
              {renderTreeNodes(filesTree)}
              {filesTree.length === 0 && (
                <div className="text-center py-8 px-4">
                  <Folder className="w-8 h-8 text-zinc-600 mx-auto mb-2 opacity-55 animate-pulse" />
                  <p className="text-xs text-zinc-500 font-semibold mb-3">Workspace empty.</p>
                  <button 
                    onClick={() => startCreate(null, 'file')}
                    className="text-[11px] bg-blue-600 font-semibold text-white px-2 py-1 rounded hover:bg-blue-500 transition-all"
                  >
                    Create a file
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. SEARCH & REPLACE SECTION */}
      {activeSection === 'search' && (
        <div className="flex flex-col h-full bg-[#252526]">
          <div className="p-3 border-b border-[#2d2d2d]">
            <span className="text-xs font-bold tracking-wider uppercase text-zinc-400">Search & Replace</span>
          </div>

          <div className="p-3 space-y-3">
            <div className="relative">
              <input 
                type="text"
                placeholder="Search queries..."
                className="w-full bg-zinc-800 text-xs px-7 py-2 rounded text-zinc-200 border border-zinc-700 focus:border-blue-500 focus:outline-none placeholder-zinc-500"
                value={searchQuery}
                aria-label='Search query input'
                id="search-query-input"
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && onPerformSearch()}
              />
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-zinc-500" />
            </div>

            <div className="flex items-center gap-2">
              <input 
                type="text"
                placeholder="Replace with..."
                className="flex-1 bg-zinc-800 text-xs px-2.5 py-2 rounded text-zinc-200 border border-zinc-700 focus:border-blue-500 focus:outline-none placeholder-zinc-500"
                value={replaceQuery}
                aria-label='Replace text input'
                id="replace-text-input"
                onChange={e => setReplaceQuery(e.target.value)}
              />
              <button 
                onClick={onTriggerReplace}
                className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-3 py-2 rounded transition-all shrink-0"
                title="Replace All Instances"
              >
                Replace
              </button>
            </div>

            <button 
              onClick={onPerformSearch}
              className="w-full bg-zinc-700 text-xs hover:bg-zinc-600 text-white py-1.5 rounded font-semibold flex items-center justify-center gap-1.5 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Perform Search
            </button>
          </div>

          {/* Search Outcomes list */}
          <div className="flex-1 overflow-y-auto px-1 space-y-1">
            <div className="px-3 py-1.5 text-[11px] font-bold text-zinc-400 mt-1 uppercase tracking-widest border-t border-zinc-800/80">
              Results ({searchResults.length})
            </div>
            {searchResults.map((result, idx) => (
              <div 
                key={idx}
                className="px-3 py-2 hover:bg-white/5 rounded cursor-pointer border-b border-zinc-800"
                onClick={() => onSelectFile(result.path)}
              >
                <div className="flex items-center gap-1.5 text-zinc-300 font-semibold text-xs mb-0.5 truncate">
                  <FileCode className="w-3 h-3 text-blue-400" />
                  {result.path}
                </div>
                <div className="flex items-center text-[11px] text-zinc-500 font-medium">
                  <span className="text-yellow-500/90 font-bold mr-1.5">Line {result.line}:</span>
                  <span className="truncate italic">"{result.text.trim()}"</span>
                </div>
              </div>
            ))}
            {searchResults.length === 0 && searchQuery && (
              <div className="p-4 text-center text-zinc-500 text-xs">
                No matching results found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. GIT SOURCE CONTROL */}
      {activeSection === 'git' && (
        <div className="flex flex-col h-full bg-[#252526]">
          <div className="p-3 border-b border-[#2d2d2d] flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider uppercase text-zinc-400">Source Control: Git</span>
            <div className="flex items-center gap-1 bg-zinc-800 px-2 py-0.5 rounded text-[10px] font-mono text-zinc-400">
              <GitBranch className="w-3 h-3 text-emerald-400 mr-1" />
              main
            </div>
          </div>

          {/* Commit Form */}
          <form onSubmit={handleCommitSubmit} className="p-3 border-b border-[#2d2d2d] space-y-2">
            <textarea 
              placeholder="Commit message (e.g. feat: add file index)..."
              className="w-full bg-zinc-800 text-xs p-2 rounded text-zinc-200 border border-zinc-700 focus:border-blue-500 focus:outline-none resize-none placeholder-zinc-500 h-16"
              value={commitMsg}
              aria-label='Git commit message'
              id="git-commit-message"
              onChange={e => setCommitMsg(e.target.value)}
            />
            <button 
              type="submit"
              disabled={gitFiles.length === 0}
              className="w-full bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-emerald-500 text-white font-semibold text-xs py-1.5 rounded transition-all"
            >
              Commit Changes
            </button>
          </form>

          {/* Files List Changes */}
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            <div>
              <div className="text-[11px] font-bold text-zinc-400 tracking-wider mb-2 uppercase">
                Staged Changes ({gitFiles.filter(f => f.status === 'staged').length})
              </div>
              <div className="space-y-1">
                {gitFiles.filter(f => f.status === 'staged').map(file => (
                  <div key={file.path} className="flex items-center justify-between py-1 px-1.5 hover:bg-white/5 rounded text-xs">
                    <span className="truncate text-emerald-400 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      {file.path}
                    </span>
                    <button 
                      onClick={() => onUnstageFile(file.path)}
                      className="text-[10px] text-zinc-500 hover:text-white hover:underline transition-all"
                    >
                      Unstage
                    </button>
                  </div>
                ))}
                {gitFiles.filter(f => f.status === 'staged').length === 0 && (
                  <div className="text-[11px] text-zinc-600 italic py-1 pl-1">No staged files.</div>
                )}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-zinc-400 tracking-wider mb-2 uppercase">
                Modified / Untracked ({gitFiles.filter(f => f.status !== 'staged').length})
              </div>
              <div className="space-y-1">
                {gitFiles.filter(f => f.status !== 'staged').map(file => (
                  <div key={file.path} className="flex items-center justify-between py-1 px-1.5 hover:bg-white/5 rounded text-xs">
                    <span className={`truncate flex items-center gap-1.5 ${
                      file.status === 'untracked' ? 'text-zinc-400 font-medium' : 'text-amber-400 font-semibold'
                    }`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
                      {file.path}
                    </span>
                    <button 
                      onClick={() => onStageFile(file.path)}
                      className="text-[10px] text-blue-400 hover:text-blue-300 hover:underline transition-all"
                    >
                      Stage
                    </button>
                  </div>
                ))}
                {gitFiles.filter(f => f.status !== 'staged').length === 0 && (
                  <div className="text-[11px] text-zinc-600 italic py-1 pl-1">No modified changes.</div>
                )}
              </div>
            </div>

            {/* Commits Timeline */}
            <div className="pt-2 border-t border-zinc-800">
              <div className="text-[11px] font-bold text-zinc-400 tracking-wider mb-3 uppercase flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-zinc-500" />
                Commit History ({gitCommits.length})
              </div>
              <div className="relative pl-3 border-l border-zinc-800 space-y-4">
                {gitCommits.map(commit => (
                  <div key={commit.id} className="relative text-xs">
                    <span className="absolute -left-[16px] top-1 w-2.5 h-2.5 rounded-full bg-zinc-700 border-2 border-zinc-950"></span>
                    <div className="flex items-center gap-1.5 text-zinc-400 font-semibold mb-0.5">
                      <span className="font-mono text-[10px] text-emerald-400">{commit.id}</span>
                      <span>By {commit.author}</span>
                    </div>
                    <p className="text-zinc-200 font-medium mb-1">{commit.message}</p>
                    <div className="flex flex-col gap-0.5 text-[10px] text-zinc-500 font-semibold">
                      <span>Timeline: {commit.date}</span>
                      <span className="text-zinc-600">Files affected: {commit.files.length} items</span>
                    </div>
                  </div>
                ))}
                {gitCommits.length === 0 && (
                  <div className="text-[11px] text-zinc-600 italic py-1">No commits on this branch. Introduce edits & commit above.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. EXTENSION HUB */}
      {activeSection === 'extensions' && (
        <div className="flex flex-col h-full bg-[#252526]">
          <div className="p-3 border-b border-[#2d2d2d]">
            <span className="text-xs font-bold tracking-wider uppercase text-zinc-400">Extension Marketplace</span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {extensions.map(ext => (
              <div key={ext.id} className="p-3 rounded bg-zinc-800/60 border border-zinc-800 flex items-start gap-2.5 transform hover:scale-[1.01] transition-all">
                <div className="bg-zinc-700 p-2 rounded shadow shrink-0">
                  <Blocks className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-white truncate">{ext.name}</span>
                    <span className="text-[9px] bg-zinc-700 text-zinc-400 px-1 py-0.5 rounded uppercase font-mono tracking-widest">{ext.version}</span>
                  </div>
                  <div className="text-[10px] text-zinc-400 font-semibold mb-1">by {ext.publisher}</div>
                  <p className="text-[11px] text-zinc-500 font-semibold leading-relaxed mb-2.5">{ext.description}</p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[9px] text-zinc-500 font-bold font-mono">
                      <span>⭐️ {ext.rating.toFixed(1)}</span>
                      <span>•</span>
                      <span>⬇️ {ext.downloads}</span>
                    </div>
                    
                    <button 
                      onClick={() => onToggleExtension(ext.id)}
                      className={`text-[10px] font-bold px-2 py-0.8 rounded transition-all ${
                        ext.installed 
                          ? 'bg-zinc-700 text-zinc-300 hover:bg-red-900/40 hover:text-red-400' 
                          : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      {ext.installed ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. SETTINGS CONTROLLER */}
      {activeSection === 'settings' && (
        <div className="flex flex-col h-full bg-[#252526]">
          <div className="p-3 border-b border-[#2d2d2d]">
            <span className="text-xs font-bold tracking-wider uppercase text-zinc-400">Editor Settings</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-blue-400" />
                Editor Font Size: {settings.fontSize}px
              </label>
              <input 
                type="range"
                className="w-full accent-blue-500 bg-zinc-800"
                min="10"
                max="24"
                value={settings.fontSize}
                aria-label="Editor Font Size slider"
                id="font-size-slider"
                onChange={e => onUpdateSettings({ fontSize: parseInt(e.target.value) })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-blue-400" />
                Tab Space Size: {settings.tabSize}
              </label>
              <select 
                className="w-full bg-zinc-800 border border-zinc-700 rounded p-1.5 text-xs focus:outline-none"
                value={settings.tabSize}
                aria-label="Editor Tab Spacing"
                id="tab-size-select"
                onChange={e => onUpdateSettings({ tabSize: parseInt(e.target.value) })}
              >
                <option value={2}>2 Spaces</option>
                <option value={4}>4 Spaces</option>
                <option value={8}>8 Spaces</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-blue-400" />
                Color Theme Profile
              </label>
              <select 
                className="w-full bg-zinc-800 border border-zinc-700 rounded p-1.5 text-xs focus:outline-none"
                value={settings.theme}
                aria-label="Editor Theme selection"
                id="editor-theme-select"
                onChange={e => onUpdateSettings({ theme: e.target.value })}
              >
                <option value="vs-dark">Dark (Modern VS Code)</option>
                <option value="synthwave">Synthwave '84 (Neon Glow)</option>
                <option value="monokai">Monokai Retro (Classic Dev)</option>
                <option value="github-light">GitHub Light Contrast</option>
                <option value="cyber">Cyber Terminal (Scanline Matrix)</option>
              </select>
            </div>

            <div className="pt-2 space-y-3.5 border-t border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-300 font-semibold">Toggle Word Wrap</span>
                <button 
                  onClick={() => onUpdateSettings({ wordWrap: !settings.wordWrap })}
                  className={`w-9 h-5 rounded-full transition-all ${
                    settings.wordWrap ? 'bg-blue-600' : 'bg-zinc-700'
                  }`}
                  aria-label="Toggle editor word wrap"
                  id="btn-toggle-word-wrap"
                >
                  <div className={`w-3.5 h-3.5 rounded-full bg-white transition-all transform ${
                    settings.wordWrap ? 'translate-x-4.5' : 'translate-x-1'
                  }`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-300 font-semibold">Toggle Code Minimap</span>
                <button 
                  onClick={() => onUpdateSettings({ minimap: !settings.minimap })}
                  className={`w-9 h-5 rounded-full transition-all ${
                    settings.minimap ? 'bg-blue-600' : 'bg-zinc-700'
                  }`}
                  aria-label="Toggle editor minimap"
                  id="btn-toggle-minimap"
                >
                  <div className={`w-3.5 h-3.5 rounded-full bg-white transition-all transform ${
                    settings.minimap ? 'translate-x-4.5' : 'translate-x-1'
                  }`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-300 font-semibold">Enable Auto Save</span>
                <button 
                  onClick={() => onUpdateSettings({ autoSave: !settings.autoSave })}
                  className={`w-9 h-5 rounded-full transition-all ${
                    settings.autoSave ? 'bg-blue-600' : 'bg-zinc-700'
                  }`}
                  aria-label="Toggle editor auto save"
                  id="btn-toggle-auto-save"
                >
                  <div className={`w-3.5 h-3.5 rounded-full bg-white transition-all transform ${
                    settings.autoSave ? 'translate-x-4.5' : 'translate-x-1'
                  }`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-300 font-semibold">Format Code on Save</span>
                <button 
                  onClick={() => onUpdateSettings({ formatOnSave: !settings.formatOnSave })}
                  className={`w-9 h-5 rounded-full transition-all ${
                    settings.formatOnSave ? 'bg-blue-600' : 'bg-zinc-700'
                  }`}
                  aria-label="Toggle editor format on save"
                  id="btn-toggle-format-on-save"
                >
                  <div className={`w-3.5 h-3.5 rounded-full bg-white transition-all transform ${
                    settings.formatOnSave ? 'translate-x-4.5' : 'translate-x-1'
                  }`} />
                </button>
              </div>
            </div>

            <div className="p-3 bg-zinc-800/40 rounded border border-zinc-800 text-[10px] space-y-1">
              <span className="font-bold text-zinc-400 block mb-1">Workspace Telemetry:</span>
              <p className="font-mono text-zinc-500">Root Directory: ./workspace</p>
              <p className="font-mono text-zinc-500">Environment Node: v22+</p>
              <p className="font-mono text-zinc-500">Service API Integration: ACTIVE</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
