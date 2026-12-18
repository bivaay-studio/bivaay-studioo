import { useState } from 'react';
import { Icon } from './Icon';

interface StudioImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function StudioImage({ src, alt, className = '' }: StudioImageProps) {
  // Remember *which* url failed, so a new image from the admin gets a fresh try.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-warm-beige/60 text-primary p-4 text-center ${className}`}
      >
        <Icon name="redeem" className="text-headline-md text-secondary mb-1" />
        <span className="font-accent text-body-sm text-on-warm-beige line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
