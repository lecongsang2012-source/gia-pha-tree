// Vẽ "Xuất bản in gia phả" hàng ngang (lệnh CL 012) theo posterRowLayout,
// đơn vị mm. Dùng chung trình duyệt + script xuất PNG Node để giống hệt.
// Cách vẽ ô/nhãn/chân trang như bản theo cành 011 (posterDraw), chỉ khác
// line: nét 0,9mm, đỏ/xanh xen kẽ theo nhà, nối theo mẹ đứt nét cam.
import type { Member } from '../types/genealogy';
import { POSTER_MM, POSTER_ZONES } from './posterLayout';
import { ROW_GAPS, type RowLayout } from './posterRowLayout';
import { POSTER_FONTS } from './posterFonts';
import { drawPosterTitle, type PosterTextSettings } from './posterDraw';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctx = any;

export function drawRowPoster(
  ctx: Ctx,
  layout: RowLayout,
  members: Member[],
  frameImg: unknown | null,
  dateStr: string,
  text?: PosterTextSettings,
  canvasWidthMm: number = POSTER_MM.w,
  canvasHeightMm: number = POSTER_MM.h,
  backgroundPattern: CanvasImageSource | null = null,
) {
  const fontSpec = POSTER_FONTS[layout.font];
  // Nền giấy cổ + hoa văn gốc dạng pattern lặp nhẹ trên toàn bộ ảnh khổ lớn.
  ctx.fillStyle = '#f7ead0';
  ctx.fillRect(0, 0, canvasWidthMm, canvasHeightMm);
  if (backgroundPattern) {
    const pattern = ctx.createPattern(backgroundPattern, 'repeat');
    if (pattern) {
      // Thu nhỏ họa tiết để nền có vân tinh tế, không lấn át chữ và đường nối.
      pattern.setTransform(new DOMMatrix().scale(0.16, 0.16));
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, canvasWidthMm, canvasHeightMm);
    }
  }
  if (frameImg) {
    const frame = frameImg as HTMLImageElement;
    const sourceW = frame.naturalWidth || frame.width;
    const sourceH = frame.naturalHeight || frame.height;
    const sourcePerMm = sourceW / POSTER_MM.w;
    const borderMm = POSTER_ZONES.border;
    const borderPx = Math.max(1, Math.round(borderMm * sourcePerMm));
    const originalWmm = POSTER_MM.w;
    const originalHmm = POSTER_MM.h;
    const left = (canvasWidthMm - originalWmm) / 2;

    // 1) Bốn dải viền được cắt riêng từ ảnh khung gốc và lặp theo chiều dài.
    // Không kéo giãn khung 240×120; mỗi viên gạch giữ nguyên tỷ lệ gốc.
    const makeTile = (sx: number, sy: number, sw: number, sh: number) => {
      const tile = document.createElement('canvas');
      tile.width = Math.max(1, sw);
      tile.height = Math.max(1, sh);
      const tileCtx = tile.getContext('2d');
      if (tileCtx) tileCtx.drawImage(frame, sx, sy, sw, sh, 0, 0, tile.width, tile.height);
      return tile;
    };
    const horizontalSourceW = Math.min(96, sourceW - 2 * borderPx);
    const verticalSourceH = Math.min(96, sourceH - 2 * borderPx);
    const topTile = makeTile(borderPx, 0, horizontalSourceW, borderPx);
    const bottomTile = makeTile(borderPx, sourceH - borderPx, horizontalSourceW, borderPx);
    const leftTile = makeTile(0, borderPx, borderPx, verticalSourceH);
    const rightTile = makeTile(sourceW - borderPx, borderPx, borderPx, verticalSourceH);

    const drawRepeated = (tile: HTMLCanvasElement, x: number, y: number, w: number, h: number, horizontal: boolean) => {
      const pattern = ctx.createPattern(tile, horizontal ? 'repeat-x' : 'repeat-y');
      if (pattern) {
        pattern.setTransform(new DOMMatrix().scale(1 / (frameImg ? ((frameImg as HTMLImageElement).naturalWidth || (frameImg as HTMLImageElement).width) / POSTER_MM.w : 1)));
        ctx.save();
        ctx.fillStyle = pattern;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      }
    };

    // Nền và hoa văn đã được phủ ở trên; đặt các dải viền sát mép canvas.
    drawRepeated(topTile, borderMm, 0, canvasWidthMm - 2 * borderMm, borderMm, true);
    drawRepeated(bottomTile, borderMm, canvasHeightMm - borderMm, canvasWidthMm - 2 * borderMm, borderMm, true);
    drawRepeated(leftTile, 0, borderMm, borderMm, canvasHeightMm - 2 * borderMm, false);
    drawRepeated(rightTile, canvasWidthMm - borderMm, borderMm, borderMm, canvasHeightMm - 2 * borderMm, false);

    // 2) Bốn góc giữ nguyên từ ảnh gốc, không bị kéo méo.
    ctx.drawImage(frame, 0, 0, borderPx, borderPx, 0, 0, borderMm, borderMm);
    ctx.drawImage(frame, sourceW - borderPx, 0, borderPx, borderPx,
      canvasWidthMm - borderMm, 0, borderMm, borderMm);
    ctx.drawImage(frame, 0, sourceH - borderPx, borderPx, borderPx,
      0, canvasHeightMm - borderMm, borderMm, borderMm);
    ctx.drawImage(frame, sourceW - borderPx, sourceH - borderPx, borderPx, borderPx,
      canvasWidthMm - borderMm, canvasHeightMm - borderMm, borderMm, borderMm);

    // 3) Cụm cuốn thư + hai rồng là một thành phần độc lập ở đầu trang.
    // Chỉ giữ chiều rộng gốc 2400mm và căn giữa; không co giãn theo cây.
    const headerSourceH = Math.min(sourceH - 2 * borderPx, Math.round((POSTER_ZONES.titleH - borderMm) * sourcePerMm));
    const headerDestH = headerSourceH / sourcePerMm;
    ctx.drawImage(
      frame,
      borderPx, borderPx, sourceW - 2 * borderPx, headerSourceH,
      left + borderMm, borderMm,
      originalWmm - 2 * borderMm, headerDestH,
    );
  }
  drawPosterTitle(ctx, members, text, canvasWidthMm);
  const mmFont = (weight: number, mm: number, family = fontSpec.family) => {
    ctx.font = `${weight} ${mm}px "${family}", "Be Vietnam Pro", sans-serif`;
  };

  // Line gấp khúc vuông góc, vẽ trước ô.
  ctx.lineCap = 'square';
  for (const line of layout.lines) {
    ctx.beginPath();
    for (const seg of line.segments) {
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
    }
    ctx.lineWidth = ROW_GAPS.lineWidth;
    ctx.strokeStyle = line.color;
    ctx.setLineDash(line.motherLink ? [4, 3] : []);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Ô: nền trắng ngà đặc, viền đỏ; chồng đỏ, vợ đen, con gái xanh dương.
  // Ô cùng hàng cao bằng nhau (layout đã cho h = chiều cao hàng).
  const byId = new Map(members.map((m) => [m.id, m]));
  for (const box of layout.boxes) {
    ctx.fillStyle = '#fffdf5';
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = box.doi <= 4 ? 0.7 : 0.5;
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.fill();
    ctx.stroke();
    // Khối cột dọc: chia chiều cao theo nội dung từng người (không chia đều —
    // người có vợ nhiều dòng hơn, chia đều làm chữ tràn đáy ô, vd
    // một ô vợ chồng đời sâu tràn năm 2004 ra ngoài, 14/12).
    // Phần tự nhiên = tổng dòng + đệm 4mm; chiều cao dư của hàng chia tỉ lệ.
    const personLines = box.persons.map((person) => {
      const ids = new Set([person.member.id, ...person.wives.map((w) => w.id)]);
      return box.textLines.filter((l) => ids.has(l.memberId));
    });
    const natural = personLines.map(
      (lines) => 4 + lines.reduce((s, l) => s + l.fontMm * 1.25 + l.gapBeforeMm, 0),
    );
    const naturalTotal = natural.reduce((a, b) => a + b, 0) + (box.persons.length - 1) * 2;
    const slotScale = box.kind === 'block' && naturalTotal > 0 ? box.h / naturalTotal : 1;
    const slotTops: number[] = [];
    const slotHeights: number[] = [];
    {
      let acc = box.y;
      natural.forEach((h, i) => {
        if (i > 0) acc += 2 * slotScale;
        slotTops.push(acc);
        slotHeights.push(h * slotScale);
        acc += h * slotScale;
      });
    }
    if (box.kind === 'block') {
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 0.35;
      for (let i = 1; i < slotTops.length; i++) {
        const y = slotTops[i] - 1 * slotScale;
        ctx.beginPath();
        ctx.moveTo(box.x + 1, y);
        ctx.lineTo(box.x + box.w - 1, y);
        ctx.stroke();
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    // Chữ căn giữa chiều cao ô (ô cùng hàng cao bằng nhau); khối cột dọc
    // chia chiều cao theo nội dung từng người, chữ căn giữa phần của mình.
    const drawLines = (lines: typeof box.textLines, top: number, slotH: number) => {
      const totalH = lines.reduce((sum, l) => sum + l.fontMm * 1.25 + l.gapBeforeMm, 0);
      let cursor = top + Math.max(2, (slotH - totalH) / 2);
      for (const line of lines) {
        cursor += line.gapBeforeMm;
        const person = byId.get(line.memberId);
        const color =
          line.kind === 'placeholder' ? '#e60000'
          : line.kind === 'wife' ? '#1c1917'
          : person?.vai_tro === 'con_gai' ? '#0000cc'
          : line.kind === 'life' && person?.vai_tro === 'vo_dau' ? '#1c1917'
          : '#e60000';
        mmFont(fontSpec.weight, line.fontMm);
        ctx.fillStyle = color;
        ctx.fillText(line.text, box.x + box.w / 2, cursor + line.fontMm * fontSpec.capHeightEm + line.fontMm * 0.12);
        cursor += line.fontMm * 1.25;
      }
    };
    if (box.kind === 'block') {
      personLines.forEach((lines, i) => drawLines(lines, slotTops[i], slotHeights[i]));
    } else {
      drawLines(box.textLines, box.y, box.h);
    }
    ctx.textAlign = 'left';
  }

  // Nhãn đời 2 dòng ở làn trái (toạ độ layout đã tránh chồng ô/line).
  ctx.textAlign = 'center';
  for (const label of layout.labels) {
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(label.cx, label.cy, label.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    mmFont(700, 4.2, 'Be Vietnam Pro');
    ctx.fillText('ĐỜI', label.cx, label.cy - 0.5);
    mmFont(800, 7, 'Be Vietnam Pro');
    ctx.fillText(String(label.doi), label.cx, label.cy + 6.5);
  }
  ctx.textAlign = 'left';

  // Chân trang trong khung, phía trên viền hoa văn.
  mmFont(600, 5.5, 'Be Vietnam Pro');
  ctx.fillStyle = '#57534e';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Khổ ${Math.round(canvasWidthMm / 10)}×${Math.round(canvasHeightMm / 10)} cm • ${members.length} người • In ngày ${dateStr}`,
    canvasWidthMm / 2,
    canvasHeightMm - 38,
  );
  ctx.textAlign = 'left';
}
