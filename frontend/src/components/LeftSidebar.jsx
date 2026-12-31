import React from 'react';
import {
  Upload,
  Eraser,
  Sliders,
  Wand2,
  ScanFace,
  SplitSquareHorizontal,
} from 'lucide-react';

const TOOLS = [
  { id: 'upload', label: 'Upload Image', icon: Upload },
  { id: 'background', label: 'Background Remover', icon: Eraser },
  { id: 'editor', label: 'Image Editor', icon: Sliders },
  { id: 'filters', label: 'Creative Filters', icon: Wand2 },
  { id: 'faces', label: 'Face Detection', icon: ScanFace },
  { id: 'compare', label: 'Before and After', icon: SplitSquareHorizontal },
];

export default function LeftSidebar({ activeTool, onSelectTool, hasImage }) {
  return (
    <aside className="w-56 bg-white border-r border-slate-200 p-3 flex flex-col gap-1.5 shrink-0">
      <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        Studio Tools
      </div>

      {TOOLS.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;
        const isDisabled = !hasImage && tool.id !== 'upload';

        return (
          <button
            key={tool.id}
            onClick={() => onSelectTool(tool.id)}
            disabled={isDisabled}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
              isActive
                ? 'bg-gradient-to-r from-brand-50 to-accent-50 text-brand-700 border border-brand-200 shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
            } ${isDisabled ? 'opacity-40 cursor-not-allowed hover:bg-transparent' : ''}`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isActive ? 'text-brand-600' : 'text-slate-500'
              }`}
            />
            <span className="truncate">{tool.label}</span>
          </button>
        );
      })}

      <div className="mt-auto p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500 leading-relaxed">
        <p className="font-semibold text-slate-700 mb-1">Local CV Engine</p>
        <p>Powered by OpenCV, Pillow, and rembg running 100% locally on CPU.</p>
      </div>
    </aside>
  );
}
