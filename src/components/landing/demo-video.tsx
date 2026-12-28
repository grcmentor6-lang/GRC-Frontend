"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

// The landing page's demo video. Browsers refuse to autoplay a video with sound, so it starts muted when it
// scrolls into view (its captions are burned in, so it reads without sound) and "Turn sound on" restarts it
// from the beginning with sound. Reduced motion: no autoplay, the play button is there.
export function DemoVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const v = ref.current!;
    // React does not reliably put `muted` on a server-rendered <video>, and an unmuted video is never autoplayed.
    v.muted = true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.5 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const soundOn = () => {
    const v = ref.current!;
    v.currentTime = 0;
    v.muted = false;
    v.play().catch(() => {});
  };

  return (
    <div className="relative mx-auto max-w-[960px] overflow-hidden rounded-2xl bg-[#F1EFFC] ring-1 ring-slate-200 shadow-[0_24px_60px_-28px_rgba(79,70,229,0.55)]">
      <video
        ref={ref}
        className="block aspect-video w-full"
        src="/videos/grcmentor-feature-video.mp4"
        poster="/videos/grcmentor-feature-video-poster.jpg"
        muted
        playsInline
        controls
        preload="metadata"
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
        aria-label="grcmentor feature video: the real screens, from first task to CV"
      />
      {muted && (
        <button
          type="button"
          onClick={soundOn}
          className="focus-ring absolute right-2 top-2 sm:right-4 sm:top-4 inline-flex items-center gap-1.5 sm:gap-2 h-8 sm:h-10 px-3 sm:px-4 rounded-lg sm:rounded-xl paper bg-slate-900/85 text-white text-[12px] sm:text-[13.5px] font-semibold tracking-tight hover:bg-slate-900 active:scale-[0.98] transition-[background-color,transform]"
        >
          <Icon name="play" size={14} /> Turn sound on
        </button>
      )}
    </div>
  );
}
