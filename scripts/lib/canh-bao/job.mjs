// job.mjs — VH5 (don-bao-dong-gia): bảng job nền theo dõi qua launchd và kết cục một lượt.
// Thuần: không gọi lệnh, không đọc tệp. Lời gọi launchctl nằm ở scripts/canh-bao-day/goi-lenh.mjs (test tĩnh VH1-AC-9 cấm lệnh khác gh ở đây).
//
// Sáu nhãn launchd mang tên nguồn thật (tầng A, kho công khai): bảng chỉ giữ băm sha256 của nhãn đầy đủ, không giữ nhãn.
// Nhãn khác giữ nguyên chữ; băm của chúng tính lúc nạp để mọi dòng đối chiếu cùng một cách.
import { createHash } from "node:crypto";

export const TIEN_TO = "com.oneinvest.";

/** Băm sha256 (hex) của nhãn đầy đủ. */
export const bamNhan = (nhan) => createHash("sha256").update(nhan).digest("hex");

// Ba bước gọi model: hỏng chỉ vì model thì đi đường riêng (WARN, mở khi kéo dài), không tính lượt đỏ của job.
export const BUOC_MODEL = Object.freeze(["doc-gop-hang-ngay", "mau-soat-cuon-chieu", "enrich-run"]);

const dong = (x) => {
  const nhan = x.nhan ?? null;
  return Object.freeze({ ...x, nhan, bamNhan: x.bamNhan ?? bamNhan(TIEN_TO + nhan), boQua: Object.freeze(x.boQua ?? []) });
};

// nhatKy: tệp nhật ký đọc để nhận deadlock và lỗi riêng của model — theo tên tệp, hoặc theo băm tên tệp khi tên mang nguồn thật.
export const BANG_JOB = Object.freeze(
  [
    { nhan: "cloud-sync", ten: "cloud-sync", nguong: 2, nhatKy: { ten: "cloud-sync.log" } },
    { nhan: "s03-nap-15phut", ten: "s03-nap-15phut", nguong: 3, nhatKy: { ten: "s03-nap-15phut.log" } },
    { nhan: "thu-duoi-s06", ten: "thu-duoi-s06", nguong: 6 },
    { nhan: "ops-apply", ten: "ops-apply", nguong: 6 },
    {
      bamNhan: "835624ebfae1c278846ec8df8433539db9e93bbe6bc942bc4b4a460575fd57d1",
      ten: "s03-nap-dem",
      nguong: 1,
      nhatKy: { bam: "50d1de305b27cb04d0dc3eeea4e18965abc4db6f895d51c7c1171c8892771af2" },
    },
    { bamNhan: "168bce1742a4adb5b5f6fcbb043de02bee85be8c77d94145b41cc25a6d1e27a6", ten: "s06-ngay", nguong: 1 },
    { bamNhan: "fd666e773997209b2b3558cc92df0c424d975dd43bafcf7dd6c6550e290cda19", ten: "s02-ngay", nguong: 1 },
    { nhan: "smoke", ten: "smoke", nguong: 1 },
    { nhan: "collector", ten: "collector", nguong: 1 },
    { nhan: "s08-danh-muc", ten: "s08-danh-muc", nguong: 1 },
    { nhan: "s09-danh-ba", ten: "s09-danh-ba", nguong: 1 },
    { nhan: "s10-bang-hang", ten: "s10-bang-hang", nguong: 1 },
    // mã 2: dừng theo luật (gặp captcha, bị chặn).
    { nhan: "thu-so-s06", ten: "thu-so-s06", nguong: 1, boQua: [2] },
    { nhan: "do-chi-tieu-thu", ten: "do-chi-tieu-thu", nguong: 1 },
    { nhan: "sao-luu-ssd", ten: "sao-luu-ssd", nguong: 1 },
    { nhan: "sao-luu-ssd-kiem", ten: "sao-luu-ssd-kiem", nguong: 1 },
    { nhan: "sao-luu-ssd-kiem-db", ten: "sao-luu-ssd-kiem-db", nguong: 1 },
    // Chạy một lượt mỗi phiên đăng nhập (HT73): kết cục của phiên mới nhận qua số lượt của bộ đẩy, xem xet-job.mjs.
    { nhan: "colima-tu-len", ten: "colima-tu-len", nguong: 1 },
    // 15 phút một lượt; mã 3 (dòng nhật ký lạ) chỉ đỏ đúng một lượt nên cần hai lượt liền.
    { nhan: "so-luot-chay", ten: "so-luot-chay", nguong: 2 },
  ].map(dong),
);

export const CHUA_BAT = Object.freeze(
  [
    {
      bamNhan: "e1cf5c2309c1a87de193fd13aff8bf6fc27b39fbe628e650695396c5db303972",
      ten: "nap-s05",
      lyDo: "job nạp S05 đỏ vì chờ khoá nạp chung, chưa phải hỏng thật; bật sau khi làn thu sửa",
    },
    {
      bamNhan: "4ec49f9c5bce601e280c0ab1866793a1d7318182236a9a688c5fea17784bd847",
      ten: "s03-nhip",
      lyDo: "kênh S03 đứt đã có điều kiện riêng",
    },
    {
      bamNhan: "49c4f53d65e2c15d78d5b2734fe6d849b1664b0d15610b0b3b65d9e237ed4ca4",
      ten: "s03-canh",
      lyDo: "kênh S03 đứt đã có điều kiện riêng",
    },
    { nhan: "collector-api", ten: "collector-api", lyDo: "tiến trình thường trực, không có lượt" },
    { nhan: "canh-bao-day", ten: "canh-bao-day", lyDo: "chính bộ đẩy; đã có điều kiện khoá lượt và chốt ngoài máy" },
  ].map(dong),
);

