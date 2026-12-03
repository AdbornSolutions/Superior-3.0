import { useEffect, useId, useRef, useState } from 'react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import './MeshTurntable.css';

const frameCount = 48;
const stickyTop = 80;
const productNames = ['V-Bend Welded Wire Mesh', 'Welded Wire Mesh', 'Anti-Climb Fence'];
const frameUrl = (product, frame) =>
  `${import.meta.env.BASE_URL}product-360/${product}/${frame}.webp`;

function ProductTurntable({ product }) {
  const id = useId();
  const viewer = useRef(null);
  const [angle, setAngle] = useState(0);
  const reduceMotion = useReducedMotion();
  const name = productNames[product - 1];
  const frame = Math.round(angle * (frameCount - 1) / 360);
  const { scrollYProgress } = useScroll({
    target: viewer,
    offset: [`start ${stickyTop}px`, 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    if (!reduceMotion) setAngle(Math.round(progress * 360));
  });

  useEffect(() => {
    let active = true;
    const frames = Array.from({ length: frameCount - 1 }, (_, index) => index + 1);
    const order = frames.filter((index) => index % 4 === 0)
      .concat(frames.filter((index) => index % 4 !== 0));
    let next = 0;

    function preload() {
      if (!active || next >= order.length) return;
      const image = new Image();
      image.fetchPriority = 'low';
      image.onload = image.onerror = preload;
      image.src = frameUrl(product, order[next++]);
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      for (let i = 0; i < 3; i++) preload();
    }, { rootMargin: '70% 0px' });
    observer.observe(viewer.current);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [product]);

  return (
    <div ref={viewer} className="product-turntables__viewer">
      <div className="product-turntables__panel">
        <img
          src={frameUrl(product, frame)}
          alt={name}
          width="960"
          height="680"
          loading="lazy"
        />
        <h3 id={`${id}-name`} className="product-turntables__name">{name}</h3>
        <div className="mesh-turntable__controls">
          <label id={`${id}-label`} htmlFor={id}>
            {reduceMotion ? 'Drag to rotate' : 'Scroll or drag to rotate'}
          </label>
          <output htmlFor={id} aria-hidden="true">{angle}°</output>
          <input
            id={id}
            type="range"
            min="0"
            max="360"
            value={angle}
            aria-labelledby={`${id}-label ${id}-name`}
            aria-valuetext={`${angle} degrees`}
            onChange={(event) => setAngle(event.target.valueAsNumber)}
          />
        </div>
      </div>
    </div>
  );
}

export function ProductTurntables() {
  return (
    <section
      className="mesh-turntable"
      aria-labelledby="mesh-turntable-title"
      style={{ '--mesh-top': `${stickyTop}px` }}
    >
      <div className="mesh-turntable__layout">
        <div className="mesh-turntable__copy">
          <p className="mesh-turntable__eyebrow">Welded wire mesh</p>
          <h2 id="mesh-turntable-title">See it from<br />every angle.</h2>
          <p className="mesh-turntable__description">
            Rotate each product to see the wire spacing, welds and profile up close.
          </p>
        </div>
        <div className="product-turntables">
          {productNames.map((name, index) => <ProductTurntable key={name} product={index + 1} />)}
        </div>
      </div>
    </section>
  );
}
