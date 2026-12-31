import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Eye,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CenterCanvas({
  originalImage,
  currentImage,
  imageMeta,
  activeTool,
  compareMode,
  isProcessing,
  processingMessage,
  livePreviewFilter,
  onFileSelected,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [showOriginal, setShowOriginal] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  // Upload Dropzone when no image is loaded
  if (!currentImage) {
    return (
      <main className="flex-1 bg-slate-100/80 p-6 flex items-center justify-center overflow-auto">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`w-full max-w-xl bg-white rounded-3xl border-2 border-dashed p-10 text-center shadow-sm transition-all ${
            isDragging
              ? 'border-brand-500 bg-brand-50/40 scale-[1.01]'
              : 'border-slate-300 hover:border-brand-400'
          }`}
        >
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-brand-50 to-accent-50 border border-brand-100 flex items-center justify-center text-brand-600">
            <UploadCloud className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Upload an Image to Start Editing
          </h2>
          <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
            Drag and drop your photo here, or browse from your computer. Supports
            JPG, JPEG, PNG, and WEBP up to 15 MB.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-brand-600 to-accent-600 hover:from-brand-700 hover:to-accent-600 shadow-md shadow-brand-500/20 transition-all"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Browse Image</span>
          </button>

          <div className="mt-8 grid grid-cols-3 gap-3 text-left">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xs font-semibold text-slate-800">AI Cutout</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Remove backgrounds with rembg
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xs font-semibold text-slate-800">OpenCV Filters</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Cartoon, Sketch, Canny & more
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xs font-semibold text-slate-800">Face Privacy</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Detect, blur or pixelate faces
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const displayedSrc = showOriginal ? originalImage : currentImage;

  return (
    <main
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex-1 bg-slate-100/90 flex flex-col overflow-hidden relative"
    >
      {/* Canvas Top Bar: Dimensions & Zoom Controls */}
      <div className="h-11 bg-white/90 backdrop-blur border-b border-slate-200 px-4 flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-3 text-slate-600 font-medium">
          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
            {imageMeta.width} × {imageMeta.height} px
          </span>
          {imageMeta.sizeBytes ? (
            <span className="hidden sm:inline text-slate-500">
              {formatBytes(imageMeta.sizeBytes)}
            </span>
          ) : null}
          {imageMeta.hasAlpha && (
            <span className="px-2 py-0.5 rounded-md bg-accent-50 text-accent-600 font-semibold">
              Transparent PNG
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {activeTool !== 'compare' && (
            <button
              onMouseDown={() => setShowOriginal(true)}
              onMouseUp={() => setShowOriginal(false)}
              onMouseLeave={() => setShowOriginal(false)}
              onClick={() => setShowOriginal((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors ${
                showOriginal
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="Toggle Original vs Edited Preview"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showOriginal ? 'Showing Original' : 'Original'}</span>
            </button>
          )}

          <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.25).toFixed(2)))}
              className="p-1 rounded hover:bg-white text-slate-600"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-semibold text-slate-700 min-w-[46px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
              className="p-1 rounded hover:bg-white text-slate-600"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="p-1 rounded hover:bg-white text-slate-600"
              title="Reset Zoom (100%)"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="flex-1 overflow-auto p-6 flex items-center justify-center relative">
        {activeTool === 'compare' ? (
          compareMode === 'side-by-side' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-5xl items-center">
              <div className="bg-white p-3 rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Before (Original)
                </span>
                <div className="checkerboard-bg rounded-xl overflow-hidden max-h-[62vh] flex items-center justify-center">
                  <img
                    src={originalImage}
                    alt="Original"
                    className="max-h-[60vh] w-auto object-contain"
                  />
                </div>
              </div>
              <div className="bg-white p-3 rounded-2xl shadow-sm border border-brand-200 flex flex-col items-center">
                <span className="text-xs font-semibold text-brand-600 uppercase tracking-wider mb-2">
                  After (Edited)
                </span>
                <div className="checkerboard-bg rounded-xl overflow-hidden max-h-[62vh] flex items-center justify-center">
                  <img
                    src={currentImage}
                    alt="Edited"
                    className="max-h-[60vh] w-auto object-contain"
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Interactive Comparison Slider */
            <div className="bg-white p-3 rounded-2xl shadow-md border border-slate-200 flex flex-col items-center max-w-4xl w-full">
              <div className="relative select-none overflow-hidden rounded-xl checkerboard-bg max-h-[66vh]">
                <img
                  src={currentImage}
                  alt="Edited"
                  className="max-h-[65vh] w-auto block object-contain"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                >
                  <img
                    src={originalImage}
                    alt="Original"
                    className="max-h-[65vh] w-auto block object-contain"
                  />
                </div>
                {/* Divider line */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.5)] pointer-events-none"
                  style={{ left: `${sliderPos}%` }}
                >
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white shadow-md border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-700">
                    ⇄
                  </div>
                </div>
                <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-slate-900/70 text-white text-[11px] font-semibold">
                  Original
                </span>
                <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-brand-600/90 text-white text-[11px] font-semibold">
                  Edited
                </span>
              </div>
              <div className="w-full max-w-md mt-3 flex items-center gap-3">
                <span className="text-xs font-medium text-slate-500">Original</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  className="flex-1 accent-brand-600"
                />
                <span className="text-xs font-medium text-brand-600">Edited</span>
              </div>
            </div>
          )
        ) : (
          /* Standard Canvas Image Preview */
          <div
            className="checkerboard-bg rounded-2xl shadow-md border border-slate-200/80 overflow-hidden transition-transform duration-150"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <img
              src={displayedSrc}
              alt="Canvas preview"
              style={
                !showOriginal && activeTool === 'editor' && livePreviewFilter
                  ? { filter: livePreviewFilter }
                  : undefined
              }
              className="max-h-[68vh] max-w-[68vw] object-contain block"
            />
          </div>
        )}

        {/* Drag-and-drop overlay when dragging a new file over canvas */}
        {isDragging && (
          <div className="absolute inset-4 rounded-2xl bg-brand-50/90 border-2 border-dashed border-brand-500 flex flex-col items-center justify-center z-20 pointer-events-none">
            <UploadCloud className="w-10 h-10 text-brand-600 mb-2" />
            <p className="font-semibold text-brand-700">Drop image to open</p>
          </div>
        )}

        {/* Processing Spinner Overlay */}
        {isProcessing && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-[2px] flex flex-col items-center justify-center z-30">
            <div className="bg-white px-6 py-4 rounded-2xl shadow-lg border border-slate-200 flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-brand-600 animate-spin" />
              <span className="text-sm font-semibold text-slate-800">
                {processingMessage || 'Processing image...'}
              </span>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
