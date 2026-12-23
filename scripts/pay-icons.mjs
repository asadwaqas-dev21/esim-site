// Builds the payment logos in public/pay/ that the footer shows.
// Run after changing an icon:  node scripts/pay-icons.mjs
//
// Apple, Google and PayPal come from Iconsax (iconsax-react, MIT).
// Iconsax has no Visa or Mastercard mark, so Visa uses the Simple Icons path (CC0)
// and Mastercard is its two-circle mark, drawn here.
import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import iconsax from "iconsax-react";

const out = new URL("../public/pay/", import.meta.url);
fs.mkdirSync(out, { recursive: true });
const write = (name, svg) => fs.writeFileSync(new URL(name, out), svg + "\n");

const fromIconsax = (Icon, color) => {
  const svg = renderToStaticMarkup(createElement(Icon, { size: 24, color, variant: "Bold" }));
  return svg.includes("xmlns=") ? svg : svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
};

write("apple.svg", fromIconsax(iconsax.Apple, "#000000"));
write("google.svg", fromIconsax(iconsax.Google, "#4285F4"));
write("paypal.svg", fromIconsax(iconsax.Paypal, "#003087"));

write("visa.svg", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 8 24 8"><path fill="#1A1F71" d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"/></svg>');

write("mastercard.svg", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 38 24"><clipPath id="l"><circle cx="14" cy="12" r="9"/></clipPath><circle cx="24" cy="12" r="9" fill="#F79E1B"/><circle cx="14" cy="12" r="9" fill="#EB001B"/><circle cx="24" cy="12" r="9" fill="#FF5F00" clip-path="url(#l)"/></svg>');

console.log("wrote", fs.readdirSync(out).join(", "));
