import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getProjectBySlug, type Project } from "../features/projects/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import LikeButton from "../components/LikeButton";

export default function Project() {
  const { slug } = useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        setProject(await getProjectBySlug(slug));
      } catch (e: unknown) {
        if (e instanceof Error) {
          setErr(e.message);
        } else {
          setErr("Failed to load project");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading)
    return (
      <Wrap>
        <p>Loading…</p>
      </Wrap>
    );
  if (err)
    return (
      <Wrap>
        <p className="text-red-600">Error: {err}</p>
      </Wrap>
    );
  if (!project)
    return (
      <Wrap>
        <p>Not found.</p>
      </Wrap>
    );

  return (
    <Wrap>
      <Link to="/projects" className="text-sm text-blue-600 hover:underline">
        ← Back to Projects
      </Link>
      <h1 className="text-3xl font-bold mt-2 mb-3">{project.title}</h1>
      <div className="mb-4">
        <LikeButton entity="project" id={project.id} />
      </div>

      {project.cover_image_url && (
        <img
          src={project.cover_image_url}
          alt=""
          className="w-full max-h-[420px] object-cover rounded-xl mb-6"
        />
      )}

      {project.project_url && (
        <p className="mb-4">
          <a
            className="text-blue-600 underline"
            href={project.project_url}
            target="_blank"
            rel="noreferrer"
          >
            Visit project ↗
          </a>
        </p>
      )}

      {project.youtube_url && (
        <div className="mb-6">
          <iframe
            width="100%"
            height="420"
            src={project.youtube_url.replace("watch?v=", "embed/")}
            title="YouTube video player"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="rounded-xl"
          ></iframe>
        </div>
      )}

      {project.content_md ? (
        <article className="prose lg:prose-lg max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {project.content_md}
          </ReactMarkdown>
        </article>
      ) : (
        <p className="text-gray-600">No description yet.</p>
      )}
    </Wrap>
  );
}

function Wrap({ children }: { children: React.ReactNode }) {
  return <div className="max-w-3xl mx-auto p-6">{children}</div>;
}
