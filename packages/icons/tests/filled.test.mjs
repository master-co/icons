import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from '../src/catalog.mjs';
import {draw} from '../src/drawings.mjs';
import {context, sizes, corners} from '../src/geometry.mjs';
import {strokeWidths, strokeRanges} from '../src/runtime.mjs';
import {simplifyNodes} from '../src/simplify.mjs';
import {offsetRegion, paintedRegion, pathKit} from '../src/occlusion.mjs';

const states = catalog.filter(entry => entry.styleOf && entry.category !== 'brands');
const closed = ([tag, attrs]) => tag !== 'path' || /z\s*$/i.test(attrs.d);
// The mirror of a skip-back control applies to its outline and its filled state alike.
const untransformed = nodes => nodes.map(([tag, {transform, ...attrs}]) => [tag, attrs]);
const empty = region => { const bounds = region.computeTightBounds(); return !(bounds.fRight > bounds.fLeft && bounds.fBottom > bounds.fTop); };

test('a filled state is named for the outline it fills and shares its concept', () => {
  assert.deepEqual(states.map(entry => entry.name).sort(), ['bookmark-filled', 'heart-filled', 'pause-filled', 'play-filled', 'record-filled', 'skip-back-filled', 'skip-forward-filled', 'star-filled', 'stop-filled']);
  for (const entry of states) {
    assert.equal(entry.name, `${entry.styleOf}-filled`);
    const outline = catalog.find(icon => icon.name === entry.styleOf);
    assert.ok(outline && !outline.styleOf, `${entry.name} fills an outline`);
    assert.equal(entry.concept, outline.concept);
    assert.equal(entry.category, outline.category);
    assert.equal(entry.component, `${outline.component.replace(/Icon$/, '')}FilledIcon`);
  }
  assert.equal(catalog.find(entry => entry.name === 'record').concept, 'record');
});

test('a filled state paints its outline\'s footprint once, at every corner and stroke width', () => {
  for (const entry of states) for (const size of sizes) for (const corner of corners) {
    const [min, max] = strokeRanges[size];
    for (const width of [undefined, ...strokeWidths.filter(value => value >= min && value <= max)]) {
      const g = width ? {...context(size, corner), stroke: width, variableStroke: true} : context(size, corner);
      const label = `${entry.name} ${size}/${corner}@${g.stroke}`;
      const outline = untransformed(draw(entry.styleOf, g)), solid = draw(entry.name, g);
      assert.equal(solid.length, outline.length, label);
      // Fills carry no stroke and open strokes no fill, so no area is painted twice.
      for (const [index, [, attrs]] of solid.entries()) {
        if (closed(outline[index])) assert.ok(attrs.fill === 'currentColor' && attrs.stroke === 'none', label);
        else assert.ok(!attrs.fill || attrs.fill === 'none', label);
      }
      // The published fill matches the outline painted solid within a hundredth of a unit.
      const expected = paintedRegion(outline.map(node => closed(node) ? [node[0], {...node[1], fill: 'currentColor'}] : node), g);
      const actual = paintedRegion(untransformed(simplifyNodes(solid)), g);
      const grownExpected = offsetRegion(expected, .01), grownActual = offsetRegion(actual, .01);
      try {
        assert.ok(expected.op(grownActual, pathKit.PathOp.DIFFERENCE) && empty(expected), `${label}: outline paints outside the filled state`);
        assert.ok(actual.op(grownExpected, pathKit.PathOp.DIFFERENCE) && empty(actual), `${label}: filled state grows past the outline`);
      } finally { for (const region of [expected, actual, grownExpected, grownActual]) region.delete(); }
    }
  }
});

test('a filled state is its own collection card, not a brand artwork switch', async () => {
  const {collectionCards} = await import('../../../scripts/lib/collection-cards.mjs');
  const cards = new Map(collectionCards(catalog).map(card => [card.name, card]));
  for (const entry of states) {
    assert.ok(cards.has(entry.name) && cards.has(entry.styleOf), entry.name);
    assert.equal(cards.get(entry.name).outline, undefined, entry.name);
    assert.equal(cards.get(entry.styleOf).outline, undefined, entry.styleOf);
  }
});
