import React, { useRef, useState } from 'react';
import { Camera, Loader2, Trash2, X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import Avatar from './Avatar';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const TARGET_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const PREVIEW_SIZE = 260;

function estimateBase64Bytes(dataUrl = '') {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.floor((base64.length * 3) / 4);
}

/**
 * Renders the user's cropped/zoomed region into a square avatar canvas and
 * compresses progressively to WebP (or JPEG fallback) until <= 2 MB.
 */
function exportCroppedToUnder2MB(img, zoom, offset) {
  const outputDim = 512;
  const baseScale = Math.max(PREVIEW_SIZE / img.width, PREVIEW_SIZE / img.height);
  const totalScale = baseScale * zoom;

  const drawnW = img.width * totalScale;
  const drawnH = img.height * totalScale;
  const drawnX = (PREVIEW_SIZE - drawnW) / 2 + offset.x;
  const drawnY = (PREVIEW_SIZE - drawnH) / 2 + offset.y;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser.');

  const ratio = outputDim / PREVIEW_SIZE;
  canvas.width = outputDim;
  canvas.height = outputDim;
  ctx.clearRect(0, 0, outputDim, outputDim);
  ctx.drawImage(img, drawnX * ratio, drawnY * ratio, drawnW * ratio, drawnH * ratio);

  let mimeType = 'image/webp';
  let quality = 0.88;
  let dataUrl = '';

  for (let i = 0; i < 8; i++) {
    dataUrl = canvas.toDataURL(mimeType, quality);
    if (mimeType === 'image/webp' && !dataUrl.startsWith('data:image/webp')) {
      mimeType = 'image/jpeg';
      dataUrl = canvas.toDataURL(mimeType, quality);
    }
    if (estimateBase64Bytes(dataUrl) <= TARGET_MAX_BYTES) return dataUrl;
    quality = Math.max(0.42, quality - 0.12);
  }
  return dataUrl;
}

export default function AvatarUploader({ user, size = 'xl', showLabel = false, onUploaded }) {
  const { updateUser } = useAuth();
  const { showToast } = useToast();
  const inputRef = useRef(null);

  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  // Crop / resize modal state
  const [selectedImg, setSelectedImg] = useState(null); // HTMLImageElement
  const [selectedSrc, setSelectedSrc] = useState('');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const clampOffset = (nextOffset, nextZoom, img = selectedImg) => {
    if (!img) return nextOffset;
    const baseScale = Math.max(PREVIEW_SIZE / img.width, PREVIEW_SIZE / img.height);
    const drawnW = img.width * baseScale * nextZoom;
    const drawnH = img.height * baseScale * nextZoom;
    const maxX = Math.max(0, (drawnW - PREVIEW_SIZE) / 2);
    const maxY = Math.max(0, (drawnH - PREVIEW_SIZE) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nextOffset.x)),
      y: Math.max(-maxY, Math.min(maxY, nextOffset.y)),
    };
  };

  const closeModal = () => {
    if (selectedSrc) URL.revokeObjectURL(selectedSrc);
    setSelectedSrc('');
    setSelectedImg(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('Please select a JPG, PNG, or WebP image.', 'error');
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSelectedSrc(url);
      setSelectedImg(img);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('Could not read selected image.', 'error');
    };
    img.src = url;
  };

  const handleZoomChange = (nextZoom) => {
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev, nextZoom));
  };

  const handlePointerDown = (e) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(
      clampOffset({ x: dragRef.current.originX + dx, y: dragRef.current.originY + dy }, zoom)
    );
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleSaveCropped = async () => {
    if (!selectedImg) return;
    setUploading(true);
    try {
      const dataUrl = exportCroppedToUnder2MB(selectedImg, zoom, offset);
      const res = await api.uploadAvatar(dataUrl);
      updateUser(res.user);
      onUploaded?.(res.avatarUrl, res.user);
      closeModal();
      showToast('Profile photo updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not upload photo.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (!user?.avatarUrl) return;
    if (!window.confirm('Remove your profile photo?')) return;
    setRemoving(true);
    try {
      const res = await api.removeAvatar();
      updateUser(res.user);
      onUploaded?.('', res.user);
      showToast('Profile photo removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove photo.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  // Compute CSS preview geometry matching canvas export 1:1
  const previewStyle = selectedImg
    ? (() => {
        const baseScale = Math.max(
          PREVIEW_SIZE / selectedImg.width,
          PREVIEW_SIZE / selectedImg.height
        );
        const w = selectedImg.width * baseScale * zoom;
        const h = selectedImg.height * baseScale * zoom;
        return {
          width: `${w}px`,
          height: `${h}px`,
          left: `${(PREVIEW_SIZE - w) / 2 + offset.x}px`,
          top: `${(PREVIEW_SIZE - h) / 2 + offset.y}px`,
        };
      })()
    : {};

  return (
    <div className="flex flex-col items-center gap-2 shrink-0">
      <div className="relative group">
        <Avatar user={user} size={size} />
        <button
          type="button"
          disabled={uploading || removing}
          onClick={() => inputRef.current?.click()}
          className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-accent text-white shadow-sm hover:bg-accent-hover disabled:opacity-70 transition-all cursor-pointer"
          title="Upload profile photo"
          aria-label="Upload profile photo"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Camera className="h-3.5 w-3.5" />
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {showLabel && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={uploading || removing}
            onClick={() => inputRef.current?.click()}
            className="text-xs font-semibold text-accent hover:underline disabled:opacity-50"
          >
            {user?.avatarUrl ? 'Change photo' : 'Upload photo'}
          </button>
          {user?.avatarUrl && (
            <button
              type="button"
              disabled={uploading || removing}
              onClick={handleRemove}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-50"
            >
              <Trash2 className="h-3 w-3" />
              {removing ? 'Removing…' : 'Remove'}
            </button>
          )}
        </div>
      )}

      {/* Interactive Resize / Zoom / Pan Modal */}
      {selectedImg && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={closeModal}
        >
          <div
            className="animate-fade-up w-full max-w-sm rounded-3xl border border-line bg-surface p-6 shadow-lift space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-2xl font-semibold text-ink">Adjust Photo</h3>
                <p className="text-xs text-muted mt-0.5">Drag to reposition · Slide to resize</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full p-2 text-muted hover:bg-elevated hover:text-ink"
                aria-label="Cancel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Circular Interactive Viewport */}
            <div className="flex justify-center">
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{ width: `${PREVIEW_SIZE}px`, height: `${PREVIEW_SIZE}px` }}
                className="relative overflow-hidden rounded-full border-2 border-accent/60 bg-elevated shadow-inner cursor-grab active:cursor-grabbing touch-none select-none"
              >
                <img
                  src={selectedSrc}
                  alt="Preview"
                  draggable={false}
                  style={previewStyle}
                  className="absolute max-w-none pointer-events-none select-none"
                />
              </div>
            </div>

            {/* Zoom / Resize Slider */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleZoomChange(Math.max(1, Number((zoom - 0.15).toFixed(2))))}
                className="text-muted hover:text-ink"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.02}
                value={zoom}
                onChange={(e) => handleZoomChange(Number(e.target.value))}
                className="flex-1 accent-[#C25E3A] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => handleZoomChange(Math.min(3, Number((zoom + 0.15).toFixed(2))))}
                className="text-muted hover:text-ink"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                className="rounded-lg p-1.5 text-muted hover:bg-elevated hover:text-ink"
                title="Reset"
                aria-label="Reset zoom"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={closeModal}
                disabled={uploading}
                className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={handleSaveCropped}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                {uploading ? 'Saving…' : 'Save Photo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
