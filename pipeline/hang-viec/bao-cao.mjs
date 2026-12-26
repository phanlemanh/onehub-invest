// bao-cao.mjs — BT7: đọc kết quả chạy bóng từ mốc đo. Thuần hàm. Thiết kế §3 «Báo cáo».
// Đếm từ LOG của lệnh cũ, không đếm từ bảng của bóng: lượt bóng bỏ sót không có dòng nào trong bảng ấy.
// Thiếu bằng chứng (snapshot, log hay sổ không còn) thì không bao giờ thành «khớp»: mỗi ca ra mã 1 hoặc 4.
import { CHUOI } from "./chuoi.mjs";
import { buocCua, daDong, songCuoi } from "./doi-chieu.mjs";

const PHUT = 60_000;
const NGAY = 24 * 60 * PHUT;
/** Ghi quyết định trễ hơn giờ đủ điều kiện chừng này là muộn: bóng đã nghỉ rồi chạy lại. */
export const MUON = 45 * PHUT;
export const DU_NGAY = 7;
export const DU_LUOT = 14;

const gio = (d) => `${d.toISOString().slice(0, 16)}Z`;
const giua = (ds) => (ds.length === 0 ? null : [...ds].sort((a, b) => a - b)[ds.length >> 1]);

/** Giờ trong tên snapshot (`…__2026-12-24T053000`, giờ UTC), hay null. */
function gioTrongTen(id) {
  const m = /__(\d{4}-\d{2}-\d{2}T\d{2})(\d{2})(\d{2})$/.exec(id ?? "");
  const d = m && new Date(`${m[1]}:${m[2]}:${m[3]}Z`);
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

/** Số của một quãng: các đợt bắt đầu sau `tu`, tới hết `den` (vắng là tới nay). */
function tinh({ tu, den = null, dot, batches, doan, so, gioDu, now }) {
  const trong = (d) => d.startedAt > tu && (den === null || d.startedAt <= den);
  const s = {
    luot: 0, chayTron: 0, khop: 0, dungHan: 0, muon: 0, lech: [], khongRo: [], boSot: [], hong: 0, khongSnap: 0,
    dangChay: 0, choSo: 0, choQuyet: 0, ngoaiLich: 0, matLog: 0, boQua: 0, treGiua: null, treMax: null, quyetSau: 0,
  };
  const chay = new Map(batches.filter((b) => b.decision === "run").map((b) => [b.key, b]));
  s.boQua = batches.filter((b) => b.decision === "skip" && b.startedAt && trong(b)).length;

  // Mỗi đợt có mặt trong log là một lượt của lệnh cũ; hai lượt chồng nhau thì một đợt nằm ở nhiều đoạn.
  const cuaId = new Map(dot.flatMap((d) => d.snap.map((x) => [x.id, d])));
  const luot = new Map();
  const cuaDoan = doan.map((x) => [...new Set(x.snap.map((id) => cuaId.get(id)).filter(Boolean))]);
  // Đoạn không gắn được đợt nào thì lấy giờ từ dòng bước hay tên snapshot; không có cả hai thì chỉ biết nó nằm giữa hai đoạn có giờ.
  const gioDoan = doan.map((x, i) => cuaDoan[i][0]?.startedAt ?? x.stepHashes.map((h) => so.get(h)?.endedAt).find(Boolean) ?? gioTrongTen(x.snap[0]));
  for (const [i, x] of doan.entries()) {
    for (const d of cuaDoan[i]) {
      if (!trong(d)) continue;
      if (!luot.has(d.key)) luot.set(d.key, { d, doan: [] });
      luot.get(d.key).doan.push(x);
    }
    if (cuaDoan[i].length > 0) continue;
    // Hai lượt chồng nhau: bước của lượt trước rơi vào đoạn của lượt sau, trước cả khi lượt sau thu xong; năm bước kế là của chính lượt sau, không phải một lượt nữa.
    const buocTruoc = i > 0 && x.regions.length === 0 ? doan[i - 1].stepHashes.map((h) => so.get(h)?.endedAt).find(Boolean) : undefined;
    if (cuaDoan[i - 1]?.some((d) => buocTruoc < d.snap.at(-1).finishedAt)) continue;
    const truoc = gioDoan.slice(0, i).findLast(Boolean);
    // Không rõ giờ thì tính vào quãng này trừ khi chắc chắn nằm ngoài: thà gọi tên thừa còn hơn giấu.
    if ((gioDoan[i] ?? gioDoan.slice(i + 1).find(Boolean) ?? now) <= tu) continue;
    if (den !== null && (gioDoan[i] ?? truoc ?? tu) > den) continue;
    const ten = gioDoan[i] ? gio(gioDoan[i]) : truoc ? `sau ${gio(truoc)}` : "đầu log";
    if (x.snap.length > 0) {
      s.khongRo.push([ten, "khong-ro, snapshot của lượt không đọc được"]);
      continue;
    }
    s.khongSnap += 1;
    if (x.ok.length === 0 && x.stepHashes.length === 0 && !x.dung) continue;
    // Bóng không thấy đợt nào nên không quyết gì, mà lệnh cũ vẫn làm việc trên bản cũ.
    s.luot += 1;
    if (x.stepHashes.length > 0) s.chayTron += 1;
    s.lech.push([ten, "nap-lai-ban-cu, lượt không ra snapshot"]);
  }
  s.luot += luot.size;

  const tre = [];
  for (const [key, cua] of luot) {
    const buoc = buocCua(cua.doan, so);
    if (!daDong(buoc.ten, CHUOI.steps.at(-1), songCuoi(cua.d.snap.at(-1).finishedAt, buoc.dong, now), now)) {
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
    // Dòng bước chưa có trong sổ thì chưa có gì chứng rằng lượt đã khớp, kể cả khi ô đối chiếu đã điền.
    if (!b.result || buoc.chuaNap) {
      s.choSo += 1;
      continue;
    }
    const muon = b.decidedAt - b.eligibleAt > MUON;
    if (muon) s.muon += 1;
    if (buoc.dong.at(-1)?.endedAt && b.decidedAt > buoc.dong.at(-1).endedAt) s.quyetSau += 1;
    if (b.result === "match" && buoc.ten.length === 0) s.khongRo.push([ten, "khong-ro, log không còn bước chế biến"]);
    else if (b.result === "match") {
      s.khop += 1;
      if (!muon) s.dungHan += 1;
    } else if (b.mismatchReason === "nap-hong" && buoc.ten.length === 0) s.hong += 1;
    else if (b.mismatchReason === "nap-hong") s.khongRo.push([ten, "khong-ro, lệnh cũ chạy tiếp sau khi đã so ra nạp hỏng"]);
    else (b.mismatchReason === "khong-ro" ? s.khongRo : s.lech).push([ten, b.mismatchReason]);
  }

  // Log chỉ mất từ đầu: đợt đã quyết chạy mà cũ hơn lượt đầu tiên còn trong log thì không biết là thu tay hay lượt đã mất dấu.
  const dauLog = cuaDoan.flat()[0]?.startedAt ?? now;
  for (const b of chay.values()) {
    if (!trong(b)) continue;
    if (!luot.has(b.key)) {
      if (b.result === "mismatch" && b.mismatchReason !== "ngoai-lich") s.luot += 1;
      if (!b.result) s.choSo += 1;
      else if (b.result === "mismatch" && b.mismatchReason === "nap-hong") s.hong += 1;
      else if (b.result === "mismatch" && b.mismatchReason !== "ngoai-lich") (b.mismatchReason === "khong-ro" ? s.khongRo : s.lech).push([gio(b.startedAt), b.mismatchReason]);
      else {
        s.ngoaiLich += 1;
        if (b.result === "match" || b.startedAt < dauLog) s.matLog += 1;
      }
    }
    const cuoi = dot.find((d) => d.key === b.key)?.snap.filter((x) => b.snapshots.includes(x.id)).at(-1);
    if (cuoi) tre.push(Math.round((b.decidedAt - cuoi.finishedAt) / PHUT));
  }
  // Đợt có trên đĩa, quá hạn quyết, mà không có dòng nào và cũng không có trong log: bóng chưa xét nó.
  const coDong = new Set(batches.map((b) => b.key));
  for (const d of dot) if (trong(d) && !luot.has(d.key) && !coDong.has(d.key) && gioDu.has(d.key) && now - gioDu.get(d.key) > MUON) s.choQuyet += 1;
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
    s.chayTron !== s.khop && `${s.chayTron} lượt chạy trọn mà chỉ ${s.khop} lượt có kết quả khớp`,
    s.matLog > 0 && `log không còn ${s.matLog} lượt sau mốc`,
  ].filter(Boolean);
  if (thieu.length > 0) return { ma: 4, so: s, dong: [...dong, `chưa đủ: ${thieu.join("; ")}`] };
  return { ma: 0, so: s, dong: [...dong, `KẾT LUẬN: khớp ở cả ${s.chayTron} lượt chạy trọn, ${s.dungHan} lượt đúng hạn`] };
}
