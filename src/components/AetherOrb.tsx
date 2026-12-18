import { useEffect, useRef } from 'react';

interface AetherOrbProps {
  mode: 'idle' | 'thinking' | 'streaming';
  reducedMotion: boolean;
  size?: number;
}

export function AetherOrb({ mode, reducedMotion, size = 76 }: AetherOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let phase = 0;

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const baseR = size * 0.34;
      const activeMode = modeRef.current;

      const amplitude =
        activeMode === 'streaming' ? 3.2 : activeMode === 'thinking' ? 2.2 : 0.9;

      // Subtle outer glow ring
      const radial = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, size * 0.48);
      radial.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
      radial.addColorStop(0.55, 'rgba(99, 102, 241, 0.14)');
      radial.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = radial;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Three harmonic rings
      const rings = [
        { color: 'rgba(56, 189, 248, 0.85)', freq: 3, offset: 0, scale: 1 },
        { color: 'rgba(99, 102, 241, 0.65)', freq: 4, offset: 1.4, scale: 0.84 },
        { color: 'rgba(167, 139, 250, 0.5)', freq: 5, offset: 2.7, scale: 0.68 },
      ];

      for (const ring of rings) {
        ctx.beginPath();
        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const angle = (i / steps) * Math.PI * 2;
          const wave =
            Math.sin(angle * ring.freq + t + ring.offset) *
            amplitude *
            Math.cos(t * 0.6 + ring.offset);
          const r = baseR * ring.scale + wave;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 1.35;
        ctx.stroke();
      }

      // Inner core focal nucleus
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 0.22, 0, Math.PI * 2);
      ctx.fillStyle =
        activeMode === 'streaming'
          ? 'rgba(56, 189, 248, 0.9)'
          : activeMode === 'thinking'
            ? 'rgba(139, 92, 246, 0.85)'
            : 'rgba(56, 189, 248, 0.65)';
      ctx.fill();
    };

    if (reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      drawFrame(0.6);
      return;
    }

    const tick = () => {
      const speed =
        modeRef.current === 'streaming' ? 0.075 : modeRef.current === 'thinking' ? 0.05 : 0.018;
      phase += speed;
      drawFrame(phase);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      aria-hidden="true"
      className="shrink-0 block"
    />
  );
}
