"use client";
import { useState } from "react";
import { Check, Link2 } from "lucide-react";

export function CopyLink({ url, label, done }: { url: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setOk(true); setTimeout(() => setOk(false), 2000); } catch { window.prompt(label, url); } }}
      className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.84rem] text-emerald hairline hover:bg-emerald/5" aria-live="polite">
      {ok ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}{ok ? done : label}
    </button>
  );
}
