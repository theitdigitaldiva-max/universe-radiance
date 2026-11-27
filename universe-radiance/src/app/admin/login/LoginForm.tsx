"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signInError) {
      setError("Invalid email or password.");
      setLoading(false);
    } else {
      router.push("/admin");
      router.refresh();
    }
  };

  const requestRecovery = async () => {
    const recoveryEmail = email.trim().toLowerCase();
    if (!recoveryEmail) {
      setRecoveryError("Enter your email address first.");
      setRecoveryMessage("");
      return;
    }

    setRecoveryLoading(true);
    setRecoveryError("");
    setRecoveryMessage("");
    const supabase = createClient();
    const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(recoveryEmail, {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    });
    setRecoveryLoading(false);

    if (recoveryError) {
      setRecoveryError("Could not send the recovery email. Please try again.");
      return;
    }
    setRecoveryMessage("If that email has an admin account, a recovery link is on its way.");
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label className="label-field" htmlFor="admin-email">Email</label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input-field"
        />
      </div>
      <div>
        <label className="label-field" htmlFor="admin-password">Password</label>
        <div className="relative">
          <input
            id="admin-password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field pr-16"
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-plum hover:text-charcoal"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Signing in..." : "Sign In"}
      </button>
      <div className="text-center">
        <button
          type="button"
          onClick={requestRecovery}
          disabled={recoveryLoading}
          className="text-sm font-medium text-plum underline underline-offset-4 disabled:opacity-60"
        >
          {recoveryLoading ? "Sending..." : "Forgot password?"}
        </button>
      </div>
      {recoveryError && <p className="text-center text-sm text-red-600">{recoveryError}</p>}
      {recoveryMessage && <p className="text-center text-sm text-green-700">{recoveryMessage}</p>}
    </form>
  );
}
