import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import TopNav from './components/TopNav';
import LeftSidebar from './components/LeftSidebar';
import CenterCanvas from './components/CenterCanvas';
import RightSidebar from './components/RightSidebar';
import ExportModal from './components/ExportModal';
import {
  applyFilter,
  blurFaces,
  checkHealth,
  dataUrlToFile,
  detectFaces,
  editImage,
  exportImage,
  removeBackground,
  uploadImage,
} from './api';

const DEFAULT_EDIT_PARAMS = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  sharpness: 0,
  rotate: 0,
  flipHorizontal: false,
  flipVertical: false,
  grayscale: false,
  resizeWidth: '',
  resizeHeight: '',
  cropEnabled: false,
  cropX: 0,
  cropY: 0,
  cropWidth: 0,
  cropHeight: 0,
};

export default function App() {
  const [backendOnline, setBackendOnline] = useState(false);
  const [activeTool, setActiveTool] = useState('upload');
  const [projectName, setProjectName] = useState('');

  // Image & History state
  const [originalImage, setOriginalImage] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [imageMeta, setImageMeta] = useState({
    width: 0,
    height: 0,
    format: 'PNG',
    sizeBytes: 0,
    hasAlpha: false,
  });

  // Processing & Toast state
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');
  const [toast, setToast] = useState(null);

  // Tool states
  const [bgSettings, setBgSettings] = useState({
    mode: 'transparent',
    bgColor: '#ffffff',
    bgImageFile: null,
  });
  const [editParams, setEditParams] = useState(DEFAULT_EDIT_PARAMS);
  const [filterSettings, setFilterSettings] = useState({
    filterName: 'cartoon',
    intensity: 50,
  });
  const [faceInfo, setFaceInfo] = useState(null);
  const [faceSettings, setFaceSettings] = useState({
    mode: 'blur',
    strength: 45,
  });
  const [compareMode, setCompareMode] = useState('slider');
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const currentEntry = historyIndex >= 0 ? history[historyIndex] : null;
  const currentImage = currentEntry?.image || null;

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Check backend health on mount
  useEffect(() => {
    let active = true;
    const ping = async () => {
      try {
        await checkHealth();
        if (active) setBackendOnline(true);
      } catch {
        if (active) setBackendOnline(false);
      }
    };
    ping();
    const interval = setInterval(ping, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const pushHistory = useCallback(
    (entry) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        return [...sliced, entry];
      });
      setHistoryIndex((idx) => idx + 1);
      setImageMeta((prev) => ({
        ...prev,
        width: entry.width,
        height: entry.height,
        hasAlpha: entry.hasAlpha ?? prev.hasAlpha,
      }));
    },
    [historyIndex]
  );

  // Upload Handler
  const handleFileSelected = async (file) => {
    setIsProcessing(true);
    setProcessingMessage('Uploading and validating image...');
    try {
      const data = await uploadImage(file);
      const initialEntry = {
        image: data.image,
        width: data.width,
        height: data.height,
        hasAlpha: data.has_alpha,
      };
      setOriginalImage(data.image);
      setHistory([initialEntry]);
      setHistoryIndex(0);
      setProjectName(file.name);
      setImageMeta({
        width: data.width,
        height: data.height,
        format: data.format,
        sizeBytes: data.size_bytes,
        hasAlpha: data.has_alpha,
      });
      setEditParams(DEFAULT_EDIT_PARAMS);
      setFaceInfo(null);
      setActiveTool('editor');
      showToast('success', `Loaded "${file.name}" (${data.width}×${data.height})`);
    } catch (err) {
      showToast('error', err.message || 'Failed to upload image.');
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  // Undo / Redo / Reset
  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    const entry = history[nextIdx];
    setHistoryIndex(nextIdx);
    setImageMeta((m) => ({
      ...m,
      width: entry.width,
      height: entry.height,
      hasAlpha: entry.hasAlpha ?? m.hasAlpha,
    }));
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    const entry = history[nextIdx];
    setHistoryIndex(nextIdx);
    setImageMeta((m) => ({
      ...m,
      width: entry.width,
      height: entry.height,
      hasAlpha: entry.hasAlpha ?? m.hasAlpha,
    }));
  };

  const handleResetToOriginal = () => {
    if (!originalImage || history.length === 0) return;
    const first = history[0];
    pushHistory({ ...first });
    setEditParams(DEFAULT_EDIT_PARAMS);
    setFaceInfo(null);
    showToast('success', 'Reset image to original.');
  };

  const handleHome = () => {
    setActiveTool('upload');
  };

  // Background Removal
  const handleApplyBgRemove = async () => {
    if (!currentImage) return;
    if (bgSettings.mode === 'custom_image' && !bgSettings.bgImageFile) {
      showToast('error', 'Please select a custom background image first.');
      return;
    }
    setIsProcessing(true);
    setProcessingMessage('Removing background with AI (rembg)...');
    try {
      const file = await dataUrlToFile(currentImage, 'input.png');
      const data = await removeBackground(file, bgSettings);
      pushHistory({
        image: data.image,
        width: data.width,
        height: data.height,
        hasAlpha: data.has_alpha,
      });
      showToast('success', 'Background removed successfully!');
    } catch (err) {
      showToast('error', err.message || 'Background removal failed.');
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  // Image Editor
  const handleApplyEdits = async () => {
    if (!currentImage) return;
    setIsProcessing(true);
    setProcessingMessage('Applying OpenCV & Pillow edits...');
    try {
      const file = await dataUrlToFile(currentImage, 'edit.png');
      const data = await editImage(file, {
        ...editParams,
        resizeWidth: editParams.resizeWidth ? Number(editParams.resizeWidth) : null,
        resizeHeight: editParams.resizeHeight ? Number(editParams.resizeHeight) : null,
      });
      pushHistory({
        image: data.image,
        width: data.width,
        height: data.height,
        hasAlpha: data.has_alpha,
      });
      setEditParams(DEFAULT_EDIT_PARAMS);
      showToast('success', 'Edits applied!');
    } catch (err) {
      showToast('error', err.message || 'Failed to apply edits.');
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  // Creative Filters
  const handleApplyFilter = async () => {
    if (!currentImage) return;
    setIsProcessing(true);
    setProcessingMessage(`Applying ${filterSettings.filterName.replace('_', ' ')} filter...`);
    try {
      const file = await dataUrlToFile(currentImage, 'filter.png');
      const data = await applyFilter(
        file,
        filterSettings.filterName,
        filterSettings.intensity
      );
      pushHistory({
        image: data.image,
        width: data.width,
        height: data.height,
        hasAlpha: currentEntry?.hasAlpha ?? false,
      });
      showToast('success', 'Filter applied!');
    } catch (err) {
      showToast('error', err.message || 'Filter failed.');
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  // Face Detection & Privacy
  const handleDetectFaces = async () => {
    if (!currentImage) return;
    setIsProcessing(true);
    setProcessingMessage('Detecting faces with OpenCV Haar Cascade...');
    try {
      const file = await dataUrlToFile(currentImage, 'faces.png');
      const data = await detectFaces(file);
      setFaceInfo({ count: data.face_count, faces: data.faces });
      pushHistory({
        image: data.image,
        width: data.width,
        height: data.height,
        hasAlpha: currentEntry?.hasAlpha ?? false,
      });
      showToast(
        'success',
        data.face_count > 0
          ? `Detected ${data.face_count} face(s)!`
          : 'No faces detected in this image.'
      );
    } catch (err) {
      showToast('error', err.message || 'Face detection failed.');
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleApplyFacePrivacy = async () => {
    if (!currentImage) return;
    setIsProcessing(true);
    setProcessingMessage(
      faceSettings.mode === 'blur' ? 'Blurring detected faces...' : 'Pixelating detected faces...'
    );
    try {
      // Run privacy on currentImage (or if bounding boxes were just drawn, user can undo or run on clean image)
      const file = await dataUrlToFile(currentImage, 'privacy.png');
      const data = await blurFaces(file, faceSettings.mode, faceSettings.strength);
      setFaceInfo({ count: data.face_count, faces: [] });
      pushHistory({
        image: data.image,
        width: data.width,
        height: data.height,
        hasAlpha: currentEntry?.hasAlpha ?? false,
      });
      showToast(
        'success',
        data.face_count > 0
          ? `Applied privacy ${faceSettings.mode} to ${data.face_count} face(s).`
          : 'No faces found to blur.'
      );
    } catch (err) {
      showToast('error', err.message || 'Face privacy processing failed.');
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  // Direct download & Export modal
  const triggerBlobDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExport = async ({ filename, format, quality }) => {
    if (!currentImage) return;
    setIsExporting(true);
    try {
      const file = await dataUrlToFile(currentImage, 'export.png');
      const blob = await exportImage(file, format, quality);
      triggerBlobDownload(blob, `${filename}.${format}`);
      setIsExportOpen(false);
      showToast('success', `Downloaded ${filename}.${format}`);
    } catch (err) {
      showToast('error', err.message || 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadCurrentPng = async () => {
    if (!currentImage) return;
    try {
      const file = await dataUrlToFile(currentImage, 'result.png');
      const blob = await exportImage(file, 'png', 100);
      const baseName = (projectName || 'visionstudio').replace(/\.[^/.]+$/, '');
      triggerBlobDownload(blob, `${baseName}-edited.png`);
      showToast('success', 'Downloaded PNG result!');
    } catch (err) {
      showToast('error', err.message || 'Download failed.');
    }
  };

  // Live CSS preview filter for Image Editor sliders before clicking Apply
  const livePreviewFilter = useMemo(() => {
    const b = 100 + editParams.brightness;
    const c = 100 + editParams.contrast;
    const s = 100 + editParams.saturation;
    const g = editParams.grayscale ? 100 : 0;
    if (
      editParams.brightness === 0 &&
      editParams.contrast === 0 &&
      editParams.saturation === 0 &&
      !editParams.grayscale
    ) {
      return '';
    }
    return `brightness(${b}%) contrast(${c}%) saturate(${s}%) grayscale(${g}%)`;
  }, [editParams]);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-50 overflow-hidden select-none">
      <TopNav
        projectName={projectName}
        backendOnline={backendOnline}
        hasImage={Boolean(currentImage)}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onHome={handleHome}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onReset={handleResetToOriginal}
        onOpenExport={() => setIsExportOpen(true)}
      />

      <div className="flex-1 flex overflow-hidden">
        <LeftSidebar
          activeTool={activeTool}
          onSelectTool={setActiveTool}
          hasImage={Boolean(currentImage)}
        />

        <CenterCanvas
          originalImage={originalImage}
          currentImage={currentImage}
          imageMeta={imageMeta}
          activeTool={activeTool}
          compareMode={compareMode}
          isProcessing={isProcessing}
          processingMessage={processingMessage}
          livePreviewFilter={livePreviewFilter}
          onFileSelected={handleFileSelected}
        />

        <RightSidebar
          activeTool={activeTool}
          hasImage={Boolean(currentImage)}
          imageMeta={imageMeta}
          isProcessing={isProcessing}
          onFileSelected={handleFileSelected}
          onResetToOriginal={handleResetToOriginal}
          bgSettings={bgSettings}
          setBgSettings={setBgSettings}
          onApplyBgRemove={handleApplyBgRemove}
          onDownloadTransparent={handleDownloadCurrentPng}
          editParams={editParams}
          setEditParams={setEditParams}
          onApplyEdits={handleApplyEdits}
          onResetEditParams={() => setEditParams(DEFAULT_EDIT_PARAMS)}
          filterSettings={filterSettings}
          setFilterSettings={setFilterSettings}
          onApplyFilter={handleApplyFilter}
          faceInfo={faceInfo}
          faceSettings={faceSettings}
          setFaceSettings={setFaceSettings}
          onDetectFaces={handleDetectFaces}
          onApplyFacePrivacy={handleApplyFacePrivacy}
          onDownloadCurrent={handleDownloadCurrentPng}
          compareMode={compareMode}
          setCompareMode={setCompareMode}
        />
      </div>

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        defaultFilename={
          projectName ? `${projectName.replace(/\.[^/.]+$/, '')}-edited` : 'visionstudio-edited'
        }
        onExport={handleExport}
        isExporting={isExporting}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl shadow-lg border bg-white text-sm font-medium animate-fade-in">
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          )}
          <span className="text-slate-800">{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-600 ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
