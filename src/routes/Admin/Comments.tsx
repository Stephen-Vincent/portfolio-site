import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import type { Database } from "../../lib/database.types";

type Row = Database["public"]["Tables"]["post_comments"]["Row"] & {
  posts?: { title: string; slug: string } | null;
};

export default function AdminComments() {
  const [rows, setRows] = useState<Row[]>([]);
  const [approved, setApproved] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    setErr(null);
    const [pendingRes, approvedRes] = await Promise.all([
      supabase
        .from("post_comments")
        .select(
          "id, post_id, author_name, body, status, created_at, posts(title,slug)"
        )
        .neq("status", "approved")
        .order("created_at", { ascending: true }),
      supabase
        .from("post_comments")
        .select(
          "id, post_id, author_name, body, status, created_at, posts(title,slug)"
        )
        .eq("status", "approved")
        .order("created_at", { ascending: true }),
    ]);

    if (pendingRes.error) {
      setErr(pendingRes.error.message);
      setRows([]);
    } else {
      setRows((pendingRes.data as Row[]) ?? []);
    }

    if (approvedRes.error) {
      // keep showing pending if approved query failed
      console.warn(
        "Failed to load approved comments:",
        approvedRes.error.message
      );
      setApproved([]);
    } else {
      setApproved((approvedRes.data as Row[]) ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function setStatus(
    id: string,
    status: "approved" | "rejected" | "pending"
  ) {
    const { error } = await supabase
      .from("post_comments")
      .update({ status })
      .eq("id", id);
    if (error) return alert(error.message);
    await loadAll();
  }

  async function remove(id: string) {
    if (!confirm("Delete this comment?")) return;
    const { error } = await supabase
      .from("post_comments")
      .delete()
      .eq("id", id);
    if (error) return alert(error.message);
    await loadAll();
  }

  if (loading) return <Wrap>Loading…</Wrap>;
  if (err) return <Wrap>Error: {err}</Wrap>;

  return (
    <Wrap>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Comment Moderation</h1>
        <Link to="/admin" className="px-3 py-1.5 rounded border">
          ← Back
        </Link>
      </div>

      <h2 className="text-lg font-semibold mb-2">Pending / Rejected</h2>
      {rows.length === 0 ? (
        <p className="text-gray-600 mb-6">No pending/rejected comments.</p>
      ) : (
        <ul className="grid gap-3 mb-8">
          {rows.map((c) => (
            <li key={c.id} className="rounded-xl border bg-white/70 p-3">
              <div className="text-sm text-gray-600 mb-1">
                <span className="font-medium">{c.author_name}</span> •{" "}
                {new Date(c.created_at).toLocaleString()} • {c.status}
                {c.posts?.title && (
                  <>
                    {" "}
                    - On:{" "}
                    <a
                      className="underline"
                      href={`/blog/${c.posts.slug}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {c.posts.title}
                    </a>
                  </>
                )}
              </div>
              <p className="text-gray-800 whitespace-pre-wrap">{c.body}</p>
              <div className="mt-2 flex gap-2">
                <button
                  className="px-3 py-1 rounded border"
                  onClick={() => setStatus(c.id, "approved")}
                >
                  Approve
                </button>
                <button
                  className="px-3 py-1 rounded border"
                  onClick={() => setStatus(c.id, "rejected")}
                >
                  Reject
                </button>
                <button
                  className="px-3 py-1 rounded border"
                  onClick={() => remove(c.id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="text-lg font-semibold mb-2">Approved</h2>
      {approved.length === 0 ? (
        <p className="text-gray-600">No approved comments yet.</p>
      ) : (
        <ul className="grid gap-3">
          {approved.map((c) => (
            <li key={c.id} className="rounded-xl border bg-white/70 p-3">
              <div className="text-sm text-gray-600 mb-1">
                <span className="font-medium">{c.author_name}</span> •{" "}
                {new Date(c.created_at).toLocaleString()} • {c.status}
                {c.posts?.title && (
                  <>
                    {" "}
                    - On:{" "}
                    <a
                      className="underline"
                      href={`/blog/${c.posts.slug}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {c.posts.title}
                    </a>
                  </>
                )}
              </div>
              <p className="text-gray-800 whitespace-pre-wrap">{c.body}</p>
              <div className="mt-2 flex gap-2">
                <button
                  className="px-3 py-1 rounded border"
                  onClick={() => setStatus(c.id, "pending")}
                >
                  Move to pending
                </button>
                <button
                  className="px-3 py-1 rounded border"
                  onClick={() => remove(c.id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Wrap>
  );
}

function Wrap({ children }: { children: React.ReactNode }) {
  return <div className="max-w-5xl mx-auto p-6">{children}</div>;
}
