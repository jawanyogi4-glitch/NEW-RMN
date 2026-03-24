export const fitIntoCanvas = (aspectRatio?: string) => {
  const canvasW = 800;
  const canvasH = 560;
  const arStr = String(aspectRatio || '1:1');
  const sep = arStr.includes(':') ? ':' : (arStr.includes('x') ? 'x' : ':');
  const [w, h] = arStr.split(sep);
  const rw = Number(w) || 1;
  const rh = Number(h) || 1;
  let boxW = canvasW;
  let boxH = Math.round((canvasW * rh) / rw);
  if (boxH > canvasH) {
    boxH = canvasH;
    boxW = Math.round((canvasH * rw) / rh);
  }
  return { canvasW, canvasH, boxW, boxH };
};

export const scaleIframeToFit = (frame: HTMLIFrameElement | null) => {
  if (!frame) return;
  try {
    const doc = frame.contentDocument || frame.contentWindow?.document;
    if (!doc) return;
    const body = doc.body as HTMLBodyElement;
    const contentW = body.scrollWidth || body.clientWidth || 1;
    const contentH = body.scrollHeight || body.clientHeight || 1;
    const boxW = frame.clientWidth || 1;
    const boxH = frame.clientHeight || 1;
    const scale = Math.min(boxW / contentW, boxH / contentH, 1);
    body.style.transformOrigin = 'top left';
    body.style.transform = `scale(${scale})`;
    body.style.margin = '0';
    body.style.padding = '0';
    body.style.overflow = 'hidden';
    frame.style.width = `${boxW}px`;
    frame.style.height = `${boxH}px`;
  } catch {
    // ignore cross-origin errors
  }
};

export const loadImageFromUrl = (url: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = url;
  });
};

export const getTargetDimensionsFromAspectRatio = (aspectRatio: string): { w: number; h: number } => {
  const parts = aspectRatio.split(':');
  const rw = Number(parts[0]);
  const rh = Number(parts[1]);
  
  if (!rw || !rh) {
    return { w: 1080, h: 1080 }; // Default fallback
  }
  
  const ratio = rw / rh;
  let targetW: number;
  let targetH: number;
  
  if (Math.abs(ratio - 1) < 0.001) {
    targetW = 1080;
    targetH = 1080;
  } else if (Math.abs(ratio - (4 / 5)) < 0.001) {
    targetW = 1080;
    targetH = 1350;
  } else if (Math.abs(ratio - (9 / 16)) < 0.001) {
    targetW = 1080;
    targetH = 1920;
  } else if (Math.abs(ratio - (16 / 9)) < 0.001) {
    targetW = 1920;
    targetH = 1080;
  } else {
    targetW = 1080;
    targetH = Math.round(1080 / ratio);
  }
  
  return { w: targetW, h: targetH };
};

export const convertImageForPlacement = async (
  imageUrl: string,
  targetW: number,
  targetH: number,
  mimeType = 'image/jpeg',
  quality = 0.9
): Promise<Blob> => {
  const img = await loadImageFromUrl(imageUrl);
  const originalW = img.naturalWidth || img.width;
  const originalH = img.naturalHeight || img.height;
  const originalRatio = originalW / originalH;
  const targetRatio = targetW / targetH;

  // Compute crop box to maintain target aspect ratio
  let cropW: number;
  let cropH: number;
  
  if (originalRatio > targetRatio) {
    cropH = originalH;
    cropW = Math.round(originalH * targetRatio);
  } else {
    cropW = originalW;
    cropH = Math.round(originalW / targetRatio);
  }
  
  const sx = Math.round((originalW - cropW) / 2);
  const sy = Math.round((originalH - cropH) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context not available');
  
  ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, targetW, targetH);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to convert canvas to blob'));
    }, mimeType, quality);
  });
};


