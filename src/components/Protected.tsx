import { useEffect, useState } from "react";
import supabase from "../lib/supabaseClient";

export default function Protected({ children }: { children: React.ReactNode }) {
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setAuthorized(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setAuthorized(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (authorized === null) return <div className="p-6">Checking auth…</div>;
  if (!authorized) return <AuthGate />;

  return <>{children}</>;
}

function AuthGate() {
  const signIn = async () => {
    const email = prompt("Email for magic link?");
    if (!email) return;
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) alert(error.message);
    else alert("Magic link sent! Check your email.");
  };
  return (
    <div className="min-h-screen grid place-items-center p-6">
      <div className="max-w-sm w-full rounded-xl border bg-white/70 backdrop-blur p-6">
        <h2 className="text-xl font-semibold mb-3">Admin Sign In</h2>
        <p className="text-sm text-gray-600 mb-4">
          Enter your email to receive a magic sign-in link.
        </p>
        <button
          onClick={signIn}
          className="px-4 py-2 rounded bg-black text-white w-full"
        >
          Email me a magic link
        </button>
      </div>
    </div>
  );
}
