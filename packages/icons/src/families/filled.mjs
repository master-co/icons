import { paintedRegion, regionPathData } from '../occlusion.mjs';
import { n } from '../geometry.mjs';
import { coreDrawings } from './core.mjs';
import { bookmark } from './files.mjs';
import { media } from './media.mjs';

// A filled state is its outline master with the closed shapes painted solid.
// Each closed shape becomes one fill whose edge is the outline's painted edge
// at the same corner and stroke width: the centerline grown by half a stroke,
// round joins at a soft or rounded corner, miters at a sharp one. Toggling an
// icon between its two states therefore never changes its footprint. Open
// strokes, such as the bar of a skip control, stay strokes of the outline's
// weight. One paint per area: a translucent color cannot darken an inner band
// where a fill and a stroke would overlap, and a CSS stroke width cannot grow
// the solid shape.

// Skia leaves a segment a ten-thousandth of a unit long where a join's arc meets
// an edge. Drop any segment that ends where it starts; a closed contour keeps
// no zero-length piece.
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 5e-4;
function tidy(d) {
  let out = '', at, start;
  for (const [, command, body] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const v = (body.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
    if (command === 'Z') { out += 'Z'; at = start; continue; }
    const size = command === 'M' || command === 'L' ? 2 : command === 'Q' ? 4 : 6;
    for (let i = 0; i < v.length; i += size) {
      const points = [];
      for (let k = 0; k < size; k += 2) points.push([v[i + k], v[i + k + 1]]);
      const to = points.at(-1);
      if (command === 'M' && i === 0) { start = at = to; out += `M${to.join(' ')}`; continue; }
      if (points.every(point => near(point, at))) continue;
      out += (command === 'M' ? 'L' : command) + points.map(point => point.join(' ')).join(' ');
      at = to;
    }
  }
  return out;
}

const closed = ([tag, attrs]) => tag === 'rect' || tag === 'circle' || tag === 'ellipse' || (tag === 'path' && /z\s*$/i.test(attrs.d));

export function filled(nodes, g) {
  const half = g.stroke / 2, round = g.corner !== 'sharp';
  return nodes.map(node => {
    const [tag, attrs, children] = node;
    if (children) throw new Error('A filled state needs leaf geometry');
    if (!closed(node)) return node;
    const { transform, ...shape } = attrs;
    const paint = { fill: 'currentColor', stroke: 'none', ...(transform ? { transform } : {}) };
    if (tag === 'circle') return ['circle', { cx: shape.cx, cy: shape.cy, r: n(shape.r + half), ...paint }];
    if (tag === 'rect') {
      const radius = shape.rx ? shape.rx + half : round ? half : 0;
      return ['rect', { x: n(shape.x - half), y: n(shape.y - half), width: n(shape.width + 2 * half), height: n(shape.height + 2 * half), rx: n(radius), ...paint }];
    }
    const region = paintedRegion([[tag, { ...shape, fill: 'currentColor' }]], g);
    try {
      return ['path', { d: tidy(regionPathData(region)), ...paint, 'fill-rule': region.getFillTypeString() }];
    } finally { region.delete(); }
  });
}

const of = drawing => g => filled(drawing(g), g);

export const filledDrawings = {
  'play-filled': of(media.play),
  'pause-filled': of(media.pause),
  'stop-filled': of(media.stop),
  'skip-forward-filled': of(media['skip-forward']),
  'skip-back-filled': of(media['skip-back']),
  'record-filled': of(media.record),
  'heart-filled': of(coreDrawings.heart),
  'star-filled': of(coreDrawings.star),
  'bookmark-filled': of(bookmark),
};
