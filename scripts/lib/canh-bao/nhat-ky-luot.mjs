// nhat-ky-luot.mjs — VH5 (don-bao-dong-gia): đọc phần nhật ký của đúng lượt vừa xong, nhận deadlock và lỗi riêng của bước model.
// Chỉ ĐỌC tệp nhật ký. Không gọi lệnh (test tĩnh VH1-AC-9).
import { createHash } from "node:crypto";
import { closeSync, fstatSync, openSync, readdirSync, readSync } from "node:fs";
import path from "node:path";

import { BANG_CLOUD } from "./bang-cloud.mjs";
import { BUOC_MODEL } from "./job.mjs";

const MB = 1024 * 1024;

/**
 * Đường tệp nhật ký của job: theo tên tệp, hoặc theo băm sha256 tên tệp (tên mang nguồn thật). null khi không thấy.
 * @param {string} thuMuc @param {{ten?:string, bam?:string}} nhatKy
 */
export function tepNhatKy(thuMuc, nhatKy) {
  if (!nhatKy) return null;
  if (nhatKy.ten) return path.join(thuMuc, nhatKy.ten);
  try {
    const f = readdirSync(thuMuc).find((x) => createHash("sha256").update(x).digest("hex") === nhatKy.bam);
    return f ? path.join(thuMuc, f) : null;
  } catch {
    return null;
  }
}
const DUOI_MAC_DINH = 2 * MB;

/**
 * Đọc phần mới của tệp từ vạch `tu` (byte). `tu` vắng: đọc 2 MB cuối. Tệp ngắn hơn `tu` (đã xoay): đọc từ 0.
 * `tron: false` khi phần mới vượt trần (chỉ giữ đuôi) hoặc `tu` vắng mà tệp dài hơn 2 MB — đọc không trọn lượt thì không kết luận «chỉ model».
 * @returns {{chu:string, den:number, tron:boolean}|null} null khi tệp vắng hay không đọc được.
 */
export function docKhoang(tep, tu, { tranByte = 8 * MB } = {}) {
  let fd;
  try {
    fd = openSync(tep, "r");
    const co = fstatSync(fd).size;
    let dau;
    let tron = true;
    if (tu === undefined || tu === null) {
      dau = Math.max(0, co - DUOI_MAC_DINH);
      tron = dau === 0;
    } else dau = co < tu ? 0 : tu;
    if (co - dau > tranByte) {
      dau = co - tranByte;
      tron = false;
    }
    const buf = Buffer.alloc(co - dau);
    let doc = 0;
    while (doc < buf.length) {
      const n = readSync(fd, buf, doc, buf.length - doc, dau + doc);
      if (n <= 0) break;
      doc += n;
    }
    let chu = buf.subarray(0, doc).toString("utf8");
    // Cắt giữa tệp do trần hay đuôi 2 MB: bỏ nửa dòng đầu.
    if (!tron && dau > 0) chu = chu.slice(chu.indexOf("\n") + 1);
    return { chu, den: dau + doc, tron };
  } catch {
    return null;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

// Dòng mở lượt cloud-sync; dòng kết lượt của hai job nạp S03 (nhãn gói không ghi ở đây: nhãn mang tên nguồn).
const RE_MO_CLOUD = /^(?:JOB STEP \[cloud-sync\] bước ha-bung-het-han |bước phụ: chạy lúc )/;
// job_step in dòng STEP sau khi lệnh chạy, nên lỗi của bước ĐẦU (ha-bung-het-han) đứng TRƯỚC dòng mở: lượt bắt đầu ngay sau dòng
// chốt cuối của lượt trước, không ở chính dòng mở. Lượt trước luôn khép bằng một trong ba khuôn dòng này.
const RE_CHOT_CLOUD = /^(?:JOB |bước đo: |bước phụ: )/;
const RE_SYNC_CLOUD = /^JOB STEP \[cloud-sync\] bước sync-cloud /m;
const RE_KET = {
  "s03-nap-15phut": /^(?:lượt nhanh: bỏ đọc gộp|.*❌ nạp fail)/,
  "s03-nap-dem": /^JOB STEP \[[^\]]+\] bước enrich-run /,
};
const RE_KET_THEM = { "s03-nap-dem": /^JOB FAIL \[[^\]]+\] bước enrich-run / };

