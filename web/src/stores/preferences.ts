import { create } from "zustand";
import { persist } from "zustand/middleware";
type Preferences = {
  theme: "dark" | "light" | "system";
  accent: string;
  music: boolean;
  particles: boolean;
};
export const usePreferences = create<Preferences>()(
  persist(
    () =>
      ({
        theme: "dark",
        accent: "#c6abff",
        music: false,
        particles: true,
      }) as Preferences,
    { name: "duoplay-preferences" },
  ),
);
