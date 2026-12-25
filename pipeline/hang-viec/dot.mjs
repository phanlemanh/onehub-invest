// dot.mjs — BT7: đọc manifest của snapshot, gom thành đợt thu. Chỉ đọc đĩa.
// Mọi snapshot của một lượt thu mang cùng `startedAt`: đó là khoá đợt. Bộ thu ghi manifest sau cùng nên thư mục chưa có manifest là chưa xong.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import { khopTen } from "../so-luot-chay/lich.mjs";

const PHUT = 60_000;
/** Manifest không đọc được mà vừa sửa: bộ thu có thể đang ghi dở, coi như chưa có. */
export const CHO_GHI_DO = 5 * PHUT;
const GAN_DAY = 7 * 24 * 60 * PHUT;

const lietKe = (d) => {
  try {
    return readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  } catch (e) {
    if (e.code === "ENOENT") return [];
    throw e;
  }
};

/** Một manifest đã đọc; `null` khi hỏng hay thiếu giờ. */
function docManifest(chu) {
  let m;
  try {
    m = JSON.parse(chu);
  } catch {
    return null;
  }
  const [startedAt, finishedAt] = [new Date(m?.startedAt ?? NaN), new Date(m?.finishedAt ?? NaN)];
  if (Number.isNaN(startedAt.getTime()) || Number.isNaN(finishedAt.getTime())) return null;
  const ghiChu = Array.isArray(m.coverage?.notes) ? m.coverage.notes : [];
  return { key: String(m.startedAt), startedAt, finishedAt, ghiChu: [...new Set(ghiChu.map((x) => String(x).split(/\s/)[0]))] };
}

/** Mọi snapshot của chuỗi trên đĩa: `{ snap, hong }`. Đọc trọn thư mục, không cắt theo ngày. */
export function docSnap(snapRoot, chuoi) {
  const [snap, hong] = [[], []];
  const khop = new Map(); // loại → có thuộc chuỗi không, để không băm lại cùng một chữ
  for (const vung of lietKe(snapRoot)) {
    for (const id of lietKe(path.join(snapRoot, vung))) {
      const loai = id.split("__")[1];
      if (loai === undefined) continue;
      if (!khop.has(loai)) khop.set(loai, khopTen(loai, chuoi.kind));
      if (!khop.get(loai)) continue;
      const f = path.join(snapRoot, vung, id, "manifest.json");
      try {
        const m = docManifest(readFileSync(f, "utf8"));
        if (m) snap.push({ id, vung, ...m });
        else hong.push({ id, at: statSync(f).mtime });
      } catch (e) {
        if (e.code !== "ENOENT") throw e; // chưa có manifest
      }
    }
  }
  return { snap, hong };
}

/** Gom theo lượt thu, chỉ thấy snapshot đã xong ở giờ `now`. */
export function gomDot({ snap, hong }, now) {
  const theoKhoa = new Map();
  for (const s of snap) {
    if (s.finishedAt > now) continue;
    if (!theoKhoa.has(s.key)) theoKhoa.set(s.key, []);
    theoKhoa.get(s.key).push(s);
  }
  const dot = [...theoKhoa].map(([key, ds]) => {
    ds.sort((a, b) => a.finishedAt - b.finishedAt);
    return { key, startedAt: ds[0].startedAt, snap: ds.map(({ id, vung, finishedAt }) => ({ id, vung, finishedAt })), ghiChu: ds.at(-1).ghiChu };
  });
  dot.sort((a, b) => a.startedAt - b.startedAt);
  return { dot, hong: hong.filter((h) => now - h.at >= CHO_GHI_DO) };
}

export const docDot = (snapRoot, chuoi, now) => gomDot(docSnap(snapRoot, chuoi), now);

/** Vùng có snapshot trong 7 ngày trước giờ `truoc`: vùng thường có dữ liệu. `boQua`: khoá các đợt đã quyết bỏ qua, thu thử hay thu số thì không nói gì về lượt hằng ngày. */
export function vungGanDay(dot, truoc, boQua = new Set()) {
  const vung = new Set();
  for (const d of dot) if (!boQua.has(d.key)) for (const s of d.snap) if (s.finishedAt < truoc && truoc - s.finishedAt <= GAN_DAY) vung.add(s.vung);
  return vung;
}
