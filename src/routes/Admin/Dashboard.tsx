import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import type { Database } from "../../lib/database.types";

type Project = Database["public"]["Tables"]["projects"]["Row"];
type Post = Database["public"]["Tables"]["posts"]["Row"];

export default function AdminDashboard() {
  const [projDrafts, setProjDrafts] = useState<Project[]>([]);
  const [projPublished, setProjPublished] = useState<Project[]>([]);
  const [postDrafts, setPostDrafts] = useState<Post[]>([]);
  const [postPublished, setPostPublished] = useState<Post[]>([]);
  const [pendingComments, setPendingComments] = useState<number | null>(null); // total (optional)
  const [pendingByPost, setPendingByPost] = useState<Record<string, number>>(
    {}
  );
  const [likesByPost, setLikesByPost] = useState<Record<string, number>>({});
  const [likesByProject, setLikesByProject] = useState<Record<string, number>>(
    {}
  );
  const [loading, setLoading] = useState(true);

  const fetchPendingCount = useCallback(async () => {
    const { count, error } = await supabase
      .from("post_comments")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    if (error) {
      console.warn(
        "Failed to fetch pending count (check RLS admin read policy):",
        error.message
      );
      setPendingComments(0);
      return;
    }
    setPendingComments(count ?? 0);
  }, []);

  const fetchPendingByPost = useCallback(async (postIds: string[]) => {
    if (!postIds.length) {
      setPendingByPost({});
      return;
    }
    const { data, error } = await supabase
      .from("post_comments")
      .select("post_id")
      .in("post_id", postIds)
      .eq("status", "pending");

    if (error) {
      console.warn("Failed to fetch pending-by-post:", error.message);
      setPendingByPost({});
      return;
    }

    // Aggregate counts by post_id in JS
    const map: Record<string, number> = {};
    for (const row of data as Array<{ post_id: string }>) {
      if (row.post_id) {
        map[row.post_id] = (map[row.post_id] ?? 0) + 1;
      }
    }
    setPendingByPost(map);
  }, []);

  const fetchLikesByPost = useCallback(async (postIds: string[]) => {
    if (!postIds.length) {
      setLikesByPost({});
      return;
    }
    const { data, error } = await supabase
      .from("post_likes")
      .select("post_id")
      .in("post_id", postIds);

    if (error) {
      console.warn("Failed to fetch likes-by-post:", error.message);
      setLikesByPost({});
      return;
    }

    // Aggregate counts by post_id in JS
    const map: Record<string, number> = {};
    for (const row of data as Array<{ post_id: string }>) {
      if (row.post_id) {
        map[row.post_id] = (map[row.post_id] ?? 0) + 1;
      }
    }
    setLikesByPost(map);
  }, []);

  const fetchLikesByProject = useCallback(async (projectIds: string[]) => {
    if (!projectIds.length) {
      setLikesByProject({});
      return;
    }
    const { data, error } = await supabase
      .from("project_likes")
      .select("project_id")
      .in("project_id", projectIds);

    if (error) {
      console.warn("Failed to fetch likes-by-project:", error.message);
      setLikesByProject({});
      return;
    }

    const map: Record<string, number> = {};
    for (const row of data as Array<{ project_id: string }>) {
      if (row.project_id) {
        map[row.project_id] = (map[row.project_id] ?? 0) + 1;
      }
    }
    setLikesByProject(map);
  }, []);

  useEffect(() => {
    (async () => {
      const [projRes, postRes] = await Promise.all([
        supabase
          .from("projects")
          .select(
            "id,title,slug,summary,cover_image_url,created_at,published,content_md,project_url,tags,updated_at,user_id,youtube_url"
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("posts")
          .select(
            "id,title,slug,excerpt,cover_image_url,created_at,published,content_md,tags,updated_at,user_id,youtube_url"
          )
          .order("created_at", { ascending: false }),
      ]);

      const ps = projRes.data ?? [];
      const bs = postRes.data ?? [];
      setProjDrafts(ps.filter((p) => !p.published));
      setProjPublished(ps.filter((p) => p.published));
      setPostDrafts(bs.filter((b) => !b.published));
      setPostPublished(bs.filter((b) => b.published));

      const publishedPostIds = bs.filter((b) => b.published).map((b) => b.id);
      await fetchPendingByPost(publishedPostIds);
      await fetchLikesByPost(publishedPostIds);

      const publishedProjectIds = ps
        .filter((p) => p.published)
        .map((p) => p.id);
      await fetchLikesByProject(publishedProjectIds);

      await fetchPendingCount();
      setLoading(false);
    })();
  }, [
    fetchPendingCount,
    fetchPendingByPost,
    fetchLikesByPost,
    fetchLikesByProject,
  ]);

  useEffect(() => {
    const channel = supabase
      .channel("pending-comments-watch")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "post_comments" },
        async () => {
          await fetchPendingCount();
          const ids = postPublished.map((p) => p.id);
          await fetchPendingByPost(ids);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "post_comments" },
        async () => {
          await fetchPendingCount();
          const ids = postPublished.map((p) => p.id);
          await fetchPendingByPost(ids);
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "post_comments" },
        async () => {
          await fetchPendingCount();
          const ids = postPublished.map((p) => p.id);
          await fetchPendingByPost(ids);
        }
      )
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        // intentionally ignored
      }
    };
  }, [fetchPendingCount, fetchPendingByPost, postPublished]);

  useEffect(() => {
    const channel = supabase
      .channel("post-likes-watch")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "post_likes" },
        async () => {
          const ids = postPublished.map((p) => p.id);
          await fetchLikesByPost(ids);
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "post_likes" },
        async () => {
          const ids = postPublished.map((p) => p.id);
          await fetchLikesByPost(ids);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "post_likes" },
        async () => {
          const ids = postPublished.map((p) => p.id);
          await fetchLikesByPost(ids);
        }
      )
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        // intentionally ignored
      }
    };
  }, [fetchLikesByPost, postPublished]);

  useEffect(() => {
    const channel = supabase
      .channel("project-likes-watch")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "project_likes" },
        async () => {
          const ids = projPublished.map((p) => p.id);
          await fetchLikesByProject(ids);
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "project_likes" },
        async () => {
          const ids = projPublished.map((p) => p.id);
          await fetchLikesByProject(ids);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "project_likes" },
        async () => {
          const ids = projPublished.map((p) => p.id);
          await fetchLikesByProject(ids);
        }
      )
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        // intentionally ignored
      }
    };
  }, [fetchLikesByProject, projPublished]);

  if (loading) return <Wrap>Loading…</Wrap>;

  return (
    <Wrap>
      <div className="flex flex-wrap gap-2 justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Admin</h1>
        <div className="flex gap-2 items-center">
          <Link
            to="/admin/comments"
            className="relative px-4 py-2 rounded border cursor-pointer"
          >
            Comments
            {typeof pendingComments === "number" && pendingComments > 0 && (
              <span
                title={`${pendingComments} pending comment${
                  pendingComments === 1 ? "" : "s"
                }`}
                className="absolute -top-1 -right-1 inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-600 text-white text-[10px]"
              >
                {pendingComments}
              </span>
            )}
          </Link>

          <Link
            to="/admin/projects"
            className="px-4 py-2 rounded border cursor-pointer"
          >
            New Project
          </Link>
          <Link
            to="/admin/posts"
            className="px-4 py-2 rounded border cursor-pointer"
          >
            New Post
          </Link>
          <Link
            to="/admin/insights"
            className="px-4 py-2 rounded border cursor-pointer"
          >
            Insights
          </Link>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.href = "/";
            }}
            className="px-4 py-2 rounded border cursor-pointer"
          >
            Logout
          </button>
          <button
            onClick={fetchPendingCount}
            title="Refresh pending comments"
            className="px-3 py-2 rounded border cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      <ProjectSection
        title="Project drafts"
        items={projDrafts}
        likesByProject={{}}
      />
      <ProjectSection
        title="Project published"
        items={projPublished}
        likesByProject={likesByProject}
      />

      <PostSection
        title="Post drafts"
        items={postDrafts}
        pendingByPost={{}}
        likesByPost={{}}
      />
      <PostSection
        title="Post published"
        items={postPublished}
        pendingByPost={pendingByPost}
        likesByPost={likesByPost}
      />
    </Wrap>
  );
}

