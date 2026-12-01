import { useState } from 'react';
import { Compass } from 'lucide-react';
import { getDestinationImageUrl } from '../lib/images.ts';

interface DestinationImageProps {
  imageKey: string;
  alt: string;
  className?: string;
}

export function DestinationImage({ imageKey, alt, className = '' }: DestinationImageProps) {
  const [failed, setFailed] = useState(false);
  const src = getDestinationImageUrl(imageKey);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-[#0d1f3c] to-teal-900/70 text-teal-200 p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Compass className="w-8 h-8 mb-2 opacity-80" />
        <span className="text-xs font-medium text-center opacity-85">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
