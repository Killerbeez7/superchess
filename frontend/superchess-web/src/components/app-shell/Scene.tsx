"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type SceneName = "battlefield" | "war-room" | "war-table" | "game";

function sceneFor(path: string): SceneName {
  if (path.startsWith("/game/")) return "game";
  if (path.startsWith("/games")) return "war-room";
  if (path.startsWith("/play")) return "war-table";
  return "battlefield";
}

// Fixed positions so the server and the browser draw the same embers.
const EMBERS = Array.from({ length: 16 }, (_, i) => {
  const r = (n: number) => ((i * 9301 + n * 49297) % 233280) / 233280;
  return {
    "--x": `${Math.round(r(1) * 100)}%`,
    "--s": `${(2 + r(2) * 2.5).toFixed(1)}px`,
    "--t": `${Math.round(11 + r(3) * 10)}s`,
    "--d": `-${Math.round(r(4) * 20)}s`,
    "--o": (0.35 + r(5) * 0.5).toFixed(2),
    "--drift": `${Math.round((r(6) - 0.5) * 120)}px`,
  } as React.CSSProperties;
});

/** The painted scene behind every page. Decorative, so hidden from assistive technology. */
export function Scene() {
  const scene = sceneFor(usePathname() ?? "/");
  const art = useRef<HTMLDivElement>(null);

  // Fade the painting in once it has loaded, rather than popping in.
  useEffect(() => {
    const el = art.current;
    if (!el) return;
    const show = () => el.setAttribute("data-ready", "");
    const url = getComputedStyle(el.parentElement!).getPropertyValue("--scene").match(/url\("?([^")]+)/)?.[1];
    if (!url) return show();
    const img = new Image();
    img.onload = show;
    img.src = url;
    return () => {
      img.onload = null;
    };
  }, [scene]);

  return (
    <div className="sc-scene" data-scene={scene} aria-hidden>
      <div ref={art} className="sc-scene-art" />
      {scene === "battlefield" ? (
        <div className="sc-embers">
          {EMBERS.map((style, i) => (
            <span key={i} style={style} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
