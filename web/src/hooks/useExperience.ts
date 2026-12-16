import { useEffect } from "react";
import { usePreferences } from "../stores/preferences";
import { soundtrack } from "../engine/audio/sound";
export function useExperience(game?: string) {
  const { theme, accent, music } = usePreferences();
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: light)");
    function apply() {
      document.documentElement.dataset.mode =
        theme === "system" ? (media.matches ? "light" : "dark") : theme;
      document.documentElement.style.setProperty("--highlight", accent);
    }
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme, accent]);
  useEffect(() => {
    if (game && music) return soundtrack(game);
  }, [game, music]);
}
export async function fullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen();
  const root = document.documentElement;
  if (root.classList.contains("focus")) {
    root.classList.remove("focus");
    return;
  }
  try {
    await root.requestFullscreen();
  } catch {
    root.classList.add("focus");
  }
}
