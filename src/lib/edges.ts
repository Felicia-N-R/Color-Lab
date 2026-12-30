import { clamp } from "./color";
import type { Pixels } from "./measure";

const BACKGROUND = 0;
const UNSURE = 1;
const PERSON = 2;

/** Below this color difference, hair and background can't be told apart. */
const MIN_CONTRAST = 40;
/** Past this color difference, a pixel can't belong to the hair or skin next to it. */
const UNLIKE = 130;

/**
 * Cuts a person out along the true edge of their hair, and takes the old
 * background's color out of the edge. `outline` is a rough 0 to 255 mask, and
 * `reach` is how many pixels it may be off by.
 */
export function cleanEdge({ data, width, height }: Pixels, outline: ArrayLike<number>, reach: number): void {
  const size = width * height;
  const zone = new Uint8Array(size);
  for (let i = 0; i < size; i++) zone[i] = outline[i] >= 250 ? PERSON : outline[i] <= 5 ? BACKGROUND : UNSURE;

  const eachNeighbor = (i: number, visit: (j: number) => void) => {
    const x = i % width;
    if (x > 0) visit(i - 1);
    if (x < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < size - width) visit(i + width);
  };

  // Widen the unsure band on both sides of the rough outline.
  let front: number[] = [];
  for (let i = 0; i < size; i++) {
    let onBorder = zone[i] === UNSURE;
    if (!onBorder) {
      eachNeighbor(i, (j) => {
        if (zone[j] !== UNSURE && zone[j] !== zone[i]) onBorder = true;
      });
    }
    if (onBorder) front.push(i);
  }
  for (const i of front) zone[i] = UNSURE;
  for (let step = 0; step < reach; step++) {
    const next: number[] = [];
    for (const i of front) {
      eachNeighbor(i, (j) => {
        if (zone[j] === UNSURE) return;
        zone[j] = UNSURE;
        next.push(j);
      });
    }
    front = next;
  }

  const unsure: number[] = [];
  for (let i = 0; i < size; i++) if (zone[i] === UNSURE) unsure.push(i);

  /** Carries colors from one side into the band, one ring at a time. */
  const spread = (from: typeof BACKGROUND | typeof PERSON) => {
    const color = new Float32Array(size * 3);
    const distance = new Uint16Array(size);
    let ring = unsure.filter((i) => {
      let touches = false;
      eachNeighbor(i, (j) => {
        if (zone[j] === from) touches = true;
      });
      return touches;
    });
    for (let step = 1; ring.length; step++) {
      for (const i of ring) distance[i] = step;
      const next = new Set<number>();
      for (const i of ring) {
        let count = 0;
        eachNeighbor(i, (j) => {
          const known = zone[j] === from;
          if (!known && !(distance[j] > 0 && distance[j] < step)) {
            if (zone[j] === UNSURE && !distance[j]) next.add(j);
            return;
          }
          count++;
          for (let c = 0; c < 3; c++) color[i * 3 + c] += known ? data[j * 4 + c] : color[j * 3 + c];
        });
        for (let c = 0; c < 3; c++) color[i * 3 + c] /= count;
      }
      ring = [...next];
    }
    return { color, distance };
  };
  const person = spread(PERSON);
  const behind = spread(BACKGROUND);

  /** How much the background varies around a spot, as a color distance. */
  const busyAt = (i: number) => {
    const x = i % width;
    const y = Math.floor(i / width);
    const window = reach * 2;
    const sum = [0, 0, 0];
    const squares = [0, 0, 0];
    let count = 0;
    for (let v = Math.max(0, y - window); v <= Math.min(height - 1, y + window); v += 2) {
      for (let u = Math.max(0, x - window); u <= Math.min(width - 1, x + window); u += 2) {
        const j = v * width + u;
        if (zone[j] !== BACKGROUND) continue;
        count++;
        for (let c = 0; c < 3; c++) {
          sum[c] += data[j * 4 + c];
          squares[c] += data[j * 4 + c] ** 2;
        }
      }
    }
    if (!count) return Infinity;
    return Math.sqrt(sum.reduce((total, v, c) => total + Math.max(0, squares[c] / count - (v / count) ** 2), 0));
  };

  // How much of each pixel is person: where its color sits between the two sides.
  const share = new Float32Array(size);
  const trust = new Float32Array(size);
  for (let i = 0; i < size; i++) share[i] = zone[i] === PERSON ? 1 : 0;
  for (const i of unsure) {
    const near = person.distance[i];
    const far = behind.distance[i];
    if (!near || !far) {
      share[i] = near ? 1 : far ? 0 : outline[i] / 255;
      continue;
    }
    let along = 0;
    let apart = 0;
    let unlike = 0;
    for (let c = 0; c < 3; c++) {
      const gap = person.color[i * 3 + c] - behind.color[i * 3 + c];
      along += (data[i * 4 + c] - behind.color[i * 3 + c]) * gap;
      apart += gap * gap;
      unlike += (data[i * 4 + c] - person.color[i * 3 + c]) ** 2;
    }
    // Both ends of the band stay fixed, whatever the colors say.
    const across = far / (near + far);
    const fromColor = clamp(clamp((along / apart - 0.15) / 0.7, 0, 1), across * 4 - 3, across * 4);
    // Against a busy background colors mislead, so the outline decides, drawn in
    // a little. Anything that looks nothing like the person beside it still goes.
    const contrast = Math.sqrt(apart);
    trust[i] = contrast > MIN_CONTRAST ? clamp((contrast * 0.25 - busyAt(i)) / (contrast * 0.12), 0, 1) : 0;
    const alike = clamp((UNLIKE - Math.sqrt(unlike)) / 50, 0, 1);
    const fromOutline = clamp((outline[i] / 255 - 0.45) / 0.5, 0, 1) * alike;
    share[i] = trust[i] ? fromColor * trust[i] + fromOutline * (1 - trust[i]) : fromOutline;
  }

  // Keep only what is attached to the largest piece, which is the person.
  const piece = new Uint32Array(size);
  let largest = { id: 0, area: 0 };
  for (let start = 0, id = 0; start < size; start++) {
    if (piece[start] || share[start] < 0.25) continue;
    id++;
    piece[start] = id;
    const stack = [start];
    let area = 0;
    while (stack.length) {
      area++;
      eachNeighbor(stack.pop()!, (j) => {
        if (piece[j] || share[j] < 0.25) return;
        piece[j] = id;
        stack.push(j);
      });
    }
    if (area > largest.area) largest = { id, area };
  }
  for (let i = 0; i < size; i++) {
    let attached = piece[i] === largest.id;
    if (!attached && share[i] > 0 && !piece[i]) {
      eachNeighbor(i, (j) => {
        if (piece[j] === largest.id) attached = true;
      });
    }
    if (!attached) share[i] = 0;
  }

  // A light blur hides pixel noise, then the edge takes the person's own color.
  const smooth = unsure.map((i) => {
    let sum = share[i] * 2;
    let weight = 2;
    eachNeighbor(i, (j) => {
      sum += share[j];
      weight++;
    });
    return sum / weight;
  });
  for (let i = 0; i < size; i++) data[i * 4 + 3] = zone[i] === PERSON && share[i] ? 255 : 0;
  unsure.forEach((i, n) => {
    const near = person.distance[i];
    const inside = near ? clamp((behind.distance[i] / (near + behind.distance[i]) - 0.7) / 0.3, 0, 1) : 1;
    const own = near ? clamp((smooth[n] - 0.75) / 0.25, 0, 1) * trust[i] + inside * (1 - trust[i]) : 1;
    for (let c = 0; c < 3; c++) {
      data[i * 4 + c] = data[i * 4 + c] * own + person.color[i * 3 + c] * (1 - own);
    }
    data[i * 4 + 3] = smooth[n] * 255;
  });
}
