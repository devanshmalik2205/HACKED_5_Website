import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import LiquidGlassCluster from './originkit/ui/glass-icon';

const TeamGlassContext = createContext(null);

const VARIANTS = [
  { tint: '#5CE1E6', direction: 'Clockwise', angleX: 30, angleY: 0 },
  { tint: '#FF4D8D', direction: 'Counterclockwise', angleX: 48, angleY: 25 },
  { tint: '#FFB347', direction: 'Clockwise', angleX: 66, angleY: 50 },
];

/**
 * Renders 3 shared real WebGL2 LiquidGlassCluster instances (only while the
 * team section is near the viewport) and mirrors them into any number of team
 * cards via lightweight 2D canvases — zero WebGL context-limit glitches.
 */
export function TeamGlassProvider({ children }) {
  const hostRef = useRef(null);
  const sourceContainersRef = useRef([null, null, null]);
  const targetsRef = useRef(new Set());
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setActive(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: '150px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    let lastDraw = 0;

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      if (now - lastDraw < 32) return; // ~30fps smooth blit
      lastDraw = now;

      const srcCanvases = sourceContainersRef.current.map((container) =>
        container ? container.querySelector('canvas') : null
      );

      targetsRef.current.forEach((entry) => {
        const src = srcCanvases[entry.variant];
        const dst = entry.canvas;
        if (!src || !dst || src.width === 0 || src.height === 0) return;
        const ctx = dst.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, dst.width, dst.height);
        ctx.drawImage(src, 0, 0, dst.width, dst.height);
      });
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  const registerTarget = (canvas, variant) => {
    const entry = { canvas, variant: variant % VARIANTS.length };
    targetsRef.current.add(entry);
    return () => targetsRef.current.delete(entry);
  };

  return (
    <TeamGlassContext.Provider value={registerTarget}>
      <div ref={hostRef} className="relative">
        {active && (
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              width: '260px',
              height: '260px',
              opacity: 0.001,
              zIndex: -1,
              pointerEvents: 'none',
              overflow: 'hidden',
            }}
          >
            {VARIANTS.map((v, i) => (
              <div
                key={v.tint}
                ref={(node) => {
                  sourceContainersRef.current[i] = node;
                }}
                style={{ width: '260px', height: '260px' }}
              >
                <LiquidGlassCluster
                  background="#060810"
                  shape="Torus"
                  size={56}
                  depth={30}
                  speed={55}
                  direction={v.direction}
                  backdrop={{ type: 'None' }}
                  glass={{ tint: v.tint, chromatic: 75, frost: 18 }}
                  orient={{ angleX: v.angleX, angleY: v.angleY, angleZ: 0, offsetX: 0, offsetY: 0 }}
                  style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%' }}
                />
              </div>
            ))}
          </div>
        )}
        {children}
      </div>
    </TeamGlassContext.Provider>
  );
}

export function TeamGlassMirror({ variant = 0, flip = false }) {
  const registerTarget = useContext(TeamGlassContext);
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !registerTarget) return;
    return registerTarget(canvas, variant);
  }, [registerTarget, variant]);

  return (
    <canvas
      ref={canvasRef}
      width={260}
      height={260}
      aria-hidden="true"
      className="w-full h-full object-cover"
      style={{
        display: 'block',
        transform: flip ? 'scaleX(-1)' : undefined,
      }}
    />
  );
}
