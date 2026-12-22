// Each script uses globals from the one before it. They download in parallel
// (page.tsx preloads them with the HTML) and run in this order (async = false).
export const SCRIPTS = [
  "/raasta/qrcode.min.js",
  "/raasta/geo.js",
  "/raasta/locale.js",
  "/raasta/api.js",
  "/raasta/globe.js",
  "/raasta/app.js",
];
