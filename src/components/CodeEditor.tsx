/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import { Save, Sparkles, Check, FileCode, Play, AlertCircle } from 'lucide-react';
import { ActiveTab, EditorSettings } from '../types';

interface CodeEditorProps {
  activeTab: ActiveTab | null;
  tabs: ActiveTab[];
  content: string;
  onContentChange: (newContent: string) => void;
  onSave: () => void;
  onCloseTab: (path: string) => void;
  onSelectTab: (path: string) => void;
  settings: EditorSettings;
  onExplainWithAI: () => void;
  onExecuteCode: () => void;
  isExecuting: boolean;
}

export default function CodeEditor({
  activeTab,
  tabs,
  content,
  onContentChange,
  onSave,
  onCloseTab,
  onSelectTab,
  settings,
  onExplainWithAI,
  onExecuteCode,
  isExecuting
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  // Handle Tab key inside code textarea
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const val = content;
      const start = e.currentTarget.selectionStart;
      const end = e.currentTarget.selectionEnd;
      const spaces = ' '.repeat(settings.tabSize);
      
      const newContent = val.substring(0, start) + spaces + val.substring(end);
      onContentChange(newContent);
      
      // Reset cursor position
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + settings.tabSize;
        }
      }, 0);
    }

    // Ctrl+S / Cmd+S save trigger
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      onSave();
    }
  };

  // Sync scrolling of Backdrop with Textarea
  const handleScroll = () => {
    if (textareaRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
      backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const handleCursorSelection = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    const textBeforeCursor = target.value.substring(0, target.selectionStart);
    const lines = textBeforeCursor.split('\n');
    setCursorPos({
      line: lines.length,
      col: lines[lines.length - 1].length + 1
    });
  };

  // Focus textarea when clicking container backdrop
  const handleBackdropClick = () => {
    textareaRef.current?.focus();
  };

  // Basic syntax highlighter helper
  const highlightSyntax = (code: string, filePath: string | undefined): React.ReactNode => {
    if (!code) return <span className="text-zinc-600 italic">// Empty file</span>;
    
    const ext = filePath?.split('.').pop()?.toLowerCase();
    const lines = code.split('\n');

    return lines.map((line, lineIdx) => {
      if (line === '') {
        return <div key={lineIdx} className="h-4"></div>;
      }

      // Syntax formatting for Javascript & TypeScript
      if (ext === 'js' || ext === 'ts' || ext === 'tsx' || ext === 'json') {
        const tokens: React.ReactNode[] = [];
        // Regex split matching strings, comments, numbers, keywords
        const regex = /(\/\/.*)|(".*?"|'.*?'|`.*?`)|(\b(const|let|var|function|return|import|from|class|extends|export|default|if|else|for|while|try|catch|async|await|const|new|this|typeof|true|false|null|undefined|interface|type)\b)|(\b\d+\b)/g;
        
        let lastIndex = 0;
        let match;

        while ((match = regex.exec(line)) !== null) {
          const matchIndex = match.index;
          // Add plain text before match
          if (matchIndex > lastIndex) {
            tokens.push(<span key={`text-${lastIndex}`}>{line.substring(lastIndex, matchIndex)}</span>);
          }

          const matchedStr = match[0];
          if (match[1]) {
            // Comment
            tokens.push(<span key={`comment-${matchIndex}`} className="text-[#6A9955] font-semibold">{matchedStr}</span>);
          } else if (match[2]) {
            // String
            tokens.push(<span key={`string-${matchIndex}`} className="text-[#CE9178]">{matchedStr}</span>);
          } else if (match[3]) {
            // Keyword
            tokens.push(<span key={`key-${matchIndex}`} className="text-[#569CD6] font-bold">{matchedStr}</span>);
          } else if (match[5]) {
            // Number
            tokens.push(<span key={`num-${matchIndex}`} className="text-[#B5CEA8]">{matchedStr}</span>);
          }

          lastIndex = regex.lastIndex;
        }

        if (lastIndex < line.length) {
          tokens.push(<span key={`text-end`}>{line.substring(lastIndex)}</span>);
        }

        return <div key={lineIdx} className="whitespace-pre">{tokens}</div>;
      }

      // CSS Syntax Highlight
      if (ext === 'css') {
        const tokens: React.ReactNode[] = [];
        const regex = /(\/\*.*?\*\/)|([.#][\w-]+)|(\{|\})|([\w-]+)(?=\s*:)|(:\s*[^;]+;)/g;
        let lastIndex = 0;
        let match;

        while ((match = regex.exec(line)) !== null) {
          if (match.index > lastIndex) {
            tokens.push(<span key={`text-${lastIndex}`}>{line.substring(lastIndex, match.index)}</span>);
          }
          const matchedStr = match[0];
          if (match[1]) {
            tokens.push(<span key={`comment-${match.index}`} className="text-[#6A9955]">{matchedStr}</span>);
          } else if (match[2]) {
            tokens.push(<span key={`selector-${match.index}`} className="text-[#D7BA7D] font-bold">{matchedStr}</span>);
          } else if (match[3]) {
            tokens.push(<span key={`brace-${match.index}`} className="text-[#FFD700]">{matchedStr}</span>);
          } else if (match[4]) {
            tokens.push(<span key={`prop-${match.index}`} className="text-[#9CDCFE]">{matchedStr}</span>);
          } else if (match[5]) {
            tokens.push(<span key={`val-${match.index}`} className="text-[#CE9178]">{matchedStr}</span>);
          }
          lastIndex = regex.lastIndex;
        }
        if (lastIndex < line.length) {
          tokens.push(<span key={`text-end`}>{line.substring(lastIndex)}</span>);
        }
        return <div key={lineIdx} className="whitespace-pre">{tokens}</div>;
      }

      // Markdown Syntax Highlight
      if (ext === 'md') {
        if (line.startsWith('#')) {
          return <div key={lineIdx} className="text-[#569CD6] font-bold text-sm whitespace-pre">{line}</div>;
        }
        if (line.startsWith('**') || line.startsWith('-') || line.startsWith('###')) {
          return <div key={lineIdx} className="text-[#4EC9B0] font-semibold whitespace-pre">{line}</div>;
        }
        if (line.match(/\[.*?\]\(.*?\)/)) {
          return <div key={lineIdx} className="text-[#CE9178] underline whitespace-pre">{line}</div>;
        }
        return <div key={lineIdx} className="whitespace-pre text-zinc-300">{line}</div>;
      }

      // Fallback
      return <div key={lineIdx} className="whitespace-pre text-zinc-300">{line}</div>;
    });
  };

  // Set Theme profiles 
  const getThemeClasses = () => {
    switch (settings.theme) {
      case 'synthwave':
        return {
          bg: 'bg-[#2b213a]',
          text: 'text-[#f0e6ff]',
          caret: 'caret-pink-500',
          selection: 'selection:bg-pink-500/30',
          accent: '#ff79c6',
          border: 'border-[#ff79c6]/20'
        };
      case 'monokai':
        return {
          bg: 'bg-[#272822]',
          text: 'text-[#f8f8f2]',
          caret: 'caret-yellow-400',
          selection: 'selection:bg-zinc-700',
          accent: '#a6e22e',
          border: 'border-zinc-800'
        };
      case 'github-light':
        return {
          bg: 'bg-[#fafafa]',
          text: 'text-zinc-800',
          caret: 'caret-blue-600',
          selection: 'selection:bg-blue-200',
          accent: '#0969da',
          border: 'border-zinc-200'
        };
      case 'cyber':
        return {
          bg: 'bg-black',
          text: 'text-green-400',
          caret: 'caret-green-500',
          selection: 'selection:bg-green-900',
          accent: '#22c55e',
          border: 'border-green-900/40'
        };
      default: // vs-dark
        return {
          bg: 'bg-[#1e1e1e]',
          text: 'text-zinc-200',
          caret: 'caret-white',
          selection: 'selection:bg-[#264f78]',
          accent: '#007acc',
          border: 'border-[#2d2d2d]'
        };
    }
  };

  const themeTheme = getThemeClasses();
  const lineCount = content.split('\n').length;
  const isRunnable = activeTab?.path?.endsWith('.js') || activeTab?.path?.endsWith('.mjs');

  return (
    <div className={`flex flex-col flex-1 h-full select-text border-r ${themeTheme.border} ${themeTheme.bg}`} id="code-editor-root">
      
      {/* Tab bar header */}
      <div className="flex items-center justify-between bg-[#252526] p-0 border-b border-[#2d2d2d] overflow-x-auto min-h-9 select-none scrollbar-none" id="editor-tab-bar">
        <div className="flex items-center">
          {tabs.map(tab => {
            const isTabActive = activeTab?.path === tab.path;
            return (
              <div 
                key={tab.path}
                className={`relative group flex items-center gap-2.5 px-4 py-2 border-r border-[#1e1e1e] cursor-pointer text-xs font-semibold select-none transition-all ${
                  isTabActive 
                    ? 'bg-[#1e1e1e] text-white border-t-2 border-[#007acc]' // Highlight top with theme color
                    : 'bg-[#2d2d2d] text-zinc-400 opacity-60 hover:opacity-100 hover:text-zinc-200'
                }`}
                onClick={() => onSelectTab(tab.path)}
                id={`tab-item-${tab.path.replace(/\//g, '-')}`}
              >
                <FileCode className={`w-3.5 h-3.5 ${isTabActive ? 'text-sky-400' : 'text-zinc-500'}`} />
                <span className="truncate max-w-[110px]">{tab.name}</span>
                
                {/* Dirty bullet or close button */}
                <div className="flex items-center justify-center shrink-0 w-4 h-4">
                  {tab.isDirty ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-white group-hover:hidden shadow" title="Unsaved changes" />
                  ) : null}
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.path);
                    }}
                    className={`text-zinc-550 hover:text-white rounded hover:bg-zinc-700/60 transition-all ${
                      tab.isDirty ? 'hidden group-hover:block' : ''
                    }`}
                    title="Close editor tab"
                    id={`btn-close-tab-${tab.path.replace(/\//g, '-')}`}
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action icons bar */}
        {activeTab && (
          <div className="flex items-center gap-1.5 pr-2.5">
            {isRunnable && (
              <button 
                onClick={onExecuteCode}
                disabled={isExecuting}
                className="flex items-center gap-1 bg-[#1a4025] hover:bg-[#255e37] disabled:bg-zinc-850 disabled:opacity-50 text-emerald-400 text-[11px] font-bold px-2 py-1 rounded border border-emerald-800 transition-all cursor-pointer"
                title="Execute Script Inside Server Container"
                id="btn-run-code-editor"
              >
                <Play className="w-3 h-3 text-emerald-400 fill-emerald-400/20" />
                {isExecuting ? 'Running...' : 'Run Code'}
              </button>
            )}

            <button 
              onClick={onExplainWithAI}
              className="flex items-center gap-1 bg-[#1A1A1A] hover:bg-[#2A2A2A] text-sky-400 text-[11px] font-bold px-2.5 py-1 rounded border border-zinc-800 transition-all"
              title="Explain Content with Gemini AI helper"
              id="btn-explain-ai"
            >
              <Sparkles className="w-3 h-3 text-sky-400" />
              Explain Code
            </button>

            <button 
              onClick={onSave}
              className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded border transition-all ${
                activeTab.isDirty 
                  ? 'bg-blue-600 hover:bg-blue-500 text-white border-blue-500' 
                  : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:text-zinc-200'
              }`}
              title="Save file changes (Ctrl+S)"
              id="btn-save-code-editor"
            >
              <Save className="w-3.5 h-3.5" />
              Save
            </button>
          </div>
        )}
      </div>

      {activeTab && (
        <div className="h-6 flex items-center px-4 text-[11px] text-zinc-500 space-x-1.5 bg-[#1e1e1e] border-b border-[#2d2d2d]/35 select-none">
          <span className="opacity-60">workspace</span>
          <span className="opacity-40">›</span>
          {activeTab.path.split('/').map((part, i, arr) => (
            <React.Fragment key={i}>
              <span className={i === arr.length - 1 ? "font-bold text-[#cccccc]" : "opacity-75"}>{part}</span>
              {i < arr.length - 1 && <span className="opacity-40">›</span>}
            </React.Fragment>
          ))}
        </div>
      )}

      {activeTab ? (
        /* Workspace Editor Layout */
        <div className="flex-1 flex overflow-hidden relative" id="editor-workspace-area">
          
          {/* Editor Lines counter panel */}
          <div className="w-11 select-none flex flex-col pt-3 bg-zinc-950/25 border-r border-[#2d2d2d] text-right pr-2.5 font-mono text-[11px] font-medium text-zinc-650 space-y-[4px]">
            {Array.from({ length: lineCount }).map((_, i) => (
              <div 
                key={i} 
                className={`${cursorPos.line === i + 1 ? 'text-zinc-300 font-bold bg-[#264f78]/20 select-all border-r border-blue-500' : 'text-zinc-650 opacity-55'}`}
              >
                {i + 1}
              </div>
            ))}
          </div>

          {/* Core Interactive Editor Box */}
          <div 
            className="flex-1 relative overflow-hidden h-full cursor-text" 
            onClick={handleBackdropClick}
          >
            {/* Visual Tokenized Syntax Overlay (Behind) */}
            <div 
              ref={backdropRef}
              className={`absolute top-0 left-0 w-full h-full p-3 font-mono leading-relaxed select-none pointer-events-none overflow-y-auto overflow-x-auto whitespace-pre z-0 ${themeTheme.text} space-y-[4px]`}
              style={{ fontSize: `${settings.fontSize}px` }}
            >
              {highlightSyntax(content, activeTab.path)}
            </div>

            {/* Invisible Content Textarea input (In-front) */}
            <textarea 
              ref={textareaRef}
              className={`absolute top-0 left-0 w-full h-full p-3 bg-transparent caret-transparent ${themeTheme.text} ${themeTheme.caret} focus:outline-none font-mono leading-relaxed resize-none z-10 overflow-y-auto overflow-x-auto whitespace-pre ${themeTheme.selection} space-y-[4px]`}
              style={{ 
                fontSize: `${settings.fontSize}px`,
                color: 'transparent', // Keeps highlight visible through clear text
                WebkitTextFillColor: 'transparent' // Webkit override
              }}
              value={content}
              aria-label={`Editing text of ${activeTab.name}`}
              id="code-text-area-input"
              onChange={e => onContentChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onScroll={handleScroll}
              onSelect={handleCursorSelection}
              spellCheck={false}
              autoFocus
            />

            {/* Command-S quickhint */}
            {activeTab.isDirty && (
              <div className="absolute right-3.5 bottom-3.5 bg-[#252526]/90 border border-zinc-700/60 rounded px-2.5 py-1 text-[10px] font-sans font-bold text-zinc-400 select-none z-20 shadow-lg animate-pulse flex items-center gap-1.5">
                <AlertCircle className="w-3 h-3 text-blue-400" />
                Unsaved changes. Press Ctrl+S / ⌘S to save.
              </div>
            )}
          </div>

          {/* Minimap Panel (Right panel) */}
          {settings.minimap && (
            <div className="w-[85px] border-l border-[#2d2d2d] bg-[#1e1e1e]/20 h-full overflow-hidden select-none select-text pr-1 shrink-0 pt-2 hidden md:block">
              <div className="opacity-35 select-none font-mono text-[2.5px] scale-x-[1.2] origin-top-left flex flex-col leading-[3.1px] text-zinc-400 overflow-hidden pl-2 pointer-events-none h-full select-all">
                {content.split('\n').slice(0, 160).map((line, idx) => (
                  <span key={idx} className="truncate select-none">
                    {line.slice(0, 40) || ' '}
                  </span>
                ))}
              </div>
            </div>
          )}

        </div>
      ) : (
        /* Empty screen when no tabs are active */
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#1e1e1e]">
          <div className="max-w-md space-y-5 animate-fade-in">
            {/* Visual VS-Code Icon representation */}
            <div className="w-20 h-20 rounded-xl bg-gradient-to-tr from-blue-600 via-[#007acc] to-[#0165a8] flex items-center justify-center shadow-2xl mx-auto border border-zinc-800">
              <FileCode className="w-10 h-10 text-white fill-white/10" />
            </div>
            
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">VS Code Clone Cloud IDE</h2>
              <p className="text-xs text-zinc-500 font-semibold mt-1">Select a sample file from the explorer sidebar, or create a new document to begin compiling.</p>
            </div>

            <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-3.5 space-y-2 text-left font-sans text-xs">
              <span className="font-bold text-zinc-300">💡 Quick Shortcuts</span>
              <div className="flex items-center justify-between text-zinc-500">
                <span>Save Current File</span>
                <kbd className="bg-zinc-800 text-zinc-300 px-1 py-0.5 rounded text-[10px] font-mono border border-zinc-700">Ctrl + S</kbd>
              </div>
              <div className="flex items-center justify-between text-zinc-500">
                <span>Tab Indent Spacing</span>
                <kbd className="bg-zinc-800 text-zinc-300 px-1 py-0.5 rounded text-[10px] font-mono border border-zinc-700">Tab</kbd>
              </div>
              <div className="flex items-center justify-between text-zinc-500">
                <span>Inline AI Code Explainer</span>
                <span className="text-[10px] text-blue-400 font-bold">Ask Gemini</span>
              </div>
              <div className="flex items-center justify-between text-zinc-500">
                <span>Web Browser Sync</span>
                <span className="text-[10px] text-emerald-400 font-bold">Split-Screen Tab</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Code Editor Footer details */}
      {activeTab && (
        <div className="bg-[#007acc] text-xs font-semibold font-sans px-3.5 py-1 text-white select-none flex items-center justify-between pointer-events-none mt-auto">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Workspace Synced
            </span>
            <span className="opacity-75">/workspace/{activeTab.path}</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-bold">
            <span>Ln {cursorPos.line}, Col {cursorPos.col}</span>
            <span>Spaces: {settings.tabSize}</span>
            <span className="uppercase">{activeTab.path.split('.').pop() || 'Text'}</span>
            <span>UTF-8</span>
          </div>
        </div>
      )}
    </div>
  );
}
