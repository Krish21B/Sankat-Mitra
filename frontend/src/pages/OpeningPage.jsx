
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "../components/ui/button";
import { ArrowRight } from "lucide-react";
import "../layouts/OpeningPage.css";

const INTRO_SESSION_KEY = "sankatMitraIntroPlayed";
const DASHBOARD_ROUTE = "/dashboard";
const INTRO_DURATION = 7000;

export default function OpeningPage() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const [allowed, setAllowed] = useState(false);
  const [exiting, setExiting] = useState(false);

  const completedRef = useRef(false);
  const navigationTimerRef = useRef(null);

  const reducedMotion = shouldReduceMotion === true;

  const enterDashboard = useCallback(() => {
    if (completedRef.current) return;

    completedRef.current = true;

    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, "true");
    } catch {
      // Continue if session storage is unavailable.
    }

    setExiting(true);

    navigationTimerRef.current = window.setTimeout(() => {
      navigate(DASHBOARD_ROUTE, { replace: true });
    }, reducedMotion ? 0 : 500);
  }, [navigate, reducedMotion]);

  // Play the opening animation only once per tab session.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(INTRO_SESSION_KEY) === "true") {
        navigate(DASHBOARD_ROUTE, { replace: true });
        return;
      }
    } catch {
      // Continue with the opening animation.
    }

    setAllowed(true);
  }, [navigate]);

  // Automatically continue to the dashboard.
  useEffect(() => {
    if (!allowed || exiting) return;

    const timer = window.setTimeout(
      enterDashboard,
      reducedMotion ? 1200 : INTRO_DURATION
    );

    return () => window.clearTimeout(timer);
  }, [allowed, exiting, reducedMotion, enterDashboard]);

  // Clear pending navigation.
  useEffect(() => {
    return () => {
      if (navigationTimerRef.current !== null) {
        window.clearTimeout(navigationTimerRef.current);
      }
    };
  }, []);

  if (!allowed) {
    return <div className="intro-loading-screen" />;
  }

  return (
    <motion.main
      className="intro-scene"
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Background */}
      <div className="intro-background" />
      <div className="intro-grid" />
      <div className="intro-glow intro-glow-left" />
      <div className="intro-glow intro-glow-right" />

      {/* Top heading */}
      <motion.div
        className="intro-top-label"
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <span />
        AN INTELLIGENT APPROACH TO DISASTER MANAGEMENT
        <span />
      </motion.div>

      {/* Main stroke animation */}
      <section className="intro-content">
        <motion.div
          className="intro-overline"
          initial={{ opacity: 0, letterSpacing: "2px" }}
          animate={{ opacity: 1, letterSpacing: "6px" }}
          transition={{ duration: 1, delay: 0.3 }}
        >
          INTRODUCING
        </motion.div>

        <div className="intro-stroke-container">
          <svg
            className="intro-stroke-svg"
            viewBox="0 0 1200 190"
            role="img"
            aria-label="Sankat-Mitra"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient
                id="introStrokeGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#737373" />
                <stop offset="20%" stopColor="#c0c0c0" />
                <stop offset="45%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#d1d5db" />
                <stop offset="85%" stopColor="#a3a3a3" />
                <stop offset="100%" stopColor="#737373" />
              </linearGradient>

              <filter
                id="introStrokeGlow"
                x="-30%"
                y="-100%"
                width="160%"
                height="300%"
              >
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Glowing stroke */}
            <text
              x="600"
              y="133"
              textAnchor="middle"
              className="intro-stroke-glow"
            >
              SANKAT-MITRA
            </text>

            {/* Main outlined lettering */}
            <text
              x="600"
              y="133"
              textAnchor="middle"
              className="intro-stroke-text"
            >
              SANKAT-MITRA
            </text>

            {/* Filled lettering */}
            <text
              x="600"
              y="133"
              textAnchor="middle"
              className="intro-filled-text intro-brand-font"
            >
              <tspan fill="#ffffff">SANKAT</tspan>
              <tspan fill="#ef4444">-MITRA</tspan>
            </text>
          </svg>
        </div>

        {/* Underline */}
        <motion.div
          className="intro-stroke-underline"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{
            duration: 1,
            delay: reducedMotion ? 0 : 3.5,
            ease: "easeInOut",
          }}
        />

        {/* Tagline */}
        <motion.div
          className="intro-tagline"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.9,
            delay: reducedMotion ? 0 : 4,
          }}
        >
          <span>INTELLIGENCE</span>
          <i />
          <span>EARLY WARNING</span>
          <i />
          <span>RESILIENCE</span>
        </motion.div>

        <motion.p
          className="intro-description"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: 0.8,
            delay: reducedMotion ? 0 : 4.5,
          }}
        >
          AI-POWERED DISASTER MANAGEMENT SYSTEM
        </motion.p>

        {/* System activation */}
        <motion.div
          className="intro-system-status"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.8,
            delay: reducedMotion ? 0 : 5,
          }}
        >
          <span className="intro-status-dot" />
          SYSTEM INITIALIZED
          <span className="intro-status-divider">/</span>
          READY TO PROTECT
        </motion.div>

        {/* Loading progress */}
        <motion.div
          className="intro-progress"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reducedMotion ? 0 : 5.2 }}
        >
          <div className="intro-progress-track">
            <motion.div
              className="intro-progress-fill"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{
                duration: reducedMotion ? 0 : 1.5,
                delay: reducedMotion ? 0 : 5.3,
                ease: "easeInOut",
              }}
            />
          </div>
          <span>ACTIVATING PLATFORM</span>
        </motion.div>
      </section>

      {/* Footer */}
      <motion.div
        className="intro-footer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.7 }}
        transition={{ delay: reducedMotion ? 0 : 5.5 }}
      >
        SANKAT-MITRA · INTELLIGENT EARLY WARNING PLATFORM
      </motion.div>

      {/* Skip */}
      <motion.div
        className="intro-skip"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
      >
        <Button
          variant="outline"
          size="sm"
          className="intro-skip-button"
          onClick={enterDashboard}
          disabled={exiting}
        >
          Skip <ArrowRight size={14} />
        </Button>
      </motion.div>
    </motion.main>
  );
}
