const API_BASE = '/api';

/**
 * Convert a base64 data URL into a File object for multipart form uploads.
 */
export async function dataUrlToFile(dataUrl, filename = 'image.png') {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const mime = blob.type || 'image/png';
  return new File([blob], filename, { type: mime });
}

async function handleResponse(response) {
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errData = await response.json();
      if (errData?.detail) {
        message = errData.detail;
      }
    } catch {
      // Fallback to status text
      if (response.statusText) message = response.statusText;
    }
    throw new Error(message);
  }
  return response.json();
}

export async function checkHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse(res);
}

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function removeBackground(file, { mode = 'transparent', bgColor = '#ffffff', bgImageFile = null } = {}) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('mode', mode);
  formData.append('bg_color', bgColor);
  if (mode === 'custom_image' && bgImageFile) {
    formData.append('bg_image', bgImageFile);
  }
  const res = await fetch(`${API_BASE}/background-remove`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function editImage(file, params) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('brightness', String(params.brightness ?? 0));
  formData.append('contrast', String(params.contrast ?? 0));
  formData.append('saturation', String(params.saturation ?? 0));
  formData.append('sharpness', String(params.sharpness ?? 0));
  formData.append('rotate', String(params.rotate ?? 0));
  formData.append('flip_horizontal', String(Boolean(params.flipHorizontal)));
  formData.append('flip_vertical', String(Boolean(params.flipVertical)));
  formData.append('grayscale', String(Boolean(params.grayscale)));

  if (params.resizeWidth && params.resizeHeight) {
    formData.append('resize_width', String(params.resizeWidth));
    formData.append('resize_height', String(params.resizeHeight));
  }
  if (
    params.cropEnabled &&
    params.cropWidth > 0 &&
    params.cropHeight > 0
  ) {
    formData.append('crop_x', String(params.cropX ?? 0));
    formData.append('crop_y', String(params.cropY ?? 0));
    formData.append('crop_width', String(params.cropWidth));
    formData.append('crop_height', String(params.cropHeight));
  }

  const res = await fetch(`${API_BASE}/edit`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function applyFilter(file, filterName, intensity = 50) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('filter_name', filterName);
  formData.append('intensity', String(intensity));

  const res = await fetch(`${API_BASE}/filter`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function detectFaces(file) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/face-detect`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function blurFaces(file, mode = 'blur', strength = 35) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('mode', mode);
  formData.append('strength', String(strength));

  const res = await fetch(`${API_BASE}/face-blur`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function exportImage(file, format = 'png', quality = 95) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('format', format);
  formData.append('quality', String(quality));

  const res = await fetch(`${API_BASE}/export`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    throw new Error(`Export failed (${res.status})`);
  }
  return res.blob();
}
