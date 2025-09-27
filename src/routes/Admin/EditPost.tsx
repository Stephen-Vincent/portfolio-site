import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import type { Database } from "../../lib/database.types";

type PostInsert = Database["public"]["Tables"]["posts"]["Insert"];
type PostUpdate = Database["public"]["Tables"]["posts"]["Update"];

export default function EditPost() {
  const { id } = useParams();
  const nav = useNavigate();
  const isEditing = !!id;

  const [form, setForm] = useState<PostInsert>({
    title: "",
    slug: "",
    excerpt: null,
    content_md: null,
    cover_image_url: null,
    tags: [],
    published: false,
    // user_id omitted (nullable or default via DB)
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  async function uploadCover(file: File) {
    const MAX_MB = 5;
    try {
      if (!file.type.startsWith("image/"))
        throw new Error("Please select an image file.");
      if (file.size > MAX_MB * 1024 * 1024)
        throw new Error(`Max file size is ${MAX_MB}MB.`);

      setUploading(true);
      const ext = file.name.split(".").pop() || "jpg";
      const slugPart = (form.slug || "post").toLowerCase();
      const fileName = `${
        crypto?.randomUUID?.() ?? Date.now()
      }-${slugPart}.${ext}`;
      const filePath = `posts/${fileName}`;

      const { error: upErr } = await supabase.storage
        .from("media")
        .upload(filePath, file, {
          upsert: true,
          cacheControl: "3600",
          contentType: file.type || "image/jpeg",
        });
      if (upErr) throw upErr;

      const { data } = supabase.storage.from("media").getPublicUrl(filePath);
      const publicUrl = data.publicUrl;
      setForm({ ...form, cover_image_url: publicUrl });
    } catch (e: unknown) {
      if (e instanceof Error) {
        alert(e.message);
      } else {
        alert("Upload failed");
      }
    } finally {
      setUploading(false);
    }
  }

  useEffect(() => {
    if (!id) return;
    supabase
      .from("posts")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (error) return alert(error.message);
        if (data) {
          setForm({
            title: data.title,
            slug: data.slug,
            excerpt: data.excerpt,
            content_md: data.content_md,
            cover_image_url: data.cover_image_url,
            tags: data.tags ?? [],
            published: data.published,
          });
        }
      });
  }, [id]);

  const save = async () => {
    if (!form.title.trim()) return alert("Title required");
    if (!form.slug.trim()) return alert("Slug required");

    if (isEditing) {
      const payload: PostUpdate = { ...form };
      const { error } = await supabase
        .from("posts")
        .update(payload)
        .eq("id", id!);
      if (error) return alert(error.message);
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return alert("You must be logged in.");
      const payload: PostInsert = { ...form, user_id: user.id };
      const { error } = await supabase.from("posts").insert(payload);
      if (error) {
        // 23505 = unique_violation in Postgres
        // Supabase error objects often carry a `code` field
        // Supabase PostgrestError type
        type PostgrestError = { code?: string; message?: string };
        const pgErr = error as PostgrestError;
        if (
          pgErr?.code === "23505" ||
          /duplicate key/i.test(pgErr?.message || "")
        ) {
          return alert("Slug already exists. Pick a different slug.");
        }
        return alert(error.message);
      }
    }
    nav("/admin");
  };

  const del = async () => {
    if (!isEditing) return;
    if (!confirm("Delete this post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", id!);
    if (error) alert(error.message);
    else nav("/admin");
  };

  function slugify(s: string) {
    return s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  return (
    <Wrap>
      <h1 className="text-2xl font-bold mb-4">
        {isEditing ? "Edit Post" : "New Post"}
      </h1>

      <div className="grid gap-3 max-w-3xl">
        <Text
          label="Title"
          value={form.title}
          onChange={(v) =>
            setForm({
              ...form,
              title: v,
              slug: form.slug || slugify(v),
            })
          }
        />
        <Text
          label="Slug"
          value={form.slug}
          onChange={(v) => setForm({ ...form, slug: v })}
          help="Lowercase-with-dashes, used in URL."
        />
        <Text
          label="Excerpt"
          value={form.excerpt ?? ""}
          onChange={(v) => setForm({ ...form, excerpt: v || null })}
        />
        <Text
          label="Tags (comma-separated)"
          value={(form.tags ?? []).join(", ")}
          onChange={(v) =>
            setForm({
              ...form,
              tags: v
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        />
        <label className="grid gap-1">
          <span className="text-sm font-medium">Cover image</span>

          {form.cover_image_url && (
            <img
              src={form.cover_image_url}
              alt="cover preview"
              className="w-full max-h-60 object-contain rounded-lg border mb-2 p-2"
            />
          )}

          <div
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ")
                fileInputRef.current?.click();
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) uploadCover(file);
            }}
            className="rounded-lg border border-dashed p-4 text-sm text-gray-600 bg-white/70 backdrop-blur hover:bg-white cursor-pointer outline-none focus:ring-2 focus:ring-black/30"
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? (
              <span>Uploading…</span>
            ) : (
              <span>
                Drag & drop an image here, or{" "}
                <span className="underline">click to select</span>
              </span>
            )}
          </div>

          <input
            ref={fileInputRef}
            id="coverInput"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadCover(file);
            }}
          />
        </label>
        <Text
          label="YouTube URL (optional)"
          value={form.youtube_url ?? ""}
          onChange={(v) => setForm({ ...form, youtube_url: v || null })}
        />
        <TextArea
          label="Content (Markdown)"
          value={form.content_md ?? ""}
          onChange={(v) => setForm({ ...form, content_md: v || null })}
          rows={12}
        />
        <Toggle
          label="Published"
          checked={form.published ?? false}
          onChange={(b) => setForm({ ...form, published: b })}
        />

        <div className="flex gap-2 justify-end mt-2">
          {isEditing && (
            <button onClick={del} className="px-4 py-2 rounded border">
              Delete
            </button>
          )}
          <button onClick={() => nav(-1)} className="px-4 py-2 rounded border">
            Cancel
          </button>
          <button
            onClick={save}
            className="px-4 py-2 rounded bg-black text-white"
          >
            Save
          </button>
        </div>
      </div>
    </Wrap>
  );
}

function Wrap({ children }: { children: React.ReactNode }) {
  return <div className="max-w-5xl mx-auto p-6">{children}</div>;
}

function Text({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  help?: string;
}) {
  return (
    <label className="grid gap-1">
      <span className="text-sm font-medium">{label}</span>
      <input
        className="border rounded px-3 py-2"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {help && <span className="text-xs text-gray-500">{help}</span>}
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows = 6,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
}) {
  return (
    <label className="grid gap-1">
      <span className="text-sm font-medium">{label}</span>
      <textarea
        className="border rounded px-3 py-2"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
      />
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="text-sm">{label}</span>
    </label>
  );
}
