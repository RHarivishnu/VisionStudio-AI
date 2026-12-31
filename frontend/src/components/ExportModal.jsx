import React, { useState } from 'react';
import { X, Download, FileImage } from 'lucide-react';

export default function ExportModal({
  isOpen,
  onClose,
  defaultFilename,
  onExport,
  isExporting,
}) {
  const [filename, setFilename] = useState(defaultFilename || 'visionstudio-edited');
  const [format, setFormat] = useState('png');
  const [quality, setQuality] = useState(95);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = (filename || 'visionstudio-edited').replace(/\.[^/.]+$/, '');
    onExport({ filename: cleanName, format, quality });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center">
              <FileImage className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-slate-900">Export Image</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Output Filename
            </label>
            <div className="flex items-center">
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder="visionstudio-edited"
                className="w-full px-3 py-2 rounded-l-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <span className="px-3 py-2 bg-slate-100 border border-l-0 border-slate-200 rounded-r-lg text-sm font-medium text-slate-600">
                .{format}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              File Format
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFormat('png')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  format === 'png'
                    ? 'border-brand-500 bg-brand-50/60 text-brand-700'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="font-semibold text-sm">PNG</div>
                <div className="text-[11px] text-slate-500">
                  Lossless + Transparency
                </div>
              </button>
              <button
                type="button"
                onClick={() => setFormat('jpg')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  format === 'jpg'
                    ? 'border-brand-500 bg-brand-50/60 text-brand-700'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="font-semibold text-sm">JPG</div>
                <div className="text-[11px] text-slate-500">
                  Smaller Size (No Alpha)
                </div>
              </button>
            </div>
          </div>

          {format === 'jpg' && (
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>JPEG Quality</span>
                <span className="text-brand-600">{quality}%</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-brand-600"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-brand-600 to-accent-600 hover:from-brand-700 hover:to-accent-600 shadow-sm disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Exporting...' : 'Download File'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
