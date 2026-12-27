// Vẽ phả đồ khổ lớn theo posterLayout (đơn vị mm). Dùng chung cho trình
// duyệt (printExport.renderPosterCanvas) và script xuất PNG bằng Node
// (@napi-rs/canvas) để hai đường vẽ giống hệt nhau. Lệnh CL 011 lần 3.
import type { Member } from '../types/genealogy';
import { posterGeom, posterSizeLabel, GEN_LABEL, type PosterGeom, type PosterLabel, type PosterLayout } from './posterLayout';
import { POSTER_FONTS } from './posterFonts';
import { anhCotCauDoi, COT_CAU_DOI_TRAI_B64, COT_CAU_DOI_PHAI_B64, giaiMaB64 } from './printAssets';

/** Nhãn đời ô ngang "ĐỜI N" một dòng, chữ trắng căn giữa nền đỏ (lệnh 023). */
export function drawGenLabel(ctx: CanvasRenderingContext2D, label: PosterLabel) {
  const w = label.w ?? GEN_LABEL.w, h = label.h ?? GEN_LABEL.h, r = GEN_LABEL.radiusMm;
  const x = label.cx - w / 2, y = label.cy - h / 2;
  ctx.save();
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${GEN_LABEL.fontMm}px "Be Vietnam Pro"`;
  ctx.fillText(`ĐỜI ${label.doi}`, label.cx, label.cy + GEN_LABEL.fontMm * 0.04);
  ctx.restore();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctx = any;


// Tiêu đề trên dải chiếu thư đỏ của ảnh nền không chữ: vẽ chữ vàng
// "GIA PHẢ DÒNG TỘC HỌ <họ của Cụ Tổ>" để bản chia sẻ không trống tên họ.
export interface PosterTextSettings {
  ten_ho?: string; cau_doi_trai?: string; cau_doi_phai?: string;
  calligraphyLeft?: string; calligraphyRight?: string;
  /** Khung in có sẵn chữ mặc định; chỉ phủ và vẽ lại phần người dùng tùy biến. */
  khungCoSanChu?: boolean;
}
export const DEFAULT_COUPLET_LEFT = 'Phúc Đức Tổ Tiên Gieo Trồng Từ Kiếp Trước';
export const DEFAULT_COUPLET_RIGHT = 'Nhân Tâm Con Cháu Bồi Đắp Mãi Về Sau';

const chuanHoaChuIn = (s?: string) => (s ?? '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('vi-VN');
/** Tên họ người dùng tự đặt; "MẪU" là giá trị mặc định của bản chia sẻ. */
function tenHoTuyChinh(text?: PosterTextSettings): string {
  const ten = chuanHoaChuIn(text?.ten_ho).replace(/^HỌ\s+/, '');
  return ten && ten !== 'MẪU' ? ten : '';
}
function cauDoiTuyChinh(giaTri: string | undefined, macDinh: string): string | null {
  if (giaTri === undefined) return null;
  return chuanHoaChuIn(giaTri) === chuanHoaChuIn(macDinh) ? null : giaTri.trim();
}
/**
 * Vẽ một dòng chữ uốn cong theo mặt giấy cuốn thư: mặt giấy võng cong,
 * giữa cao hơn hai đầu (cung lồi lên), nên từng ký tự đặt theo đường
 * parabol y = cy − sag·(1−u²) và xoay theo tiếp tuyến của cung, giống
 * chữ in sẵn trên khung. Hai dòng tiêu đề cong theo CÙNG một mặt giấy:
 * độ cong (bán kính) cố định nên sag tỉ lệ bình phương nửa bề rộng dòng
 * (dòng chính rộng 336mm võng ~6,2mm như chữ gốc; dòng họ hẹp hơn võng
 * ít hơn), không phải hai cung độc lập cùng sag. trackingMm là giãn chữ
 * thêm giữa các ký tự (dòng họ phụ). Dùng save/translate/rotate để
 * canvas và PdfCtx vector vẽ giống nhau.
 */
function veDongChuUonCong(
  ctx: Ctx, dong: string, cx: number, cy: number,
  geom: PosterGeom, trackingMm = 0,
) {
  const kyTu = [...dong.normalize('NFC')];
  const rong = kyTu.map((c) => ctx.measureText(c).width);
  const tracking = trackingMm * geom.kx;
  const tong = rong.reduce((s, w) => s + w, 0) + tracking * Math.max(kyTu.length - 1, 0);
  const nua = Math.max(tong / 2, 1);
  const nuaMm = tong / geom.kx / 2;
  const sag = Math.min(7, 0.00022 * nuaMm * nuaMm) * geom.ky;
  let x = cx - tong / 2;
  kyTu.forEach((c, i) => {
    const tamX = x + rong[i] / 2;
    const u = (tamX - cx) / nua; // −1 ở đầu trái, +1 ở đầu phải
    const y = cy - sag * (1 - u * u);
    // Tiếp tuyến dy/dx của cung tại vị trí ký tự.
    const goc = Math.atan((2 * sag * u) / nua);
    if (c !== ' ') {
      ctx.save();
      ctx.translate(tamX, y);
      ctx.rotate(goc);
      ctx.fillText(c, 0, 0);
      ctx.restore();
    }
    x += rong[i] + tracking;
  });
}
/** Câu đối thư pháp: viết hoa chữ đầu mỗi từ như chữ gốc trên khung. */
const dangThuPhap = (cau: string) =>
  cau.normalize('NFC').trim().split(/\s+/).filter(Boolean)
    .map((w) => w.charAt(0).toLocaleUpperCase('vi-VN') + w.slice(1).toLocaleLowerCase('vi-VN'))
    .join(' ');
// HL Thu phap: thư pháp bút lông Việt (bộ font người dùng cung cấp, subset
// nhúng trong printAssets) — nét gần chữ gốc trên khung nhất trong các font
// đã thử (Kolker/Comforter Brush OFL mỏng và nghiêng hơn hẳn).
const FONT_CAU_DOI = '"HL Thu Phap", "Kolker Brush", cursive';
const FONT_TIEU_DE = '"Playfair Display", Georgia, serif';
export function coChuTuyChinh(text?: PosterTextSettings): boolean {
  if (!text) return false;
  return !!tenHoTuyChinh(text)
    || cauDoiTuyChinh(text.cau_doi_trai || text.calligraphyLeft, DEFAULT_COUPLET_LEFT) !== null
    || cauDoiTuyChinh(text.cau_doi_phai || text.calligraphyRight, DEFAULT_COUPLET_RIGHT) !== null;
}
/**
 * Khung print-frame.webp gốc in sẵn "GIA PHẢ DÒNG TỘC" và câu đối mặc
 * định, hoa văn cuốn thư nguyên vẹn. Người dùng yêu cầu giữ nguyên nét
 * hoa văn như bản gốc đầu tiên: MỌI đường xuất in đều nạp khung gốc
 * 100%, không inpaint, không phủ mảng, không vẽ lại hoa văn. Tên họ tùy
 * biến chỉ thêm một dòng ở phần giấy trống ngay dưới tiêu đề gốc; câu
 * đối chỉ thay ở cột của bên được đổi (xóa chữ cũ bằng vệt nền giấy
 * thật sao chép từ vùng trống kề bên, giữ nguyên triện son).
 */
export function duongKhungIn(_text?: PosterTextSettings, _khungCoSanChu?: boolean): string[] {
  return ['/images/print-frame-hd.jpg', '/images/print-frame.webp'];
}

function veChuTuyChinhTrenKhungCoSanChu(ctx: Ctx, text: PosterTextSettings, geom: PosterGeom, frameImg?: unknown | null) {
  if (!coChuTuyChinh(text)) return;
  const tenHo = tenHoTuyChinh(text);
  const cauTraiMoi = cauDoiTuyChinh(text.cau_doi_trai || text.calligraphyLeft, DEFAULT_COUPLET_LEFT);
  const cauPhaiMoi = cauDoiTuyChinh(text.cau_doi_phai || text.calligraphyRight, DEFAULT_COUPLET_RIGHT);
  const { kx, ky } = geom;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Dòng tên họ ở phần giấy vàng trống ngay dưới "GIA PHẢ DÒNG TỘC" in
  // sẵn (đo trên khung gốc: chữ tiêu đề y135–155, dải đỏ đáy cuốn thư
  // bắt đầu y~180): tâm y168, cỡ 15mm, giãn chữ tới ~170mm, cong nhẹ
  // cùng mặt giấy. Không chạm tiêu đề, hoa văn hay hai trục cuốn thư.
  if (tenHo) {
    const dong = `HỌ ${tenHo}`;
    const datFont = (sMm: number) => { ctx.font = `800 ${sMm * kx}px ${FONT_TIEU_DE}`; };
    const rongMm = (sMm: number) => { datFont(sMm); return ctx.measureText(dong).width / kx; };
    let co = 15;
    while (co > 9 && rongMm(co) > 300) co -= 0.5;
    let gianMm = 0;
    if (dong.length > 1 && rongMm(co) < 170) {
      gianMm = Math.min((170 - rongMm(co)) / (dong.length - 1), 0.3 * co);
    }
    datFont(co);
    ctx.fillStyle = '#6d1414';
    veDongChuUonCong(ctx, dong, 1200 * kx, 168 * ky, geom, gianMm);
  }

  // Câu đối: bên chưa đổi giữ nguyên thư pháp gốc trong khung. Bên đã
  // đổi: phủ dải cột trống chữ (giữ triện) rồi vẽ câu mới bằng HL Thu
  // phap đúng tâm cột và bước dọc như gốc.
  const veCauDoiMoi = (cau: string, ben: 'trai' | 'phai') => {
    const cxMm = ben === 'trai' ? 98 : 2302;
    const x0Mm = ben === 'trai' ? 50 : 2255;
    // Chỉ phủ dải cột câu đối trống chữ (giữ triện) lên đúng cột này;
    // cuốn thư và phần khung còn lại nguyên vẹn ảnh gốc.
    const laPdf = !!(frameImg as { jpeg?: unknown } | null)?.jpeg;
    if (laPdf) {
      ctx.drawImage(
        { jpeg: giaiMaB64(ben === 'trai' ? COT_CAU_DOI_TRAI_B64 : COT_CAU_DOI_PHAI_B64), width: 162, height: 512 },
        x0Mm * kx, 90 * ky, 95 * kx, 300 * ky,
      );
    } else {
      const strip = anhCotCauDoi(ben);
      if (strip) ctx.drawImage(strip, x0Mm * kx, 90 * ky, 95 * kx, 300 * ky);
    }
    const tu = dangThuPhap(cau).split(' ').filter(Boolean);
    const buocMm = tu.length > 1 ? Math.min(29.5, 236 / (tu.length - 1)) : 29.5;
    const datFont = (sMm: number) => { ctx.font = `400 ${sMm * kx}px ${FONT_CAU_DOI}`; };
    let co = Math.min(26, buocMm * 0.95);
    datFont(co);
    while (co > 10 && Math.max(...tu.map((w) => ctx.measureText(w).width / kx), 0) > 58) {
      co -= 0.5;
      datFont(co);
    }
    ctx.fillStyle = '#7f1d1d';
    const y0 = 234 - ((tu.length - 1) * buocMm) / 2;
    tu.forEach((w, i) => ctx.fillText(w, cxMm * kx, (y0 + i * buocMm) * ky));
  };
  if (cauTraiMoi !== null) veCauDoiMoi(cauTraiMoi, 'trai');
  if (cauPhaiMoi !== null) veCauDoiMoi(cauPhaiMoi, 'phai');

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

// Ảnh nền trống chữ (017): app tự viết cuộn thư + câu đối đúng vị trí cuộn thư và cột câu đối.
export function drawPosterTitle(ctx: Ctx, members: Member[], text?: PosterTextSettings, geom: PosterGeom = posterGeom(), frameImg?: unknown | null) {
  const POSTER_TITLE_ZONE = geom.titleZone, POSTER_COUPLET_ZONE = geom.coupletZone;
  if (text?.khungCoSanChu) {
    veChuTuyChinhTrenKhungCoSanChu(ctx, text, geom, frameImg);
    return;
  }
  const root = [...members].sort((a, b) => a.doi - b.doi)[0];
  const surname = (text?.ten_ho?.trim() || (root?.ho_ten ?? '').trim().split(/\s+/)[0] || '').toUpperCase();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#7f1d1d';
  // Chữ chỉ trong phần giấy trơn giữa hai trục cuộn thư (POSTER_TITLE_ZONE,
  // x 1110-1310, y 125-195mm): Playfair Display 800, dòng chính vừa bề rộng
  // tối đa 190mm, dòng họ phụ cỡ 0,70 + giãn chữ tới ~58% bề ngang dòng
  // chính như trên khung có sẵn chữ; hai dòng cong cùng mặt giấy.
  const titleFont = (sMm: number) => { ctx.font = `800 ${sMm * geom.kx}px ${FONT_TIEU_DE}`; };
  const titleWidthMm = (t: string, sMm: number) => {
    titleFont(sMm);
    return ctx.measureText(t).width / geom.kx;
  };
  const fitTitle = (t: string, maxMm: number, startMm: number) => {
    let s = startMm;
    while (s > 10 && titleWidthMm(t, s) > maxMm) s -= 0.5;
    return s;
  };
  const line2 = surname ? `HỌ ${surname}` : '';
  const titleSize = fitTitle('GIA PHẢ DÒNG TỘC', POSTER_TITLE_ZONE.maxTextW / geom.kx, 28);
  const titleCx = (POSTER_TITLE_ZONE.x0 + POSTER_TITLE_ZONE.x1) / 2; // tâm ô giấy, lệch tâm khổ 10mm
  titleFont(titleSize);
  veDongChuUonCong(ctx, 'GIA PHẢ DÒNG TỘC', titleCx, POSTER_TITLE_ZONE.line1Y + 3 * geom.ky, geom);
  if (line2) {
    const targetMm = 0.58 * titleWidthMm('GIA PHẢ DÒNG TỘC', titleSize);
    let size2 = titleSize * 0.7;
    let trackingMm = 0;
    if (titleWidthMm(line2, size2) > targetMm) size2 = fitTitle(line2, targetMm, size2);
    else if (line2.length > 1) {
      trackingMm = Math.min((targetMm - titleWidthMm(line2, size2)) / (line2.length - 1), 0.24 * size2);
    }
    titleFont(size2);
    veDongChuUonCong(ctx, line2, titleCx, POSTER_TITLE_ZONE.line2Y + 3 * geom.ky, geom, trackingMm);
  }
  // Câu đối dọc thư pháp 2 bên: mỗi từ một dòng trong cột câu đối của khung.
  ctx.fillStyle = '#8f1d1d';
  const coupletWords = (t: string) => dangThuPhap(t).split(' ').filter(Boolean);
  const leftWords = coupletWords(text?.cau_doi_trai?.trim() || DEFAULT_COUPLET_LEFT);
  const rightWords = coupletWords(text?.cau_doi_phai?.trim() || DEFAULT_COUPLET_RIGHT);
  // Hai vế dùng chung cỡ chữ và bước dọc; từ rộng nhất vừa cột 62mm.
  const sharedStep = Math.min(72 * geom.ky, 600 * geom.ky / Math.max(leftWords.length, rightWords.length, 1));
  let sharedSize = Math.min(44 * geom.kx, sharedStep * 0.8);
  const widestCouplet = () => Math.max(
    ...[...leftWords, ...rightWords].map((w) => ctx.measureText(w).width), 0,
  );
  ctx.font = `400 ${sharedSize}px ${FONT_CAU_DOI}`;
  while (sharedSize > 12 * geom.kx && widestCouplet() > POSTER_COUPLET_ZONE.maxTextW - 4 * geom.kx) {
    sharedSize -= 1;
    ctx.font = `400 ${sharedSize}px ${FONT_CAU_DOI}`;
  }
  const couplet = (words: string[], cx: number) => {
    if (!words.length) return;
    const top = 300 * geom.ky, bottom = 900 * geom.ky, step = sharedStep;
    ctx.font = `400 ${sharedSize}px ${FONT_CAU_DOI}`;
    const y0 = (top + bottom) / 2 - ((words.length - 1) * step) / 2;
    words.forEach((w, i) => ctx.fillText(w, cx, y0 + i * step));
  };
  couplet(leftWords, POSTER_COUPLET_ZONE.leftCx);
  couplet(rightWords, POSTER_COUPLET_ZONE.rightCx);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

/**
 * Ngăn của từng người trong khối ghép dọc (anh Hán 16/12/2026: vạch mờ
 * chia ngăn từng người, vạch phải chuẩn). Mỗi người một ngăn cao đúng
 * phần tự nhiên của mình, cách nhau khe 2mm; vạch chia nằm chính giữa
 * khe (personTops[i] − 1), không cắt chữ người trên/người dưới.
 */
export function blockPersonSlots(box: { y: number; h: number; personTops: number[] }) {
  return box.personTops.map((top, i) => {
    const bottom = i + 1 < box.personTops.length ? box.personTops[i + 1] - 2 : box.y + box.h;
    return { top, height: bottom - top, dividerY: i > 0 ? top - 1 : null };
  });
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
  ctx.fillStyle = '#f7ead0';
  const geom = layout.geom;
  ctx.fillRect(0, 0, geom.w, geom.h);
  if (frameImg) ctx.drawImage(frameImg, 0, 0, geom.w, geom.h);
  drawPosterTitle(ctx, members, text, geom);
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
    // Khối ghép: vạch mờ chia ngăn từng người, nằm giữa khe 2mm giữa
    // hai ngăn (blockPersonSlots). Chữ vẽ riêng trong ngăn của từng
    // người, căn giữa ngăn — trước đây vẽ dồn một mạch nên chữ trôi
    // lên trên, vạch càng xuống càng lệch cắt vào tên, đáy ô thừa trống.
    const slots = blockPersonSlots(box);
    if (box.kind === 'block') {
      ctx.strokeStyle = '#b8ab98';
      ctx.lineWidth = 0.4;
      for (const slot of slots) {
        if (slot.dividerY === null) continue;
        ctx.beginPath();
        ctx.moveTo(box.x + 1, slot.dividerY);
        ctx.lineTo(box.x + box.w - 1, slot.dividerY);
        ctx.stroke();
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const personLines = box.persons.map((person) => {
      const ids = new Set([person.member.id, ...person.wives.map((w) => w.id)]);
      return box.textLines.filter((l) => ids.has(l.memberId));
    });
    personLines.forEach((lines, i) => {
      const slot = slots[i] ?? { top: box.y, height: box.h };
      const totalH = lines.reduce((s, l) => s + (l.lineHeightMm ?? l.fontMm * 1.25) + l.gapBeforeMm, 0);
      let cursor = slot.top + Math.max(2, (slot.height - totalH) / 2);
      for (const line of lines) {
        cursor += line.gapBeforeMm;
        const person = byId.get(line.memberId);
        const color =
          line.kind === 'placeholder' || line.kind === 'martyr' ? '#e60000'
          : line.kind === 'wife' || line.kind === 'note' ? '#1c1917'
          : person?.vai_tro === 'con_gai' ? '#0000cc'
          : line.kind === 'life' && person?.vai_tro === 'vo_dau' ? '#1c1917'
          : '#e60000';
        mmFont(fontSpec.weight, line.fontMm);
        ctx.fillStyle = color;
        ctx.fillText(line.text, box.x + box.w / 2, cursor + line.fontMm * fontSpec.capHeightEm + line.fontMm * 0.12);
        cursor += (line.lineHeightMm ?? line.fontMm * 1.25);
      }
    });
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

  // Nhãn đời ô ngang: toạ độ từ posterLayout (đã tránh chồng ô/line,
  // script kiem-pha-do kiểm cùng toạ độ này).
  for (const label of layout.labels) drawGenLabel(ctx, label);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Chân trang trong khung, phía trên viền hoa văn.
  mmFont(600, 5.5, 'Be Vietnam Pro');
  ctx.fillStyle = '#57534e';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Khổ ${posterSizeLabel(geom.w, geom.h)} cm • ${members.length} người • In ngày ${dateStr}`,
    geom.w / 2,
    geom.h - 38 * geom.ky, // trên viền hoa văn, dưới vùng cây
  );
  ctx.textAlign = 'left';
}
