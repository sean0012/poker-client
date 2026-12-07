type Point = { x: number; y: number };

export const preparationDuration = 15500;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const mix = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export function preparationStage(time: number) {
  if (time < 0) return 'Waiting for both players';
  if (time < 5000) return 'Dealer spreading the full deck in rows from Ace to 10';
  if (time < 6500) return 'Dealer gathering the cards';
  if (time < 9000) return 'Dealer shuffling the deck';
  if (time < 10500) return 'Dealer placing the starting chip stacks side by side';
  if (time < 12000) return 'Dealer comparing the heights of the starting chip stacks';
  if (time < preparationDuration) return 'Dealer distributing chips to both players';
  return 'Preparation complete';
}

// All movement uses one timeline, so held objects and hands stay together.
export function drawDealerScene(
  ctx: CanvasRenderingContext2D,
  time: number,
  deckSize: number,
  chips: readonly number[],
  seat: number | null,
) {
  const flipped = seat === 2;
  const t = time / 1000;
  const home = [{ x: 142, y: 282 }, { x: 158, y: 310 }];
  const pile = { x: 290, y: 285 };
  let hands = [...home];

  function rounded(x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function ellipse(x: number, y: number, rx: number, ry: number, fill: string) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }

  function text(value: string, x: number, y: number, size: number, color: string) {
    ctx.save(); ctx.translate(x, y);
    // Mirror placement for seat 2, but keep text readable.
    if (flipped) ctx.scale(-1, 1);
    ctx.font = `500 ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillStyle = color; ctx.fillText(value, 0, 0); ctx.restore();
  }

  function card(point: Point, rank: number | null, scale = 1, angle = 0) {
    ctx.save(); ctx.translate(point.x, point.y); ctx.rotate(angle); ctx.scale(scale, scale);
    rounded(-18, -25, 36, 50, 4, '#061c23');
    rounded(-18, -28, 36, 50, 4, rank === null ? '#254c61' : '#faf4df', '#9fafa8');
    if (rank === null) {
      rounded(-13, -23, 26, 40, 2, '#1b384d', '#6e9fba');
      ctx.strokeStyle = '#8ab8bf'; ctx.beginPath();
      ctx.moveTo(0, -15); ctx.lineTo(8, -3); ctx.lineTo(0, 10); ctx.lineTo(-8, -3); ctx.closePath(); ctx.stroke();
    } else {
      text(rank === 1 ? 'A' : String(rank), 0, 1, 14, '#173d38');
      ellipse(0, 12, 2, 2, '#b89756');
    }
    ctx.restore();
  }

  function deck(point: Point, count = 6, angle = 0) {
    for (let i = 0; i < count; i++) card({ x: point.x, y: point.y - i * 2 }, null, 1, angle);
  }

  const maxChips = Math.max(1, ...chips);
  // A shared scale preserves relative heights, including unequal starting balances.
  const chipStep = Math.min(4, 85 / maxChips);
  const stackHeight = (count: number) => count * chipStep;
  function stack(point: Point, count: number) {
    const height = stackHeight(count);
    if (!count) return;
    ellipse(point.x, point.y + 5, 29, 9, '#092922');
    rounded(point.x - 23, point.y - height, 46, height, 2, '#408d79');
    ctx.fillStyle = '#d3dbc2';
    for (const offset of [-17, -3, 11]) ctx.fillRect(point.x + offset, point.y - height, 5, height);
    // Subpixel layers are sampled instead of allocating one object per chip.
    ctx.strokeStyle = '#173e34'; ctx.lineWidth = 1;
    for (let y = 0; y < height; y += Math.max(2, chipStep)) {
      ctx.beginPath(); ctx.moveTo(point.x - 23, point.y - y); ctx.lineTo(point.x + 23, point.y - y); ctx.stroke();
    }
    ellipse(point.x, point.y - height, 23, 7, '#a2d3b8');
    ellipse(point.x, point.y - height, 16, 4, '#367d68');
  }

  ctx.save();
  ctx.clearRect(0, 0, 800, 500);
  const background = ctx.createLinearGradient(0, 0, 0, 500);
  background.addColorStop(0, '#15232e'); background.addColorStop(1, '#080f19');
  ctx.fillStyle = background; ctx.fillRect(0, 0, 800, 500);
  if (flipped) { ctx.translate(800, 0); ctx.scale(-1, 1); }

  ellipse(448, 397, 310, 63, '#050c12');
  rounded(148, 100, 600, 338, 135, '#0b1821', '#53636b');
  rounded(159, 104, 578, 318, 125, '#675b44');
  const felt = ctx.createLinearGradient(0, 110, 0, 412);
  felt.addColorStop(0, '#234f49'); felt.addColorStop(1, '#102f2c');
  ctx.fillStyle = felt; ctx.beginPath(); ctx.roundRect(168, 113, 560, 297, 118); ctx.fill();
  ctx.strokeStyle = '#79978255'; ctx.beginPath(); ctx.roundRect(188, 131, 520, 260, 105); ctx.stroke();

  const nearSeat = seat === 2 ? 2 : 1;
  const farSeat = nearSeat === 1 ? 2 : 1;
  for (const [player, y] of [[farSeat, 158], [nearSeat, 378]]) {
    ellipse(460, y, 58, 17, '#0c252444');
    ctx.strokeStyle = '#9bb5a04d'; ctx.beginPath(); ctx.ellipse(460, y, 58, 17, 0, 0, Math.PI * 2); ctx.stroke();
    text(`PLAYER ${player}`, 460, y === 158 ? 87 : 460, 11, '#b4c9c3');
  }

  const rows = Math.max(1, Math.ceil(deckSize / 10));
  const cardScale = Math.min(1, 148 / (rows * 57));
  const rowGap = 57 * cardScale;
  function spreadPoint(index: number): Point {
    const column = flipped ? 9 - index % 10 : index % 10;
    return { x: 263 + column * 43, y: 255 - (rows - 1) * rowGap / 2 + Math.floor(index / 10) * rowGap };
  }

  if (t >= 0 && t < 6.5) {
    const spreading = t < 5;
    const sweep = clamp((t - 0.7) / 3.2);
    const gather = ease((t - 5.25) / 1.25);
    // Once rows become smaller than a pixel, draw only distinct visible rows.
    const rowStride = Math.max(1, Math.ceil(1 / rowGap));
    for (let row = 0; row < rows; row += rowStride) {
      for (let column = 0; column < 10; column++) {
        const index = row * 10 + column;
        if (index >= deckSize) continue;
        const target = spreadPoint(index);
        const amount = spreading ? ease((sweep * (1 + 1 / 12) - index / deckSize) * 12) : 1 - gather;
        const position = mix(pile, target, amount);
        card(position, amount > 0.75 ? column + 1 : null, 1 + (cardScale - 1) * amount);
      }
    }
    const index = Math.min(deckSize - 1, Math.floor(sweep * deckSize));
    const edge = spreadPoint(index);
    if (t < 4.2) {
      hands = [mix(home[0], { x: edge.x + 17 * cardScale, y: edge.y + 9 }, ease(t / 0.7)), { x: pile.x - 23, y: pile.y }];
    } else if (spreading) {
      hands = [mix({ x: edge.x + 17 * cardScale, y: edge.y + 9 }, home[0], ease((t - 4.2) / 0.6)), home[1]];
    } else {
      const reach = ease((t - 5) / 0.25);
      hands = [mix(mix(home[0], { x: 238, y: 260 }, reach), { x: pile.x - 23, y: pile.y }, gather), mix(mix(home[1], { x: 677, y: 260 }, reach), { x: pile.x + 23, y: pile.y }, gather)];
    }
  } else if (t >= 6.5 && t < 9) {
    const cycle = (t - 6.5) / 2.5;
    const separation = Math.sin(Math.PI * cycle) * 45;
    const riffle = Math.sin(cycle * Math.PI * 12) * Math.sin(Math.PI * cycle);
    const left = { x: pile.x - separation, y: pile.y - 8 + riffle * 9 };
    const right = { x: pile.x + separation, y: pile.y - 8 - riffle * 9 };
    deck(left, 3, -separation / 270); deck(right, 3, separation / 270);
    hands = [mix({ x: left.x - 22, y: left.y }, home[0], ease((t - 8.65) / 0.35)), mix({ x: right.x + 22, y: right.y }, home[1], ease((t - 8.65) / 0.35))];
  } else {
    deck(pile);
  }

  if (t >= 9) {
    const source = [{ x: 146, y: 295 }, { x: 146, y: 325 }];
    const comparison = [{ x: 443, y: 300 }, { x: 517, y: 300 }];
    const destinations = chips.map((_, index) => ({ x: 460, y: index + 1 === nearSeat ? 378 : 158 }));
    const take = ease((t - 9) / 1.5);
    const deliver = ease((t - 12) / 2);
    const retract = ease((t - 14) / 1.5);
    hands = chips.map((count, index) => {
      const position = t < 12 ? mix(source[index], comparison[index], take) : mix(comparison[index], destinations[index], deliver);
      position.y -= Math.sin(Math.PI * (t < 12 ? take : deliver)) * 24;
      stack(position, count);
      const grip = { x: position.x + (index === 0 ? -26 : 26), y: position.y - stackHeight(count) / 2 };
      if (t >= 10.5 && t < 12) {
        // Both palms rise from the same baseline to each stack's actual top.
        const measure = Math.sin(Math.PI * clamp((t - 10.5) / 1.5));
        grip.y = position.y - stackHeight(count) * measure - 8;
      }
      return mix(grip, home[index], retract);
    });
  }

  // Compact standing body, with articulated telescopic arms above the felt.
  ellipse(108, 374, 43, 13, '#020810');
  for (const x of [89, 116]) {
    rounded(x, 319, 12, 43, 6, '#718894', '#b4c8cf');
    rounded(x - 8, 357, 26, 12, 5, '#273e4d', '#8faab4');
  }
  const metal = ctx.createLinearGradient(72, 0, 145, 0);
  metal.addColorStop(0, '#526d7c'); metal.addColorStop(0.45, '#d5e4e7'); metal.addColorStop(1, '#5d7887');
  ctx.fillStyle = metal; ctx.beginPath(); ctx.roundRect(75, 244, 65, 84, [20, 20, 28, 28]); ctx.fill();
  rounded(89, 263, 36, 36, 12, '#193746');
  ellipse(107, 280, 6, 6, '#a6f5de');
  rounded(100, 231, 16, 18, 6, '#708995');
  const nod = t >= 10.5 && t < 12 ? Math.sin((t - 10.5) / 1.5 * Math.PI) * 8 : 0;
  ctx.save(); ctx.translate(0, nod);
  rounded(72, 194, 74, 47, 19, '#bccfd5', '#f0faf8');
  rounded(81, 205, 60, 23, 10, '#102732');
  rounded(99, 214, 13, 3, 1, '#a2ffe8'); rounded(120, 214, 13, 3, 1, '#a2ffe8');
  ctx.restore();

  for (let index = 0; index < 2; index++) {
    const shoulder = { x: index === 0 ? 81 : 138, y: 258 };
    const hand = hands[index];
    const elbow = { x: shoulder.x + (hand.x - shoulder.x) * 0.48, y: Math.max(shoulder.y, hand.y) + 24 + index * 8 };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [color, width] of [['#101e2b', 14], ['#809ba8', 10], ['#d5e3e6', 3]] as const) {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(elbow.x, elbow.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
    }
    ellipse(shoulder.x, shoulder.y, 8, 8, '#435c6c'); ellipse(elbow.x, elbow.y, 6, 6, '#8fb0bd');
    rounded(hand.x - 9, hand.y - 6, 18, 13, 5, '#d2e1e5', '#5c8190');
    ctx.strokeStyle = '#c7dce0'; ctx.lineWidth = 3;
    for (const offset of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(hand.x + offset, hand.y + 3); ctx.lineTo(hand.x + offset, hand.y + 11); ctx.lineTo(hand.x + offset + (index === 0 ? 3 : -3), hand.y + 14); ctx.stroke();
    }
  }
  ctx.restore();
}