/** HT85: tên issue riêng khi đồng bộ cloud dừng vì một bảng mất quá nửa số khoá — mở từ lượt đầu, không chờ ngưỡng của `cloud-sync`. */
export const TEN_CHAN_XOA = "cloud-sync-chan-xoa";

/** PL22: lượt nhanh S03 chạy xong mà mọi lượt suốt một giờ đều quá `CHAM_GIAY`; đối soát đêm thấy tin khác với lượt nhanh. */
export const TEN_NHANH_CHAM = "s03-luot-nhanh-cham";
export const TEN_DOI_SOAT = "s03-doi-soat-lech";
export const CHAM_GIAY = 240;
export const CHAM_PHUT = 60;

/** HT130: bộ nhớ của bước sync-cloud. Mở từ một lượt dùng `BO_NHO_MO` phần trăm trần, hay bước ấy tự huỷ (mã 134). */
export const TEN_BO_NHO = "cloud-sync-bo-nho";
export const BO_NHO_MO = 70;
/** Tên có tiêu đề riêng, không đứng dưới «Job nền thất bại»: lượt đồng bộ có thể vẫn xong lúc cảnh báo mở. */
export const TEN_RIENG = Object.freeze([TEN_BO_NHO]);

/** Tên đọc từ chữ nhật ký, không phải một job launchd. */
export const TEN_TU_NHAT_KY = Object.freeze([TEN_CHAN_XOA, TEN_NHANH_CHAM, TEN_DOI_SOAT]);
/** Mọi tên được phép đứng trong khoá và chữ issue: job đã bật + ba bước model + tên đọc từ nhật ký. */
export const TEN_JOB = Object.freeze([...BANG_JOB.map((j) => j.ten), ...BUOC_MODEL, ...TEN_TU_NHAT_KY]);

/** Tra dòng bảng theo nhãn đầy đủ (com.oneinvest.*). */
export function timJob(nhanDay) {
  const h = bamNhan(nhanDay);
  return BANG_JOB.find((j) => j.bamNhan === h) ?? null;
}

/** Nhãn đầy đủ thuộc bảng chưa bật. */
export function laChuaBat(nhanDay) {
  const h = bamNhan(nhanDay);
  return CHUA_BAT.some((j) => j.bamNhan === h);
}

/**
 * Đọc phần đầu của `launchctl print gui/<uid>/<nhãn>`. Chỉ nhận dòng bắt đầu bằng đúng một tab: dòng lồng hai tab
 * (vd `state = active` trong khối endpoint) không phải trạng thái job.
 * @returns {{xong:number,dangChay:boolean,ma:number|null,biDung:boolean,tinHieu:number|null}|null} null = không đo được.
 */
export function docLaunchctl(chu) {
  if (typeof chu !== "string") return null;
  const k = {};
  for (const l of chu.split("\n")) {
    const m = l.match(/^\t([a-z][a-z ]*?) = (.*)$/);
    if (m && !(m[1] in k)) k[m[1]] = m[2].trim();
  }
  if (k.state === undefined || k.runs === undefined || !/^\d+$/.test(k.runs)) return null;
  const dangChay = k.state === "running";
  const xong = Math.max(0, Number(k.runs) - (dangChay ? 1 : 0));
  const mm = (k["last exit code"] ?? "").match(/^(-?\d+)(?::|$)/);
  const ma = mm ? Number(mm[1]) : null;
  const sig = (k["last terminating signal"] ?? "").match(/(\d+)/);
  const tinHieu = sig ? Number(sig[1]) : null;
  // macOS 27: tiến trình bị hệ thống dừng hiện «last exit reason» và mất dòng mã thoát.
  const biDung = ma === null && (k["last exit reason"] !== undefined || k["last terminating signal"] !== undefined);
  if (xong > 0 && ma === null && !biDung) return null;
  return { xong, dangChay, ma, biDung, tinHieu };
}

/**
 * Kết cục mới kể từ lần đọc trước. `xongCu` vắng = lần đọc đầu. `runs` tụt (khởi động lại máy, nạp lại plist) = đặt lại mốc:
 * còn lượt đã xong thì lượt cuối là kết cục mới.
 * @returns {"xanh"|"do"|"bo-qua"|null} null = chưa có lượt mới xong.
 */
export function ketCuc(xongCu, doc, boQua = []) {
  if (!doc) return null;
  const coMoi = xongCu === undefined ? doc.xong > 0 : doc.xong > xongCu || (doc.xong < xongCu && doc.xong > 0);
  if (!coMoi) return null;
  if (doc.biDung) return "do";
  if (doc.ma === null) return null;
  if (boQua.includes(doc.ma)) return "bo-qua";
  return doc.ma === 0 ? "xanh" : "do";
}
