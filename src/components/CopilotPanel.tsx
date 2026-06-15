/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  Check, 
  AlertCircle, 
  Code, 
  Copy, 
  Cpu, 
  Wand2, 
  FileCheck 
} from 'lucide-react';
import { CopilotMessage, WorkspaceItem } from '../types';

interface CopilotPanelProps {
  messages: CopilotMessage[];
  onSendMessage: (text: string) => void;
  activeFileName: string | null;
  activeFileContent: string;
  filesTree: WorkspaceItem[];
  isLoading: boolean;
  onApplyCodeSnippet: (code: string) => void;
}

export default function CopilotPanel({
  messages,
  onSendMessage,
  activeFileName,
  activeFileContent,
  filesTree,
  isLoading,
  onApplyCodeSnippet
}: CopilotPanelProps) {
  const [inputText, setInputText] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Auto scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;
    onSendMessage(inputText);
    setInputText('');
  };

  const triggerPresetPrompt = (prefix: string) => {
    if (isLoading) return;
    let finalPrompt = '';
    if (activeFileName) {
      finalPrompt = `${prefix} for the currently open file "${activeFileName}":\n\n\`\`\`\n${activeFileContent}\n\`\`\``;
    } else {
      finalPrompt = `${prefix} for a sample web application.`;
    }
    onSendMessage(finalPrompt);
  };

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Helper: Parses blocks of ```code``` and plain text, rendering code sections with copy/apply buttons
  const renderMessageContent = (message: CopilotMessage) => {
    const text = message.text;
    const parts: React.ReactNode[] = [];
    const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
    
    let lastIndex = 0;
    let match;
    let blockCount = 0;

    while ((match = codeBlockRegex.exec(text)) !== null) {
      const matchIndex = match.index;
      const language = match[1] || 'js';
      const codeSnippet = match[2];

      // Append pre-text
      if (matchIndex > lastIndex) {
        parts.push(
          <p key={`text-${lastIndex}`} className="whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-300">
            {text.substring(lastIndex, matchIndex)}
          </p>
        );
      }

      const blockId = `${message.id}-block-${blockCount++}`;

      // Append Code snippet card
      parts.push(
        <div key={blockId} className="my-3 rounded-lg border border-zinc-700 overflow-hidden bg-zinc-950 font-mono text-xs select-text">
          <div className="bg-zinc-900 border-b border-zinc-800 px-3 py-1.5 flex items-center justify-between text-zinc-450 text-[10px] select-none font-sans font-bold">
            <span className="uppercase tracking-wider flex items-center gap-1">
              <Code className="w-3 h-3 text-sky-400" />
              {language}
            </span>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => handleCopy(codeSnippet, blockId)}
                className="hover:text-white transition-all p-1 flex items-center gap-1 cursor-pointer"
                title="Copy snippet"
              >
                {copiedId === blockId ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copy
                  </>
                )}
              </button>

              {activeFileName && (
                <button 
                  onClick={() => onApplyCodeSnippet(codeSnippet)}
                  className="hover:text-white text-blue-400 hover:underline transition-all p-1 flex items-center gap-1 cursor-pointer font-bold"
                  title="Overwrite active file in editor with this snippet"
                >
                  <FileCheck className="w-3 h-3 text-sky-400" />
                  Apply Code
                </button>
              )}
            </div>
          </div>
          <pre className="p-3 overflow-x-auto text-[11px] leading-relaxed select-text text-zinc-300 max-h-72">{codeSnippet}</pre>
        </div>
      );

      lastIndex = codeBlockRegex.lastIndex;
    }

    // Append remaining trailing text
    if (lastIndex < text.length) {
      parts.push(
        <p key="text-end" className="whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-300">
          {text.substring(lastIndex)}
        </p>
      );
    }

    return <div className="space-y-1.5">{parts}</div>;
  };

  return (
    <div className="w-full md:w-80 h-full flex flex-col bg-[#1e1e1e] border-l border-[#2d2d2d] overflow-hidden" id="copilot-panel">
      {/* Copilot Header */}
      <div className="p-3 border-b border-[#2d2d2d] flex items-center justify-between bg-zinc-900/60 select-none shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">AI Copilot</span>
        </div>
        <span className="text-[10px] text-zinc-600 bg-zinc-800 border border-zinc-700/60 px-1.5 py-0.5 rounded font-bold">
          Gemini 3.5
        </span>
      </div>

      {/* Preset Action Panels (Only visible when chat history is small) */}
      {messages.length === 0 && (
        <div className="p-3.5 border-b border-zinc-800 bg-[#1e1e1e] space-y-2 select-none shrink-0" id="preset-action-panels">
          <span className="text-[10px] font-bold text-zinc-550 uppercase tracking-widest block mb-1">Copilot Actions</span>
          <div className="grid grid-cols-2 gap-1.5">
            <button 
              onClick={() => triggerPresetPrompt("Explain code")}
              className="px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700/80 border border-zinc-700 rounded text-left text-[11px] font-semibold text-zinc-350 transition-all flex items-center gap-1 cursor-pointer"
              title="Explain current script"
            >
              <Bot className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              Explain File
            </button>
            <button 
              onClick={() => triggerPresetPrompt("Search for bugs & fix them")}
              className="px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700/80 border border-zinc-700 rounded text-left text-[11px] font-semibold text-zinc-350 transition-all flex items-center gap-1 cursor-pointer"
              title="Audit code for errors"
            >
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              Fix Bugs
            </button>
            <button 
              onClick={() => triggerPresetPrompt("Write complete automated test cases")}
              className="px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700/80 border border-zinc-700 rounded text-left text-[11px] font-semibold text-zinc-350 transition-all flex items-center gap-1 cursor-pointer"
              title="Harness mocha/jest routines"
            >
              <Cpu className="w-3.5 h-3.5 text-[#00fa9a] shrink-0" />
              Build Tests
            </button>
            <button 
              onClick={() => triggerPresetPrompt("Optimize performance and loops")}
              className="px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700/80 border border-zinc-700 rounded text-left text-[11px] font-semibold text-zinc-350 transition-all flex items-center gap-1 cursor-pointer"
              title="Speed up algorithms"
            >
              <Wand2 className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              Optimize
            </button>
          </div>
          {activeFileName ? (
            <div className="text-[10px] text-zinc-550 italic mt-1 font-semibold flex items-center gap-1">
              Active Context: <span className="text-[#00fa9a]">/workspace/{activeFileName}</span>
            </div>
          ) : (
            <div className="text-[10px] text-zinc-650 italic mt-1 font-semibold">Select an open file to seed workspace contexts automatically.</div>
          )}
        </div>
      )}

      {/* Main Dialogue Chat History */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4 select-text bg-[#222222]/20" id="copilot-chat-history">
        {messages.map((msg) => {
          const isBot = msg.role === 'assistant';
          return (
            <div key={msg.id} className="flex gap-2.5 items-start">
              <div className={`p-1.5 rounded-lg shrink-0 ${isBot ? 'bg-indigo-650' : 'bg-blue-650'}`}>
                {isBot ? <Bot className="w-3.5 h-3.5 text-white" /> : <User className="w-3.5 h-3.5 text-white" />}
              </div>
              <div className="space-y-1 overflow-hidden flex-1 select-text">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white tracking-wide">
                    {isBot ? 'Copilot AI' : 'Developer'}
                  </span>
                  <span className="text-[9px] text-zinc-600 font-semibold font-mono">{msg.timestamp}</span>
                </div>
                
                <div className="select-text overflow-hidden">{renderMessageContent(msg)}</div>
              </div>
            </div>
          );
        })}

        {/* Streaming / Loading loop */}
        {isLoading && (
          <div className="flex gap-2.5 items-start">
            <div className="p-1.5 rounded-lg bg-indigo-650 shrink-0">
              <Bot className="w-3.5 h-3.5 text-white animate-pulse" />
            </div>
            <div className="space-y-1.5 flex-1">
              <span className="text-xs font-bold text-white tracking-wide">Copilot AI</span>
              <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-semibold italic">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                <span>Generating code context...</span>
              </div>
            </div>
          </div>
        )}

        {messages.length === 0 && !isLoading && (
          <div className="py-14 text-center select-none text-zinc-600 space-y-2">
            <Sparkles className="w-10 h-10 text-zinc-800 mx-auto opacity-55 animate-pulse" />
            <div className="max-w-xs mx-auto">
              <p className="font-bold text-[11px] text-zinc-400 uppercase tracking-wider">Workspace Copilot Ready</p>
              <p className="text-[11px] leading-relaxed text-zinc-550 font-semibold mt-1">
                Ask Gemini to write script code, parse styles, generate HTML layouts, or translate routines seamlessly.
              </p>
            </div>
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Input Submit form */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-[#2d2d2d] bg-[#1a1a1a] flex gap-2 select-none shrink-0">
        <input 
          type="text"
          placeholder="Ask Copilot anything..."
          className="flex-1 bg-zinc-800 text-xs px-3 py-2 rounded text-zinc-200 border border-zinc-700/85 focus:border-blue-500 focus:outline-none placeholder-zinc-500"
          value={inputText}
          aria-label='Copilot message input'
          id="copilot-text-input"
          onChange={e => setInputText(e.target.value)}
          disabled={isLoading}
        />
        <button 
          type="submit"
          className="bg-blue-600 disabled:opacity-40 hover:bg-blue-500 text-white font-bold p-2 rounded transition-all flex items-center justify-center shrink-0 cursor-pointer"
          disabled={!inputText.trim() || isLoading}
          id="btn-submit-copilot-query"
        >
          <Send className="w-3.5 h-3.5 text-white" />
        </button>
      </form>
    </div>
  );
}
