// PDF một trang cho hai bản in chính (bản in gia phả + phả đồ trực quan).
// Hai bản này vẽ bằng canvas nên PDF nhúng ảnh JPEG độ phân giải cao phủ
// kín trang; trang đặt đúng kích thước khổ đã chọn (cm thật) để tiệm in
// in 100% là ra đúng khổ. Giới hạn trang PDF là 14.400pt ≈ 508cm mỗi
// chiều: khổ 300×600 và 360×720 vượt giới hạn chiều dài nên trang thu
// theo tỉ lệ, khi in phóng ngược lại (ghi rõ trong giao diện).
// Không thêm gói npm; phần tính toán/ghi file không phụ thuộc trình duyệt
// để test chạy thẳng bằng Node.

/** Chiều dài trang PDF tối đa (mm): 14.400pt = 200 inch = 5.080mm. */
export const PDF_TRANG_TOI_DA_MM = 5080;
const MM_TO_PT = 72 / 25.4;

export interface KeHoachTrangPdf {
  /** Kích thước trang PDF (mm). */
  trangWmm: number;
  trangHmm: number;
  /** Tỉ lệ trang so với khổ thật (1 = đúng khổ). */
  tiLe: number;
  /** Phần trăm phóng khi in để ra đúng khổ thật (100 = in thẳng). */
  phongKhiIn: number;
}

/** Tính kích thước trang PDF cho khổ in wMm×hMm (chiều dài × chiều cao). */
export function keHoachTrangPdf(wMm: number, hMm: number): KeHoachTrangPdf {
  const tiLe = Math.min(1, PDF_TRANG_TOI_DA_MM / wMm, PDF_TRANG_TOI_DA_MM / hMm);
  return {
    trangWmm: wMm * tiLe,
    trangHmm: hMm * tiLe,
    tiLe,
    phongKhiIn: Math.round((1 / tiLe) * 1000) / 10,
  };
}

/** Câu ghi chú tỉ lệ cho giao diện; khổ đúng kích thước thật thì rỗng. */
export function ghiChuTiLePdf(wMm: number, hMm: number): string {
  const k = keHoachTrangPdf(wMm, hMm);
  if (k.tiLe >= 1) return '';
  const cm = (mm: number) => Math.round(mm / 10);
  return (
    `Khổ ${cm(hMm)}×${cm(wMm)}cm vượt giới hạn trang PDF (508cm) nên file PDF ` +
    `thu còn ${cm(k.trangHmm)}×${cm(k.trangWmm)}cm; mang ra tiệm in dặn phóng ` +
    `${String(k.phongKhiIn).replace('.', ',')}% để ra đúng khổ thật.`
  );
}

const enc = new TextEncoder();
const so = (n: number) => (Math.round(n * 100) / 100).toString();

/** Ghi PDF một trang, ảnh JPEG phủ kín trang (chuẩn PDF 1.4, DCTDecode). */
export function ghiPdfAnh(
  jpeg: Uint8Array,
  pxW: number,
  pxH: number,
  trangWmm: number,
  trangHmm: number,
  tieuDe = 'Gia pha',
): Uint8Array {
  const pw = trangWmm * MM_TO_PT;
  const ph = trangHmm * MM_TO_PT;
  const lenh = `q ${so(pw)} 0 0 ${so(ph)} 0 0 cm /Im0 Do Q\n`;
  const phan: Uint8Array[] = [];
  const viTri: number[] = [];
  let dai = 0;
  const them = (b: Uint8Array | string) => {
    const u = typeof b === 'string' ? enc.encode(b) : b;
    phan.push(u);
    dai += u.length;
  };
  const batDauObj = (n: number) => {
    viTri[n] = dai;
    them(`${n} 0 obj\n`);
  };
  them('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  batDauObj(1);
  them('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  batDauObj(2);
  them('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  batDauObj(3);
  them(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${so(pw)} ${so(ph)}] ` +
      `/Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>\nendobj\n`,
  );
  batDauObj(4);
  them(`<< /Length ${enc.encode(lenh).length} >>\nstream\n${lenh}endstream\nendobj\n`);
  batDauObj(5);
  them(
    `<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB ` +
      `/BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
  );
  them(jpeg);
  them('\nendstream\nendobj\n');
  batDauObj(6);
  them(`<< /Title (${tieuDe.replace(/[()\\]/g, '')}) /Producer (Gia pha) >>\nendobj\n`);
  const xref = dai;
  let bang = 'xref\n0 7\n0000000000 65535 f \n';
  for (let k = 1; k <= 6; k++) bang += `${String(viTri[k]).padStart(10, '0')} 00000 n \n`;
  them(bang);
  them(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(dai);
  let o = 0;
  for (const p of phan) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
