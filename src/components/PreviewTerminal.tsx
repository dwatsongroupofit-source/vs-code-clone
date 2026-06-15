/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import { 
  Terminal, 
  Globe, 
  AlertTriangle, 
  Trash2, 
  RotateCw, 
  ExternalLink, 
  ChevronRight,
  Maximize2,
  Minimize2,
  Check
} from 'lucide-react';
import { TerminalLine, Problem } from '../types';

interface PreviewTerminalProps {
  terminalLines: TerminalLine[];
  onClearTerminal: () => void;
  problems: Problem[];
  activeSheet: 'terminal' | 'problems' | 'preview';
  setActiveSheet: (sheet: 'terminal' | 'problems' | 'preview') => void;
}

export default function PreviewTerminal({
  terminalLines,
  onClearTerminal,
  problems,
  activeSheet,
  setActiveSheet
}: PreviewTerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const [iframeKey, setIframeKey] = useState(0);
  const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);

  // Auto scroll terminal lines to bottom
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [terminalLines]);

  const refreshPreview = () => {
    setIframeKey(prev => prev + 1);
  };

  return (
    <div 
      className={`bg-[#151515] border-t border-[#2d2d2d] flex flex-col transition-all ease-in-out duration-200 select-none ${
        isFullscreenPreview ? 'fixed inset-0 z-50 h-screen w-screen bg-[#151515]' : 'h-72 md:h-80 w-full'
      }`}
      id="preview-terminal-panel"
    >
      {/* Sheet Headers */}
      <div className="flex items-center justify-between bg-zinc-900/90 px-3.5 border-b border-[#2d2d2d] select-none min-h-9">
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setActiveSheet('terminal')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer border-b-2 transition-all ${
              activeSheet === 'terminal' 
                ? 'border-blue-500 text-white font-bold bg-[#1e1e1e]/40' 
                : 'border-transparent text-zinc-450 hover:text-zinc-200'
            }`}
            id="tab-terminal-header"
          >
            <Terminal className="w-3.5 h-3.5" />
            Terminal Console
          </button>

          <button 
            onClick={() => setActiveSheet('preview')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer border-b-2 transition-all ${
              activeSheet === 'preview' 
                ? 'border-emerald-500 text-white font-bold bg-[#1e1e1e]/40' 
                : 'border-transparent text-zinc-450 hover:text-zinc-200'
            }`}
            id="tab-preview-header"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-450 animate-pulse" />
            Web Browser Preview
          </button>

          <button 
            onClick={() => setActiveSheet('problems')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer border-b-2 transition-all ${
              activeSheet === 'problems' 
                ? 'border-yellow-500 text-white font-bold bg-[#1e1e1e]/40' 
                : 'border-transparent text-zinc-450 hover:text-zinc-200'
            }`}
            id="tab-problems-header"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />
            Problems
            {problems.length > 0 && (
              <span className="bg-yellow-600 text-white font-bold text-[9px] px-1 py-0.2 rounded-full shrink-0">
                {problems.length}
              </span>
            )}
          </button>
        </div>

        {/* Dynamic header controllers */}
        <div className="flex items-center gap-2">
          {activeSheet === 'terminal' && (
            <button 
              onClick={onClearTerminal}
              className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-all cursor-pointer"
              title="Clear Terminal outputs"
              id="btn-clear-terminal"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {activeSheet === 'preview' && (
            <>
              <button 
                onClick={refreshPreview}
                className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-all cursor-pointer"
                title="Reload Page Sandbox"
                id="btn-refresh-preview"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <a 
                href="/preview-fs/index.html" 
                target="_blank" 
                referrerPolicy="no-referrer"
                rel="noopener noreferrer"
                className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-all flex items-center justify-center shrink-0"
                title="Open Sandbox page in a direct browser tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          )}

          {/* Toggle Fullscreen for Preview */}
          <button 
            onClick={() => setIsFullscreenPreview(!isFullscreenPreview)}
            className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-all cursor-pointer"
            title={isFullscreenPreview ? "Exit fullscreen" : "Maximize view"}
          >
            {isFullscreenPreview ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Sheet Content Boxes */}
      <div className="flex-1 bg-black/90 relative overflow-hidden h-full">
        
        {/* TAB 1: TERMINAL CONSOLE */}
        {activeSheet === 'terminal' && (
          <div 
            ref={terminalRef}
            className="w-full h-full p-4 font-mono text-xs overflow-y-auto leading-relaxed select-text space-y-1.5 scrollbar-thin"
            onClick={() => terminalRef.current?.focus()}
          >
            {terminalLines.map((line, index) => {
              let colorClass = 'text-zinc-300';
              if (line.type === 'error') colorClass = 'text-red-400 font-bold';
              if (line.type === 'info') colorClass = 'text-blue-400 font-semibold';
              if (line.type === 'input') colorClass = 'text-emerald-400 font-bold';
              
              return (
                <div key={index} className={`whitespace-pre-wrap ${colorClass}`}>
                  {line.type === 'input' ? <span className="text-zinc-650 mr-1.5">⚡</span> : null}
                  {line.text}
                </div>
              );
            })}
            
            {terminalLines.length === 0 && (
              <div className="text-zinc-550 select-none py-8 text-center space-y-2">
                <Terminal className="w-8 h-8 text-zinc-800 mx-auto opacity-55" />
                <p className="font-semibold text-[11px]">No active processes. Click "Run Code" on algorithms.js to evaluate.</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WEB BROWSER LIVE PREVIEW */}
        {activeSheet === 'preview' && (
          <div className="w-full h-full flex flex-col bg-white">
            {/* Mock browser Address toolbar */}
            <div className="bg-zinc-200 border-b border-zinc-300 py-1.5 px-3 flex items-center gap-2 select-none shrink-0 text-zinc-600">
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
              </div>
              <div className="flex-1 bg-white border border-zinc-300 rounded-md px-3 py-0.5 text-[11px] font-semibold text-zinc-500 font-mono flex items-center justify-between select-all">
                <span>http://localhost:3000/preview-fs/index.html</span>
                <RotateCw className="w-3 h-3 text-zinc-400 font-bold cursor-pointer hover:text-zinc-600 transition-all" onClick={refreshPreview} />
              </div>
            </div>

            {/* Sandbox Render Document */}
            <iframe 
              key={iframeKey}
              src="/preview-fs/index.html" 
              className="flex-1 w-full bg-white border-none"
              title="Interactive Workspace Live Render Panel"
              referrerPolicy="no-referrer"
              id="web-preview-iframe"
            />
          </div>
        )}

        {/* TAB 3: PROBLEMS */}
        {activeSheet === 'problems' && (
          <div className="w-full h-full p-4 overflow-y-auto font-sans text-xs">
            {problems.length > 0 ? (
              <div className="divide-y divide-zinc-800">
                {problems.map((problem, i) => (
                  <div key={i} className="py-2.5 flex items-start gap-3 select-text">
                    <AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-zinc-200 font-bold tracking-tight mb-0.5">{problem.message}</div>
                      <div className="text-zinc-500 text-[11px] font-mono font-semibold flex items-center gap-2">
                        <span>File: /workspace/{problem.file}</span>
                        <span>•</span>
                        <span>Line: {problem.line} : {problem.column}</span>
                        <span className="bg-yellow-500/10 text-yellow-500 text-[9px] uppercase tracking-widest px-1 py-0.2 rounded font-sans font-bold">{problem.severity}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-zinc-550 select-none space-y-1">
                <Check className="w-8 h-8 text-emerald-500 mx-auto mb-2 bg-[#1a4025]/30 p-1 rounded-full stroke-[3]" />
                <p className="font-bold text-[11px] text-zinc-400 uppercase tracking-wider">No Problems Detected</p>
                <p className="text-zinc-550 font-semibold">Your current code compiles successfully without syntax errors.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
