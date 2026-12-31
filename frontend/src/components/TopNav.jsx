import React from 'react';
import {
  Sparkles,
  Home,
  Undo2,
  Redo2,
  RotateCcw,
  Download,
  FolderOpen,
} from 'lucide-react';

export default function TopNav({
  projectName,
  backendOnline,
  hasImage,
  canUndo,
  canRedo,
  onHome,
  onUndo,
  onRedo,
  onReset,
  onOpenExport,
}) {
  return (
    <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between shadow-sm z-20 shrink-0">
      {/* Left: Logo + Home + Project Name */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-slate-900 tracking-tight text-base">
              VisionStudio <span className="text-brand-600">AI</span>
            </span>
          </div>
        </div>

        <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

        <button
          onClick={onHome}
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          title="Return to Upload / Home"
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </button>

        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700">
          <FolderOpen className="w-3.5 h-3.5 text-brand-500" />
          <span className="max-w-[180px] truncate">
            {projectName || 'Untitled Project'}
          </span>
        </div>
      </div>

      {/* Right: Backend Status + Undo/Redo/Reset + Export */}
      <div className="flex items-center gap-2">
        <div
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-50 border border-slate-200 mr-1"
          title={backendOnline ? 'FastAPI Backend Connected' : 'FastAPI Backend Offline'}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              backendOnline ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'
            }`}
          />
          <span className="text-slate-600">
            {backendOnline ? 'API Ready' : 'API Offline'}
          </span>
        </div>

        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title="Undo"
        >
          <Undo2 className="w-4 h-4" />
        </button>

        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title="Redo"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <button
          onClick={onReset}
          disabled={!hasImage}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title="Reset to Original Image"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        <button
          onClick={onOpenExport}
          disabled={!hasImage}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-brand-600 to-accent-600 hover:from-brand-700 hover:to-accent-600 shadow-sm disabled:opacity-40 disabled:pointer-events-none transition-all"
        >
          <Download className="w-4 h-4" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}