/** Chia chữ thành các đoạn [đầu, cuối) theo dòng. */
function cacDong(chu) {
  const ra = [];
  let i = 0;
  while (i < chu.length) {
    const j = chu.indexOf("\n", i);
    const cuoi = j < 0 ? chu.length : j + 1;
    ra.push({ dau: i, cuoi, l: chu.slice(i, j < 0 ? chu.length : j) });
    i = cuoi;
  }
  return ra;
}

/**
 * Phần nhật ký của lượt cuối ĐÃ XONG, và vị trí bắt đầu phần của lượt đang chạy (hết chuỗi khi không có).
 * `soXong` (có thể vắng): số lượt launchd báo vừa xong kể từ vạch mà `chu` bắt đầu — để biết lượt đang chạy đã in dòng nào chưa.
 * @returns {{luot:string, phanSau:number}}
 */
export function catLuot(ten, chu, dangChay, soXong) {
  const ds = cacDong(chu);
  if (ten === "cloud-sync") {
    const mo = [];
    let chot = 0; // hết dòng chốt gần nhất
    for (const d of ds) {
      if (RE_MO_CLOUD.test(d.l)) mo.push(chot);
      if (RE_CHOT_CLOUD.test(d.l)) chot = d.cuoi;
    }
    if (!dangChay) return { luot: chu.slice(mo.at(-1) ?? 0), phanSau: chu.length };
    // Số lượt mở bằng đúng số lượt vừa xong: lượt đang chạy chưa in dòng mở, dòng mở cuối vẫn là của lượt đã xong. Đòi thêm dòng của
    // bước sync-cloud (lượt đã xong luôn có), để một lượt chết trước khi in gì không làm phần dở của lượt đang chạy thành «đã xong».
    if (soXong > 0 && mo.length === soXong && RE_SYNC_CLOUD.test(chu.slice(mo.at(-1), chot))) return { luot: chu.slice(mo.at(-1), chot), phanSau: chot };
    // Đang chạy: lượt đang chạy bắt đầu ở dòng mở cuối; lượt đã xong là đoạn ngay trước nó.
    const cuoi = mo.at(-1) ?? chu.length;
    return { luot: chu.slice(mo.at(-2) ?? 0, cuoi), phanSau: cuoi };
  }
  const reKet = RE_KET[ten];
  const reThem = RE_KET_THEM[ten];
  if (!reKet) return { luot: chu, phanSau: chu.length };
  const ket = [];
  for (let k = 0; k < ds.length; k++) {
    if (!reKet.test(ds[k].l)) continue;
    while (reThem && k + 1 < ds.length && reThem.test(ds[k + 1].l)) k++;
    ket.push(ds[k].cuoi);
  }
  const het = ket.at(-1) ?? 0;
  const truoc = ket.at(-2) ?? 0;
  const conLai = chu.slice(het);
  // Không chạy mà còn dòng sau dòng kết cuối: lượt vừa xong bị dừng trước dòng kết — phần còn lại là lượt đó.
  if (!dangChay && conLai.trim() !== "") return { luot: conLai, phanSau: chu.length };
  return { luot: chu.slice(truoc, het), phanSau: het };
}

