// bao-cao.mjs — BT7: đọc kết quả chạy bóng từ mốc đo. Thuần hàm. Thiết kế §3 «Báo cáo».
// Đếm từ LOG của lệnh cũ, không đếm từ bảng của bóng: lượt bóng bỏ sót không có dòng nào trong bảng ấy.
import { CHUOI } from "./chuoi.mjs";
import { buocCua, daDong } from "./doi-chieu.mjs";

const PHUT = 60_000;
const NGAY = 24 * 60 * PHUT;
/** Ghi quyết định trễ hơn giờ đủ điều kiện chừng này là muộn: bóng đã nghỉ rồi chạy lại. */
export const MUON = 45 * PHUT;
export const DU_NGAY = 7;
export const DU_LUOT = 14;

const gio = (d) => `${d.toISOString().slice(0, 16)}Z`;
const giua = (ds) => (ds.length === 0 ? null : [...ds].sort((a, b) => a - b)[ds.length >> 1]);

/** Số của một quãng: các đợt bắt đầu sau `tu`, tới hết `den` (vắng là tới nay). */
function tinh({ tu, den = null, dot, batches, doan, so, gioDu, now }) {
  const trong = (d) => d.startedAt > tu && (den === null || d.startedAt <= den);
  const s = {
    luot: 0, chayTron: 0, khop: 0, dungHan: 0, muon: 0, lech: [], khongRo: [], boSot: [], hong: 0, khongSnap: 0,
    dangChay: 0, choSo: 0, choQuyet: 0, ngoaiLich: 0, boQua: 0, treGiua: null, treMax: null, quyetSau: 0,
  };
  const chay = new Map(batches.filter((b) => b.decision === "run").map((b) => [b.key, b]));
  s.boQua = batches.filter((b) => b.decision === "skip" && b.startedAt && trong(b)).length;

  // Mỗi đợt có mặt trong log là một lượt của lệnh cũ; hai lượt chồng nhau thì một đợt nằm ở nhiều đoạn.
  const cuaId = new Map(dot.flatMap((d) => d.snap.map((x) => [x.id, d])));
  const luot = new Map();
  let truoc = null; // đợt của đoạn liền trước: đoạn không ra snapshot thì không có giờ, xếp theo nó
  for (const x of doan) {
    const ds = new Set(x.snap.map((id) => cuaId.get(id)).filter(Boolean));
    if (ds.size === 0) {
      if (truoc && trong(truoc)) {
        if (x.snap.length === 0) s.khongSnap += 1;
        else s.khongRo.push([gio(truoc.startedAt), "khong-ro: lượt sau giờ này có snapshot không đọc được"]);
      }
      continue;
    }
    for (const d of ds) {
      truoc = d;
      if (!trong(d)) continue;
      if (!luot.has(d.key)) luot.set(d.key, { d, doan: [] });
      luot.get(d.key).doan.push(x);
    }
  }
  s.luot = luot.size;

  const tre = [];
  for (const [key, cua] of luot) {
    const buoc = buocCua(cua.doan, so);
    if (!daDong(buoc.ten, CHUOI.steps.at(-1), cua.d.snap.at(-1).finishedAt, now)) {
      s.dangChay += 1;
      continue;
    }
    const ten = gio(cua.d.startedAt);
    if (buoc.ten.length > 0) s.chayTron += 1;
    const b = chay.get(key);
    if (!b) {
      const du = gioDu.get(key);
      if (du && now - du > MUON) s.boSot.push([ten, "bo-sot"]);
      else s.choQuyet += 1;
      continue;
    }
    if (!b.result) {
      s.choSo += 1;
      continue;
    }
    const muon = b.decidedAt - b.eligibleAt > MUON;
    if (muon) s.muon += 1;
    if (buoc.dong.at(-1)?.endedAt && b.decidedAt > buoc.dong.at(-1).endedAt) s.quyetSau += 1;
    if (b.result === "match") {
      s.khop += 1;
      if (!muon) s.dungHan += 1;
    } else if (b.mismatchReason === "nap-hong") s.hong += 1;
    else (b.mismatchReason === "khong-ro" ? s.khongRo : s.lech).push([ten, b.mismatchReason]);
  }

  for (const b of chay.values()) {
    if (!trong(b)) continue;
    if (!luot.has(b.key)) {
      if (b.result) s.ngoaiLich += 1;
      else s.choSo += 1;
    }
    const cuoi = dot.find((d) => d.key === b.key)?.snap.filter((x) => b.snapshots.includes(x.id)).at(-1);
    if (cuoi) tre.push(Math.round((b.decidedAt - cuoi.finishedAt) / PHUT));
  }
  if (tre.length > 0) [s.treGiua, s.treMax] = [giua(tre), Math.max(...tre)];
  return s;
}

