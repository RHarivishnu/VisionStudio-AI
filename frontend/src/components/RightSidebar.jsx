import React, { useRef } from 'react';
import {
  Upload,
  Eraser,
  Download,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Wand2,
  ScanFace,
  EyeOff,
  Grid,
  Check,
  RotateCcw,
} from 'lucide-react';

const CREATIVE_FILTERS = [
  { id: 'cartoon', name: 'Cartoon', desc: 'Bilateral smooth + ink edges' },
  { id: 'pencil_sketch', name: 'Pencil Sketch', desc: 'Hand-drawn graphite look' },
  { id: 'sepia', name: 'Sepia', desc: 'Warm vintage film tone' },
  { id: 'black_and_white', name: 'Black & White', desc: 'High-contrast monochrome' },
  { id: 'gaussian_blur', name: 'Gaussian Blur', desc: 'Smooth soft focus' },
  { id: 'sharpen', name: 'Sharpen', desc: 'Crisp edge enhancement' },
  { id: 'canny_edge', name: 'Canny Edge', desc: 'Computer vision edge map' },
];

const SOLID_COLOR_PRESETS = [
  '#ffffff',
  '#f1f5f9',
  '#0f172a',
  '#3b82f6',
  '#8b5cf6',
  '#10b981',
  '#f43f5e',
  '#f59e0b',
];

