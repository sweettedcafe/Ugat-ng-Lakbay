import { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  objectPosition?: string;
  imgClassName?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackLabel,
  objectPosition = 'object-center',
  imgClassName = '',
}: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#0F766E] text-white/90 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sprout className="w-8 h-8 mb-2 opacity-80" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-sm font-medium tracking-tight opacity-90">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${className} ${objectPosition} ${imgClassName}`}
    />
  );
}
