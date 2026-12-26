// dieu-kien.mjs — bảng điều kiện ĐÓNG của bộ đẩy cảnh báo VH1 (canh-bao-day-toi-nguoi). Thuần: nhận tín hiệu đã đọc
// (doc-nguon.mjs) + giờ, trả các khoá đang đỏ. Luật đóng (hai lượt liền) nằm ở so-viec.mjs.
// Ngưỡng ở đây là bản duy nhất — design doc «Bảng điều kiện», hợp đồng AC-1.

export const NGUONG = Object.freeze({
  s03NgayPhut: 30,
  s03DemPhut: 60,
  factsPhut: 120,
  modelCuaSoPhut: 60,
  modelSanGoi: 20,
  modelTiLeMo: 0.9,
  modelTiLeHoi: 0.5,
  authHoiGio: 26,
  l5bPhut: 10,
  l6KhongUpPhut: 60,
  nhacGio: 6,
  hoiLuotLien: 2,
  tienTiLe: 0.8, // bằng bao_o của agent/config/tran-chung.json (test so)
});

/** Khoá điều kiện khi khoá lượt của chính bộ đẩy hỏng (VH1c canh-bao-day-khong-cam AC-2). */
export const KHOA_LUOT_HONG = "khoa-luot-hong";

/** Khuôn dòng chuẩn lỗi xác thực của một nguồn (VH1 định nghĩa, làn thu phát ở VHZ4): mã S + hai chữ số, giờ ISO UTC. */
export const KHUON_AUTH_FAIL = /AUTH FAIL \[(S\d{2})\] (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)/;

/** Khung ban ngày của S03: giờ VN (+07) từ 07:00 tới 21:59 — cùng khung L6(a) của scripts/lib/s03-song.sh. */
export function laGioNgayVN(d) {
  const h = (d.getUTCHours() + 7) % 24;
  return h >= 7 && h < 22;
}

/**
 * @typedef {object} TinHieu
 * @property {{chuoiDownTu: Date|null, upCuoi: Date|null, reason: string|null}} heartbeat
 * @property {{a: Date|null, b: Date|null, d: Date|null}} l6
 * @property {Set<string>|null} coSong   cờ a/b/c của zalo-watchdog-song-state; null = tệp vắng (phát lại từ log)
 * @property {{canhBaoCuoi: Date|null, dbOkCuoi: Date|null}} l5b
 * @property {Date|null} factsCuoi
 * @property {Map<string, Date>} authFail
 * @property {Map<string, {moi: boolean, okSau: boolean}>} jobFail
 * @property {{goi: number, loi: number}|null} aiCalls
 * @property {{ngayUsd: number, ngayTran: number, thangUsd: number, thangTran: number, dungNgay: string[], dungThang: string[]}|null} [aiSpend]  HT87: tiền model và nhóm đã bị từ chối trong kỳ
 * @property {string[]} vang
 * @property {{loi: string|null}} [khoaLuot]  lỗi mở khoá lượt khác «đã có lượt khác» (mã hệ thống), null khi lấy được khoá
 */

/**
 * Xét bảng điều kiện. `dangMo`: khoá đang mở (trễ hồi cho model-hong, job-fail).
 * @returns {{do: Map<string, {nguon: string|null, tinHieu: string[], reason?: string, tien?: {chi: number, tran: number, dung: string[]}}>, warn: string[]}}
 */