const dongSo = (s) => `lượt ${s.luot} · chạy trọn ${s.chayTron} · khớp ${s.khop} (đúng hạn ${s.dungHan}) · muộn ${s.muon} · lệch có lý do ${s.lech.length} · không rõ ${s.khongRo.length} · bỏ sót ${s.boSot.length} · lệnh cũ hỏng ở bước nạp ${s.hong}`;

/**
 * @param moc  các mốc đo, cũ tới mới: { at, reason }
 * @param gioDu  khoá đợt → giờ sớm nhất đủ điều kiện quyết; vắng khi luật còn bảo chờ
 * @returns ma 0 (đủ và khớp) · 1 (có lượt không khớp, bỏ sót hay không rõ) · 4 (chưa đủ, không kết luận); mã 2 (chưa áp 185) do bong.mjs trả
 */
export function baoCao({ moc, now, ...vao }) {
  if (moc.length === 0) return { ma: 4, dong: ["chưa đủ: chưa có mốc, bóng chưa bật"], so: null };
  const nay = moc.at(-1);
  const s = tinh({ ...vao, tu: nay.at, now });
  const ngay = (now - nay.at) / NGAY;
  const dong = [
    `mốc ${gio(nay.at)} (${nay.reason}), đã chạy ${Math.floor(ngay)} ngày ${Math.floor((ngay % 1) * 24)} giờ`,
    dongSo(s),
    `đang chạy ${s.dangChay} · chờ quyết ${s.choQuyet} · chờ so ${s.choSo} · lượt không ra snapshot ${s.khongSnap} · thu ngoài lịch ${s.ngoaiLich} · đợt bỏ qua ${s.boQua}`,
    s.treGiua === null ? "độ trễ quyết định: chưa có số" : `độ trễ quyết định, tính từ snapshot cuối: giữa ${s.treGiua} phút, lớn nhất ${s.treMax} phút · quyết sau khi lệnh cũ xong ${s.quyetSau}`,
    ...[...s.lech, ...s.khongRo, ...s.boSot].map(([ten, lyDo]) => `  lượt ${ten}: ${lyDo}`),
    ...moc.slice(0, -1).map((m, i) => `mốc trước ${gio(m.at)} (${m.reason}): ${dongSo(tinh({ ...vao, tu: m.at, den: moc[i + 1].at, now }))}`),
  ];
  const sai = s.lech.length + s.khongRo.length + s.boSot.length;
  if (sai > 0) return { ma: 1, so: s, dong: [...dong, `KẾT LUẬN: không khớp, ${sai} lượt`] };
  const thieu = [
    ngay < DU_NGAY && `mới ${Math.floor(ngay * 10) / 10} trên ${DU_NGAY} ngày`,
    s.dungHan < DU_LUOT && `mới ${s.dungHan} trên ${DU_LUOT} lượt khớp đúng hạn`,
    s.choSo + s.choQuyet > 0 && `còn ${s.choSo + s.choQuyet} lượt chưa so`,
  ].filter(Boolean);
  if (thieu.length > 0) return { ma: 4, so: s, dong: [...dong, `chưa đủ: ${thieu.join("; ")}`] };
  return { ma: 0, so: s, dong: [...dong, `KẾT LUẬN: khớp ở cả ${s.chayTron} lượt chạy trọn, ${s.dungHan} lượt đúng hạn`] };
}
