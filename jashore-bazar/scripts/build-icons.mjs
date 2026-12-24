// Builds public/icons.svg (one sprite), public/map.svg and copies the fonts. Run after changing the lists below.
// Icons: Phosphor (MIT). Font: Anek Bangla (OFL).
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
const root = new URL('..', import.meta.url);
const R = 'magnifying-glass map-pin map-trifold plus house squares-four chat-circle-dots user user-circle heart bell phone whatsapp-logo share-network flag clock eye camera camera-plus gear-six sign-out trash pencil-simple check check-circle warning shield-check caret-right caret-left caret-down x sliders-horizontal star list translate moon sun lock-simple tag bed shower ruler calendar-blank gauge handshake megaphone chart-bar users prohibit arrow-clockwise pause play copy download-simple image question link device-mobile arrow-left arrow-up key note-pencil bookmark-simple facebook-logo dots-three storefront'.split(' ');
const F = 'house magnifying-glass chat-circle-dots user-circle heart seal-check paper-plane-right star bookmark-simple bell'.split(' ');
const D = 'buildings motorcycle device-mobile laptop armchair t-shirt cow tree-palm wrench briefcase soccer-ball storefront flower drop needle cookie basket'.split(' ');
const read = (style, n) => readFileSync(new URL(`node_modules/@phosphor-icons/core/assets/${style}/${n}${style === 'regular' ? '' : '-' + style}.svg`, root), 'utf8').replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');
const sym = (id, body) => `<symbol id="${id}" viewBox="0 0 256 256">${body}</symbol>`;
const out = [...R.map((n) => sym(n, read('regular', n))), ...F.map((n) => sym(`${n}-fill`, read('fill', n))), ...D.map((n) => sym(`${n}-duo`, read('duotone', n)))];
writeFileSync(new URL('public/icons.svg', root), `<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor">${out.join('')}</svg>\n`);
const map = JSON.parse(readFileSync(new URL('src/data/map.json', root), 'utf8'));
writeFileSync(new URL('public/map.svg', root), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${map.w} ${map.h}">${map.upazilas.map((u) => `<path id="${u.id}" d="${u.d}"/>`).join('')}</svg>\n`);
mkdirSync(new URL('public/fonts/', root), { recursive: true });
for (const s of ['bengali', 'latin']) copyFileSync(new URL(`node_modules/@fontsource-variable/anek-bangla/files/anek-bangla-${s}-wght-normal.woff2`, root), new URL(`public/fonts/anek-${s}.woff2`, root));
copyFileSync(new URL('node_modules/@fontsource-variable/anek-bangla/LICENSE', root), new URL('public/fonts/OFL.txt', root));
console.log(out.length, 'icons');
