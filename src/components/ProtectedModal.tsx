import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import LoginModal from "./Auth/LoginModal";
import { supabase } from "../lib/supabaseClient";

export default function ProtectedModal({
  children,
}: {
  children: React.ReactNode;
}) {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const nav = useNavigate();

  useEffect(() => {
    let sub: ReturnType<typeof supabase.auth.onAuthStateChange> | null = null;

    supabase.auth
      .getSession()
      .then(({ data }) => setAuthorized(!!data.session));
    sub = supabase.auth.onAuthStateChange((_e, session) => {
      setAuthorized(!!session);
    });

    return () => {
      sub?.data.subscription.unsubscribe();
    };
  }, []);

  if (authorized === null) {
    // Small overlay to avoid flashing admin content
    return (
      <div className="min-h-[40vh] grid place-items-center p-6">
        Checking auth…
      </div>
    );
  }

  if (!authorized) {
    return (
      <>
        {/* Render the page backdrop (optional), but block it with the modal */}
        <div className="opacity-40 pointer-events-none">
          {/* You can put a friendly message or leave empty */}
        </div>
        <LoginModal
          onSuccess={() => setAuthorized(true)}
          onCancel={() => nav("/")} // if you want a way out
        />
      </>
    );
  }

  return <>{children}</>;
}
