// phat-lai.mjs — BT7: chạy lại luật trên snapshot và log cũ, như thể bóng đã bật từ đầu. Thuần hàm, không DB.
// Danh sách vùng từng lúc lấy từ dòng liệt vùng của lệnh cũ, vì source_groups không giữ lịch sử: phép này không chứng phần đọc danh sách từ DB.
import { gomDot, vungGanDay } from "./dot.mjs";
import { HET_CHO, doiChieu, ganChan, tachDoan } from "./doi-chieu.mjs";
import { quyetDot } from "./quyet.mjs";

const PHUT = 60_000;
const NHIP = 15 * PHUT;

/**
 * @param tho  kết quả docSnap · buf  byte của log · so  băm dòng bước → { step, exitCode, endedAt }
 * @param pha  nhịp đầu rơi vào phút thứ mấy của mỗi khung 15 phút · dsCoDinh  ép một danh sách vùng cho mọi lượt (chỉ dùng cho chiều đỏ)
 * @returns chỉ số đếm
 */
export function phatLai({ tho, buf, so, chuoi, pha = 0, dsCoDinh = null }) {
  const doan = tachDoan(buf, chuoi);
  const { dot } = gomDot({ snap: tho.snap, hong: [] }, new Date(8.64e15));
  const cua = new Map(doan.flatMap((d) => d.snap.map((id) => [id, d])));
  const vungBiet = new Set(doan.flatMap((d) => d.regions));
  const gioXong = new Map(tho.snap.map((s) => [s.id, s.finishedAt]));
  const theoDot = Map.groupBy(tho.snap, (s) => s.key);
  const dem = { snapshots: tho.snap.length, batches: dot.length, runs: doan.length, runsByRegions: {}, loadMatch: 0, loadFailed: 0, stepRuns: 0, stepMatch: 0, missed: 0, unclear: 0, outOfSchedule: 0, skipped: 0, early: 0 };
  for (const d of doan) dem.runsByRegions[d.regions.length] = (dem.runsByRegions[d.regions.length] ?? 0) + 1;

  let dsVung = doan[0]?.regions ?? [];
  const biChan = ganChan(dot, doan);
  for (const d of dot) {
    const luot = d.snap.map((s) => cua.get(s.id)).find(Boolean);
    if (luot) dsVung = luot.regions;
    const ganDay = vungGanDay(dot, d.startedAt, { dsVung: dsCoDinh ?? dsVung, vungBiet });
    const vao = { dsVung: dsCoDinh ?? dsVung, vungBiet, ganDay };
    // Mỗi nhịp chỉ thấy snapshot đã xong ở giờ ấy.
    let t = Math.ceil((d.startedAt - pha * PHUT) / NHIP) * NHIP + pha * PHUT;
    let q = null;
    for (const het = +d.snap.at(-1).finishedAt + HET_CHO; t <= het; t += NHIP) {
      const thay = gomDot({ snap: theoDot.get(d.key), hong: [] }, new Date(t)).dot[0];
      q = thay ? quyetDot(thay, { ...vao, now: new Date(t) }) : null;
      if (q && q.decision !== "wait") break;
    }
    if (q?.decision !== "run") {
      if (luot) dem.missed += 1;
      else dem.skipped += 1;
      continue;
    }
    if (q.snap.some((id) => gioXong.get(id) > t)) dem.early += 1;
    // Lượt trước khi lệnh cũ in JOB STEP không có bước nào để so: chỉ so thứ tự nạp.
    const coSo = Boolean(luot?.stepHashes.length);
    if (coSo) dem.stepRuns += 1;
    const chiNap = luot && !coSo && luot.ok.length > 0;
    if (chiNap) {
      if (luot.ok.join() === q.snap.join()) dem.loadMatch += 1;
      else dem.unclear += 1;
      continue;
    }
    const kq = doiChieu({ snapshots: q.snap, regions: q.regions, steps: q.steps, startedAt: d.startedAt, decidedAt: new Date(t) }, { dot: d, doan, biChan, so, gioXong, ganDay, now: new Date(t + 2 * HET_CHO) });
    if (kq?.result === "match") {
      dem.loadMatch += 1;
      dem.stepMatch += 1;
    } else if (kq?.reason === "nap-hong") dem.loadFailed += 1;
    else if (kq?.reason === "ngoai-lich") dem.outOfSchedule += 1;
    else dem.unclear += 1; // kể cả ba lý do lệch còn lại: phát lại không mong ca nào
  }
  return dem;
}
