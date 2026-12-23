import React, { useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import Avatar from './Avatar';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const TARGET_MAX_BYTES = 2 * 1024 * 1024; // 2 MB

function estimateBase64Bytes(dataUrl = '') {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.floor((base64.length * 3) / 4);
}

/**
 * Accepts an image of ANY size, draws it onto an offscreen canvas, and
 * progressively resizes/compresses it to WebP (or JPEG fallback) until <= 2 MB.
 */
async function compressImageToUnder2MB(file) {
  const img = await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => {
      URL.revokeObjectURL(url);
      resolve(el);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read selected image.'));
    };
    el.src = url;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas compression is not supported in this browser.');

  // Start at a crisp avatar size cap (1024px) and step down if still over 2 MB
  let maxDim = Math.min(1024, Math.max(img.width, img.height));
  let quality = 0.88;
  let mimeType = 'image/webp';
  let dataUrl = '';

  for (let attempt = 0; attempt < 10; attempt++) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    dataUrl = canvas.toDataURL(mimeType, quality);
    // Some older browsers fall back to PNG if WebP isn't supported; switch to JPEG
    if (mimeType === 'image/webp' && !dataUrl.startsWith('data:image/webp')) {
      mimeType = 'image/jpeg';
      dataUrl = canvas.toDataURL(mimeType, quality);
    }

    if (estimateBase64Bytes(dataUrl) <= TARGET_MAX_BYTES) {
      return dataUrl;
    }

    if (quality > 0.45) {
      quality = Math.max(0.42, quality - 0.14);
    } else {
      maxDim = Math.round(maxDim * 0.78);
      quality = 0.75;
    }
  }

  return dataUrl;
}

export default function AvatarUploader({ user, size = 'xl', showLabel = false, onUploaded }) {
  const { updateUser } = useAuth();
  const { showToast } = useToast();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('Please select a JPG, PNG, or WebP image.', 'error');
      return;
    }

    setUploading(true);
    try {
      const compressedDataUrl = await compressImageToUnder2MB(file);
      const res = await api.uploadAvatar(compressedDataUrl);
      updateUser(res.user);
      onUploaded?.(res.avatarUrl, res.user);
      showToast('Profile photo updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not upload photo.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2 shrink-0">
      <div className="relative group">
        <Avatar user={user} size={size} />
        <button
          type="button"
          disabled={uploading}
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
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="text-xs font-semibold text-accent hover:underline disabled:opacity-50"
        >
          {uploading ? 'Optimizing & uploading…' : user?.avatarUrl ? 'Change photo' : 'Upload photo'}
        </button>
      )}
    </div>
  );
}
