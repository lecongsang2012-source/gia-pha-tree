// Thẻ "Xuất bản in gia phả" (mục 1 hộp In ấn) vẽ theo kiểu mới (anh Hán
// 25/12: "Sửa thẳng thẻ cũ", "bản cũ xấu. làm như bản mới em"): cùng bố cục,
// line gọn, ô ngang đời 5–6, chữ "Giỗ", huy hiệu đời, ô chú thích như thẻ
// Bản in 120×240 mới; vẫn xuất ảnh JPEG như cũ. printExport.renderHardPrintCanvas
// chỉ gọi sang đây.
import type { Member } from '../../../types/genealogy';
import { membersForPrint } from '../../../utils/printVisibility';
import { KHUNG_IN_CO_SAN_CHU, POSTER_MM, posterGeom, posterSizeLabel } from '../../../utils/posterLayout';
import { POSTER_FONTS } from '../../../utils/posterFonts';
import type { RowLayout } from '../../../utils/posterRowLayout';
import { xepBanInVr6, VR6 } from './kieuVr6';
import { veBanInVr6 } from './veVr6';
import { duongKhungIn } from '../../../utils/posterDraw';
import { napFontChuIn } from '../../../utils/printAssets';

export interface TuyChonAnhVr6 {
  calligraphyLeft?: string;
  calligraphyRight?: string;
  targetWidth?: number;
  ten_ho?: string; cau_doi_trai?: string; cau_doi_phai?: string;
  posterWmm?: number; posterHmm?: number;
}

/** Ảnh khung nét (anh cung cấp sau, ≥9600px); chưa có thì dùng khung thường. */
const KHUNG = ['/images/print-frame-hd.jpg', '/images/print-frame.webp'];
void KHUNG;
const KEY_LAP = 'gia_pha_vr6_nguoi_lap';
const KEY_THU = 'gia_pha_vr6_nguoi_thu_thap';

// Xếp chỗ mất vài giây; ảnh xem trước nhỏ và file đầy đủ dùng chung kết quả
// khi dữ liệu không đổi.
let nho: { khoa: string; layout: RowLayout } | null = null;
export function xepCoNho(members: Member[], size: { posterWmm?: number; posterHmm?: number } = {}): RowLayout {
  const khoa = JSON.stringify(members) + `|${size.posterWmm ?? ''}x${size.posterHmm ?? ''}`;
  if (nho?.khoa !== khoa) nho = { khoa, layout: xepBanInVr6(members, size).layout };
  return nho.layout;
}

function taiAnh(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function docTen(key: string): string {
  try { return localStorage.getItem(key) ?? ''; } catch { return ''; }
}

export async function veAnhBanInGiaPha(allMembers: Member[], opts?: TuyChonAnhVr6) {
  const members = membersForPrint(allMembers);
  const PX = POSTER_MM.pxPerMm; // 4px/mm
  const geom = posterGeom(opts);
  const W = geom.w * PX;
  const H = geom.h * PX;
  const scale = opts?.targetWidth ? opts.targetWidth / W : 1;
  const layout = xepCoNho(members, opts);
  const spec = POSTER_FONTS[layout.font];
  // Font chưa tải được thì báo lỗi, không vẽ font dự phòng (lệnh 012 bước 6).
  try {
    const nap = await Promise.all([
      document.fonts.load(`${spec.weight} 40px "${spec.family}"`),
      document.fonts.load(`600 40px "${VR6.uiFamily}"`),
      document.fonts.load(`700 40px "Be Vietnam Pro"`),
      napFontChuIn().then(() => document.fonts.load(`400 40px "HL Thu Phap"`)),
    ]);
    if (nap.some((f) => f.length === 0) || !document.fonts.check(`${spec.weight} 40px "${spec.family}"`)) throw new Error();
  } catch {
    throw new Error('Chưa tải được font in, thử lại');
  }
  let khung: HTMLImageElement | null = null;
  for (const src of duongKhungIn(opts, KHUNG_IN_CO_SAN_CHU)) { khung = await taiAnh(src); if (khung) break; }
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(W * scale);
  canvas.height = Math.ceil(H * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale * PX, scale * PX); // từ đây vẽ theo mm
  veBanInVr6(ctx, layout, members, khung, {
    khungCoSanChu: KHUNG_IN_CO_SAN_CHU,
    ten_ho: opts?.ten_ho,
    cau_doi_trai: opts?.cau_doi_trai || opts?.calligraphyLeft,
    cau_doi_phai: opts?.cau_doi_phai || opts?.calligraphyRight,
    nguoiLap: docTen(KEY_LAP),
    nguoiThuThap: docTen(KEY_THU),
    ngay: new Date(),
  });
  return { canvas, label: `Xuất bản in gia phả (hàng ngang, khổ ${posterSizeLabel(geom.w, geom.h)})` };
}
