import React, { useRef } from 'react';
import { Play, X } from 'lucide-react';

/**
 * Product video frame (16:9). With no `src` it shows the poster and a "Video coming soon" state.
 * With a self-hosted `src` (and optional WebVTT `captions`) the poster becomes a click-to-play
 * button: the video grows out of the frame into a full-screen player (a native modal `<dialog>`,
 * so Esc, focus and the rest of the page are handled by the browser) and shrinks back into the
 * frame when closed. The video never autoplays on its own; under reduced motion it opens and
 * closes without the animation.
 */
interface ProductVideoProps {
  src?: string;
  captions?: string;
  posterLight: string;
  posterDark: string;
  title: string;
}

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const OPEN_MS = 550;
const CLOSE_MS = 420;
const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;

export const ProductVideo: React.FC<ProductVideoProps> = ({
  src,
  captions,
  posterLight,
  posterDark,
  title,
}) => {
  const frame = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const closing = useRef(false);

  /** The transform that puts the full-screen player exactly over the frame on the page. */
  const overFrame = () => {
    const f = frame.current!.getBoundingClientRect();
    const b = box.current!.getBoundingClientRect();
    return `translate(${f.left - b.left}px, ${f.top - b.top}px) scale(${f.width / b.width}, ${f.height / b.height})`;
  };

  const open = () => {
    if (!dialog.current?.showModal) return;
    closing.current = false;
    dialog.current.showModal();
    if (!still()) {
      box.current!.animate([{ transform: overFrame() }, { transform: 'none' }], {
        duration: OPEN_MS,
        easing: EASE,
      });
      shade.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OPEN_MS * 0.6 });
    }
    video.current?.play().catch(() => undefined);
  };

  const close = async () => {
    if (closing.current || !dialog.current?.open) return;
    closing.current = true;
    video.current?.pause();
    if (!still()) {
      const options = { duration: CLOSE_MS, easing: EASE, fill: 'forwards' as const };
      await Promise.all([
        box.current!.animate([{ transform: 'none' }, { transform: overFrame() }], options).finished,
        shade.current!.animate([{ opacity: 1 }, { opacity: 0 }], options).finished,
      ]).catch(() => undefined);
    }
    dialog.current.close();
    [box.current, shade.current].forEach((el) => el?.getAnimations().forEach((a) => a.cancel()));
  };

  return (
    <>
      <div
        ref={frame}
        className="tp-frame relative aspect-video overflow-hidden rounded-xl border border-border bg-card shadow-page"
      >
        <img
          src={posterLight}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-top opacity-40 blur-sm dark:hidden"
        />
        <img
          src={posterDark}
          alt=""
          loading="lazy"
          decoding="async"
          className="hidden h-full w-full object-cover object-top opacity-40 blur-sm dark:block"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background/40 p-6 text-center">
          <button
            type="button"
            onClick={open}
            disabled={!src}
            aria-label={src ? `Play: ${title}` : `${title} (coming soon)`}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-pin transition-transform duration-200 ease-out hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95 disabled:cursor-default disabled:hover:scale-100"
          >
            <Play className="ml-0.5 h-6 w-6" fill="currentColor" />
          </button>
          <div className="space-y-1">
            <p className="m-0 text-base font-semibold text-foreground">{title}</p>
            {!src && <p className="m-0 text-sm text-muted-foreground">Video coming soon</p>}
          </div>
        </div>
      </div>

      {src && (
        <dialog
          ref={dialog}
          aria-label={title}
          onCancel={(e) => {
            e.preventDefault();
            void close();
          }}
          className="dark fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-foreground backdrop:bg-transparent"
        >
          <div
            ref={shade}
            onClick={() => void close()}
            className="absolute inset-0 bg-background/95"
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 sm:p-10">
            <div
              ref={box}
              className="pointer-events-auto aspect-video w-[min(100%,calc((100vh-5rem)*16/9))] origin-top-left border border-border bg-card shadow-page"
            >
              <video
                ref={video}
                className="h-full w-full"
                src={src}
                controls
                playsInline
                preload="none"
                title={title}
              >
                {captions && (
                  <track kind="captions" src={captions} srcLang="en" label="English" default />
                )}
              </video>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void close()}
            aria-label="Close video"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center border border-border bg-card text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-5 w-5" />
          </button>
        </dialog>
      )}
    </>
  );
};
