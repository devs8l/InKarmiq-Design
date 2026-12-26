// Where each sign number and planet name goes on the 500x500 North Indian chart,
// so names never run over the lines.
const TOP = 15;
const BOTTOM = 485;

const CENTRES = Object.freeze({
  1: [250, 124], 2: [132, 50], 3: [60, 132], 4: [122, 250], 5: [60, 368], 6: [132, 450],
  7: [250, 376], 8: [368, 450], 9: [440, 368], 10: [378, 250], 11: [440, 132], 12: [368, 50],
});

export const NUMBER_POSITIONS = Object.freeze({
  1: [250, 232], 2: [132, 119], 3: [119, 133], 4: [233, 251], 5: [119, 368], 6: [132, 382],
  7: [250, 269], 8: [368, 382], 9: [381, 368], 10: [267, 251], 11: [381, 133], 12: [368, 119],
});

const DIAMONDS = new Set([1, 4, 7, 10]);
const TOP_TRIANGLES = new Set([2, 12]);
const BOTTOM_TRIANGLES = new Set([6, 8]);

/** Full names while they fit, then two-letter names, then two columns. */
export function houseLayout(house, count) {
  const [cx, cy] = CENTRES[house];
  const roomy = DIAMONDS.has(house) ? 5 : 3;
  const short = count > roomy;
  const columns = count > 4 && short ? 2 : 1;
  const rows = Math.ceil(count / columns);
  const fontSize = short ? 14 : 16;
  const step = short ? 18 : 21;
  const height = (rows - 1) * step;
  const half = fontSize / 2 + 3;
  let top = cy - height / 2;
  if (TOP_TRIANGLES.has(house)) top = Math.max(TOP + half, top);
  if (BOTTOM_TRIANGLES.has(house)) top = Math.min(BOTTOM - half - height, top);
  const items = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const alone = columns === 2 && i === count - 1 && count % 2 === 1;
    const dx = columns === 2 && !alone ? (i % 2 ? 19 : -19) : 0;
    return { x: cx + dx, y: top + row * step };
  });
  return { items, fontSize, short };
}

export function chartName(name, short) {
  const plain = String(name).replace(/^Mean /, '');
  return short && /^[A-Za-z]/.test(plain) ? plain.slice(0, 2) : plain;
}
