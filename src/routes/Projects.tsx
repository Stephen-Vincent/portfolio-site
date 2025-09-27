import { useEffect, useState } from "react";
import { getPublishedProjects, type Project } from "../features/projects/api";
import { Link } from "react-router-dom";

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setProjects(await getPublishedProjects());
      } catch (e: unknown) {
        if (e instanceof Error) {
          setErr(e.message);
        } else {
          setErr("Failed to load projects");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Projects</h1>

      {loading && <p>Loading…</p>}
      {err && <p className="text-red-600">Error: {err}</p>}

      {!loading && !err && (
        <div className="grid gap-6 sm:grid-cols-2">
          {projects.map((p) => (
            <article
              key={p.id}
              className="rounded-xl border bg-white/70 backdrop-blur p-4 hover:shadow transition"
            >
              {p.cover_image_url && (
                <img
                  src={p.cover_image_url}
                  alt=""
                  className="w-full h-80 object-cover rounded-lg mb-3"
                />
              )}
              <h3 className="text-lg font-semibold mb-1">
                <Link className="hover:underline" to={`/projects/${p.slug}`}>
                  {p.title}
                </Link>
              </h3>
              {p.summary && (
                <p className="text-gray-600 text-sm mb-3">{p.summary}</p>
              )}

              <div className="flex gap-4 text-sm">
                <Link
                  to={`/projects/${p.slug}`}
                  className="underline underline-offset-2"
                >
                  Details
                </Link>
                {p.project_url && (
                  <a
                    href={p.project_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    View Project ↗
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
