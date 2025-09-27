import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import type { Database } from "../lib/database.types";

type PostComment = Database["public"]["Tables"]["post_comments"]["Row"];

export default function Comments({ postId }: { postId: string }) {
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  // inline messages (no alerts)
  const [formError, setFormError] = useState<string | null>(null);
  const [formInfo, setFormInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!postId) return;
    (async () => {
      setLoading(true);
      setErr(null);
      const { data, error } = await supabase
        .from("post_comments")
        .select(
          "id, author_name, body, created_at, post_id, status, updated_at"
        )
        .eq("post_id", postId)
        .eq("status", "approved")
        .order("created_at", { ascending: true });

      if (error) {
        setErr(error.message);
        setComments([]);
      } else {
        setComments(data ?? []);
      }
      setLoading(false);
    })();
  }, [postId]);

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormInfo(null);

    const n = name.trim();
    const b = body.trim();

    if (!n || !b) {
      setFormError("Please enter your name and comment.");
      return;
    }

    try {
      setSending(true);
      const { error } = await supabase.from("post_comments").insert({
        post_id: postId,
        author_name: n,
        body: b,
        status: "pending", // required by RLS
      });
      if (error) {
        setFormError(error.message);
        return;
      }
      // success
      setBody("");
      setFormInfo(
        "Thanks! Your comment was submitted and is pending approval."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold mb-3">Comments</h2>

      <form onSubmit={submitComment} className="grid gap-3 mb-6">
        {/* status messages */}
        <div aria-live="polite" className="min-h-[1.25rem]">
          {formInfo && (
            <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded px-3 py-2">
              {formInfo}
            </p>
          )}
          {formError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
              {formError}
            </p>
          )}
        </div>

        <label className="grid gap-1">
          <span className="text-sm font-medium">Name *</span>
          <input
            className="border rounded px-3 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>

        {/* Basic honeypot */}
        <label className="hidden">
          <span>Leave this empty</span>
          <input tabIndex={-1} autoComplete="off" />
        </label>

        <label className="grid gap-1">
          <span className="text-sm font-medium">Comment *</span>
          <textarea
            className="border rounded px-3 py-2"
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
          />
        </label>

        <button
          type="submit"
          disabled={sending}
          className="px-4 py-2 rounded border bg-black text-white disabled:opacity-60"
        >
          {sending ? "Submitting…" : "Submit Comment"}
        </button>
      </form>

      {loading ? (
        <p className="text-gray-600">Loading comments…</p>
      ) : err ? (
        <p className="text-red-600">Error: {err}</p>
      ) : comments.length === 0 ? (
        <p className="text-gray-600">No comments yet.</p>
      ) : (
        <ul className="grid gap-4">
          {comments.map((c) => (
            <CommentItem key={c.id} node={c} />
          ))}
        </ul>
      )}
    </section>
  );
}

function CommentItem({ node }: { node: PostComment }) {
  return (
    <li className="rounded-xl border bg-white/70 backdrop-blur p-3">
      <div className="text-sm text-gray-600 mb-1">
        <span className="font-medium">{node.author_name}</span> •{" "}
        {new Date(node.created_at).toLocaleDateString()}
      </div>
      <p className="text-gray-800 whitespace-pre-wrap">{node.body}</p>
    </li>
  );
}
