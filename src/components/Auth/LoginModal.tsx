import { useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "../../lib/supabaseClient";

export default function LoginModal({
  onSuccess,
  onCancel, // optional: e.g., navigate away
}: {
  onSuccess: () => void;
  onCancel?: () => void;
}) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: pw,
    });
    setLoading(false);
    if (error) return setErr(error.message);
    onSuccess();
  };

  return createPortal(
    <div className="fixed inset-0 z-[1000] bg-black/50 flex items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-xl border bg-white shadow-2xl p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="loginTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="loginTitle" className="text-xl font-semibold mb-4">
          Admin Login
        </h2>

        <label className="block mb-3">
          <span className="text-sm">Email</span>
          <input
            type="email"
            className="mt-1 w-full border rounded px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </label>

        <label className="block mb-4">
          <span className="text-sm">Password</span>
          <input
            type="password"
            className="mt-1 w-full border rounded px-3 py-2"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            required
          />
        </label>

        {err && <p className="text-sm text-red-600 mb-3">{err}</p>}

        <div className="flex items-center justify-between gap-2">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-2 rounded border"
            >
              Cancel
            </button>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded bg-black text-white disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </div>

        {/* Optional: password reset */}
        <button
          type="button"
          onClick={async () => {
            if (!email) return alert("Enter your email above first.");
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
              redirectTo: window.location.origin + "/admin",
            });
            if (error) alert(error.message);
            else alert("Password reset email sent.");
          }}
          className="mt-3 text-xs underline underline-offset-2"
        >
          Forgot password?
        </button>
      </form>
    </div>,
    document.body
  );
}
