export interface LayoutCell {
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}

export interface CollageLayout {
  id: string;
  label: string;
  cols: number;
  rows: number;
  cells: LayoutCell[];
}

function L(id: string, label: string, cols: number, rows: number, cells: LayoutCell[]): CollageLayout {
  return { id, label, cols, rows, cells };
}

export const LAYOUTS: CollageLayout[] = [
  L('single',        'Single',        1, 1, [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
  ]),
  L('duo-h',         '2 Columns',     2, 1, [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 1 },
  ]),
  L('duo-v',         '2 Rows',        1, 2, [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
  ]),
  L('trio-h',        '3 Columns',     3, 1, [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 0, colSpan: 1, rowSpan: 1 },
  ]),
  L('left-feature',  'Feature Left',  2, 2, [
    { col: 0, row: 0, colSpan: 1, rowSpan: 2 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 1, colSpan: 1, rowSpan: 1 },
  ]),
  L('right-feature', 'Feature Right', 2, 2, [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 2 },
  ]),
  L('grid-4',        '2×2 Grid',      2, 2, [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 1, colSpan: 1, rowSpan: 1 },
  ]),
  L('top-feature',   'Feature Top',   3, 2, [
    { col: 0, row: 0, colSpan: 3, rowSpan: 1 },
    { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 1, colSpan: 1, rowSpan: 1 },
  ]),
  L('grid-6',        '3×2 Grid',      3, 2, [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 1, colSpan: 1, rowSpan: 1 },
  ]),
  L('grid-9',        '3×3 Grid',      3, 3, [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 0, row: 2, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 2, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 2, colSpan: 1, rowSpan: 1 },
  ]),
];

export interface Rect { x: number; y: number; w: number; h: number; }

export function getCellRect(
  cell: LayoutCell,
  layout: CollageLayout,
  canvasW: number,
  canvasH: number,
  gap: number,
): Rect {
  const usableW = canvasW - gap * (layout.cols + 1);
  const usableH = canvasH - gap * (layout.rows + 1);
  const colW = usableW / layout.cols;
  const rowH = usableH / layout.rows;
  return {
    x: gap + cell.col * (colW + gap),
    y: gap + cell.row * (rowH + gap),
    w: cell.colSpan * colW + (cell.colSpan - 1) * gap,
    h: cell.rowSpan * rowH + (cell.rowSpan - 1) * gap,
  };
}

function drawImageCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, r: Rect): void {
  const srcRatio = img.naturalWidth / img.naturalHeight;
  const dstRatio = r.w / r.h;
  let sx: number, sy: number, sw: number, sh: number;
  if (srcRatio > dstRatio) {
    sh = img.naturalHeight; sw = sh * dstRatio;
    sx = (img.naturalWidth - sw) / 2; sy = 0;
  } else {
    sw = img.naturalWidth; sh = sw / dstRatio;
    sx = 0; sy = (img.naturalHeight - sh) / 2;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, r.x, r.y, r.w, r.h);
  ctx.restore();
}

export function renderCollage(
  canvas: HTMLCanvasElement,
  images: (HTMLImageElement | null)[],
  layout: CollageLayout,
  gap: number,
  bgColor: string,
): void {
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width, H = canvas.height;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, W, H);

  const isDark = bgColor === '#000000' || bgColor.toLowerCase() === '#000';
  const placeholderFill = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(28,25,23,0.05)';
  const placeholderStroke = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(28,25,23,0.15)';
  const plusStroke = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(28,25,23,0.2)';

  layout.cells.forEach((cell, i) => {
    const r = getCellRect(cell, layout, W, H, gap);
    const img = images[i];

    if (img) {
      drawImageCover(ctx, img, r);
    } else {
      ctx.fillStyle = placeholderFill;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = placeholderStroke;
      ctx.lineWidth = Math.max(1, W * 0.001);
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      ctx.setLineDash([]);

      const iconSize = Math.min(r.w, r.h) * 0.18;
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      ctx.strokeStyle = plusStroke;
      ctx.lineWidth = Math.max(1.5, iconSize * 0.1);
      ctx.beginPath();
      ctx.moveTo(cx - iconSize / 2, cy); ctx.lineTo(cx + iconSize / 2, cy);
      ctx.moveTo(cx, cy - iconSize / 2); ctx.lineTo(cx, cy + iconSize / 2);
      ctx.stroke();
    }
  });
}

export const OUTPUT_SIZES: Record<string, [number, number]> = {
  square:    [1200, 1200],
  landscape: [1600, 1200],
  portrait:  [1200, 1600],
  wide:      [1920, 1080],
};

export const ASPECT_LABELS: Record<string, string> = {
  square:    '1:1',
  landscape: '4:3',
  portrait:  '3:4',
  wide:      '16:9',
};
