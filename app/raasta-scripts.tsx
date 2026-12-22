"use client";

import { useEffect } from "react";
import { SCRIPTS } from "./raasta-script-list";

export default function RaastaScripts() {
  useEffect(() => {
    const w = window as Window & { __raasta?: boolean };
    if (w.__raasta) return; // effects run twice in dev; start the app once
    w.__raasta = true;
    for (const src of SCRIPTS) {
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onerror = () => console.error(`Could not load ${src}`);
      document.body.appendChild(s);
    }
  }, []);
  return null;
}
