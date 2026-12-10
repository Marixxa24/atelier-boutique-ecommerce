import React, { useRef } from 'react';

// Inclina su contenido en 3D siguiendo el mouse, con un brillo suave.
// No hace nada en pantallas táctiles ni con "reducir movimiento".
const canTilt = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const Tilt3D = ({ children, max = 9, className = '', style }) => {
  const ref = useRef(null);
  const frame = useRef(0);

  const handleMove = (e) => {
    if (!canTilt() || !ref.current) return;
    const el = ref.current;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;  // 0..1
    const y = (e.clientY - rect.top) / rect.height;  // 0..1
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--tilt-x', `${(0.5 - y) * max * 2}deg`);
      el.style.setProperty('--tilt-y', `${(x - 0.5) * max * 2}deg`);
      el.style.setProperty('--glare-x', `${x * 100}%`);
      el.style.setProperty('--glare-y', `${y * 100}%`);
      el.dataset.tilting = 'true';
    });
  };

  const handleLeave = () => {
    if (!ref.current) return;
    cancelAnimationFrame(frame.current);
    const el = ref.current;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
    delete el.dataset.tilting;
  };

  return (
    <div className="tilt-3d-stage">
      <div
        ref={ref}
        className={`tilt-3d ${className}`}
        style={style}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
      >
        {children}
        <span className="tilt-3d-glare" aria-hidden="true" />
      </div>
    </div>
  );
};

export default Tilt3D;
