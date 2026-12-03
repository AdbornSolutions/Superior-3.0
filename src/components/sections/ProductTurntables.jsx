import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import './MeshTurntable.css';

const frameCount = 48;
const framesPerSecond = 24;
const stickyTop = 80;
const productNames = ['V-Bend Welded Wire Mesh', 'Welded Wire Mesh', 'Anti-Climb Fence'];

function ProductTurntable({ product }) {
  const id = useId();
  const viewer = useRef(null);
  const video = useRef(null);
  const requestedFrame = useRef(0);
  const [angle, setAngle] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const reduceMotion = useReducedMotion();
  const name = productNames[product - 1];
  const assetPath = `${import.meta.env.BASE_URL}product-360/${product}`;
  const frame = Math.round(angle * (frameCount - 1) / 360);
  const { scrollYProgress } = useScroll({
    target: viewer,
    offset: [`start ${stickyTop}px`, 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    if (!reduceMotion) setAngle(Math.round(progress * 360));
  });

  const seekToFrame = useCallback(() => {
    const player = video.current;
    if (!player || player.readyState < 1 || player.seeking) return;

    // Seek within the frame's interval and keep the latest request while a seek is pending.
    const time = (requestedFrame.current + 0.5) / framesPerSecond;
    if (Math.abs(player.currentTime - time) >= 0.5 / framesPerSecond) {
      player.currentTime = time;
    }
  }, []);

  useEffect(() => {
    requestedFrame.current = frame;
    seekToFrame();
  }, [frame, seekToFrame]);

  useEffect(() => {
    const player = video.current;
    const controller = new AbortController();
    let objectUrl;

    async function loadRotation() {
      try {
        const response = await fetch(`${assetPath}/rotation.mp4`, { signal: controller.signal });
        if (!response.ok) throw new Error(`Rotation video failed to load: ${response.status}`);
        const clip = await response.blob();
        if (controller.signal.aborted) return;

        // Load once so seeking never has to fetch another frame or byte range.
        objectUrl = URL.createObjectURL(clip);
        player.src = objectUrl;
      } catch {
        if (!controller.signal.aborted) setVideoFailed(true);
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      loadRotation();
    }, { rootMargin: '90% 0px' });
    observer.observe(viewer.current);
    return () => {
      observer.disconnect();
      controller.abort();
      if (objectUrl) {
        player.removeAttribute('src');
        player.load();
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [assetPath]);

  return (
    <div ref={viewer} className="product-turntables__viewer">
      <div className="product-turntables__panel">
        <div className="product-turntables__media">
          <img
            src={`${assetPath}/${videoFailed ? frame : 0}.webp`}
            alt={name}
            width="960"
            height="680"
            loading="lazy"
          />
          <video
            ref={video}
            preload="auto"
            muted
            playsInline
            aria-hidden="true"
            hidden={!videoReady || videoFailed}
            onLoadedMetadata={seekToFrame}
            onLoadedData={() => {
              setVideoReady(true);
              seekToFrame();
            }}
            onSeeked={seekToFrame}
            onError={() => setVideoFailed(true)}
          />
        </div>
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
