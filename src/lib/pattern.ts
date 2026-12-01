import { sprites, type SpriteName } from './sprites';

/** One pixel of an icon is 2 CSS px everywhere on the site, including this background. */
const UNIT = 2;
const TILE = { width: 288, height: 192 };

// Two staggered rows of three. The last icon of the second row straddles the tile edge,
// so it is drawn on both sides and the repeat joins up.
const placements: { name: SpriteName; x: number; y: number }[] = [
  { name: 'cv', x: 32, y: 32 },
  { name: 'arcade', x: 128, y: 32 },
  { name: 'passport', x: 224, y: 32 },
  { name: 'lego', x: 80, y: 128 },
  { name: 'notes', x: 176, y: 128 },
  { name: 'kit', x: 272, y: 128 },
  { name: 'kit', x: -16, y: 128 },
];

/** The repeating background tile as an SVG mask, containing only the ink or only the accent pixels. */
export function patternSvg(layer: 'ink' | 'accent'): string {
  const mark = layer === 'ink' ? '#' : 'o';
  let d = '';
  for (const { name, x, y } of placements) {
    sprites[name].forEach((row, rowIndex) => {
      // Merge each horizontal run of pixels into one rectangle.
      for (const run of row.matchAll(new RegExp(`${mark === '#' ? '#' : 'o'}+`, 'g'))) {
        d += `M${x + run.index * UNIT} ${y + rowIndex * UNIT}h${run[0].length * UNIT}v${UNIT}h-${run[0].length * UNIT}z`;
      }
    });
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE.width}" height="${TILE.height}" viewBox="0 0 ${TILE.width} ${TILE.height}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}
