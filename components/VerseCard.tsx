import { AppIcon } from "./AppIcon";

/** Daily verse card — same verse for everyone, all day (see lib/verses.ts). */
export function VerseCard({ text, reference, url }: { text: string; reference: string; url: string }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 flex gap-3">
      <AppIcon name="devotion-bible" size={40} className="shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-slate-800 leading-snug italic">&ldquo;{text}&rdquo;</p>
        <p className="text-xs text-slate-500 mt-1">{reference} (KJV)</p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-block text-xs text-slate-900 hover:underline"
        >
          Open in Bible Gateway →
        </a>
      </div>
    </div>
  );
}
