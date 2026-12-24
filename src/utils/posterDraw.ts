// Vẽ phả đồ khổ lớn theo posterLayout (đơn vị mm). Dùng chung cho trình
// duyệt (printExport.renderPosterCanvas) và script xuất PNG bằng Node
// (@napi-rs/canvas) để hai đường vẽ giống hệt nhau. Lệnh CL 011 lần 3.
import type { Member } from '../types/genealogy';
import { POSTER_MM, POSTER_ZONES, POSTER_TITLE_ZONE, POSTER_COUPLET_ZONE, type PosterLayout } from './posterLayout';
import { POSTER_FONTS } from './posterFonts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctx = any;


// Tiêu đề trên dải chiếu thư đỏ của ảnh nền không chữ: vẽ chữ vàng
// "GIA PHẢ DÒNG TỘC HỌ <họ của Cụ Tổ>" để bản chia sẻ không trống tên họ.
export interface PosterTextSettings { ten_ho?: string; cau_doi_trai?: string; cau_doi_phai?: string }
export const DEFAULT_COUPLET_LEFT = 'Phúc Đức Tổ Tiên Gieo Trồng Từ Kiếp Trước';
export const DEFAULT_COUPLET_RIGHT = 'Nhân Tâm Con Cháu Bồi Đắp Mãi Về Sau';
// Ảnh nền trống chữ (017): app tự viết cuộn thư + câu đối đúng vị trí cuộn thư và cột câu đối.
export function drawPosterTitle(ctx: Ctx, members: Member[], text?: PosterTextSettings, canvasWidthMm: number = POSTER_MM.w) {
  const titleCx = canvasWidthMm / 2;
  ctx.save();
  ctx.fillStyle = '#7f1d1d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Typography trang trong: chu serif dam, ky tu dung thang; chi uon nhe duong chan.
  const drawGentleArc = (value: string, cy: number, radius: number, maxWidth: number, fontSize: number) => {
    const family = '"Georgia", "Times New Roman", "Noto Serif", serif';
    ctx.font = `700 ${fontSize}px ${family}`;
    const chars = Array.from(value);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const naturalWidth = widths.reduce((a, b) => a + b, 0);
    const scale = Math.min(1, maxWidth / naturalWidth);
    const advances = widths.map((w) => w * scale);
    const totalWidth = advances.reduce((a, b) => a + b, 0);
    let x = -totalWidth / 2;
    chars.forEach((ch, index) => {
      const advance = advances[index];
      const centerX = x + advance / 2;
      const y = cy + radius - Math.sqrt(Math.max(0, radius * radius - centerX * centerX));
      ctx.save();
      ctx.translate(titleCx + centerX, y);
      ctx.scale(scale, 1);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      x += advance;
    });
  };

  // Hai dong can giua tren mat giay cuon thu, cung cong rat nhe va dong deu.
  const titleW = Math.min(POSTER_TITLE_ZONE.maxTextW, 176);
  drawGentleArc('GIA PHẢ DÒNG TỘC', POSTER_TITLE_ZONE.line1Y + 1, 780, titleW, 27);
  drawGentleArc('HỌ LÊ CÔNG', POSTER_TITLE_ZONE.line2Y - 1, 780, titleW, 29);

  // Cau doi doc hai ben giu nguyen vi tri va noi dung.
  ctx.fillStyle = '#b91c1c';
  const words = (value: string) => value.trim().split(/\\s+/).filter(Boolean);
  const leftWords = words(text?.cau_doi_trai?.trim() || DEFAULT_COUPLET_LEFT);
  const rightWords = words(text?.cau_doi_phai?.trim() || DEFAULT_COUPLET_RIGHT);
  const coupletSize = (items: string[]) => {
    if (!items.length) return 40;
    const step = Math.min(72, 600 / items.length);
    let size = Math.min(40, step * 0.72);
    do {
      ctx.font = `600 ${size}px "Barlow Semi Condensed", "Be Vietnam Pro", sans-serif`;
      if (Math.max(...items.map((w) => ctx.measureText(w.toUpperCase()).width)) <= POSTER_COUPLET_ZONE.maxTextW) break;
      size -= 2;
    } while (size > 18);
    return size;
  };
  const sharedSize = Math.min(coupletSize(leftWords), coupletSize(rightWords));
  const drawCouplet = (items: string[], cx: number) => {
    if (!items.length) return;
    const top = 300, bottom = 900, step = Math.min(72, (bottom - top) / items.length);
    ctx.font = `600 ${sharedSize}px "Barlow Semi Condensed", "Be Vietnam Pro", sans-serif`;
    const y0 = (top + bottom) / 2 - ((items.length - 1) * step) / 2;
    items.forEach((word, index) => ctx.fillText(word.toUpperCase(), cx, y0 + index * step));
  };
  drawCouplet(leftWords, POSTER_COUPLET_ZONE.leftCx);
  drawCouplet(rightWords, canvasWidthMm - POSTER_COUPLET_ZONE.leftCx);
  ctx.restore();
}

