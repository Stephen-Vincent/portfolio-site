import { useEffect, useMemo, useState } from "react";
import supabase from "../../lib/supabaseClient";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { Link } from "react-router-dom";

type BucketPoint = {
  bucket_start: string;
  visit_count?: number;
  like_count?: number;
};
type VisitRow = { bucket_start: string; visit_count: number };
type LikeRow = { bucket_start: string; like_count: number };

function makeTickFormatter(bucket: "hour" | "day" | "week" | "month") {
  return (iso: string) => {
    try {
      const d = new Date(iso);
      if (bucket === "hour") {
        return d.toLocaleString(undefined, {
          month: "short",
          day: "2-digit",
          hour: "2-digit",
        });
      }
      if (bucket === "day") {
        return d.toLocaleDateString(undefined, {
          month: "short",
          day: "2-digit",
        });
      }
      if (bucket === "week") {
        return d.toLocaleDateString(undefined, {
          month: "short",
          day: "2-digit",
        });
      }
      // month
      return d.toLocaleDateString(undefined, {
        month: "short",
        year: "numeric",
      });
    } catch {
      return iso;
    }
  };
}

export default function Insights() {
  const [range, setRange] = useState<"24h" | "7d" | "30d" | "all">("24h");
  const [visits, setVisits] = useState<BucketPoint[]>([]);
  const [postLikes, setPostLikes] = useState<BucketPoint[]>([]);
  const [projectLikes, setProjectLikes] = useState<BucketPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const { from, to, bucket } = useMemo(() => {
    const to = new Date();
    let from = new Date();
    let bucket: "hour" | "day" | "week" | "month" = "hour";
    if (range === "24h") {
      from = new Date(Date.now() - 24 * 60 * 60 * 1000);
      bucket = "hour";
    } else if (range === "7d") {
      from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      bucket = "day";
    } else if (range === "30d") {
      from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      bucket = "day";
    } else {
      // all-time: go back 3 years by default; tweak as needed
      from = new Date(Date.now() - 3 * 365 * 24 * 60 * 60 * 1000);
      bucket = "month";
    }
    return { from: from.toISOString(), to: to.toISOString(), bucket };
  }, [range]);

  const tickFormatter = useMemo(() => makeTickFormatter(bucket), [bucket]);

  // Helper: avoid narrowed rpc typings elsewhere and keep response shapes consistent (no `any`)
  type RpcResult<T> = { data: T | null; error: { message?: string } | null };
  function rpc<T>(
    fn: string,
    params?: Record<string, unknown>
  ): Promise<RpcResult<T>> {
    const client = supabase as unknown as {
      rpc: (
        fn: string,
        params?: Record<string, unknown>
      ) => Promise<{ data: unknown; error: { message?: string } | null }>;
    };
    return client.rpc(fn, params).then((res) => ({
      data: (res.data as T) ?? null,
      error: res.error,
    }));
  }

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const [v, pl, pr] = await Promise.all([
          rpc<VisitRow[]>("visits_timeseries", {
            p_from: from,
            p_to: to,
            p_bucket: bucket,
          }),
          rpc<LikeRow[]>("post_likes_timeseries", {
            p_from: from,
            p_to: to,
            p_bucket: bucket,
          }),
          rpc<LikeRow[]>("project_likes_timeseries", {
            p_from: from,
            p_to: to,
            p_bucket: bucket,
          }),
        ]);
        if (v.error) throw v.error;
        if (pl.error) throw pl.error;
        if (pr.error) throw pr.error;
        setVisits(Array.isArray(v.data) ? (v.data as VisitRow[]) : []);
        setPostLikes(Array.isArray(pl.data) ? (pl.data as LikeRow[]) : []);
        setProjectLikes(Array.isArray(pr.data) ? (pr.data as LikeRow[]) : []);
      } catch (e: unknown) {
        const message =
          typeof e === "object" && e !== null && "message" in e
            ? String((e as { message?: unknown }).message)
            : "Failed to load insights";
        setErr(message);
        setVisits([]);
        setPostLikes([]);
        setProjectLikes([]);
      }
      setLoading(false);
    })();
  }, [from, to, bucket]);

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Site Insights</h1>
        <Link to="/admin" className="px-3 py-1.5 rounded border">
          ← Back
        </Link>
      </div>

      <div className="mb-4 flex gap-2">
        {(["24h", "7d", "30d", "all"] as const).map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`px-3 py-1.5 rounded border ${
              range === r ? "bg-black text-white" : ""
            }`}
          >
            {r === "24h"
              ? "Last 24h"
              : r === "7d"
              ? "Last 7 days"
              : r === "30d"
              ? "Last 30 days"
              : "All time"}
          </button>
        ))}
      </div>

      {loading && <p className="text-gray-600 mb-4">Loading…</p>}
      {err && <p className="text-red-600 mb-4">Error: {err}</p>}

      {/* Visits */}
      <Card title="Site visits">
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={visits}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="bucket_start"
              tickFormatter={tickFormatter}
              minTickGap={24}
            />
            <YAxis allowDecimals={false} />
            <Tooltip labelFormatter={(v) => tickFormatter(String(v))} />
            <Line
              type="monotone"
              dataKey="visit_count"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Likes on posts */}
      <Card title="Likes on posts">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={postLikes}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="bucket_start"
              tickFormatter={tickFormatter}
              minTickGap={24}
            />
            <YAxis allowDecimals={false} />
            <Tooltip labelFormatter={(v) => tickFormatter(String(v))} />
            <Bar dataKey="like_count" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Likes on projects */}
      <Card title="Likes on projects">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={projectLikes}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="bucket_start"
              tickFormatter={tickFormatter}
              minTickGap={24}
            />
            <YAxis allowDecimals={false} />
            <Tooltip labelFormatter={(v) => tickFormatter(String(v))} />
            <Bar dataKey="like_count" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold mb-2">{title}</h2>
      <div className="rounded-xl border bg-white/70 backdrop-blur p-3">
        {children}
      </div>
    </section>
  );
}
