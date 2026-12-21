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
    const sx = sourceW / POSTER_MM.w;
    const sy = sourceH / POSTER_MM.h;
    const border = POSTER_ZONES.border;
    const bx = border * sx;
    const by = border * sy;
    const headerHeightMm = POSTER_ZONES.titleH;
    const headerSourceH = Math.min(sourceH, headerHeightMm * sy);
    const headerDestW = POSTER_MM.w;
    const headerDestH = headerSourceH / sy;
    const headerX = (canvasWidthMm - headerDestW) / 2;

    // Giữ nguyên nguyên bản dải đầu trang (cuốn thư + đôi rồng + hoa văn)
    // ở giữa canvas; tuyệt đối không kéo giãn cụm trang trí theo khổ mới.
    ctx.drawImage(frame, 0, 0, sourceW, headerSourceH,
      headerX, 0, headerDestW, headerDestH);

    // Khung viền co giãn theo toàn bộ trang: vẽ đủ bốn cạnh bằng hai nét
    // trang trí liên tục. Không dùng cạnh đứng ngắn của ảnh gốc để kéo dãn.
    ctx.save();
    ctx.strokeStyle = '#8b4a32';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(border / 2, border / 2,
      canvasWidthMm - border, canvasHeightMm - border);
    ctx.strokeStyle = '#c08a55';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(border + 2, border + 2,
      canvasWidthMm - 2 * (border + 2), canvasHeightMm - 2 * (border + 2));
    // Nét hoa văn mảnh ở bốn góc để nối khung mới với phong cách khung gốc.
    const corner = 24;
    for (const x of [border + 3, canvasWidthMm - border - 3]) {
      for (const y of [border + 3, canvasHeightMm - border - 3]) {
        ctx.beginPath();
        ctx.arc(x, y, corner / 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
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
