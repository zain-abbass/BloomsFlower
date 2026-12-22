import { useState } from 'react';
import { Flower2 } from 'lucide-react';
import { isSafeHttpUrl } from '../../utils/formatters';

interface SafeImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  aspectClassName?: string;
  fallbackLabel?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function SafeImage({
  src,
  alt,
  className = '',
  aspectClassName = '',
  fallbackLabel,
  loading = 'lazy',
  fetchPriority,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = isSafeHttpUrl(src) ? src : null;

  if (!validSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#EFECE2] text-[#5C5E56] p-6 text-center ${aspectClassName} ${className}`}
      >
        <Flower2 className="w-7 h-7 stroke-[1.25] text-[#174B38]/60 mb-2" aria-hidden="true" />
        <span className="font-display text-lg text-[#292B26]">{fallbackLabel ?? alt}</span>
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${aspectClassName} ${className}`}
    />
  );
}