const RE_BUOC = /^JOB (STEP|FAIL) \[([^\]]+)\] bước (\S+) mã (-?\d+)/;
const DAU_DB = [/deadlock detected/, /ECONNREFUSED/, /recovery mode/, /Connection terminated/, /terminating connection/];
// Hết tiền, khoá sai hay thiếu khoá: cần người, nên không bao giờ là «chỉ lỗi model» dù mã thoát là mã lỗi model. Ba chỗ in ra:
// dòng lùi đường (lớp lỗi trong ngoặc), dòng dừng lượt của đọc gộp, và dòng «✗ LLM:» của enrich-run (chữ lỗi của nhà cung cấp, cắt ở
// 80 ký tự nên câu báo hết credit bằng mã 400 chỉ còn «Your cred»).
const DAU_TIEN_KHOA = [
  /chuyen-duong: .*\((?:het-tien|khoa|thieu-khoa)\b/,
  /JOB FAIL \[doc-gop-s03\] (?:het-tien|khoa):/,
  /✗ LLM: (?:40[123]\b|.*(?:Your cred|insufficient[ _]funds|billing_error|API key|authenticat))/i,
];
// Mẫu soát ghi lại mã của lệnh đọc gộp con. Chỉ mã 1 trơn là lỗi gọi model (mọi lời gọi hỏng); 2 là cấu hình sai, 5 là thiếu khoá, mã
// khác là hỏng lạ — đều là lỗi thật. Mã 1 kèm vết ngăn xếp là chương trình con vỡ: cũng là lỗi thật. Đầu ra lỗi của lệnh con dài nhiều
// dòng, có thể mang dòng `JOB WARN`, `JOB FAIL` của chính nó, nên phần của nó kéo tới dòng `JOB STEP` kế.
const DAU_MAU_SOAT = "doc-gop-s03 chay lỗi (mã ";
const mauSoatLoiModel = (luot) => {
  const doan = luot.split(DAU_MAU_SOAT).slice(1).map((d) => d.split("\nJOB STEP ")[0]);
  return doan.length > 0 && doan.every((d) => d.startsWith("1)") && !/^\s+at |\bError:/m.test(d));
};
const dem = (chu, s) => chu.split(s).length - 1;

// HT85: hai dòng của bộ đồng bộ — `dongChan` ở pipeline/lib/chan-xoa-cloud.mjs và dòng lượt xong. Đổi chữ ở đó là vỡ ở đây (có ca so).
const RE_CHAN_XOA = /^ {2}CHẶN XOÁ (\S+): (\d{1,9}) khoá trên \d+; mở: /;
const RE_SYNC_XONG = /^sync xong \d{4}-/m;
/**
 * Kết luận về chặn xoá của phần nhật ký vừa đọc, có thể gồm nhiều lượt: lấy lượt gần nhất có nói về nó (bị chặn, hay đồng bộ xong); lượt hỏng vì
 * chuyện khác không nói gì. Tên bảng ngoài danh sách đóng thành null (không chép chữ lạ của nhật ký).
 * @returns {{chan:{bang:string|null,xoa:number}[]}|null} chan rỗng = đồng bộ xong, null = không lượt nào nói gì
 */
export function docChanXoa(chu) {
  for (const luot of chu.split(/^(?=sync bắt đầu )/m).reverse()) {
    const chan = luot.split("\n").flatMap((l) => {
      const m = l.match(RE_CHAN_XOA);
      return m ? [{ bang: BANG_CLOUD.includes(m[1]) ? m[1] : null, xoa: Number(m[2]) }] : [];
    });
    if (chan.length || RE_SYNC_XONG.test(luot)) return { chan };
  }
  return null;
}

// HT130: dòng đo của scripts/lib/do-bo-nho.cjs, hai dòng kiểu lượt của sync-cloud, chữ tràn của Node. Đổi chữ ở đó là vỡ ở đây (ca HT130-AC-5
// lấy dòng đo từ chính tệp đo). Dòng `kiểu đặt` chỉ nói công tắc, không nói lượt chạy kiểu gì.
const RE_BO_NHO = /^BO NHO \[cloud-sync\] ma \d+ giu (\d{1,9}) MB tran (\d{1,9}) MB ti-le (\d{1,9}) rss \d+ MB don (\d{1,9})$/;
const RE_KIEU_LUOT = /^ {2}(?:kiểu lượt|đổi kiểu): (tron|tang-dan)\b/;
const RE_KET_SYNC = /^JOB STEP \[cloud-sync\] bước sync-cloud mã (\d+) /;
/**
 * Bộ nhớ của từng lượt sync-cloud đã có dòng kết bước, theo thứ tự. Lượt chết không có dòng kết thì bỏ, số của nó không tính sang lượt sau.
 * @returns {{tron:boolean, ma:number, do:{tiLe:number,giu:number,tran:number}|null, tran:boolean}[]} do null = thiếu dòng đo, hay không dọn rác lần nào
 */
export function docBoNho(chu) {
  const ra = [];
  const moi = () => ({ tron: false, ma: 0, do: null, tran: false });
  let l = moi();
  for (const d of chu.split("\n")) {
    if (d.startsWith("sync bắt đầu ")) l = moi();
    const k = d.match(RE_KIEU_LUOT);
    if (k) l.tron = k[1] === "tron";
    const m = d.match(RE_BO_NHO);
    if (m) l.do = Number(m[4]) > 0 ? { tiLe: Number(m[3]), giu: Number(m[1]), tran: Number(m[2]) } : null;
    if (d.includes("heap out of memory")) l.tran = true;
    const ket = d.match(RE_KET_SYNC);
    if (ket) {
      ra.push({ ...l, ma: Number(ket[1]) });
      l = moi();
    }
  }
  return ra;
}

// PL22: dòng cuối của lượt nhanh ở scripts/zalo-import-daily.sh, dòng đối soát của pipeline/lan-nhanh-s03.mjs. Đổi chữ ở đó là vỡ ở đây (có ca so).
const RE_NHANH_XONG = /^LƯỢT NHANH S03 trọn lượt (\d{4}-\d{2}-\d{2}T[\d:.]+Z): (\d+)s$/;
const RE_DOI_SOAT = /^ĐỐI SOÁT ĐÊM S03: (\d{1,9}) tin khác · (\d{4}-\d{2}-\d{2}T[\d:.]+Z) /;
/** @returns {{nhanh:{luc:string,giay:number}[], doiSoat:{luc:string,khac:number}|null}} mọi lượt nhanh, và lần đối soát cuối, trong chữ. */
export function docNhanhS03(chu) {
  const ra = { nhanh: [], doiSoat: null };
  for (const l of chu.split("\n")) {
    const n = l.match(RE_NHANH_XONG);
    if (n) ra.nhanh.push({ luc: n[1], giay: Number(n[2]) });
    const d = l.match(RE_DOI_SOAT);
    if (d) ra.doiSoat = { luc: d[2], khac: Number(d[1]) };
  }
  return ra;
}

/**
 * Xét chữ của một lượt.
 * @param {string} luot
 * @param {{ma:number|null, biDung:boolean, tron:boolean}} o
 * @returns {{deadlock:boolean, chiModel:boolean, buocHong:{buoc:string,ma:number}[], buocXanh:string[]}}
 */
export function xetChu(luot, { ma, biDung, tron }) {
  const hong = new Map();
  const xanh = new Set();
  for (const l of luot.split("\n")) {
    const m = l.match(RE_BUOC);
    // Nhãn gói của job là nhãn không thuộc bước model; dòng của bước con (vd [doc-gop-hang-ngay] bước hom-qua) không phải bước của job.
    if (!m || BUOC_MODEL.includes(m[2])) continue;
    const buoc = m[3];
    const mb = Number(m[4]);
    // Mã 75 của đọc gộp: hết giờ, dừng sạch giữa chừng — tệp bọc cũng đi tiếp, không tính lỗi. (Mã 6, lượt khác giữ khoá, vẫn là hỏng.)
    if (mb === 0 || (buoc === "doc-gop-hang-ngay" && mb === 75)) {
      if (m[1] === "STEP") xanh.add(buoc);
    } else if (!hong.has(buoc)) hong.set(buoc, mb);
  }
  const buocHong = [...hong].map(([buoc, mb]) => ({ buoc, ma: mb }));
  const deadlock = /deadlock detected/.test(luot);
  const coDb = DAU_DB.some((r) => r.test(luot));
  const coTienKhoa = DAU_TIEN_KHOA.some((r) => r.test(luot));
  const dauModel = (b) => {
    if (b.buoc === "doc-gop-hang-ngay") {
      // Ngày thoát 75 (hết giờ, dừng sạch) không phải hỏng, dù job_run vẫn in JOB FAIL cho nó.
      const conHong = luot.split("\n").filter((l) => /^JOB FAIL \[doc-gop-hang-ngay\] bước hom-\S+ mã (?!75\b)/.test(l)).length;
      return dem(luot, "moi loi goi hong (") >= Math.max(1, conHong);
    }
    if (b.buoc === "mau-soat-cuon-chieu") return mauSoatLoiModel(luot);
    if (b.buoc === "enrich-run") return b.ma === 3;
    return false;
  };
  const chiModel =
    buocHong.length > 0 &&
    buocHong.every((b) => BUOC_MODEL.includes(b.buoc) && dauModel(b) && b.ma !== 4 && b.ma !== 5 && b.ma !== 7) &&
    !coDb &&
    !coTienKhoa &&
    !biDung &&
    tron === true &&
    ma !== null &&
    buocHong.some((b) => b.ma === ma);
  return { deadlock, chiModel, buocHong, buocXanh: [...xanh].filter((b) => !hong.has(b)) };
}