export function drawPoster(
  ctx: Ctx,
  layout: PosterLayout,
  members: Member[],
  frameImg: unknown | null,
  dateStr: string,
  text?: PosterTextSettings,
) {
  const fontSpec = POSTER_FONTS[layout.font];
  const canvasWidthMm = layout.zone.x + layout.zone.w + POSTER_ZONES.coupletRight;
  const canvasHeightMm = layout.zone.y + layout.zone.h + POSTER_ZONES.footerH + POSTER_ZONES.border;
  // Nen giay co mo rong theo kich thuoc thuc cua cay; khong keo gian khung goc.
  ctx.fillStyle = '#f7ead0';
  ctx.fillRect(0, 0, canvasWidthMm, canvasHeightMm);
  // Chi dung dai trang tri dau trang cua anh goc, can giua; phan than khung
  // de nen giay thoang de so do co the mo rong tu nhien.
  if (frameImg) {
    const img = frameImg as HTMLImageElement;
    const sourceW = img.naturalWidth || img.width;
    const sourceH = img.naturalHeight || img.height;
    // Cắt đúng chiều cao tương ứng với tỷ lệ vùng tiêu đề (rộng 2400mm × cao titleH).
    // Không lấy theo tỷ lệ chiều cao toàn poster vì sẽ cắt mất phần dưới cuốn thư/rồng.
    const headerSourceH = Math.max(1, Math.min(sourceH, Math.round(sourceW * POSTER_ZONES.titleH / POSTER_MM.w)));
    ctx.drawImage(
      img, 0, 0, sourceW, headerSourceH,
      (canvasWidthMm - POSTER_MM.w) / 2, 0, POSTER_MM.w, POSTER_ZONES.titleH,
    );
  }
  // Vien mong bao quanh toan bo pha do, khong lam thay doi ti le hoa tiet dau trang.
  ctx.strokeStyle = '#b98a55';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(8, 8, canvasWidthMm - 16, canvasHeightMm - 16);
  drawPosterTitle(ctx, members, text, canvasWidthMm);
  const mmFont = (weight: number, mm: number, family = fontSpec.family) => {
    ctx.font = `${weight} ${mm}px "${family}", "Be Vietnam Pro", sans-serif`;
  };

  // Line gấp khúc vuông góc, vẽ trước ô. Nét 1,2mm đỏ đậm; nối theo mẹ đứt nét cam.
  ctx.lineCap = 'square';
  for (const line of layout.lines) {
    ctx.beginPath();
    for (const seg of line.segments) {
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
    }
    ctx.lineWidth = 1.2;
    if (line.motherLink) {
      ctx.strokeStyle = '#ea580c';
      ctx.setLineDash([4, 3]);
    } else {
      ctx.strokeStyle = '#b91c1c';
      ctx.setLineDash([]);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Ô/khối: nền trắng ngà đặc, viền đỏ; chồng đỏ, vợ đen, con gái xanh dương.
  const byId = new Map(members.map((m) => [m.id, m]));
  for (const box of layout.boxes) {
    ctx.fillStyle = '#fffdf5';
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = box.doi <= 4 ? 0.7 : 0.5;
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.fill();
    ctx.stroke();
    if (box.kind === 'block') {
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 0.35;
      for (let i = 1; i < box.personTops.length; i++) {
        const y = box.personTops[i] - 1;
        ctx.beginPath();
        ctx.moveTo(box.x + 1, y);
        ctx.lineTo(box.x + box.w - 1, y);
        ctx.stroke();
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    let cursor = box.y + 2; // đệm trên 2mm khớp linesHeightMm
    for (const line of box.textLines) {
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
    ctx.textAlign = 'left';
  }

  // Huy hiệu số đời trên đầu mỗi khung (bổ sung 012): tròn đỏ chữ trắng,
  // đường kính 5mm, chỉ số đời; chữ số cao ~3mm (Be Vietnam Pro cap 0,74em
  // × 4,1mm ≈ 3,03mm), đậm 700 — đúng weight printExport đã nạp/kiểm font.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const badge of layout.badges) {
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(badge.cx, badge.cy, badge.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    mmFont(700, 4.1, 'Be Vietnam Pro');
    ctx.fillText(String(badge.doi), badge.cx, badge.cy + 1.52);
  }

  // Nhãn đời: toạ độ từ posterLayout (đã tránh chồng ô/line, script kiểm
  // kiem-pha-do kiểm cùng toạ độ này).
  ctx.textAlign = 'center';
  for (const label of layout.labels) {
    const { cx, cy } = label;
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(cx, cy, label.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    mmFont(700, 4.2, 'Be Vietnam Pro');
    ctx.fillText('ĐỜI', cx, cy - 0.5);
    mmFont(800, 7, 'Be Vietnam Pro');
    ctx.fillText(String(label.doi), cx, cy + 6.5);
  }
  ctx.textAlign = 'left';

  // Chân trang trong khung, phía trên viền hoa văn.
  mmFont(600, 5.5, 'Be Vietnam Pro');
  ctx.fillStyle = '#57534e';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Phả đồ trực quan • ${members.length} người • ${(canvasWidthMm / 10).toFixed(1)} × ${(canvasHeightMm / 10).toFixed(1)} cm • In ngày ${dateStr}`,
    canvasWidthMm / 2,
    canvasHeightMm - 28,
  );
  ctx.textAlign = 'left';
}