export default function RightSidebar({
  activeTool,
  hasImage,
  imageMeta,
  isProcessing,
  onFileSelected,
  onResetToOriginal,
  // Background removal
  bgSettings,
  setBgSettings,
  onApplyBgRemove,
  onDownloadTransparent,
  // Image editor
  editParams,
  setEditParams,
  onApplyEdits,
  onResetEditParams,
  // Filters
  filterSettings,
  setFilterSettings,
  onApplyFilter,
  // Face detection
  faceInfo,
  faceSettings,
  setFaceSettings,
  onDetectFaces,
  onApplyFacePrivacy,
  onDownloadCurrent,
  // Compare
  compareMode,
  setCompareMode,
}) {
  const newFileRef = useRef(null);
  const bgFileRef = useRef(null);

  return (
    <aside className="w-80 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900">
          {activeTool === 'upload' && 'Upload Settings'}
          {activeTool === 'background' && 'AI Background Remover'}
          {activeTool === 'editor' && 'Image Editor'}
          {activeTool === 'filters' && 'Creative Filters'}
          {activeTool === 'faces' && 'Face Detection & Privacy'}
          {activeTool === 'compare' && 'Before & After'}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* 1. UPLOAD */}
        {activeTool === 'upload' && (
          <div className="space-y-4">
            <input
              ref={newFileRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onFileSelected(file);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              onClick={() => newFileRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>{hasImage ? 'Upload Different Image' : 'Select Image File'}</span>
            </button>

            {hasImage && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="font-semibold text-slate-800">Image Details</div>
                <div className="flex justify-between text-slate-600">
                  <span>Dimensions:</span>
                  <span className="font-medium text-slate-900">
                    {imageMeta.width} × {imageMeta.height} px
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Format:</span>
                  <span className="font-medium text-slate-900">{imageMeta.format}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Transparency:</span>
                  <span className="font-medium text-slate-900">
                    {imageMeta.hasAlpha ? 'Yes (RGBA)' : 'No (RGB)'}
                  </span>
                </div>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-brand-50/60 border border-brand-100 text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-brand-800 block mb-1">
                Tip for Beginners
              </span>
              Your original image is always preserved safely. You can compare or
              reset at any time from the top toolbar.
            </div>
          </div>
        )}

        {/* 2. BACKGROUND REMOVER */}
        {activeTool === 'background' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Background Output Mode
              </label>
              <div className="space-y-2">
                {[
                  { id: 'transparent', label: 'Transparent PNG', desc: 'Clean alpha cutout' },
                  { id: 'solid', label: 'Solid Color', desc: 'Replace with chosen color' },
                  { id: 'custom_image', label: 'Custom Image', desc: 'Upload a new backdrop' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setBgSettings((s) => ({ ...s, mode: opt.id }))}
                    className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                      bgSettings.mode === opt.id
                        ? 'border-brand-500 bg-brand-50/70'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900">{opt.label}</div>
                    <div className="text-[11px] text-slate-500">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {bgSettings.mode === 'solid' && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Pick Color</span>
                  <input
                    type="color"
                    value={bgSettings.bgColor}
                    onChange={(e) =>
                      setBgSettings((s) => ({ ...s, bgColor: e.target.value }))
                    }
                    className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SOLID_COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => setBgSettings((s) => ({ ...s, bgColor: hex }))}
                      className={`w-6 h-6 rounded-full border ${
                        bgSettings.bgColor === hex
                          ? 'ring-2 ring-brand-500 ring-offset-1 border-slate-400'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </div>
            )}

            {bgSettings.mode === 'custom_image' && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <input
                  ref={bgFileRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setBgSettings((s) => ({ ...s, bgImageFile: file }));
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  onClick={() => bgFileRef.current?.click()}
                  className="w-full py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  {bgSettings.bgImageFile
                    ? `Selected: ${bgSettings.bgImageFile.name}`
                    : 'Choose Background Image'}
                </button>
              </div>
            )}

            <button
              onClick={onApplyBgRemove}
              disabled={isProcessing}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 hover:from-brand-700 hover:to-accent-600 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
            >
              <Eraser className="w-4 h-4" />
              <span>Remove Background</span>
            </button>

            <button
              onClick={onDownloadTransparent}
              disabled={isProcessing}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Transparent PNG</span>
            </button>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Note: On the very first run, rembg downloads the U2-Net AI model
              weights (~176 MB) and caches them locally for offline use.
            </p>
          </div>
        )}

        {/* 3. IMAGE EDITOR */}
        {activeTool === 'editor' && (
          <div className="space-y-4">
            {/* Tonal Sliders */}
            <div className="space-y-3">
              {[
                { key: 'brightness', label: 'Brightness', min: -100, max: 100 },
                { key: 'contrast', label: 'Contrast', min: -100, max: 100 },
                { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
                { key: 'sharpness', label: 'Sharpness', min: -100, max: 100 },
                { key: 'rotate', label: 'Rotate (°)', min: -180, max: 180 },
              ].map((s) => (
                <div key={s.key}>
                  <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                    <span>{s.label}</span>
                    <span className="text-brand-600 font-semibold">
                      {editParams[s.key]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    value={editParams[s.key]}
                    onChange={(e) =>
                      setEditParams((prev) => ({
                        ...prev,
                        [s.key]: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-brand-600"
                  />
                </div>
              ))}
            </div>

            {/* Quick Transforms */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() =>
                  setEditParams((p) => ({ ...p, flipHorizontal: !p.flipHorizontal }))
                }
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold ${
                  editParams.flipHorizontal
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                <span>Flip H</span>
              </button>
              <button
                onClick={() =>
                  setEditParams((p) => ({ ...p, flipVertical: !p.flipVertical }))
                }
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold ${
                  editParams.flipVertical
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <FlipVertical2 className="w-3.5 h-3.5" />
                <span>Flip V</span>
              </button>
              <button
                onClick={() =>
                  setEditParams((p) => ({ ...p, rotate: ((p.rotate + 90 + 180) % 360) - 180 }))
                }
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>+90°</span>
              </button>
              <button
                onClick={() =>
                  setEditParams((p) => ({ ...p, grayscale: !p.grayscale }))
                }
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold ${
                  editParams.grayscale
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>Grayscale</span>
              </button>
            </div>

            {/* Resize */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-xs font-semibold text-slate-700">Resize (px)</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500">Width</label>
                  <input
                    type="number"
                    min="16"
                    max="8000"
                    placeholder={String(imageMeta.width || '')}
                    value={editParams.resizeWidth}
                    onChange={(e) =>
                      setEditParams((p) => ({ ...p, resizeWidth: e.target.value }))
                    }
                    className="w-full px-2 py-1 rounded border border-slate-200 text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500">Height</label>
                  <input
                    type="number"
                    min="16"
                    max="8000"
                    placeholder={String(imageMeta.height || '')}
                    value={editParams.resizeHeight}
                    onChange={(e) =>
                      setEditParams((p) => ({ ...p, resizeHeight: e.target.value }))
                    }
                    className="w-full px-2 py-1 rounded border border-slate-200 text-xs bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Crop */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer">
                <span>Enable Crop</span>
                <input
                  type="checkbox"
                  checked={editParams.cropEnabled}
                  onChange={(e) =>
                    setEditParams((p) => ({
                      ...p,
                      cropEnabled: e.target.checked,
                      cropWidth: p.cropWidth || Math.round((imageMeta.width || 400) * 0.8),
                      cropHeight: p.cropHeight || Math.round((imageMeta.height || 400) * 0.8),
                    }))
                  }
                  className="accent-brand-600"
                />
              </label>
              {editParams.cropEnabled && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="text-[10px] text-slate-500">X</label>
                    <input
                      type="number"
                      min="0"
                      value={editParams.cropX}
                      onChange={(e) =>
                        setEditParams((p) => ({ ...p, cropX: Number(e.target.value) }))
                      }
                      className="w-full px-2 py-1 rounded border border-slate-200 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">Y</label>
                    <input
                      type="number"
                      min="0"
                      value={editParams.cropY}
                      onChange={(e) =>
                        setEditParams((p) => ({ ...p, cropY: Number(e.target.value) }))
                      }
                      className="w-full px-2 py-1 rounded border border-slate-200 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">Width</label>
                    <input
                      type="number"
                      min="10"
                      value={editParams.cropWidth}
                      onChange={(e) =>
                        setEditParams((p) => ({ ...p, cropWidth: Number(e.target.value) }))
                      }
                      className="w-full px-2 py-1 rounded border border-slate-200 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">Height</label>
                    <input
                      type="number"
                      min="10"
                      value={editParams.cropHeight}
                      onChange={(e) =>
                        setEditParams((p) => ({ ...p, cropHeight: Number(e.target.value) }))
                      }
                      className="w-full px-2 py-1 rounded border border-slate-200 text-xs bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={onResetEditParams}
                className="px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                Reset
              </button>
              <button
                onClick={onApplyEdits}
                disabled={isProcessing}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>Apply Edits</span>
              </button>
            </div>
          </div>
        )}

        {/* 4. CREATIVE FILTERS */}
        {activeTool === 'filters' && (
          <div className="space-y-4">
            <div className="space-y-2">
              {CREATIVE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() =>
                    setFilterSettings((s) => ({ ...s, filterName: f.id }))
                  }
                  className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                    filterSettings.filterName === f.id
                      ? 'border-brand-500 bg-brand-50/70'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">{f.name}</div>
                  <div className="text-[11px] text-slate-500">{f.desc}</div>
                </button>
              ))}
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Filter Intensity</span>
                <span className="text-brand-600 font-semibold">
                  {filterSettings.intensity}%
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={filterSettings.intensity}
                onChange={(e) =>
                  setFilterSettings((s) => ({
                    ...s,
                    intensity: Number(e.target.value),
                  }))
                }
                className="w-full accent-brand-600"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={onResetToOriginal}
                className="px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                Reset
              </button>
              <button
                onClick={onApplyFilter}
                disabled={isProcessing}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 hover:from-brand-700 hover:to-accent-600 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
              >
                <Wand2 className="w-4 h-4" />
                <span>Apply Filter</span>
              </button>
            </div>
          </div>
        )}

        {/* 5. FACE DETECTION & PRIVACY */}
        {activeTool === 'faces' && (
          <div className="space-y-4">
            <button
              onClick={onDetectFaces}
              disabled={isProcessing}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
            >
              <ScanFace className="w-4 h-4" />
              <span>Detect Faces</span>
            </button>

            {faceInfo !== null && (
              <div className="p-3 rounded-xl bg-brand-50 border border-brand-100 text-xs flex items-center justify-between">
                <span className="font-medium text-brand-900">Detected Faces:</span>
                <span className="px-2.5 py-0.5 rounded-full bg-brand-600 text-white font-bold">
                  {faceInfo.count}
                </span>
              </div>
            )}

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Privacy Protection Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setFaceSettings((s) => ({ ...s, mode: 'blur' }))}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-semibold ${
                    faceSettings.mode === 'blur'
                      ? 'border-accent-500 bg-accent-50 text-accent-700'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Blur Faces</span>
                </button>
                <button
                  onClick={() => setFaceSettings((s) => ({ ...s, mode: 'pixelate' }))}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-semibold ${
                    faceSettings.mode === 'pixelate'
                      ? 'border-accent-500 bg-accent-50 text-accent-700'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Pixelate</span>
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                  <span>Privacy Strength</span>
                  <span className="text-accent-600 font-semibold">
                    {faceSettings.strength}%
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={faceSettings.strength}
                  onChange={(e) =>
                    setFaceSettings((s) => ({
                      ...s,
                      strength: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-accent-600"
                />
              </div>

              <button
                onClick={onApplyFacePrivacy}
                disabled={isProcessing}
                className="w-full py-2.5 px-4 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
              >
                Apply {faceSettings.mode === 'blur' ? 'Face Blur' : 'Face Pixelation'}
              </button>

              <button
                onClick={onDownloadCurrent}
                disabled={isProcessing}
                className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Result</span>
              </button>
            </div>
          </div>
        )}

        {/* 6. BEFORE AND AFTER */}
        {activeTool === 'compare' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Comparison Layout
              </label>
              <div className="space-y-2">
                <button
                  onClick={() => setCompareMode('slider')}
                  className={`w-full p-2.5 rounded-xl border text-left text-xs font-semibold ${
                    compareMode === 'slider'
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  Interactive Comparison Slider
                </button>
                <button
                  onClick={() => setCompareMode('side-by-side')}
                  className={`w-full p-2.5 rounded-xl border text-left text-xs font-semibold ${
                    compareMode === 'side-by-side'
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  Side-by-Side View
                </button>
              </div>
            </div>

            <button
              onClick={onResetToOriginal}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Original Image</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
