"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

/** Chart + canvas colors per mode (CSS handles the rest via [data-theme]).
 *  Both palettes validated for contrast on their surfaces. */
const palettes = {
  dark: {
    ink: "#f4f4f2", ink2: "#b8b9b4", muted: "#7d7f7a", grid: "#24262c", baseline: "#34373f",
    s1: "#3987e5", s2: "#199e70", s3: "#c98500", s4: "#9085e9",
    bad: "#e66767", good: "#22b322",
    surface2: "#1a1c21", edge: "#34373f", nodeBorder: "#0a0b0d",
    tiles: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    typeColors: { 101: "#3987e5", 102: "#e66767", 103: "#c98500", 104: "#199e70", 201: "#9085e9", 202: "#d55181", 301: "#d95926", 401: "#86b6ef" } as Record<number, string>,
  },
  light: {
    ink: "#0b0b0b", ink2: "#52514e", muted: "#898781", grid: "#e1e0d9", baseline: "#c3c2b7",
    s1: "#2a78d6", s2: "#1baf7a", s3: "#eda100", s4: "#4a3aa7",
    bad: "#d03b3b", good: "#006300",
    surface2: "#f3f3f0", edge: "#c3c2b7", nodeBorder: "#fcfcfb",
    tiles: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    typeColors: { 101: "#2a78d6", 102: "#d03b3b", 103: "#c98500", 104: "#008300", 201: "#4a3aa7", 202: "#d55181", 301: "#d95926", 401: "#256abf" } as Record<number, string>,
  },
};

type Mode = "dark" | "light";
type Ctx = { mode: Mode; toggle: () => void; c: (typeof palettes)["dark"] };
const ThemeCtx = createContext<Ctx>({ mode: "dark", toggle: () => {}, c: palettes.dark });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("dark");

  useEffect(() => {
    const saved = (localStorage.getItem("prahari-theme") as Mode) || "dark";
    setMode(saved);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    localStorage.setItem("prahari-theme", mode);
  }, [mode]);

  return (
    <ThemeCtx.Provider value={{ mode, toggle: () => setMode((m) => (m === "dark" ? "light" : "dark")), c: palettes[mode] }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export const useTheme = () => useContext(ThemeCtx);
