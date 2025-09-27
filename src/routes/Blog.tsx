import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import type { Database } from "../lib/database.types";

type Post = Database["public"]["Tables"]["posts"]["Row"];

export default function Blog() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [selectedTag, setSelectedTag] = useState<string>("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr(null);
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });

      if (error) {
        setErr(error.message);
        setPosts([]);
      } else {
        setPosts(data ?? []);
      }
      setLoading(false);
    })();
  }, []);

  const tags: string[] = useMemo(() => {
    const t = new Set<string>();
    posts.forEach((p) => (p.tags || []).forEach((tag) => t.add(tag)));
    return ["All", ...Array.from(t).sort((a, b) => a.localeCompare(b))];
  }, [posts]);

  const filtered = useMemo(() => {
    let list = posts;
    if (selectedTag !== "All") {
      list = list.filter((p) => (p.tags || []).includes(selectedTag));
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.excerpt ?? "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [posts, selectedTag, query]);

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Blog</h1>

      {/* Controls */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={`px-3 py-1.5 rounded-full border text-sm transition ${
                selectedTag === tag
                  ? "bg-black text-white border-black"
                  : "bg-white text-gray-800"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search posts…"
          className="w-full sm:w-64 border rounded px-3 py-2"
        />
      </div>

      {loading && <p>Loading…</p>}
      {err && <p className="text-red-600">Error: {err}</p>}

      {!loading && !err && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post) => (
            <article
              key={post.id}
              className="rounded-xl border bg-white/70 backdrop-blur overflow-hidden hover:shadow transition"
            >
              {post.cover_image_url ? (
                <img
                  src={post.cover_image_url}
                  alt=""
                  className="w-full h-40 object-cover"
                />
              ) : (
                <div className="w-full h-40 bg-gray-200" />
              )}

              <div className="p-4">
                <h2 className="text-lg font-semibold mb-1">
                  <Link className="hover:underline" to={`/blog/${post.slug}`}>
                    {post.title}
                  </Link>
                </h2>
                <div className="text-xs text-gray-600 mb-2">
                  {formatDate(post.created_at)}
                </div>
                {post.excerpt && (
                  <p className="text-gray-700 text-sm line-clamp-3">
                    {post.excerpt}
                  </p>
                )}

                {post.tags && post.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {post.tags.map((t) => (
                      <span
                        key={t}
                        className="text-xs px-2 py-0.5 rounded-full bg-gray-100 border"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4">
                  <Link
                    to={`/blog/${post.slug}`}
                    className="text-sm underline underline-offset-2"
                  >
                    Read more →
                  </Link>
                </div>
              </div>
            </article>
          ))}

          {filtered.length === 0 && (
            <p className="text-gray-600">No posts found.</p>
          )}
        </div>
      )}
    </div>
  );
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  } catch {
    return "";
  }
}
