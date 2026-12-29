"use client";
/** Champ fichier de l'éditeur de contenus : envoi direct vers le bucket (jeton préparé côté serveur, admin uniquement). */
import { useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { CheckCircle2, Loader2, Paperclip } from "lucide-react";
import { prepareAdminUpload } from "@/lib/admin/upload";

type T = { choose: string; uploading: string; uploaded: string; demo: string; errors: Record<string, string> };

export function AdminFileField({ name, bucket, folder, accept, t }: { name: string; bucket: "media" | "library"; folder: string; accept?: string; t: T }) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "busy" | "done" | "demo" | "error">("idle");
  const [path, setPath] = useState(""), [label, setLabel] = useState(""), [err, setErr] = useState("");
  async function pick(f?: File) {
    if (!f) return;
    setState("busy"); setErr("");
    const r = await prepareAdminUpload({ bucket, folder, fileName: f.name, size: f.size });
    if (r.status === "demo") { setLabel(f.name); setState("demo"); return; }
    if (r.status === "error") { setErr(t.errors[r.code] ?? t.errors.server); setState("error"); return; }
    const { error } = await createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
      .storage.from(bucket).uploadToSignedUrl(r.path, r.token, f, { contentType: f.type || undefined });
    if (error) { setErr(t.errors.server); setState("error"); return; }
    setPath(r.path); setLabel(f.name); setState("done");
  }
  return (
    <div>
      <input type="hidden" name={name} value={path} />
      <input ref={input} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => pick(e.target.files?.[0])} />
      <button type="button" onClick={() => input.current?.click()} disabled={state === "busy"}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gold/60 bg-parchment px-4 py-3 text-[.86rem] text-ink-600 hover:border-emerald hover:text-emerald disabled:opacity-60">
        {state === "busy" ? <><Loader2 className="h-4 w-4 animate-spin" />{t.uploading}</>
          : state === "done" || state === "demo" ? <><CheckCircle2 className="h-4 w-4 text-emerald" /><span className="truncate">{label}</span><span className="text-ink-400">· {state === "demo" ? t.demo : t.uploaded}</span></>
          : <><Paperclip className="h-4 w-4" />{t.choose}</>}
      </button>
      {err && <p role="alert" className="mt-1 text-[.8rem] text-[#9B3B2E]">{err}</p>}
    </div>
  );
}
