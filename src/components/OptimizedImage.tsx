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
    const timer = setTimeout(() => {
      if (!isLoaded && !error) {
        setTimedOut(true);
        console.warn(`[OptimizedImage] Time out for: ${currentSrc}`);
      }
    }, timeoutDuration);

    const loadWithRetry = async (attempt: number) => {
      if (!currentSrc) return;

      try {
        const img = new Image();
        // Use no-referrer to bypass certain environment blocks
        img.referrerPolicy = "no-referrer";
        
        const loadPromise = new Promise((resolve, reject) => {
          img.onload = () => {
             // Basic validity check
             if (img.width > 0) {
               resolve(true);
             } else {
               reject(new Error("Zero dimensions"));
             }
          };
          img.onerror = () => {
            console.error(`[OptimizedImage] FAILED URL: ${currentSrc}`);
            reject(new Error("Load failed"));
          };
          img.src = currentSrc;
        });

        await loadPromise;
        
        setIsLoaded(true);
        setError(false);
        setTimedOut(false);
        clearTimeout(timer);
        
        // On success, ensure it's in the cache if it's a generated one
        if (currentSrc.startsWith('data:') || currentSrc.includes('pollinations')) {
          imageCache.set(src, currentSrc);
        }

      } catch (err) {
        console.error(`[OptimizedImage] Load failed (Attempt ${attempt + 1}):`, err);
        if (attempt < 3) { // up to 4 attempts total
          const backoff = Math.pow(2, attempt) * 1500; // slightly longer backoff
          setTimeout(() => loadWithRetry(attempt + 1), backoff);
        } else {
          setError(true);
          clearTimeout(timer);
        }
      }
    };

    if (currentSrc) {
      loadWithRetry(0);
    }

    return () => clearTimeout(timer);
  }, [currentSrc, timeoutDuration]);

  const handleManualRetry = () => {
    setRetryCount(prev => prev + 1);
    const retrySrc = `${src}${src.includes('?') ? '&' : '?' }retry=${retryCount + 1}`;
    setCurrentSrc(retrySrc);
    setError(false);
    setTimedOut(false);
  };

  return (
    <div className={cn("relative overflow-hidden bg-black/20", className)}>
      <AnimatePresence mode="wait">
        {(!isLoaded || timedOut || error) && (
          <motion.div
            key="placeholder"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center gap-2 z-10",
              placeholderClassName
            )}
          >
            {(error || timedOut) ? (
              <div className="flex flex-col items-center gap-2 text-white/40 bg-black/60 inset-0 absolute justify-center backdrop-blur-sm">
                <RefreshCw size={24} className="animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-center px-4">
                  {error ? "Temporal Link Unstable" : "Signal Weak"}
                </span>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleManualRetry();
                  }}
                  className="mt-2 text-[10px] bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full transition-all font-bold uppercase tracking-widest border border-white/10"
                >
                  Reconnect
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Loader2 size={24} className="animate-spin text-white/20" />
                <span className="text-[8px] font-bold uppercase tracking-widest text-white/20">
                  Initializing...
                </span>
              </div>
            )}
            
            {/* Skeleton Background */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.img
        key={currentSrc}
        src={currentSrc}
        alt={alt}
        referrerPolicy={referrerPolicy}
        initial={{ opacity: 0, scale: 1.1 }}
        animate={{ 
          opacity: isLoaded ? 1 : 0, 
          scale: isLoaded ? 1 : 1.1 
        }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className={cn("w-full h-full object-cover", className)}
      />
    </div>
  );
};
