"use client";

import { useEffect } from "react";

// Loaded one after another: each script uses globals from the one before it.
const SCRIPTS = [
  "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js",
  "/raasta/geo.js",
  "/raasta/api.js",
  "/raasta/globe.js",
  "/raasta/app.js",
];

const load = (src: string) =>
  new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Could not load ${src}`));
    document.body.appendChild(s);
  });

export default function RaastaScripts() {
  useEffect(() => {
    const w = window as Window & { __raasta?: boolean };
    if (w.__raasta) return; // effects run twice in dev; start the app once
    w.__raasta = true;
    SCRIPTS.reduce((p, src) => p.then(() => load(src)), Promise.resolve()).catch(console.error);
  }, []);
  return null;
}
