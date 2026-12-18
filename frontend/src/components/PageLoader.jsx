import { useEffect, useRef } from "react";
import gsap from "gsap";
import "../layouts/PageLoader.css";

export default function PageLoader() {
  const loaderRef = useRef(null);

  useEffect(() => {
    const root = loaderRef.current;
    if (!root) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = gsap.context(() => {
      if (reducedMotion) return;

      const timeline = gsap.timeline({
        repeat: -1,
        defaults: { ease: "power2.inOut" },
      });

      timeline
        .to(".loader-orbit", {
          rotation: 360,
          duration: 5,
          ease: "none",
        }, 0)
        .to(".loader-ring-outer", {
          rotation: -360,
          duration: 12,
          ease: "none",
        }, 0)
        .to(".loader-sweep", {
          rotation: 360,
          duration: 3.5,
          ease: "none",
        }, 0)
        .to(".loader-core", {
          scale: 1.16,
          opacity: 0.72,
          duration: 1.1,
          yoyo: true,
          repeat: 1,
        }, 0)
        .to(".loader-pulse", {
          scale: 1.65,
          opacity: 0,
          duration: 1.8,
          repeat: -1,
          ease: "power1.out",
        }, 0);

      gsap.from(".loader-content", {
        opacity: 0,
        y: 18,
        duration: 0.8,
        ease: "power3.out",
      });

      gsap.from(".loader-caption span", {
        opacity: 0.2,
        stagger: 0.08,
        duration: 0.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div
      className="sm-page-loader"
      ref={loaderRef}
      role="status"
      aria-live="polite"
      aria-label="Loading Sankat-Mitra"
    >
      <div className="loader-content">
        <div className="loader-emblem">
          <div className="loader-ring loader-ring-outer" />
          <div className="loader-ring loader-ring-middle" />
          <div className="loader-ring loader-ring-inner" />

          <div className="loader-crosshair loader-crosshair-horizontal" />
          <div className="loader-crosshair loader-crosshair-vertical" />

          <div className="loader-sweep">
            <div className="loader-sweep-beam" />
          </div>

          <div className="loader-orbit">
            <span className="loader-orbit-dot" />
          </div>

          <div className="loader-pulse" />
          <div className="loader-core">
            <span className="loader-core-mark">S</span>
          </div>
        </div>

        <div className="loader-brand">
          <div className="loader-brand-name">
            SANKAT<span>-</span>MITRA
          </div>
          <div className="loader-brand-line">
            DISASTER MANAGEMENT SYSTEM
          </div>
        </div>

        <div className="loader-progress-track">
          <div className="loader-progress-bar" />
        </div>

        <div className="loader-caption">
          <span>INITIALIZING</span>
          <span className="loader-caption-dot">·</span>
          <span>PLEASE WAIT</span>
        </div>
      </div>

      <div className="loader-footer">
        <span>SAFETY THROUGH INTELLIGENCE</span>
        <span> SANKAT-MITRA SYSTEM </span>
      </div>
    </div>
  );
}