function ProjectSection({
  title,
  items,
  likesByProject,
}: {
  title: string;
  items: Project[];
  likesByProject: Record<string, number>;
}) {
  return (
    <section className="mb-8">
      <h2 className="text-xl font-semibold mb-3">{title}</h2>
      {items.length === 0 ? (
        <p className="text-gray-600">None</p>
      ) : (
        <div className="grid gap-3">
          {items.map((it) => (
            <div
              key={it.id}
              className="flex items-center justify-between rounded-xl border bg-white/70 backdrop-blur p-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {it.cover_image_url ? (
                  <img
                    src={it.cover_image_url}
                    alt=""
                    className="w-24 h-16 object-cover rounded-lg flex-shrink-0"
                  />
                ) : (
                  <div className="w-24 h-16 rounded-lg bg-gray-200 flex-shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-medium truncate">{it.title}</div>
                  <div className="text-xs text-gray-600">
                    {it.published
                      ? `Published ${formatDate(it.created_at)} • ${
                          likesByProject[it.id] ?? 0
                        } like${(likesByProject[it.id] ?? 0) === 1 ? "" : "s"}`
                      : "Draft"}
                  </div>
                  {it.summary && (
                    <p className="text-sm text-gray-700 line-clamp-2 mt-1">
                      {it.summary}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Link
                  className="px-3 py-1 rounded border"
                  to={`/admin/projects/${it.id}`}
                >
                  Edit
                </Link>
                <Link
                  className="px-3 py-1 rounded border"
                  to={`/projects/${it.slug}`}
                  target="_blank"
                >
                  View
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PostSection({
  title,
  items,
  pendingByPost,
  likesByPost,
}: {
  title: string;
  items: Post[];
  pendingByPost: Record<string, number>;
  likesByPost: Record<string, number>;
}) {
  return (
    <section className="mb-8">
      <h2 className="text-xl font-semibold mb-3">{title}</h2>
      {items.length === 0 ? (
        <p className="text-gray-600">None</p>
      ) : (
        <div className="grid gap-3">
          {items.map((it) => (
            <div
              key={it.id}
              className="flex items-center justify-between rounded-xl border bg-white/70 backdrop-blur p-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {it.cover_image_url ? (
                  <img
                    src={it.cover_image_url}
                    alt=""
                    className="w-24 h-16 object-cover rounded-lg flex-shrink-0"
                  />
                ) : (
                  <div className="w-24 h-16 rounded-lg bg-gray-200 flex-shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-medium truncate flex items-center gap-2">
                    {it.title}
                    {it.published && pendingByPost[it.id] > 0 && (
                      <span
                        title={`${pendingByPost[it.id]} pending comment${
                          pendingByPost[it.id] === 1 ? "" : "s"
                        }`}
                        className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-600 text-white text-[10px] flex-shrink-0"
                      >
                        {pendingByPost[it.id]}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-600">
                    {it.published
                      ? `Published ${formatDate(it.created_at)} • ${
                          likesByPost[it.id] ?? 0
                        } like${(likesByPost[it.id] ?? 0) === 1 ? "" : "s"}`
                      : "Draft"}
                  </div>
                  {it.excerpt && (
                    <p className="text-sm text-gray-700 line-clamp-2 mt-1">
                      {it.excerpt}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Link
                  className="px-3 py-1 rounded border"
                  to={`/admin/posts/${it.id}`}
                >
                  Edit
                </Link>
                <Link
                  className="px-3 py-1 rounded border"
                  to={`/blog/${it.slug}`}
                  target="_blank"
                >
                  View
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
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

function Wrap({ children }: { children: ReactNode }) {
  return <div className="max-w-5xl mx-auto p-6">{children}</div>;
}
