import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { RefreshCw, Loader2 } from 'lucide-react';

import { imageCache } from '../lib/imageCache';

interface OptimizedImageProps {
  src: string;
  alt: string;
  className?: string;
  placeholderClassName?: string;
  fallbackType?: 'avatar' | 'scene' | 'artifact';
  timeoutDuration?: number; // ms
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  priority?: boolean;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  className,
  placeholderClassName,
  fallbackType = 'scene',
  timeoutDuration = 20000, // 20s as requested
  referrerPolicy = 'no-referrer',
  priority = false
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [currentSrc, setCurrentSrc] = useState(() => {
    // Check if we have a cached version for this src (using src as key)
    return imageCache.get(src) || src;
  });

  useEffect(() => {
    // If src changes, reset and check cache
    const cached = imageCache.get(src);
    const newSrc = cached || src;
    
    setCurrentSrc(newSrc);
    setRetryCount(0);
    setIsLoaded(false);
    setError(false);
    setTimedOut(false);
  }, [src]);

  useEffect(() => {
    const isLocalAsset =
      currentSrc.startsWith('/') ||
      currentSrc.startsWith('data:') ||
      currentSrc.startsWith('blob:');

    const timer = setTimeout(() => {
      if (!isLoaded && !error) {
        setTimedOut(true);
      }
    }, isLocalAsset ? 8000 : timeoutDuration);

    return () => clearTimeout(timer);
  }, [currentSrc, timeoutDuration, isLoaded, error]);

  const handleImgLoad = () => {
    setIsLoaded(true);
    setError(false);
    setTimedOut(false);
    if (currentSrc.startsWith('data:') || currentSrc.includes('pollinations')) {
      imageCache.set(src, currentSrc);
    }
  };

  const handleImgError = () => {
    const isExternal = currentSrc.startsWith('http');
    if (isExternal && retryCount < 2) {
      const nextRetry = retryCount + 1;
      setRetryCount(nextRetry);
      setTimeout(() => {
        setCurrentSrc(`${src}${src.includes('?') ? '&' : '?'}retry=${nextRetry}`);
      }, nextRetry * 1200);
    } else {
      setError(true);
    }
  };

  const handleManualRetry = () => {
    setRetryCount((prev) => prev + 1);
    const retrySrc = `${src}${src.includes('?') ? '&' : '?'}retry=${retryCount + 1}`;
    setCurrentSrc(retrySrc);
    setError(false);
    setTimedOut(false);
  };

  const fallbackPalette =
    fallbackType === 'avatar'
      ? 'from-slate-800 via-cyan-950/80 to-slate-900'
      : fallbackType === 'artifact'
        ? 'from-stone-900 via-amber-950/70 to-black'
        : 'from-slate-950 via-amber-950/40 to-cyan-950/40';

  return (
    <div className={cn('relative overflow-hidden bg-black/25', className)}>
      <AnimatePresence mode="wait">
        {(!isLoaded || timedOut || error) && (
          <motion.div
            key="placeholder"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={cn(
              'absolute inset-0 flex flex-col items-center justify-center gap-2 z-10',
              placeholderClassName
            )}
          >
            {error || timedOut ? (
              <div
                className={cn(
                  'absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center bg-gradient-to-br',
                  fallbackPalette
                )}
              >
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-200/80 line-clamp-2 max-w-[85%]">
                  {alt || 'Historical Reconstruction'}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleManualRetry();
                  }}
                  className="mt-1 inline-flex items-center gap-1.5 text-[10px] bg-white/10 hover:bg-white/20 text-white/85 px-3 py-1.5 rounded-full transition-all font-bold uppercase tracking-wider border border-white/15"
                >
                  <RefreshCw size={11} />
                  <span>Reload</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Loader2 size={22} className="animate-spin text-white/25" />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite] pointer-events-none" />
          </motion.div>
        )}
      </AnimatePresence>

      {!error && (
        <motion.img
          key={currentSrc}
          src={currentSrc}
          alt={alt}
          referrerPolicy={referrerPolicy}
          onLoad={handleImgLoad}
          onError={handleImgError}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{
            opacity: isLoaded ? 1 : 0,
            scale: isLoaded ? 1 : 1.04,
          }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="w-full h-full object-cover block"
        />
      )}
    </div>
  );
};
