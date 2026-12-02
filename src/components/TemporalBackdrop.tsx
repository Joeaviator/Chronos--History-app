import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Theme } from '../types';
import { cn } from '../lib/utils';

interface TemporalBackdropProps {
  theme: Theme;
  intensity?: 'hero' | 'workspace';
}

interface StarParticle {
  x: number;
  y: number;
  z: number;
  prevZ: number;
  size: number;
  hueShift: number;
}

export const TemporalBackdrop: React.FC<TemporalBackdropProps> = ({
  theme,
  intensity = 'workspace',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particleCount = intensity === 'hero' ? 130 : 95;
    const maxDepth = 1200;

    const createParticle = (randomZ = false): StarParticle => ({
      x: (Math.random() - 0.5) * width * 1.8,
      y: (Math.random() - 0.5) * height * 1.8,
      z: randomZ ? Math.random() * maxDepth : maxDepth,
      prevZ: maxDepth,
      size: 0.7 + Math.random() * 1.8,
      hueShift: Math.random(),
    });

    const particles: StarParticle[] = Array.from({ length: particleCount }, () =>
      createParticle(true)
    );

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      pointerRef.current.targetX = (e.clientX / Math.max(1, width) - 0.5) * 90;
      pointerRef.current.targetY = (e.clientY / Math.max(1, height) - 0.5) * 90;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(48, now - lastTime);
      lastTime = now;

      // Smooth pointer inertia
      pointerRef.current.x += (pointerRef.current.targetX - pointerRef.current.x) * 0.05;
      pointerRef.current.y += (pointerRef.current.targetY - pointerRef.current.y) * 0.05;

      const isFuturistic = themeRef.current === 'futuristic';
      const speed = prefersReducedMotion ? 0 : (intensity === 'hero' ? 0.24 : 0.16) * dt;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 - pointerRef.current.x * 0.6;
      const cy = height * 0.46 - pointerRef.current.y * 0.6;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.prevZ = p.z;
        p.z -= speed;

        if (p.z <= 12) {
          particles[i] = createParticle(false);
          continue;
        }

        const k = 420 / p.z;
        const px = cx + p.x * k;
        const py = cy + p.y * k;

        const prevK = 420 / p.prevZ;
        const prevX = cx + p.x * prevK;
        const prevY = cy + p.y * prevK;

        if (px < -40 || px > width + 40 || py < -40 || py > height + 40) {
          if (p.z < maxDepth * 0.75) {
            particles[i] = createParticle(false);
          }
          continue;
        }

        const depthRatio = 1 - p.z / maxDepth;
        const alpha = Math.min(0.85, depthRatio * depthRatio * 1.15);
        const radius = Math.max(0.5, p.size * depthRatio * 1.8);

        if (isFuturistic) {
          ctx.strokeStyle =
            p.hueShift > 0.35
              ? `rgba(34, 211, 238, ${alpha * 0.55})`
              : `rgba(167, 139, 250, ${alpha * 0.5})`;
          ctx.fillStyle =
            p.hueShift > 0.35
              ? `rgba(165, 243, 252, ${alpha})`
              : `rgba(196, 181, 253, ${alpha})`;
        } else {
          ctx.strokeStyle =
            p.hueShift > 0.3
              ? `rgba(245, 158, 11, ${alpha * 0.45})`
              : `rgba(251, 191, 36, ${alpha * 0.4})`;
          ctx.fillStyle =
            p.hueShift > 0.3
              ? `rgba(253, 230, 138, ${alpha})`
              : `rgba(251, 146, 60, ${alpha * 0.9})`;
        }

        // Warp streak trail
        if (!prefersReducedMotion && depthRatio > 0.2) {
          ctx.lineWidth = Math.max(0.6, radius * 0.75);
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [intensity]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Base Cosmic / Temple Gradient */}
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-1000',
          theme === 'futuristic' ? 'opacity-100' : 'opacity-0'
        )}
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 50% 10%, #0d1f3a 0%, #050b18 52%, #02040a 100%)',
        }}
      />
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-1000',
          theme === 'ancient' ? 'opacity-100' : 'opacity-0'
        )}
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 50% 12%, #332214 0%, #18100a 54%, #090604 100%)',
        }}
      />

      {/* Drifting Nebula Aurora Waves */}
      <div
        className={cn(
          'absolute -top-[20%] -left-[10%] w-[75vw] h-[75vw] rounded-full blur-[130px] aurora-drift-slow transition-colors duration-1000',
          theme === 'futuristic'
            ? 'bg-cyan-500/14'
            : 'bg-amber-500/12'
        )}
      />
      <div
        className={cn(
          'absolute -bottom-[25%] -right-[10%] w-[70vw] h-[70vw] rounded-full blur-[140px] aurora-drift-reverse transition-colors duration-1000',
          theme === 'futuristic'
            ? 'bg-violet-600/14'
            : 'bg-orange-800/16'
        )}
      />

      {/* Precision Astrolabe / Temporal Rings SVG */}
      <div className="absolute inset-0 flex items-center justify-center opacity-25">
        <motion.svg
          viewBox="0 0 1000 1000"
          className={cn(
            'w-[125vmax] h-[125vmax] max-w-none',
            theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-400'
          )}
          animate={{ rotate: 360 }}
          transition={{ duration: 140, repeat: Infinity, ease: 'linear' }}
        >
          <circle
            cx="500"
            cy="500"
            r="460"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.7"
            strokeDasharray="6 14"
            opacity="0.35"
          />
          <circle
            cx="500"
            cy="500"
            r="380"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeDasharray="18 8 3 8"
            opacity="0.4"
          />
          <ellipse
            cx="500"
            cy="500"
            rx="430"
            ry="180"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.7"
            opacity="0.25"
          />
          <ellipse
            cx="500"
            cy="500"
            rx="180"
            ry="430"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.7"
            opacity="0.25"
          />
        </motion.svg>

        <motion.svg
          viewBox="0 0 1000 1000"
          className={cn(
            'absolute w-[82vmax] h-[82vmax] max-w-none',
            theme === 'futuristic' ? 'text-indigo-400' : 'text-amber-500'
          )}
          animate={{ rotate: -360 }}
          transition={{ duration: 95, repeat: Infinity, ease: 'linear' }}
        >
          <circle
            cx="500"
            cy="500"
            r="310"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="2 16"
            opacity="0.45"
          />
          <circle
            cx="500"
            cy="500"
            r="240"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
            opacity="0.3"
          />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 500 + Math.cos(rad) * 295;
            const y1 = 500 + Math.sin(rad) * 295;
            const x2 = 500 + Math.cos(rad) * 325;
            const y2 = 500 + Math.sin(rad) * 325;
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="currentColor"
                strokeWidth="1.2"
                opacity="0.5"
              />
            );
          })}
        </motion.svg>
      </div>

      {/* Perspective Grid Floor (Futuristic) / Stone Etchings (Ancient) */}
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-1000',
          theme === 'futuristic' ? 'opacity-[0.07]' : 'opacity-[0.04]'
        )}
        style={{
          backgroundImage:
            theme === 'futuristic'
              ? 'linear-gradient(to right, rgba(34,211,238,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.45) 1px, transparent 1px)'
              : 'radial-gradient(circle at center, rgba(212,175,55,0.45) 1px, transparent 1px)',
          backgroundSize: theme === 'futuristic' ? '56px 56px' : '44px 44px',
        }}
      />

      {/* Real-time 60fps Starfield & Temporal Warp Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Readability Vignette Scrim */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, transparent 35%, rgba(2, 4, 10, 0.55) 100%)',
        }}
      />
    </div>
  );
};
