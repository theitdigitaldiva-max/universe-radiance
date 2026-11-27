"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type RecoveryStatus = "checking" | "ready" | "missing" | "done";

export function ResetPasswordForm() {
  const [status, setStatus] = useState<RecoveryStatus>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (session) {
        setStatus("ready");
      } else if (event === "INITIAL_SESSION") {
        setStatus("missing");
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const updatePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Use at least 8 characters for your new password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError("Could not update your password. Request a new recovery link and try again.");
      setLoading(false);
      return;
    }
    await supabase.auth.signOut();
    setLoading(false);
    setStatus("done");
  };

  if (status === "checking") {
    return <p className="mt-6 text-center text-sm text-charcoal/60">Checking your recovery link...</p>;
  }

  if (status === "missing") {
    return (
      <div className="mt-6 space-y-4 text-center">
        <p className="text-sm text-red-600">This recovery link is invalid or has expired.</p>
        <Link href="/admin/login" className="btn-primary inline-flex w-full justify-center">
          Return to Admin Login
        </Link>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div className="mt-6 space-y-4 text-center">
        <p className="text-sm text-green-700">Your password has been updated.</p>
        <Link href="/admin/login" className="btn-primary inline-flex w-full justify-center">
          Continue to Admin Login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={updatePassword} className="mt-6 space-y-4">
      <div>
        <label className="label-field" htmlFor="new-password">New password</label>
        <div className="relative">
          <input
            id="new-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input-field pr-16"
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-plum hover:text-charcoal"
            aria-label={showPassword ? "Hide new password" : "Show new password"}
            aria-pressed={showPassword}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <p className="mt-1 text-xs text-charcoal/50">Use at least 8 characters.</p>
      </div>
      <div>
        <label className="label-field" htmlFor="confirm-password">Confirm new password</label>
        <div className="relative">
          <input
            id="confirm-password"
            type={showConfirmPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="input-field pr-16"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((current) => !current)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-plum hover:text-charcoal"
            aria-label={showConfirmPassword ? "Hide confirmed password" : "Show confirmed password"}
            aria-pressed={showConfirmPassword}
          >
            {showConfirmPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Updating..." : "Update Password"}
      </button>
    </form>
  );
}
