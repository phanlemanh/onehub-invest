// nhat-ky-luot.mjs — VH5 (don-bao-dong-gia): đọc phần nhật ký của đúng lượt vừa xong, nhận deadlock và lỗi riêng của bước model.
// Chỉ ĐỌC tệp nhật ký. Không gọi lệnh (test tĩnh VH1-AC-9).
import { createHash } from "node:crypto";
import { closeSync, fstatSync, openSync, readdirSync, readSync } from "node:fs";
import path from "node:path";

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
 * @returns {{luot:string, phanSau:number}}
 */
export function catLuot(ten, chu, dangChay) {
  const ds = cacDong(chu);
  if (ten === "cloud-sync") {
    const mo = ds.filter((d) => RE_MO_CLOUD.test(d.l)).map((d) => d.dau);
    if (!dangChay) return { luot: chu.slice(mo.at(-1) ?? 0), phanSau: chu.length };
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
const dem = (chu, s) => chu.split(s).length - 1;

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
    // Mã 75 của đọc gộp: đã có lượt khác giữ khoá, bỏ lượt này — không phải hỏng.
    if (mb === 0 || (buoc === "doc-gop-hang-ngay" && mb === 75)) {
      if (m[1] === "STEP") xanh.add(buoc);
    } else if (!hong.has(buoc)) hong.set(buoc, mb);
  }
  const buocHong = [...hong].map(([buoc, mb]) => ({ buoc, ma: mb }));
  const deadlock = /deadlock detected/.test(luot);
  const coDb = DAU_DB.some((r) => r.test(luot));
  const dauModel = (b) => {
    if (b.buoc === "doc-gop-hang-ngay") {
      const conHong = luot.split("\n").filter((l) => /^JOB FAIL \[doc-gop-hang-ngay\] bước hom-/.test(l)).length;
      return dem(luot, "moi loi goi hong (") >= Math.max(1, conHong);
    }
    if (b.buoc === "mau-soat-cuon-chieu") return luot.includes("doc-gop-s03 chay lỗi (mã");
    if (b.buoc === "enrich-run") return b.ma === 3;
    return false;
  };
  const chiModel =
    buocHong.length > 0 &&
    buocHong.every((b) => BUOC_MODEL.includes(b.buoc) && dauModel(b) && b.ma !== 4 && b.ma !== 5) &&
    !coDb &&
    !biDung &&
    tron === true &&
    ma !== null &&
    buocHong.some((b) => b.ma === ma);
  return { deadlock, chiModel, buocHong, buocXanh: [...xanh].filter((b) => !hong.has(b)) };
}
