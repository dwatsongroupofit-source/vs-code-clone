/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface WorkspaceItem {
  path: string;
  name: string;
  type: 'file' | 'directory';
  content?: string;
  children?: WorkspaceItem[];
}

export interface ActiveTab {
  path: string;
  name: string;
  isDirty?: boolean;
}

export interface GitFileState {
  path: string;
  status: 'untracked' | 'modified' | 'staged';
  originalContent?: string;
}

export interface GitCommit {
  id: string;
  message: string;
  author: string;
  date: string;
  files: { path: string; status: 'added' | 'modified' | 'deleted' }[];
}

export interface EditorSettings {
  fontSize: number;
  wordWrap: boolean;
  minimap: boolean;
  tabSize: number;
  theme: string;
  autoSave: boolean;
  formatOnSave: boolean;
}

export interface ExtensionItem {
  id: string;
  name: string;
  description: string;
  publisher: string;
  version: string;
  downloads: string;
  rating: number;
  installed: boolean;
  category: 'Themes' | 'Linter' | 'Formatter' | 'AI' | 'Language Support';
  image?: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  codeSnippet?: {
    path?: string;
    code: string;
    language: string;
  };
}

export interface TerminalLine {
  text: string;
  type: 'info' | 'output' | 'error' | 'input';
  timestamp: string;
}

export interface Problem {
  file: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  line: number;
  column: number;
}
