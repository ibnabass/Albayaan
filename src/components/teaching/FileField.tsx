"use client";
/**
 * Champ fichier avec téléversement direct vers Supabase Storage (jeton préparé côté serveur).
 * Une fois envoyé, le chemin est placé dans des champs cachés du formulaire parent (file_path, file_name, file_size).
 */
import { useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { CheckCircle2, Loader2, Paperclip, X } from "lucide-react";
import { prepareUpload } from "@/lib/teaching/upload";
import { UPLOAD, formatBytes } from "@/lib/teaching/types";

type T = { choose: string; uploading: string; uploaded: string; demo: string; errors: Record<string, string>; remove: string };

export function FileField({ purpose, groupId, assignmentId, locale, t, required = false }: {
  purpose: "material" | "submission"; groupId?: string; assignmentId?: string; locale: string; t: T; required?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "busy" | "done" | "demo" | "error">("idle");
  const [err, setErr] = useState("");
  const [file, setFile] = useState<{ path: string; name: string; size: number } | null>(null);
  const accept = Object.keys(UPLOAD.ext).map((e) => `.${e}`).join(",");

  async function onPick(f: File | undefined) {
    if (!f) return;
    setState("busy"); setErr("");
    const r = await prepareUpload({ purpose, groupId, assignmentId, fileName: f.name, size: f.size });
    if (r.status === "demo") { setFile({ path: "", name: f.name, size: f.size }); setState("demo"); return; }
    if (r.status === "error") { setErr(t.errors[r.code] ?? t.errors.server); setState("error"); return; }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const { error } = await createBrowserClient(url, key).storage.from("course").uploadToSignedUrl(r.path, r.token, f, { contentType: f.type || undefined });
    if (error) { setErr(t.errors.server); setState("error"); return; }
    setFile({ path: r.path, name: f.name, size: f.size }); setState("done");
  }

  return (
    <div>
      <input type="hidden" name="file_path" value={file?.path ?? ""} />
      <input type="hidden" name="file_name" value={file?.name ?? ""} />
      <input type="hidden" name="file_size" value={file?.size ?? ""} />
      <input ref={input} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => onPick(e.target.files?.[0])} />
      {file && state !== "busy" ? (
        <p className="flex items-center gap-2 rounded-xl bg-emerald/[.06] px-3.5 py-2.5 text-[.88rem] text-ink hairline">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald" />
          <span className="min-w-0 flex-1 truncate">{file.name} <span className="text-ink-400" dir="ltr">· {formatBytes(file.size, locale)}</span></span>
          <span className="text-[.74rem] text-ink-400">{state === "demo" ? t.demo : t.uploaded}</span>
          <button type="button" aria-label={t.remove} onClick={() => { setFile(null); setState("idle"); if (input.current) input.current.value = ""; }} className="grid h-7 w-7 place-items-center rounded-full hover:bg-parchment-100"><X className="h-3.5 w-3.5" /></button>
        </p>
      ) : (
        <button type="button" onClick={() => input.current?.click()} disabled={state === "busy"} aria-required={required}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gold/60 bg-parchment px-4 py-4 text-[.88rem] text-ink-600 transition-colors hover:border-emerald hover:text-emerald disabled:opacity-60">
          {state === "busy" ? <><Loader2 className="h-4 w-4 animate-spin" />{t.uploading}</> : <><Paperclip className="h-4 w-4" />{t.choose} <span className="text-ink-400" dir="ltr">(≤ {formatBytes(UPLOAD[purpose].maxBytes, locale)})</span></>}
        </button>
      )}
      {err && <p role="alert" className="mt-1.5 text-[.8rem] text-[#9B3B2E]">{err}</p>}
    </div>
  );
}
