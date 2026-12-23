import React, { useState } from 'react';
import { avatarColorClass, getInitials } from '../lib/utils';

export default function Avatar({ user, size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);

  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
    xl: 'h-24 w-24 text-2xl',
  };

  const displayName = user?.displayName || user?.username || 'Writer';
  const showImage = user?.avatarUrl && !imgError;

  if (showImage) {
    return (
      <img
        src={user.avatarUrl}
        alt={displayName}
        onError={() => setImgError(true)}
        className={`${sizes[size] || sizes.md} rounded-full object-cover ring-1 ring-line shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size] || sizes.md} ${avatarColorClass(user?.username || displayName)} rounded-full flex items-center justify-center font-semibold tracking-tight shrink-0 select-none ${className}`}
      aria-label={displayName}
    >
      {getInitials(displayName)}
    </div>
  );
}
