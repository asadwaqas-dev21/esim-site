import { preload } from "react-dom";
import { markup } from "./raasta-markup";
import RaastaScripts from "./raasta-scripts";
import { SCRIPTS } from "./raasta-script-list";

// Every page of the store shares one document; the server shows the right view
// so a page opened directly never flashes the home page first.
const views = new Map<string, string>();
const forView = (view: string) => {
  let html = views.get(view);
  if (!html) {
    html = view === "home" ? markup : markup
      .replace('<div data-view="home">', '<div data-view="home" hidden>')
      .replace(`<div data-view="${view}" hidden>`, `<div data-view="${view}">`);
    views.set(view, html);
  }
  return html;
};

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// A country page starts with its heading and breadcrumb in the HTML; app.js fills in the rest.
const countryShell = (name: string) =>
  `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><i aria-hidden="true">›</i><a href="/destinations">Destinations</a><i aria-hidden="true">›</i><span aria-current="page">${escape(name)}</span></nav>` +
  `<div class="cpage"><div class="cvis" aria-hidden="true"></div><div class="cbox"><div class="chead"><div><h1 tabindex="-1">eSIM for ${escape(name)}</h1></div></div></div></div>`;

export default function RaastaPage({ view, country }: { view: string; country?: string }) {
  // Start downloading the page scripts with the HTML, before hydration asks for them.
  for (const src of SCRIPTS) preload(src, { as: "script" });
  let html = forView(view);
  if (country) html = html.replace('id="countryV"></div>', () => `id="countryV">${countryShell(country)}</div>`);
  return (
    <>
      <div style={{ display: "contents" }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
      <RaastaScripts />
    </>
  );
}
