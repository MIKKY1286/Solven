import { useEffect, useRef } from 'react';

/**
 * Interactive 2D Pond Water Ripple Canvas
 *
 * Uses a real discrete 2D wave-equation height-field simulation rendered into
 * an offscreen buffer with subtle specular light refraction tuned for the
 * SOLVENN periwinkle hero surface (#C7CEFC).
 */
export default function WaterRippleCanvas({ containerRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef?.current;
    if (!canvas || !container) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    // Lower-res simulation grid scaled smoothly to canvas for 60fps silky fluid physics
    const SCALE = 4;
    let simW = 0;
    let simH = 0;
    let prev = null;
    let curr = null;
    let imgData = null;
    let offscreen = null;
    let offCtx = null;
    let rafId = null;
    let lastAmbientAt = 0;
    let lastMoveX = -999;
    let lastMoveY = -999;

    const DAMPING = 0.968;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      canvas.width = width;
      canvas.height = height;

      simW = Math.max(32, Math.floor(width / SCALE));
      simH = Math.max(32, Math.floor(height / SCALE));
      prev = new Float32Array(simW * simH);
      curr = new Float32Array(simW * simH);

      offscreen = document.createElement('canvas');
      offscreen.width = simW;
      offscreen.height = simH;
      offCtx = offscreen.getContext('2d');
      imgData = offCtx.createImageData(simW, simH);
    };

    const disturb = (clientX, clientY, radius = 3, strength = 220) => {
      if (!prev || !curr) return;
      const rect = container.getBoundingClientRect();
      const gx = Math.floor((clientX - rect.left) / SCALE);
      const gy = Math.floor((clientY - rect.top) / SCALE);
      if (gx < 2 || gx >= simW - 2 || gy < 2 || gy >= simH - 2) return;

      const r2 = radius * radius;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const dist2 = dx * dx + dy * dy;
          if (dist2 <= r2) {
            const x = gx + dx;
            const y = gy + dy;
            if (x > 1 && x < simW - 1 && y > 1 && y < simH - 1) {
              const falloff = 1 - Math.sqrt(dist2) / (radius + 0.5);
              prev[y * simW + x] += strength * falloff;
            }
          }
        }
      }
    };

    const handlePointerMove = (e) => {
      const dx = e.clientX - lastMoveX;
      const dy = e.clientY - lastMoveY;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) return;

      // Interpolate drops along fast cursor strokes for a continuous smooth wake
      const steps = Math.min(5, Math.max(1, Math.floor(dist / 14)));
      for (let i = 1; i <= steps; i++) {
        const ix = lastMoveX === -999 ? e.clientX : lastMoveX + (dx * i) / steps;
        const iy = lastMoveY === -999 ? e.clientY : lastMoveY + (dy * i) / steps;
        disturb(ix, iy, 2, 165);
      }
      lastMoveX = e.clientX;
      lastMoveY = e.clientY;
    };

    const handlePointerDown = (e) => {
      disturb(e.clientX, e.clientY, 5, 340);
    };

    const handlePointerLeave = () => {
      lastMoveX = -999;
      lastMoveY = -999;
    };

    const stepSimulation = (now) => {
      // Gentle occasional ambient pond drop when calm
      if (now - lastAmbientAt > 3600) {
        lastAmbientAt = now;
        const rect = container.getBoundingClientRect();
        const rx = rect.left + rect.width * (0.18 + Math.random() * 0.64);
        const ry = rect.top + rect.height * (0.18 + Math.random() * 0.64);
        disturb(rx, ry, 3, 120);
      }

      const data = imgData.data;

      for (let y = 1; y < simH - 1; y++) {
        const row = y * simW;
        for (let x = 1; x < simW - 1; x++) {
          const i = row + x;
          const val =
            ((prev[i - 1] + prev[i + 1] + prev[i - simW] + prev[i + simW]) * 0.5 - curr[i]) *
            DAMPING;
          curr[i] = val;

          // Compute surface normal slope for realistic specular light + indigo trough shading
          const slopeX = curr[i - 1] - curr[i + 1];
          const slopeY = curr[i - simW] - curr[i + simW];
          const shade = slopeX * 0.7 + slopeY * 0.7;

          const p = i * 4;
          const absShade = Math.abs(shade);

          if (absShade > 0.6) {
            if (shade > 0) {
              // Bright sunlit water crest (crisp translucent white highlight)
              data[p] = 255;
              data[p + 1] = 255;
              data[p + 2] = 255;
              data[p + 3] = Math.min(135, Math.floor(absShade * 2.2));
            } else {
              // Cool royal-indigo water trough refraction
              data[p] = 43;
              data[p + 1] = 68;
              data[p + 2] = 204;
              data[p + 3] = Math.min(90, Math.floor(absShade * 1.45));
            }
          } else {
            data[p + 3] = 0;
          }
        }
      }

      // Swap wave buffers
      const tmp = prev;
      prev = curr;
      curr = tmp;

      offCtx.putImageData(imgData, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);

      rafId = window.requestAnimationFrame(stepSimulation);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerdown', handlePointerDown, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    // Initial welcoming gentle ripple on mount
    const initRect = container.getBoundingClientRect();
    disturb(initRect.left + initRect.width * 0.5, initRect.top + initRect.height * 0.45, 4, 210);
    rafId = window.requestAnimationFrame(stepSimulation);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
    />
  );
}
