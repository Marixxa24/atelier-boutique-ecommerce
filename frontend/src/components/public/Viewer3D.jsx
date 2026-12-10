import React, { useEffect, useRef, useState } from 'react';
import { FiRotateCw, FiPause, FiPlay } from 'react-icons/fi';

// Visor giratorio 3D: las fotos del producto se ubican en un cilindro que
// gira solo o arrastrando con el mouse / el dedo.
const Viewer3D = ({ images, alt = '', onSelect }) => {
  const faces = images.length >= 3 ? images : [...images, ...images, ...images].slice(0, Math.max(3, images.length));
  const step = 360 / faces.length;
  const [angle, setAngle] = useState(0);
  const [auto, setAuto] = useState(
    () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  const drag = useRef(null);
  const stageRef = useRef(null);
  const [radius, setRadius] = useState(260);

  // Radio del cilindro según el ancho disponible
  useEffect(() => {
    const update = () => {
      const w = stageRef.current?.clientWidth || 400;
      const faceW = w * 0.62;
      setRadius(Math.round(faceW / 2 / Math.tan(Math.PI / faces.length)) + 12);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [faces.length]);

  // Giro automático
  useEffect(() => {
    if (!auto) return undefined;
    let raf;
    let last = performance.now();
    const tick = (now) => {
      if (!drag.current) setAngle((a) => a - (now - last) * 0.012);
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [auto]);

  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, start: angle, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 3) drag.current.moved = true;
    setAngle(drag.current.start + dx * 0.4);
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    const { moved } = drag.current;
    drag.current = null;
    // Al soltar, acomodar en la foto más cercana
    setAngle((a) => Math.round(a / step) * step);
    if (!moved && onSelect) {
      const idx = ((Math.round(-angle / step) % faces.length) + faces.length) % faces.length;
      onSelect(idx % images.length);
    }
  };

  return (
    <div className="viewer-3d" ref={stageRef}>
      <div
        className="viewer-3d-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="img"
        aria-label={`Vista 3D giratoria de ${alt}`}
      >
        <div
          className="viewer-3d-ring"
          style={{ transform: `translateZ(${-radius}px) rotateY(${angle}deg)`, transition: drag.current || auto ? 'none' : 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
        >
          {faces.map((src, i) => (
            <div
              key={i}
              className="viewer-3d-face"
              style={{ transform: `rotateY(${i * step}deg) translateZ(${radius}px)` }}
            >
              <img src={src} alt="" draggable="false" />
            </div>
          ))}
        </div>
        <div className="viewer-3d-floor" aria-hidden="true" />
      </div>

      <div className="viewer-3d-controls">
        <span><FiRotateCw size={13} /> Arrastrá para girar</span>
        <button type="button" onClick={() => setAuto((v) => !v)} aria-label={auto ? 'Pausar giro' : 'Girar automáticamente'}>
          {auto ? <FiPause size={14} /> : <FiPlay size={14} />}
        </button>
      </div>
    </div>
  );
};

export default Viewer3D;
