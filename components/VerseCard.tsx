import { BookOpenIcon, ArrowRightIcon } from "./Icons";

/** Daily verse card — same verse for everyone, all day (see lib/verses.ts). */
export function VerseCard({ text, reference, url }: { text: string; reference: string; url: string }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 flex gap-3">
      <BookOpenIcon className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-slate-800 leading-snug italic">&ldquo;{text}&rdquo;</p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-green-700 hover:text-green-800"
        >
          {reference} (KJV) &middot; Open in Bible Gateway
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