export function xet(t, bayGio, { jobBat = [], dangMo = new Set(), phaThu = null, tiLeTien = NGUONG.tienTiLe } = {}) {
  const ra = new Map();
  const warn = [];
  const phut = (d) => (bayGio.getTime() - d.getTime()) / 60000;

  // s03 — một sự cố, bốn tín hiệu (sổ quyết định: gộp L6 a/b/d và heartbeat DOWN).
  const tin = [];
  const up = t.heartbeat?.upCuoi ?? null;
  if (phaThu !== "chi-heartbeat") {
    for (const k of ["a", "b", "d"]) {
      const luc = t.l6?.[k] ?? null;
      const conCo = k !== "d" && t.coSong ? t.coSong.has(k) : false;
      // Không biết dòng up nào (log heartbeat vắng, đuôi không có up): chỉ tin dòng L6 trong 60′ gần nhất — dòng L6 cũ không mở s03.
      const moi = luc && (up ? luc > up : phut(luc) <= NGUONG.l6KhongUpPhut);
      if (moi || conCo) tin.push(`L6(${k})`);
    }
  }
  const downTu = t.heartbeat?.chuoiDownTu ?? null;
  if (downTu && (!up || downTu > up)) {
    const nguong = laGioNgayVN(bayGio) ? NGUONG.s03NgayPhut : NGUONG.s03DemPhut;
    if (phut(downTu) >= nguong) tin.push("heartbeat-DOWN");
  }
  if (tin.length) ra.set("s03", { nguon: "S03", tinHieu: tin, ...(t.heartbeat?.reason ? { reason: t.heartbeat.reason } : {}) });

  // l5b-db — dòng L5b trong 10′ gần nhất, chưa có dòng `ok … db:ok` mới hơn.
  const l5 = t.l5b?.canhBaoCuoi ?? null;
  if (l5 && phut(l5) <= NGUONG.l5bPhut && !(t.l5b.dbOkCuoi && t.l5b.dbOkCuoi > l5)) ra.set("l5b-db", { nguon: null, tinHieu: ["L5b"] });
  else if (l5 && dangMo.has("l5b-db") && !(t.l5b.dbOkCuoi && t.l5b.dbOkCuoi > l5)) ra.set("l5b-db", { nguon: null, tinHieu: ["L5b"] });

  // facts-cu — lần đẩy facts thành công cuối quá 45′.
  if (t.factsCuoi && phut(t.factsCuoi) > NGUONG.factsPhut) ra.set("facts-cu", { nguon: null, tinHieu: ["facts"] });

  // model-hong — trong 60′: ≥ 20 lời gọi và ≥ 90% lỗi; đang mở thì giữ tới khi < 50% (hoặc 0 lời gọi).
  if (t.aiCalls) {
    const { goi, loi } = t.aiCalls;
    const tiLe = goi ? loi / goi : 0;
    const mo = goi >= NGUONG.modelSanGoi && tiLe >= NGUONG.modelTiLeMo;
    const giu = dangMo.has("model-hong") && goi > 0 && !(goi >= NGUONG.modelSanGoi && tiLe < NGUONG.modelTiLeHoi);
    if (mo || giu) ra.set("model-hong", { nguon: null, tinHieu: ["ai_calls"] });
  }

  // tran-tien-… (HT87) — tổng tới 80% trần của kỳ; có lời bị từ chối thì «chạm trần» thay cho 80%, trừ khi việc 80% đang mở. Sang kỳ
  // mới tổng và danh sách từ chối về 0 nên tự hồi.
  if (t.aiSpend) {
    const s = t.aiSpend;
    for (const [ky, chi, tran, dung] of [["ngay", s.ngayUsd, s.ngayTran, s.dungNgay], ["thang", s.thangUsd, s.thangTran, s.dungThang]]) {
      const v = { nguon: null, tinHieu: ["ai_spend"], tien: { chi, tran, dung } };
      if (dung.length) ra.set(`tran-tien-dung-${ky}`, v);
      if (chi >= tran * tiLeTien - 1e-9 && (!dung.length || dangMo.has(`tran-tien-80-${ky}`))) ra.set(`tran-tien-80-${ky}`, v);
    }
  }

  // auth-fail-S0x — dòng AUTH FAIL [S0x] trong 26 giờ gần nhất, mỗi mã nguồn một khoá.
  for (const [ma, luc] of t.authFail ?? []) {
    if (luc <= bayGio && phut(luc) < NGUONG.authHoiGio * 60) ra.set(`auth-fail-${ma}`, { nguon: ma, tinHieu: ["AUTH-FAIL"] });
  }

  // job-fail:<job> — chỉ job trong danh sách bật (rỗng tới VH5); job khác chỉ WARN cục bộ.
  for (const [job, v] of t.jobFail ?? []) {
    const khoa = `job-fail:${job}`;
    if (!((v.moi || dangMo.has(khoa)) && !v.okSau)) continue;
    if (jobBat.includes(job)) ra.set(khoa, { nguon: null, tinHieu: ["JOB-FAIL"] });
    else if (v.moi) warn.push(`WARN canh-bao: JOB FAIL mới của job «${job}» — job chưa bật cảnh báo (chờ VH5), chỉ ghi nhật ký`);
  }

  // khoa-luot-hong — khoá lượt không mở được vì lỗi khác «đã có lượt khác» (VH1c). Nhường lượt không bao giờ tới đây.
  const loiKhoa = t.khoaLuot?.loi ?? null;
  if (loiKhoa) ra.set(KHOA_LUOT_HONG, { nguon: null, tinHieu: ["KHOA-LUOT"], ma: loiKhoa });

  // Khoá có nguồn vắng: không xét được, KHÔNG coi là hồi (so-viec giữ nguyên trạng thái, không đóng issue).
  const vang = new Set(t.vang ?? []);
  const khongXet = new Set();
  if (vang.has("heartbeat") && vang.has("alerts")) khongXet.add("s03");
  if (vang.has("alerts") || vang.has("watchdog")) khongXet.add("l5b-db");
  if (vang.has("cloud-sync")) khongXet.add("facts-cu");
  if (vang.has("ai_calls")) khongXet.add("model-hong");
  if (vang.has("ai_spend")) for (const k of ["80-ngay", "80-thang", "dung-ngay", "dung-thang"]) khongXet.add(`tran-tien-${k}`);
  return { do: ra, warn, khongXet };
}
