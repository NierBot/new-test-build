import { useState } from 'react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
}

export function ResilientImage({
  src,
  alt,
  className = 'w-12 h-12 rounded-md object-cover',
  fallbackIcon = 'bakery_dining',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} flex items-center justify-center bg-oat-cream/70 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-espresso dark:text-dark-primary shrink-0`}
      >
        <span className="material-symbols-outlined text-[20px]">{fallbackIcon}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
