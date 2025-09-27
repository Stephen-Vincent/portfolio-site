import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import type { Database } from "../lib/database.types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Comments from "../components/Comments";
import LikeButton from "../components/LikeButton";

type Post = Database["public"]["Tables"]["posts"]["Row"];

export default function PostPage() {
  const { slug } = useParams();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      setLoading(true);
      setErr(null);
      // Fetch only published posts by slug
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("slug", slug)
        .eq("published", true)
        .single();

      if (error) setErr(error.message);
      else setPost(data);
      setLoading(false);
    })();
  }, [slug]);

  if (loading) return <Wrap>Loading…</Wrap>;
  if (err || !post) return <Wrap>Post not found.</Wrap>;

  return (
    <Wrap>
      <Link to="/blog" className="text-sm text-blue-600 hover:underline">
        ← Back to Blog
      </Link>

      <h1 className="text-3xl font-bold mt-2 mb-2">{post.title}</h1>
      <div className="text-sm text-gray-600 mb-4">
        {formatDate(post.created_at)}
      </div>
      <div className="mb-4">
        <LikeButton entity="post" id={post.id} />
      </div>

      {post.cover_image_url && (
        <img
          src={post.cover_image_url}
          alt=""
          className="w-full max-h-[420px] object-cover rounded-xl mb-6"
        />
      )}

      {post.youtube_url && (
        <div className="my-6">
          <YouTubeEmbed url={post.youtube_url} />
        </div>
      )}

      {post.content_md ? (
        <article className="prose lg:prose-lg max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {post.content_md}
          </ReactMarkdown>
        </article>
      ) : (
        <p className="text-gray-700">No content.</p>
      )}

      {post.tags && post.tags.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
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
      <Comments postId={post.id} />
    </Wrap>
  );
}

function YouTubeEmbed({ url }: { url: string }) {
  const id = extractYouTubeId(url);
  if (!id) return null;
  return (
    <div className="relative w-full" style={{ paddingTop: "56.25%" }}>
      <iframe
        className="absolute inset-0 w-full h-full rounded-xl"
        src={`https://www.youtube.com/embed/${id}`}
        title="YouTube video"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
}

function extractYouTubeId(u: string): string | null {
  try {
    const url = new URL(u);
    if (url.hostname.includes("youtu.be")) return url.pathname.slice(1);
    if (url.hostname.includes("youtube.com")) {
      if (url.pathname === "/watch") return url.searchParams.get("v");
      if (url.pathname.startsWith("/embed/")) return url.pathname.split("/")[2];
      if (url.pathname.startsWith("/shorts/"))
        return url.pathname.split("/")[2];
    }
    return null;
  } catch {
    return null;
  }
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

function Wrap({ children }: { children: React.ReactNode }) {
  return <div className="max-w-3xl mx-auto p-6">{children}</div>;
}
