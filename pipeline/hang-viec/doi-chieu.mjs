// doi-chieu.mjs — BT7: so một quyết định đã ghi với việc lệnh cũ đã làm thật. Thuần hàm.
// Log cho thứ tự nạp (lệnh cũ không in JOB STEP cho bước nạp); sổ lượt chạy cho thứ tự bước chế biến. Thiết kế §3 «Đối chiếu».
import { createHash } from "node:crypto";

import { khopTen } from "../so-luot-chay/lich.mjs";

const GIO = 3_600_000;
/** Thu lẫn chế biến dài nhất đo được khoảng một giờ; quá chừng này sau snapshot cuối mà chưa có bước cuối thì lượt đã chết. */
export const HET_CHO = 3 * GIO;
export const NAP = "nap";
const DAU_LUOT = "regions (source_groups): ";
/** Tệp bọc in dòng này rồi thoát khi có vùng nạp hỏng. Dòng `manifest ok` in trước khi ghi DB, nên một mình nó chưa nói vùng ấy đã vào. */
const DUNG_NAP = /^❌ import .*dừng trước transform/;

/**
 * Cắt log của lệnh cũ thành từng lượt. Đoạn mở ở dòng liệt vùng, kéo tới dòng liệt vùng kế; dòng cuối chưa có `\n` là đang ghi dở nên bỏ.
 * `snap`: bản lượt này thu ra; `ok`: bản đã bắt đầu nạp, theo thứ tự; `dung`: tệp bọc dừng vì nạp hỏng; `stepHashes`: băm từng dòng JOB STEP, cùng cách với so-luot-chay/doc.mjs.
 */
export function tachDoan(buf, chuoi) {
  const doan = [];
  const khop = new Map();
  const cuaChuoi = (id) => {
    const loai = id.split("__")[1] ?? "";
    if (!khop.has(loai)) khop.set(loai, khopTen(loai, chuoi.kind));
    return khop.get(loai);
  };
  const ghim = `JOB STEP [${chuoi.job}]`;
  let dau = 0;
  for (let cuoi = buf.indexOf(0x0a); cuoi !== -1; cuoi = buf.indexOf(0x0a, dau)) {
    const byte = buf.subarray(dau, cuoi);
    dau = cuoi + 1;
    const chu = byte.toString("utf8");
    if (chu.startsWith(DAU_LUOT)) {
      doan.push({ no: doan.length + 1, regions: chu.slice(DAU_LUOT.length).split(", "), snap: [], ok: [], dung: false, stepHashes: [] });
      continue;
    }
    const d = doan.at(-1);
    if (!d) continue;
    if (DUNG_NAP.test(chu)) d.dung = true;
    if (chu.includes(ghim)) d.stepHashes.push(createHash("sha256").update(byte).digest("hex"));
    const thu = /→ (\S+)$/.exec(chu)?.[1];
    if (thu && cuaChuoi(thu)) d.snap.push(thu);
    const nap = /^manifest ok: (\S+)/.exec(chu)?.[1];
    if (nap && cuaChuoi(nap)) d.ok.push(nap);
  }
  return doan;
}

/** Tên các bước chế biến của những đoạn này, theo thứ tự log. `chuaNap`: có dòng bước mà sổ chưa có. */
export function buocCua(doan, so) {
  const dong = doan.flatMap((d) => d.stepHashes).map((h) => so.get(h));
  return { dong: dong.filter(Boolean), ten: dong.filter(Boolean).map((x) => x.step), chuaNap: dong.includes(undefined) };
}

/** Lượt đã đóng: có bước chế biến cuối, hoặc đã quá 3 giờ từ snapshot cuối. Có đoạn log kế tiếp KHÔNG tính: hai lượt chồng nhau thì lượt đầu vẫn đang chạy. */
export const daDong = (ten, buocCuoi, snapCuoi, now) => ten.includes(buocCuoi) || now - snapCuoi > HET_CHO;

const giong = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const vungCua = (id) => id.split("__")[0];

/**
 * @param q  quyết định đọc lại từ DB: { snapshots, regions, steps, startedAt, decidedAt }
 * @param dot  đợt ấy trên đĩa lúc này (có thể có snapshot tới sau quyết định)
 * @param so  băm dòng bước → { step, exitCode, endedAt }; dòng hỏng khuôn thì `step` là null
 * @param gioXong  tên snapshot → giờ xong, của mọi snapshot trên đĩa
 * @returns null khi lượt chưa đóng hay sổ chưa nạp kịp; không thì { result, reason, trace }
 */
export function doiChieu(q, { dot, doan, so, gioXong, ganDay, now }) {
  const cuaDot = new Set([...q.snapshots, ...dot.snap.map((s) => s.id)]);
  // Gắn theo bản đã THU: lượt sau có thể nạp lại bản cũ của đợt này, nên dòng nạp không nói đợt thuộc lượt nào.
  const cua = doan.filter((d) => d.snap.some((id) => cuaDot.has(id)));
  const snapCuoi = dot.snap.at(-1).finishedAt;
  const buoc = buocCua(cua, so);
  const dong = daDong(buoc.ten, q.steps.at(-1).step, snapCuoi, now);
  if (!dong) return null;
  if (buoc.chuaNap) return null;

  const ok = cua.flatMap((d) => d.ok);
  const vet = { sections: cua.map((d) => d.no), loaded: ok, steps: buoc.dong.map((x) => [x.step, x.exitCode]) };
  const lech = (reason, note) => ({ result: "mismatch", reason, trace: { ...vet, note } });
  if (cua.length === 0) return lech("ngoai-lich", "không lượt nào trong log thu ra đợt này");

  const napNoiKhac = doan.some((d) => !cua.includes(d) && d.ok.some((id) => cuaDot.has(id) && !ok.includes(id)));
  if (cua.length > 1 || napNoiKhac) return lech("khong-ro", "hai lượt chồng nhau");
  if (buoc.ten.length === 0 && (cua.some((d) => d.dung) || q.snapshots.some((id) => !ok.includes(id)))) return lech("nap-hong", "có vùng nạp hỏng, không bước chế biến nào");

  const dungBuoc = giong(buoc.ten, q.steps.filter((s) => s.step !== NAP).map((s) => s.step));
  if (!dungBuoc) return lech("khong-ro", "bước chế biến khác quyết định");
  if (giong(ok, q.snapshots)) return { result: "match", reason: null, trace: vet };

  // Lệnh cũ nạp thêm: phần còn lại phải khớp, và mọi bản nằm đúng thứ tự vùng.
  const them = ok.filter((id) => !q.snapshots.includes(id));
  const dungCho = giong(ok.map(vungCua), q.regions.filter((v) => ok.some((id) => vungCua(id) === v)));
  if (them.length > 0 && dungCho && giong(ok.filter((id) => !them.includes(id)), q.snapshots)) {
    const trongDot = new Map(dot.snap.map((s) => [s.id, s]));
    if (them.every((id) => !trongDot.has(id) && gioXong.get(id) < q.startedAt)) return lech("nap-lai-ban-cu", "vùng không có bản mới, lệnh cũ nạp lại bản cũ");
    if (them.every((id) => trongDot.get(id)?.finishedAt > q.decidedAt && !ganDay.has(vungCua(id)))) return lech("vung-moi", "bản của vùng mới tới sau quyết định");
  }
  return lech("khong-ro", "thứ tự nạp khác quyết định");
}
