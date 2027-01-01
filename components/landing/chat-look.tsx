import { Sparkles } from "lucide-react";

/* The two parts customers can change themselves. Used by the chat and by the example in the dashboard, so both always look the same. */

/** In the button: a shine, the picture (or the sparkles) and the text. Negative margins keep the button the same height with a picture. */
export function PillFace({ photo, text, icon }: { photo?: string; text: string; icon?: React.ReactNode }) {
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-linear-to-r from-transparent via-white/50 to-transparent motion-reduce:hidden"
      />
      {icon ??
        (photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="relative -my-2 -ml-3 size-9 shrink-0 rounded-full object-cover" />
        ) : (
          <Sparkles className="relative size-5 shrink-0" />
        ))}
      <span className="relative truncate">{text}</span>
    </>
  );
}

export const pillLook =
  "relative flex max-w-[min(22rem,calc(100vw-2rem))] items-center gap-2.5 overflow-hidden rounded-full bg-(--demo-brand) py-3.5 font-semibold whitespace-nowrap text-(--demo-on) shadow-[0_16px_34px_-8px_rgba(0,0,0,0.55),0_5px_12px_rgba(0,0,0,0.25)] ring-1 ring-black/10";

/** The top of the open chat. */
export function ChatTop({ photo, title, line, children }: { photo?: string; title: string; line: string; children?: React.ReactNode }) {
  return (
    <div className="relative flex items-center gap-4 overflow-hidden bg-linear-to-r from-(--demo-brand) to-(--demo-light) px-5 py-4 text-(--demo-on)">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-1/4 animate-shimmer bg-linear-to-r from-transparent via-white/25 to-transparent motion-reduce:hidden"
      />
      <div className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-(--demo-brand)">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="size-full rounded-full object-cover" />
        ) : (
          <Sparkles className="size-5" />
        )}
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="truncate text-lg leading-tight font-bold">{title}</p>
        <p className="truncate text-xs opacity-80">{line}</p>
      </div>
      {children}
    </div>
  );
}
