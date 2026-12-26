// dot.mjs — BT7: đọc manifest của snapshot, gom thành đợt thu. Chỉ đọc đĩa.
// Mọi snapshot của một lượt thu mang cùng `startedAt`: đó là khoá đợt. Bộ thu ghi manifest sau cùng nên thư mục chưa có manifest là chưa xong.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import { khopTen } from "../so-luot-chay/lich.mjs";

const PHUT = 60_000;
/** Manifest không đọc được mà vừa sửa: bộ thu có thể đang ghi dở, coi như chưa có. */
export const CHO_GHI_DO = 5 * PHUT;
const GAN_DAY = 7 * 24 * 60 * PHUT;
const LUOT_GAN = 7;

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
  return { key: String(m.startedAt), startedAt, finishedAt, muc: ghiChu.map((x) => String(x).split(/\s/)[0]) };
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
        // soMuc: số mục đã thu xong của chính vùng này; bản dở lúc bị chặn có ít mục hơn.
        if (m) snap.push({ id, vung, key: m.key, startedAt: m.startedAt, finishedAt: m.finishedAt, ghiChu: [...new Set(m.muc)], soMuc: m.muc.filter((v) => v === vung).length });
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
    return { key, startedAt: ds[0].startedAt, snap: ds.map(({ id, vung, soMuc, finishedAt }) => ({ id, vung, soMuc, finishedAt })), ghiChu: ds.at(-1).ghiChu };
  });
  dot.sort((a, b) => a.startedAt - b.startedAt);
  return { dot, hong: hong.filter((h) => now - h.at >= CHO_GHI_DO) };
}

export const docDot = (snapRoot, chuoi, now) => gomDot(docSnap(snapRoot, chuoi), now);

/**
 * Vùng thường có dữ liệu trước giờ `truoc`: có snapshot trong 7 ngày, hay từ lượt hằng ngày thứ bảy tính ngược lại khi các lượt ấy trải dài hơn (nguồn vừa nghỉ thu lâu).
 * Lượt hằng ngày nhận bằng chính manifest: thu từ nửa số vùng trở lên, không phải đợt thu số. Mọi snapshot trong quãng đều tính, kể cả thu thử, để vùng vừa bật được chờ.
 * Rỗng khi chưa có lượt hằng ngày nào: không biết vùng nào thường có dữ liệu.
 */
export function vungGanDay(dot, truoc, { dsVung, vungBiet }) {
  const cu = dot.filter((d) => d.startedAt < truoc && d.ghiChu.every((v) => vungBiet.has(v)));
  const tuNua = (n) => cu.filter((d) => 2 * new Set([...d.ghiChu, ...d.snap.map((s) => s.vung)].filter((v) => dsVung.includes(v))).size >= n).map((d) => d.startedAt);
  let luot = tuNua(dsVung.length);
  if (luot.length === 0) {
    // Hơn nửa danh sách luôn rỗng thì không lượt nào đạt nửa danh sách: so với các vùng từng có snapshot, và phải lặp đủ bảy lượt để không nhầm vài đợt thu thử.
    const tungCo = new Set(cu.flatMap((d) => d.snap.map((s) => s.vung)));
    luot = tuNua(dsVung.filter((v) => tungCo.has(v)).length);
    if (luot.length < LUOT_GAN) return new Set();
  }
  const tu = Math.min(truoc - GAN_DAY, luot.at(-LUOT_GAN) ?? luot[0]);
  const vung = new Set();
  for (const d of dot) for (const s of d.snap) if (s.finishedAt >= tu && s.finishedAt < truoc) vung.add(s.vung);
  return vung;
}
