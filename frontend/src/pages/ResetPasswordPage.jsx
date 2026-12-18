
import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { resetPassword } from "../services/auth";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [token, setToken] = useState("");

  useEffect(() => {
    const hash = location.hash.startsWith("#")
      ? location.hash.slice(1)
      : location.hash;

    const hashParams = new URLSearchParams(hash);
    const resetToken = hashParams.get("token");

    if (resetToken) {
      setToken(resetToken);
    }

    // Remove the token from the visible URL and browser history.
    if (location.hash) {
      navigate(
        {
          pathname: location.pathname,
          search: location.search,
        },
        { replace: true }
      );
    }
  }, [
    location.hash,
    location.pathname,
    location.search,
    navigate,
  ]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!token) {
      setError("The password reset link is invalid or missing.");
      return;
    }

    if (password.length < 8 || password.length > 128) {
      setError("Password must contain between 8 and 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await resetPassword(token, password);
      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err.message || "Unable to reset your password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#080808] px-5 py-12 text-white">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111111] p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-wide">
            <span className="text-white">SANKAT-</span>
            <span className="text-red-500">MITRA</span>
          </h1>

          <h2 className="mt-6 text-2xl font-semibold">
            Reset Password
          </h2>

          <p className="mt-3 text-sm text-gray-400">
            Choose a new password for your account.
          </p>
        </div>

        {!success ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            {!token && (
              <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                The reset token is missing. Please request a new reset link.
              </p>
            )}

            <div>
              <label
                htmlFor="new-password"
                className="mb-2 block text-sm font-medium text-gray-300"
              >
                New Password
              </label>

              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter new password"
                className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 text-white outline-none transition focus:border-red-500"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-2 block text-sm font-medium text-gray-300"
              >
                Confirm Password
              </label>

              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 text-white outline-none transition focus:border-red-500"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-400">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(event) => setShowPassword(event.target.checked)}
                className="accent-red-600"
              />
              Show password
            </label>

            {error && (
              <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !token}
              className="w-full rounded-lg bg-red-600 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        ) : (
          <div className="text-center">
            <div className="mb-4 text-4xl text-green-500">✓</div>

            <h3 className="text-xl font-semibold text-green-400">
              Password Reset Successful
            </h3>

            <p className="mt-3 text-sm leading-6 text-gray-400">
              Your password has been updated successfully.
              You can now sign in with your new password.
            </p>

            <button
              type="button"
              onClick={() => navigate("/login", { replace: true })}
              className="mt-7 w-full rounded-lg bg-red-600 py-3 font-semibold text-white transition hover:bg-red-700"
            >
              Go to Login
            </button>
          </div>
        )}

        {!success && (
          <div className="mt-7 text-center">
            <Link
              to="/login"
              className="text-sm text-gray-400 transition hover:text-red-400"
            >
              ← Back to Login
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
