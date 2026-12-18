
import React, { useState } from "react";
import {
  ShieldAlert,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Activity,
  CloudRain,
  Waves,
  Flame,
  MapPin,
  ShieldCheck,
  ArrowLeft,
  UserRound,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import TopNavigation from "../components/TopNavigation";
import { useTheme } from "../context/ThemeContext";

// ==========================================
// LOGIN THEME STYLES
// ==========================================

function LoginThemeStyles() {
  return (
    <style>{`

      /* =====================================
         LIGHT THEME
      ===================================== */

      .login-command-page[data-theme="light"] {
        background: #f1f5f9 !important;
        color: #172033 !important;
      }

      /* GRID BACKGROUND */

      .login-command-page[data-theme="light"] .login-grid {
        background-image:
          linear-gradient(rgba(15, 23, 42, 0.045) 1px, transparent 1px),
          linear-gradient(90deg, rgba(15, 23, 42, 0.045) 1px, transparent 1px);
      }

      /* LEFT SIDE TEXT */

      .login-command-page[data-theme="light"] .login-left-heading {
        color: #172033 !important;
      }

      .login-command-page[data-theme="light"] .login-left-description {
        color: #64748b !important;
      }

      .login-command-page[data-theme="light"] .login-platform-label {
        color: #64748b !important;
      }

      /* MOBILE HEADING */

      .login-command-page[data-theme="light"] .login-mobile-title {
        color: #172033 !important;
      }

      .login-command-page[data-theme="light"] .login-mobile-description {
        color: #64748b !important;
      }

      /* LOGIN CARD */

      .login-command-page[data-theme="light"] .login-card {
        background: rgba(255, 255, 255, 0.96) !important;
        border-color: #dbe3ee !important;
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.10) !important;
      }

      .login-command-page[data-theme="light"] .login-card h2 {
        color: #172033 !important;
      }

      .login-command-page[data-theme="light"] .login-card-description {
        color: #64748b !important;
      }

      /* INPUT LABELS */

      .login-command-page[data-theme="light"] .login-input-label {
        color: #334155 !important;
      }

      /* INPUT CONTAINERS */

      .login-command-page[data-theme="light"] .login-input-container {
        background: #f8fafc !important;
        border-color: #cbd5e1 !important;
      }

      .login-command-page[data-theme="light"] .login-input-container svg {
        color: #64748b !important;
      }

      .login-command-page[data-theme="light"] .login-input-container input {
        color: #172033 !important;
      }

      .login-command-page[data-theme="light"] .login-input-container input::placeholder {
        color: #94a3b8 !important;
      }

      /* PASSWORD VISIBILITY BUTTON */

      .login-command-page[data-theme="light"] .login-password-toggle {
        color: #64748b !important;
      }

      .login-command-page[data-theme="light"] .login-password-toggle:hover {
        color: #dc2626 !important;
      }

      /* REMEMBER ME */

      .login-command-page[data-theme="light"] .login-remember-label {
        color: #64748b !important;
      }

      /* DIVIDERS */

      .login-command-page[data-theme="light"] .login-divider {
        background: #e2e8f0 !important;
      }

      .login-command-page[data-theme="light"] .login-divider-label {
        color: #94a3b8 !important;
      }

      /* REGISTRATION BUTTON */

      .login-command-page[data-theme="light"] .login-register-button {
        border-color: #cbd5e1 !important;
        color: #334155 !important;
      }

      .login-command-page[data-theme="light"] .login-register-button:hover {
        border-color: #ef4444 !important;
        background: rgba(239, 68, 68, 0.06) !important;
        color: #dc2626 !important;
      }

      /* GUEST BUTTON */

      .login-command-page[data-theme="light"] .login-guest-button {
        color: #334155 !important;
        background: rgba(239, 68, 68, 0.04) !important;
      }

      .login-command-page[data-theme="light"] .login-guest-button:hover {
        color: #172033 !important;
        background: rgba(239, 68, 68, 0.09) !important;
      }

      /* SUPPORTING TEXT */

      .login-command-page[data-theme="light"] .login-support-text {
        color: #64748b !important;
      }

      .login-command-page[data-theme="light"] .login-legal-text {
        color: #94a3b8 !important;
      }

      .login-command-page[data-theme="light"] .login-back-link {
        color: #64748b !important;
      }

      .login-command-page[data-theme="light"] .login-back-link:hover {
        color: #dc2626 !important;
      }

      .login-command-page[data-theme="light"] .login-copyright {
        color: #94a3b8 !important;
      }

      /* SMOOTH THEME TRANSITION */

      .login-command-page,
      .login-command-page .login-card,
      .login-command-page .login-input-container,
      .login-command-page .login-register-button,
      .login-command-page .login-guest-button {
        transition:
          background-color 0.25s ease,
          background 0.25s ease,
          border-color 0.25s ease,
          color 0.25s ease,
          box-shadow 0.25s ease;
      }

    `}</style>
  );
}

// ==========================================
// LOGIN PAGE
// ==========================================

export default function LoginPage({ onLogin, onGuest }) {
  const navigate = useNavigate();

  // SHARED THEME CONTEXT
  const { theme } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      if (onLogin) {
        await onLogin({ email, password, rememberMe });
      } else {
        setError("Login API is not connected yet.");
      }
    } catch (err) {
      setError(err.message || "Unable to login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // GUEST MODE

  const handleGuestMode = async () => {
    setError("");

    try {
      setGuestLoading(true);

      if (onGuest) {
        await onGuest();
      }

      navigate("/dashboard", {
        state: { guestMode: true },
      });
    } catch (err) {
      setError(err.message || "Unable to enter guest mode.");
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div
      className="login-command-page relative min-h-screen overflow-hidden bg-[#08090d] text-white"
      data-theme={theme}
    >
      {/* THEME STYLES */}

      <LoginThemeStyles />

      {/* SAME TOP NAVIGATION AS HOME PAGE */}

      <div className="relative z-50">
        <TopNavigation />
      </div>

      {/* ANIMATED BACKGROUND */}

      <div className="pointer-events-none absolute inset-0 login-grid opacity-20" />

      <div className="pointer-events-none absolute -left-40 top-32 h-96 w-96 rounded-full bg-red-600/10 blur-[120px] animate-pulse" />

      <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-orange-600/10 blur-[120px] animate-pulse" />

      {/* FLOATING DISASTER ICONS */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <CloudRain className="floating-icon left-[8%] top-[25%] text-red-500/20" size={36} />
        <Waves className="floating-icon left-[43%] top-[17%] text-red-400/20" size={42} />
        <Flame className="floating-icon right-[12%] top-[27%] text-orange-500/20" size={38} />
        <Activity className="floating-icon bottom-[18%] left-[15%] text-red-400/20" size={40} />
        <MapPin className="floating-icon bottom-[12%] right-[12%] text-red-500/20" size={35} />
      </div>

      {/* MAIN CONTENT */}

      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-68px)] max-w-7xl items-center gap-12 px-6 py-12 lg:grid-cols-2 lg:px-12">

        {/* LEFT SIDE */}

        <section className="hidden lg:block">

          <div className="mb-8">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[4px] text-red-500">
              Protecting Lives Through Intelligence
            </p>

            <h1 className="login-left-heading max-w-xl text-5xl font-extrabold leading-tight">
              Predict Risks.
              <br />
              <span className="text-red-500">Prepare Better.</span>
              <br />
              Save Lives.
            </h1>

            <p className="login-left-description mt-6 max-w-lg text-base leading-8 text-gray-400">
              Access disaster monitoring, satellite imagery, weather
              intelligence, risk analysis and emergency assistance
              through one integrated platform.
            </p>
          </div>

          {/* ANIMATED RADAR */}

          <div className="relative flex h-64 w-64 items-center justify-center">

            <div className="absolute h-64 w-64 rounded-full border border-red-500/20" />
            <div className="absolute h-48 w-48 rounded-full border border-red-500/25" />
            <div className="absolute h-32 w-32 rounded-full border border-red-500/30" />
            <div className="absolute h-16 w-16 rounded-full border border-red-500/40" />

            <div className="radar-sweep absolute inset-0 rounded-full" />

            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-red-600 shadow-[0_0_40px_rgba(220,38,38,0.6)]">
              <Activity size={30} />
            </div>

            <span className="absolute right-5 top-12 h-2 w-2 rounded-full bg-red-500 animate-ping" />
            <span className="absolute bottom-12 left-8 h-2 w-2 rounded-full bg-orange-400 animate-pulse" />
          </div>

          <div className="login-platform-label mt-8 flex items-center gap-3 text-sm text-gray-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
            Disaster intelligence platform
          </div>
        </section>

        {/* RIGHT SIDE - LOGIN FORM */}

        <section className="mx-auto w-full max-w-md">

          {/* MOBILE HEADING */}

          <div className="mb-7 text-center lg:hidden">
            <div className="mb-3 inline-flex rounded-2xl border border-red-500/20 bg-red-500/10 p-3 text-red-500">
              <ShieldAlert size={32} />
            </div>

            <h1 className="login-mobile-title text-2xl font-black tracking-wide">
              Welcome to <span className="text-red-500">Sankat-Mitra</span>
            </h1>

            <p className="login-mobile-description mt-2 text-sm text-gray-500">
              Intelligent Disaster Management
            </p>
          </div>

          <div className="login-card rounded-3xl border border-white/10 bg-[#111318]/90 p-7 shadow-2xl backdrop-blur-xl sm:p-9">

            {/* CARD HEADING */}

            <div className="mb-8">
              <div className="mb-5 inline-flex rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-red-500">
                <ShieldCheck size={27} />
              </div>

              <h2 className="text-3xl font-bold">
                Welcome Back
              </h2>

              <p className="login-card-description mt-2 text-sm leading-6 text-gray-400">
                Sign in to access your disaster monitoring dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* EMAIL */}

              <div>
                <label className="login-input-label mb-2 block text-sm font-medium text-gray-300">
                  Email Address
                </label>

                <div className="input-glow login-input-container flex items-center rounded-xl border border-gray-700 bg-[#090b10] px-4">
                  <Mail size={19} className="shrink-0 text-gray-500" />

                  <input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                    className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-gray-600"
                  />
                </div>
              </div>

              {/* PASSWORD */}

              <div>
                <label className="login-input-label mb-2 block text-sm font-medium text-gray-300">
                  Password
                </label>

                <div className="input-glow login-input-container flex items-center rounded-xl border border-gray-700 bg-[#090b10] px-4">
                  <Lock size={19} className="shrink-0 text-gray-500" />

                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-gray-600"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="login-password-toggle text-gray-500 transition hover:text-red-400"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* REMEMBER AND FORGOT */}

              <div className="flex items-center justify-between gap-3 text-sm">
                <label className="login-remember-label flex cursor-pointer items-center gap-2 text-gray-400">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-red-600"
                  />
                  Remember me
                </label>

                <Link
                  to="/forgot-password"
                  className="text-red-400 transition hover:text-red-300"
                >
                  Forgot password?
                </Link>
              </div>

              {/* ERROR */}

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
                >
                  {error}
                </div>
              )}

              {/* SIGN IN BUTTON */}

              <button
                type="submit"
                disabled={loading || guestLoading}
                className="group flex w-full items-center justify-center gap-3 rounded-xl bg-red-600 py-4 font-bold text-white shadow-lg shadow-red-600/20 transition duration-300 hover:-translate-y-1 hover:bg-red-500 hover:shadow-red-600/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="text-white">
                  {loading ? "Signing in..." : "Sign In"}
                </span>

                {!loading && (
                  <ArrowRight
                    size={19}
                    className="text-white transition group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            {/* REGISTRATION */}

            <div className="my-7 flex items-center gap-3">
              <div className="login-divider h-px flex-1 bg-gray-800" />
              <span className="login-divider-label text-xs text-gray-600">
                NEW TO SANKAT-MITRA?
              </span>
              <div className="login-divider h-px flex-1 bg-gray-800" />
            </div>

            <Link
              to="/register"
              className="login-register-button block w-full rounded-xl border border-gray-700 py-3.5 text-center text-sm font-semibold text-gray-300 transition hover:border-red-500 hover:bg-red-500/10 hover:text-white"
            >
              Create New Account
            </Link>

            {/* GUEST MODE */}

            <div className="my-6 flex items-center gap-3">
              <div className="login-divider h-px flex-1 bg-gray-800" />
              <span className="login-divider-label text-xs text-gray-600">
                OR
              </span>
              <div className="login-divider h-px flex-1 bg-gray-800" />
            </div>

            <button
              type="button"
              onClick={handleGuestMode}
              disabled={loading || guestLoading}
              className="login-guest-button group flex w-full items-center justify-center gap-3 rounded-xl border border-red-500/40 bg-red-500/5 py-4 font-semibold text-gray-200 transition duration-300 hover:border-red-500 hover:bg-red-500/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              <UserRound
                size={19}
                className="text-red-400 transition group-hover:scale-110"
              />

              {guestLoading ? "Entering Guest Mode..." : "Continue as Guest"}

              {!guestLoading && (
                <ArrowRight
                  size={18}
                  className="text-red-400 transition group-hover:translate-x-1"
                />
              )}
            </button>

            <p className="login-support-text mt-3 text-center text-xs leading-5 text-gray-500">
              Explore Sankat-Mitra without creating an account.
              Some features may require registration.
            </p>

            <p className="login-legal-text mt-7 text-center text-xs leading-6 text-gray-600">
              By signing in, you agree to use Sankat-Mitra responsibly.
              Emergency services should always be contacted directly when needed.
            </p>

          </div>

          {/* BACK HOME */}

          <div className="mt-6 text-center">
            <Link
              to="/dashboard"
              className="login-back-link inline-flex items-center gap-2 text-xs text-gray-500 transition hover:text-red-400"
            >
              <ArrowLeft size={14} />
              Back to Home
            </Link>
          </div>

          <p className="login-copyright mt-5 text-center text-xs text-gray-600">
            © 2026 Sankat-Mitra | Disaster Intelligence Platform
          </p>
        </section>
      </main>

      {/* ANIMATION STYLES */}

      <style>{`
        .login-grid {
          background-image:
            linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px);
          background-size: 45px 45px;
        }

        .floating-icon {
          position: absolute;
          animation: floatIcon 7s ease-in-out infinite;
        }

        .floating-icon:nth-child(even) {
          animation-delay: 2s;
        }

        @keyframes floatIcon {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-22px) rotate(8deg);
          }
        }

        .radar-sweep {
          background: conic-gradient(
            from 0deg,
            transparent 0deg,
            transparent 260deg,
            rgba(239, 68, 68, 0.22) 330deg,
            rgba(239, 68, 68, 0.02) 360deg
          );
          animation: radarSpin 5s linear infinite;
        }

        @keyframes radarSpin {
          to {
            transform: rotate(360deg);
          }
        }

        .login-card {
          animation: cardAppear 0.8s ease-out both;
        }

        @keyframes cardAppear {
          from {
            opacity: 0;
            transform: translateY(25px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .input-glow:focus-within {
          border-color: rgba(239, 68, 68, 0.8);
          box-shadow: 0 0 18px rgba(220, 38, 38, 0.12);
        }

        @media (prefers-reduced-motion: reduce) {
          .floating-icon,
          .radar-sweep,
          .login-card {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
