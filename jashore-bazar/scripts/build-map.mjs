// Builds src/data/map.json (SVG paths of the eight Jashore upazilas) from the geoBoundaries ADM3 file.
// Usage: node scripts/build-map.mjs path/to/geoBoundaries-BGD-ADM3_simplified.geojson
// Source: geoBoundaries / Bangladesh Bureau of Statistics, OCHA ROAP. CC BY 3.0 IGO.
import { readFileSync, writeFileSync } from 'node:fs';
import { topology } from 'topojson-server';
import { presimplify, simplify, quantile } from 'topojson-simplify';
import { feature } from 'topojson-client';

const IDS = {
  'Kotwali': 'sadar', 'Abhaynagar': 'abhaynagar', 'Bagher Para': 'bagherpara', 'Chaugachha': 'chaugachha',
  'Jhikargachha': 'jhikargachha', 'Keshabpur': 'keshabpur', 'Manirampur': 'manirampur', 'Sharsha': 'sharsha',
};
const W = 600, PAD = 6;
const src = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const inJashore = (g) => { const [x, y] = g.coordinates.flat(Infinity); return x > 88.7 && x < 89.7 && y > 22.6 && y < 23.6; };
const features = src.features.filter((f) => IDS[f.properties.shapeName] && inJashore(f.geometry));
if (features.length !== 8) throw new Error(`expected 8 upazilas, got ${features.length}`);

const k = Math.cos((23.1 * Math.PI) / 180);
const project = ([x, y]) => [x * k, -y];
let topo = presimplify(topology({ m: { type: 'FeatureCollection', features } }, 1e5));
topo = simplify(topo, quantile(topo, 0.72));
const shapes = feature(topo, topo.objects.m).features;

const rings = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((p) => p.map((r) => r.map(project)));
const all = shapes.flatMap((f) => rings(f.geometry).flat(2));
const minX = Math.min(...all.map((p) => p[0])), maxX = Math.max(...all.map((p) => p[0]));
const minY = Math.min(...all.map((p) => p[1])), maxY = Math.max(...all.map((p) => p[1]));
const s = (W - PAD * 2) / (maxX - minX);
const H = Math.ceil((maxY - minY) * s + PAD * 2);
const at = ([x, y]) => [+((x - minX) * s + PAD).toFixed(1), +((y - minY) * s + PAD).toFixed(1)];

const area = (r) => Math.abs(r.reduce((a, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return a + x * v - u * y; }, 0) / 2);
const inside = ([x, y], r) => r.reduce((c, [xi, yi], i) => { const [xj, yj] = r[(i + r.length - 1) % r.length]; return (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi ? !c : c; }, false);
const edge = ([x, y], r) => Math.min(...r.map(([ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, (y - ay - t * dy) * 1.0); }));
// The label sits at the point furthest from any border.
const labelPoint = (r) => { let best = [0, 0, -1]; const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += 4) for (let y = Math.min(...ys); y < Math.max(...ys); y += 4) if (inside([x, y], r)) { const d = edge([x, y], r); if (d > best[2]) best = [x, y, d]; } return best.slice(0, 2).map(Math.round); };

const upazilas = shapes.map((f) => {
  const polys = rings(f.geometry).map((p) => p.map((r) => r.map(at)));
  const big = polys.map((p) => p[0]).sort((a, b) => area(b) - area(a));
  const kept = polys.filter((p) => area(p[0]) > 30);
  const d = kept.map((p) => p.map((r) => 'M' + r.slice(0, -1).map((q) => q.join(' ')).join('L') + 'Z').join('')).join('');
  const [lx, ly] = labelPoint(big[0]);
  return { id: IDS[f.properties.shapeName], d, lx, ly };
});
writeFileSync(new URL('../src/data/map.json', import.meta.url), JSON.stringify({ w: W, h: H, upazilas }) + '\n');
console.log(`map.json ${W}x${H}, ${upazilas.reduce((n, u) => n + u.d.length, 0)} path chars`, upazilas.map((u) => `${u.id}@${u.lx},${u.ly}`).join(' '));
