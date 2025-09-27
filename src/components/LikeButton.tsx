// src/components/LikeButton.tsx
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

type Entity = "post" | "project";

type Props = {
  entity: Entity;
  id: string; // postId or projectId
  className?: string;
};

export default function LikeButton({ entity, id, className }: Props) {
  const [count, setCount] = useState<number>(0);
  const [liked, setLiked] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);

  const table = entity === "post" ? "post_likes" : "project_likes";
  const idCol = entity === "post" ? "post_id" : "project_id";
  const unlikeRpc = entity === "post" ? "unlike_post" : "unlike_project";

  useEffect(() => {
    if (!id) return;
    (async () => {
      await Promise.all([refreshCount(), checkLiked()]);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, entity]);

  function getClientToken(): string {
    const key = "sv_client_token";
    let v = localStorage.getItem(key);
    if (!v) {
      v =
        (window.crypto as Crypto)?.randomUUID?.() ||
        `${Date.now()}-${Math.random()}`;
      localStorage.setItem(key, v);
    }
    return v;
  }

  async function refreshCount() {
    const { count, error } = await supabase
      .from(table)
      .select("*", { count: "exact", head: true })
      .eq(idCol, id);
    if (!error) setCount(count ?? 0);
  }

  async function checkLiked() {
    const token = getClientToken();
    const { data, error } = await supabase
      .from(table)
      .select("id")
      .eq(idCol, id)
      .eq("client_token", token)
      .maybeSingle();
    if (!error) setLiked(!!data);
  }

  async function like() {
    setBusy(true);
    const token = getClientToken();

    // optimistic
    setLiked(true);
    setCount((n) => n + 1);

    const { error } = await supabase
      .from(table)
      .insert(
        entity === "post"
          ? { post_id: id, client_token: token }
          : { project_id: id, client_token: token }
      );

    if (error && !/duplicate key/i.test(error.message)) {
      // rollback
      setLiked(false);
      setCount((n) => Math.max(0, n - 1));
    }
    setBusy(false);
  }

  async function unlike() {
    setBusy(true);
    const token = getClientToken();

    // optimistic
    setLiked(false);
    setCount((n) => Math.max(0, n - 1));

    // prefer RPC
    const { error } = await supabase.rpc(
      unlikeRpc,
      entity === "post"
        ? { p_post_id: id, p_client_token: token }
        : { p_project_id: id, p_client_token: token }
    );

    if (error) {
      // fallback (only if you later add delete policy)
      await supabase
        .from(table)
        .delete()
        .eq(idCol, id)
        .eq("client_token", token);
    }
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={liked ? unlike : like}
      disabled={busy}
      className={
        className ??
        "inline-flex items-center gap-2 px-3 py-1.5 rounded border bg-white hover:bg-gray-50"
      }
      aria-pressed={liked}
      aria-label={liked ? "Unlike" : "Like"}
    >
      <span
        className={
          liked
            ? "inline-block w-3 h-3 rounded-full bg-red-600"
            : "inline-block w-3 h-3 rounded-full border border-gray-400"
        }
      />
      <span className="text-sm">{liked ? "Liked" : "Like"}</span>
      <span className="text-sm text-gray-600">• {count}</span>
    </button>
  );
}
