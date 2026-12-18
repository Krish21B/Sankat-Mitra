
import React, { useState } from "react";
import {
  ShieldAlert,
  User,
  Mail,
  Phone,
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
  CheckCircle2,
} from "lucide-react";

import { Link } from "react-router-dom";
import TopNavigation from "../components/TopNavigation";
import { useTheme } from "../context/ThemeContext";

// ==========================================
// REGISTER THEME STYLES
// ==========================================

function RegisterThemeStyles() {
  return (
    <style>{`

      /* =====================================
         LIGHT THEME
      ===================================== */

      .register-command-page[data-theme="light"] {
        background: #f1f5f9 !important;
        color: #172033 !important;
      }

      /* GRID BACKGROUND */

      .register-command-page[data-theme="light"] .register-grid {
        background-image:
          linear-gradient(rgba(15, 23, 42, 0.045) 1px, transparent 1px),
          linear-gradient(90deg, rgba(15, 23, 42, 0.045) 1px, transparent 1px);
      }

      /* LEFT SIDE */

      .register-command-page[data-theme="light"] .register-left-heading {
        color: #172033 !important;
      }

      .register-command-page[data-theme="light"] .register-left-description {
        color: #64748b !important;
      }

      .register-command-page[data-theme="light"] .register-feature {
        color: #475569 !important;
      }

      /* MOBILE HEADING */

      .register-command-page[data-theme="light"] .register-mobile-title {
        color: #172033 !important;
      }

      .register-command-page[data-theme="light"] .register-mobile-description {
        color: #64748b !important;
      }

      /* REGISTER CARD */

      .register-command-page[data-theme="light"] .register-card {
        background: rgba(255, 255, 255, 0.96) !important;
        border-color: #dbe3ee !important;
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.10) !important;
      }

      .register-command-page[data-theme="light"] .register-card h2 {
        color: #172033 !important;
      }

      .register-command-page[data-theme="light"] .register-card-description {
        color: #64748b !important;
      }

      /* INPUT LABELS */

      .register-command-page[data-theme="light"] .register-input-label {
        color: #334155 !important;
      }

      /* INPUT CONTAINERS */

      .register-command-page[data-theme="light"] .register-input {
        background: #f8fafc !important;
        border-color: #cbd5e1 !important;
      }

      .register-command-page[data-theme="light"] .register-input svg {
        color: #64748b !important;
      }

      .register-command-page[data-theme="light"] .register-input input {
        color: #172033 !important;
      }

      .register-command-page[data-theme="light"] .register-input input::placeholder {
        color: #94a3b8 !important;
      }

      .register-command-page[data-theme="light"] .register-input span {
        color: #64748b !important;
        border-color: #cbd5e1 !important;
      }

      /* PASSWORD VISIBILITY */

      .register-command-page[data-theme="light"] .register-password-toggle {
        color: #64748b !important;
      }

      .register-command-page[data-theme="light"] .register-password-toggle:hover {
        color: #dc2626 !important;
      }

      /* PASSWORD HINT */

      .register-command-page[data-theme="light"] .register-password-hint {
        color: #94a3b8 !important;
      }

      /* TERMS */

      .register-command-page[data-theme="light"] .register-terms {
        color: #64748b !important;
      }

      /* DIVIDERS */

      .register-command-page[data-theme="light"] .register-divider {
        background: #e2e8f0 !important;
      }

      .register-command-page[data-theme="light"] .register-divider-label {
        color: #94a3b8 !important;
      }

      /* LOGIN LINK */

      .register-command-page[data-theme="light"] .register-login-button {
        border-color: #cbd5e1 !important;
        color: #334155 !important;
      }

      .register-command-page[data-theme="light"] .register-login-button:hover {
        border-color: #ef4444 !important;
        background: rgba(239, 68, 68, 0.06) !important;
        color: #dc2626 !important;
      }

      /* SUPPORTING TEXT */

      .register-command-page[data-theme="light"] .register-legal-text {
        color: #64748b !important;
      }

      .register-command-page[data-theme="light"] .register-back-link {
        color: #64748b !important;
      }

      .register-command-page[data-theme="light"] .register-back-link:hover {
        color: #dc2626 !important;
      }

      .register-command-page[data-theme="light"] .register-copyright {
        color: #94a3b8 !important;
      }

      /* SUCCESS MESSAGE */

      .register-command-page[data-theme="light"] .register-success {
        background: #f0fdf4 !important;
        border-color: #86efac !important;
        color: #166534 !important;
      }

      /* ERROR MESSAGE */

      .register-command-page[data-theme="light"] .register-error {
        background: #fef2f2 !important;
        border-color: #fca5a5 !important;
        color: #b91c1c !important;
      }

      /* THEME TRANSITIONS */

      .register-command-page,
      .register-command-page .register-card,
      .register-command-page .register-input,
      .register-command-page .register-login-button {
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
// REGISTER PAGE
// ==========================================

export default function RegisterPage({ onRegister }) {

  // SHARED THEME CONTEXT

  const { theme } = useTheme();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const { fullName, email, phone, password, confirmPassword } = formData;

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all required fields.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (phone && !/^[0-9]{10}$/.test(phone)) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (!agreeTerms) {
      setError("Please read and accept the Privacy Policy before registering.");
      return;
    }

    if (!onRegister) {
      setError("Registration API is not connected yet.");
      return;
    }

    try {
      setLoading(true);

      await onRegister({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });

      setSuccess("Your registration was successful!");

      setFormData({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
      });

      setAgreeTerms(false);
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="register-command-page relative min-h-screen overflow-hidden bg-[#08090d] text-white"
      data-theme={theme}
    >

      {/* THEME STYLES */}

      <RegisterThemeStyles />

      {/* SHARED NAVIGATION */}

      <TopNavigation />

      {/* ANIMATED BACKGROUND */}

      <div className="pointer-events-none absolute inset-0 register-grid opacity-20" />

      <div className="pointer-events-none absolute -left-40 top-32 h-96 w-96 rounded-full bg-red-600/10 blur-[120px] animate-pulse" />

      <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-orange-600/10 blur-[120px] animate-pulse" />

      {/* FLOATING DISASTER ICONS */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <CloudRain className="register-floating left-[8%] top-[22%] text-red-500/20" size={36} />
        <Waves className="register-floating left-[42%] top-[12%] text-red-400/20" size={42} />
        <Flame className="register-floating right-[12%] top-[25%] text-orange-500/20" size={38} />
        <Activity className="register-floating bottom-[18%] left-[15%] text-red-400/20" size={40} />
        <MapPin className="register-floating bottom-[12%] right-[12%] text-red-500/20" size={35} />
      </div>

      {/* MAIN CONTENT */}

      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-68px)] max-w-7xl items-center gap-12 px-6 py-12 lg:grid-cols-2 lg:px-12">

        {/* LEFT SIDE */}

        <section className="hidden lg:block">

          <p className="mb-4 text-sm font-semibold uppercase tracking-[4px] text-red-500">
            Join the Disaster Intelligence Network
          </p>

          <h1 className="register-left-heading max-w-xl text-5xl font-extrabold leading-tight">
            Be Prepared.
            <br />
            <span className="text-red-500">Stay Informed.</span>
            <br />
            Stay Protected.
          </h1>

          <p className="register-left-description mt-6 max-w-lg text-base leading-8 text-gray-400">
            Create your Sankat-Mitra account to access disaster monitoring,
            weather intelligence, satellite imagery, risk analysis and
            emergency assistance from one platform.
          </p>

          {/* RADAR ANIMATION */}

          <div className="relative mt-12 flex h-64 w-64 items-center justify-center">

            <div className="absolute h-64 w-64 rounded-full border border-red-500/20" />
            <div className="absolute h-48 w-48 rounded-full border border-red-500/25" />
            <div className="absolute h-32 w-32 rounded-full border border-red-500/30" />
            <div className="absolute h-16 w-16 rounded-full border border-red-500/40" />

            <div className="register-radar absolute inset-0 rounded-full" />

            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-red-600 shadow-[0_0_40px_rgba(220,38,38,0.6)]">
              <ShieldAlert size={30} />
            </div>

            <span className="absolute right-5 top-12 h-2 w-2 rounded-full bg-red-500 animate-ping" />
            <span className="absolute bottom-12 left-8 h-2 w-2 rounded-full bg-orange-400 animate-pulse" />
          </div>

          {/* FEATURES */}

          <div className="mt-8 space-y-4">
            {[
              "Disaster monitoring and risk analysis",
              "Weather and satellite intelligence",
              "Emergency assistance and safety information",
            ].map((feature) => (
              <div
                key={feature}
                className="register-feature flex items-center gap-3 text-sm text-gray-400"
              >
                <CheckCircle2 size={17} className="text-red-500" />
                {feature}
              </div>
            ))}
          </div>
        </section>

        {/* RIGHT SIDE - REGISTRATION FORM */}

        <section className="mx-auto w-full max-w-md">

          {/* MOBILE HEADING */}

          <div className="mb-7 text-center lg:hidden">
            <div className="mb-3 inline-flex rounded-2xl border border-red-500/20 bg-red-500/10 p-3 text-red-500">
              <ShieldAlert size={32} />
            </div>

            <h1 className="register-mobile-title text-2xl font-black tracking-wide">
              Join <span className="text-red-500">Sankat-Mitra</span>
            </h1>

            <p className="register-mobile-description mt-2 text-sm text-gray-500">
              Intelligent Disaster Management
            </p>
          </div>

          <div className="register-card rounded-3xl border border-white/10 bg-[#111318]/90 p-7 shadow-2xl backdrop-blur-xl sm:p-9">

            {/* FORM HEADING */}

            <div className="mb-7">
              <div className="mb-5 inline-flex rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-red-500">
                <ShieldCheck size={27} />
              </div>

              <h2 className="text-3xl font-bold">
                Create Account
              </h2>

              <p className="register-card-description mt-2 text-sm leading-6 text-gray-400">
                Register to get started with Sankat-Mitra.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* FULL NAME */}

              <div>
                <label className="register-input-label mb-2 block text-sm font-medium text-gray-300">
                  Full Name <span className="text-red-500">*</span>
                </label>

                <div className="register-input flex items-center rounded-xl border border-gray-700 bg-[#090b10] px-4">
                  <User size={18} className="shrink-0 text-gray-500" />

                  <input
                    type="text"
                    name="fullName"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={handleChange}
                    autoComplete="name"
                    required
                    className="w-full bg-transparent px-3 py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
                  />
                </div>
              </div>

              {/* EMAIL */}

              <div>
                <label className="register-input-label mb-2 block text-sm font-medium text-gray-300">
                  Email Address <span className="text-red-500">*</span>
                </label>

                <div className="register-input flex items-center rounded-xl border border-gray-700 bg-[#090b10] px-4">
                  <Mail size={18} className="shrink-0 text-gray-500" />

                  <input
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                    className="w-full bg-transparent px-3 py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
                  />
                </div>
              </div>

              {/* PHONE */}

              <div>
                <label className="register-input-label mb-2 block text-sm font-medium text-gray-300">
                  Phone Number <span className="text-gray-600">(Optional)</span>
                </label>

                <div className="register-input flex items-center rounded-xl border border-gray-700 bg-[#090b10] px-4">
                  <Phone size={18} className="shrink-0 text-gray-500" />

                  <span className="border-r border-gray-700 pr-3 text-sm text-gray-400">
                    +91
                  </span>

                  <input
                    type="tel"
                    name="phone"
                    placeholder="10-digit mobile number"
                    value={formData.phone}
                    onChange={handleChange}
                    autoComplete="tel-national"
                    maxLength={10}
                    className="w-full bg-transparent px-3 py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
                  />
                </div>
              </div>

              {/* PASSWORD */}

              <div>
                <label className="register-input-label mb-2 block text-sm font-medium text-gray-300">
                  Password <span className="text-red-500">*</span>
                </label>

                <div className="register-input flex items-center rounded-xl border border-gray-700 bg-[#090b10] px-4">
                  <Lock size={18} className="shrink-0 text-gray-500" />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Create a password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="w-full bg-transparent px-3 py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="register-password-toggle text-gray-500 transition hover:text-red-400"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <p className="register-password-hint mt-1.5 text-xs text-gray-600">
                  Use at least 8 characters.
                </p>
              </div>

              {/* CONFIRM PASSWORD */}

              <div>
                <label className="register-input-label mb-2 block text-sm font-medium text-gray-300">
                  Confirm Password <span className="text-red-500">*</span>
                </label>

                <div className="register-input flex items-center rounded-xl border border-gray-700 bg-[#090b10] px-4">
                  <Lock size={18} className="shrink-0 text-gray-500" />

                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                    className="w-full bg-transparent px-3 py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="register-password-toggle text-gray-500 transition hover:text-red-400"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* PRIVACY POLICY CONSENT */}

              <label className="register-terms flex cursor-pointer items-start gap-3 py-2 text-xs leading-6 text-gray-400">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => {
                    setAgreeTerms(e.target.checked);
                    setError("");
                  }}
                  required
                  className="mt-1 accent-red-600"
                />

                <span>
                  I have read and agree to the{" "}
                  <Link
                    to="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-red-500 underline underline-offset-4 transition hover:text-red-400"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Privacy Policy
                  </Link>
                  {" "}and understand the purpose and limitations of the Sankat-Mitra
                  platform.
                </span>
              </label>

              {/* ERROR */}

              {error && (
                <div
                  role="alert"
                  className="register-error animate-error rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
                >
                  {error}
                </div>
              )}

              {/* SUCCESS */}

              {success && (
                <div
                  role="status"
                  className="register-success rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400"
                >
                  {success}
                </div>
              )}

              {/* REGISTER BUTTON */}

              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-3 rounded-xl bg-red-600 py-4 font-bold text-white shadow-lg shadow-red-600/20 transition duration-300 hover:-translate-y-1 hover:bg-red-500 hover:shadow-red-600/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="text-white">
                  {loading ? "Creating Account..." : "Create Account"}
                </span>

                {!loading && (
                  <ArrowRight
                    size={19}
                    className="text-white transition group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            {/* LOGIN LINK */}

            <div className="my-7 flex items-center gap-3">
              <div className="register-divider h-px flex-1 bg-gray-800" />
              <span className="register-divider-label text-xs text-gray-600">
                ALREADY REGISTERED?
              </span>
              <div className="register-divider h-px flex-1 bg-gray-800" />
            </div>

            <Link
              to="/login"
              className="register-login-button block w-full rounded-xl border border-gray-700 py-3.5 text-center text-sm font-semibold text-gray-300 transition hover:border-red-500 hover:bg-red-500/10 hover:text-white"
            >
              Sign In to Your Account
            </Link>

            <p className="register-legal-text mt-7 text-center text-xs leading-6 text-gray-600">
              Your information should be kept secure and used responsibly.
              Emergency services should always be contacted directly when needed.
            </p>
          </div>

          {/* BACK HOME */}

          <div className="mt-6 text-center">
            <Link
              to="/dashboard"
              className="register-back-link inline-flex items-center gap-2 text-xs text-gray-500 transition hover:text-red-400"
            >
              <ArrowLeft size={14} />
              Back to Home
            </Link>
          </div>

          <p className="register-copyright mt-5 text-center text-xs text-gray-600">
            © 2026 Sankat-Mitra | Disaster Intelligence Platform
          </p>
        </section>
      </main>

      {/* ANIMATION STYLES */}

      <style>{`
        .register-grid {
          background-image:
            linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px);
          background-size: 45px 45px;
        }

        .register-floating {
          position: absolute;
          animation: registerFloat 7s ease-in-out infinite;
        }

        .register-floating:nth-child(even) {
          animation-delay: 2s;
        }

        @keyframes registerFloat {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-22px) rotate(8deg);
          }
        }

        .register-radar {
          background: conic-gradient(
            from 0deg,
            transparent 0deg,
            transparent 260deg,
            rgba(239, 68, 68, 0.22) 330deg,
            rgba(239, 68, 68, 0.02) 360deg
          );
          animation: registerRadar 5s linear infinite;
        }

        @keyframes registerRadar {
          to {
            transform: rotate(360deg);
          }
        }

        .register-card {
          animation: registerAppear 0.8s ease-out both;
        }

        @keyframes registerAppear {
          from {
            opacity: 0;
            transform: translateY(25px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .register-input:focus-within {
          border-color: rgba(239, 68, 68, 0.8);
          box-shadow: 0 0 18px rgba(220, 38, 38, 0.12);
        }

        .animate-error {
          animation: errorAppear 0.25s ease-out;
        }

        @keyframes errorAppear {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .register-floating,
          .register-radar,
          .register-card,
          .animate-error {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
