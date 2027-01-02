// xet-job.mjs — VH5 (don-bao-dong-gia): xét kết cục các job nền trong một lượt 5 phút của bộ đẩy.
// Nhận lời gọi lệnh qua `goiLenh` (scripts/canh-bao-day/goi-lenh.mjs, hay bản giả của test) — tệp này không gọi lệnh nào.
// Trả cùng khuôn với dieu-kien.xet: khoá đang đỏ (`do`), dòng WARN, khoá không xét được; cộng trạng thái job mới để ghi.
import { statSync } from "node:fs";
import path from "node:path";

import { BANG_JOB, BO_NHO_MO, BUOC_MODEL, CHAM_GIAY, CHAM_PHUT, CHUA_BAT, TEN_BO_NHO, TEN_CHAN_XOA, TEN_DOI_SOAT, TEN_NHANH_CHAM, TEN_RIENG, TEN_TU_NHAT_KY, TIEN_TO, bamNhan, docLaunchctl, ketCuc } from "./job.mjs";
import { catLuot, docBoNho, docChanXoa, docNhanhS03, docKhoang, tepNhatKy, xetChu } from "./nhat-ky-luot.mjs";

/** Bước model mở khoá khi lần hỏng đầu và lần gần nhất cách nhau từ 20 giờ. */
export const BUOC_MODEL_GIO = 20;
/** Nhãn launchd của chính bộ đẩy — số lượt của nó cho biết phiên launchd đã dựng lại chưa (HT82). */
const NHAN_BO_DAY = `${TIEN_TO}canh-bao-day`;
export const khoaJob = (ten) => `job-fail:${ten}`;
const KHOA_BANG = new Set([...BANG_JOB.map((j) => khoaJob(j.ten)), ...BUOC_MODEL.map(khoaJob), ...TEN_TU_NHAT_KY.map(khoaJob), ...TEN_RIENG.map(khoaJob)]);
/** Khoá job-fail thuộc bảng VH5 (gồm khoá bước model và khoá đọc từ nhật ký). */
export const laKhoaVH5 = (khoa) => KHOA_BANG.has(khoa);

const coTep = (tep) => {
  try {
    return statSync(tep).size;
  } catch {
    return null;
  }
};

/** Trạng thái job đọc từ tệp: thiếu khoá hay sai kiểu thì như trống. */
export function trangThaiJobRong(x) {
  const o = x && typeof x === "object" ? x : {};
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const tu = typeof o.thuoc?.tu === "string" ? o.thuoc.tu : null;
  // `biet`: thước đã từng cho kết luận (đỏ hay hết) kể từ lúc có tệp trạng thái. Mất tệp thì về false.
  // `luotDay`: số lượt của bộ đẩy ở lượt launchd gần nhất; null khi trạng thái do mã trước HT82 viết.
  const luotDay = Number.isInteger(o.luotDay) ? o.luotDay : null;
  // `chanXoa` (HT85): bảng đang bị chặn xoá. `biet` như của thước: false khi chưa thấy lượt nào chặn hay xong từ lúc có tệp trạng thái.
  const cx = obj(o.chanXoa);
  const bang = (Array.isArray(cx.bang) ? cx.bang : []).filter((b) => Number.isInteger(b?.xoa));
  const cxTu = typeof cx.tu === "string" && bang.length ? cx.tu : null;
  const chanXoa = { tu: cxTu, bang: cxTu ? bang : [], ma: Number.isInteger(cx.ma) ? cx.ma : null, lien: Number.isInteger(cx.lien) ? cx.lien : 0, biet: cxTu !== null || cx.biet === true };
  // `nhanh`, `doiSoat` (PL22): chuỗi lượt nhanh S03 quá giờ đang chạy tới, và lần đối soát đêm cuối. null = chưa thấy dòng nào.
  const laLuc = (v) => typeof v === "string" && !Number.isNaN(Date.parse(v));
  const n = obj(o.nhanh);
  const nhanh = laLuc(n.cuoi) && Number.isInteger(n.lien) ? { cuoi: n.cuoi, lien: n.lien, tu: laLuc(n.tu) ? n.tu : null, lau: Number(n.lau) || 0 } : null;
  const ds = obj(o.doiSoat);
  const doiSoat = laLuc(ds.luc) && Number.isInteger(ds.khac) ? { luc: ds.luc, khac: ds.khac } : null;
  // `boNho` (HT130): cảnh báo bộ nhớ đang mở từ lúc nào, vì gì; `mat` = số lượt chép trọn liền xong mà không đo được. `biet` như của chanXoa.
  const bn = obj(o.boNho);
  const bnTu = laLuc(bn.tu) && LY_DO_BO_NHO.includes(bn.lyDo) ? bn.tu : null;
  const boNho = { tu: bnTu, lyDo: bnTu ? bn.lyDo : null, tiLe: bnTu && Number.isInteger(bn.tiLe) ? bn.tiLe : null, mat: Number.isInteger(bn.mat) ? bn.mat : 0, biet: bnTu !== null || bn.biet === true };
  return { job: { ...obj(o.job) }, buoc: { ...obj(o.buoc) }, thuoc: { tu, biet: tu !== null || o.thuoc?.biet === true }, chanXoa, luotDay, nhanh, doiSoat, boNho };
}

const LY_DO_BO_NHO = ["ti-le", "tran", "tu-huy", "khong-do"];
/**
 * HT130: cộng các lượt vừa đọc vào trạng thái bộ nhớ, từng lượt theo thứ tự. Chỉ lượt chép trọn xong và đo được dưới ngưỡng mới đóng: lượt tăng
 * dần nhẹ hơn hẳn, cho nó đóng thì cảnh báo mở rồi đóng mỗi ngày. `lanDau`: chưa có vạch nhật ký, các lượt cũ trước HT130 đều thiếu dòng đo.
 */
function congBoNho(cu, ds, luc, lanDau) {
  let s = cu;
  const mo = (lyDo, tiLe = null) => ({ ...s, tu: s.tu ?? luc, lyDo, tiLe, biet: true });
  for (const l of ds) {
    if (l.ma === 134) s = mo(l.tran ? "tran" : "tu-huy");
    else if (l.do && l.do.tiLe >= BO_NHO_MO) s = { ...mo("ti-le", l.do.tiLe), mat: l.tron ? 0 : s.mat };
    else if (l.tron && l.ma === 0 && l.do) s = { tu: null, lyDo: null, tiLe: null, mat: 0, biet: true };
    else if (l.tron && l.ma === 0) {
      if (lanDau) continue;
      s = { ...s, mat: s.mat + 1 };
      if (s.mat >= 2 && !s.tu) s = mo("khong-do");
    }
  }
  return s;
}

/** Cộng các lượt nhanh vừa đọc vào chuỗi quá giờ; một lượt trong giờ, hay khoảng trống quá `HO_NHANH_PHUT`, là hết chuỗi. */
const HO_NHANH_PHUT = 30;
function congNhanh(cu, ds) {
  let s = cu;
  for (const { luc, giay } of ds) {
    const noi = s?.lien && Date.parse(luc) - Date.parse(s.cuoi) <= HO_NHANH_PHUT * 60e3 ? s : null;
    s = giay > CHAM_GIAY ? { cuoi: luc, lien: (noi?.lien ?? 0) + 1, tu: noi?.tu ?? luc, lau: Math.max(noi?.lau ?? 0, giay) } : { cuoi: luc, lien: 0, tu: null, lau: 0 };
  }
  return s;
}
// Không có dòng mới quá lâu (tắt lượt nhanh, job đứng): số cũ không nói gì về hôm nay nữa. Job đứng đã có cảnh báo của job.
const CU_NHANH_GIO = 2;
const CU_DOI_SOAT_GIO = 30;

/** Đọc kết quả lệnh thước `check-freshness.mjs --chi-cloud-sync`: "do" | "het" | "khong-do" | "la". */
export function docThuoc(t) {
  const dong = `${t?.ra ?? ""}\n${t?.loi ?? ""}`.split("\n");
  const co = (dau) => dong.some((l) => l.startsWith(dau));
  if (t?.ma === 1 && co("⚠️ Đồng bộ cloud: hỏng")) return "do";
  if (t?.ma === 0 && co("Đồng bộ cloud: ổn")) return "het";
  if (t?.ma === 0 && co("Đồng bộ cloud: không đo được")) return "khong-do";
  return "la";
}

/**
 * launchd đếm lại số lượt của mọi job từ 0 khi phiên người dùng dựng lại (máy khởi động lại, đăng xuất rồi đăng nhập). Job chạy một
 * lượt mỗi phiên thì số lượt trước và sau đều là 1 nên `ketCuc` không thấy gì mới. Trong một phiên, số lượt của chính bộ đẩy tăng ở
 * mỗi lượt; không tăng nghĩa là phiên mới → số lượt đã biết của mọi job về 0. Chuỗi đỏ và vạch nhật ký giữ nguyên.
 * Người gõ tay thì launchd không ghi «running», số lượt là số đã xong: bằng mốc là cùng phiên, dưới mốc là phiên mới. Phải nhận ra ngay
 * ở lượt ấy, vì nó cũng đếm job: để lượt launchd sau mới nhận ra thì cùng một lượt job bị đếm hai lần. Cùng phiên thì không ghi mốc.
 * @returns {boolean} true khi lượt này là lượt đầu nhận ra phiên mới.
 */
function nhanPhienMoi(tt, d) {
  const soLuot = d.dangChay ? d.xong + 1 : d.xong; // docLaunchctl đã trừ lượt đang chạy
  const phienMoi = tt.luotDay !== null && (d.dangChay ? soLuot <= tt.luotDay : soLuot < tt.luotDay);
  if (d.dangChay || phienMoi) tt.luotDay = soLuot;
  if (phienMoi) for (const [ten, st] of Object.entries(tt.job)) tt.job[ten] = { ...st, xong: 0 };
  return phienMoi;
}

/**
 * @param {object} o
 * @param {{lietKe:()=>string[]|null, inJob:(nhan:string)=>string|null, thuoc:(x:{log:string,bayGio:Date})=>{ma:number|null,ra:string,loi:string}}} o.goiLenh
 * @param {object} o.trangThai  khoá `job` của tệp trạng thái (có thể vắng)
 * @param {Set<string>} o.dangMo  khoá đang mở (trạng thái + issue)
 * @param {Date} o.bayGio
 * @param {string} o.thuMucLog  thư mục nhật ký job (pipeline/logs của checkout chính)
 * @param {string} [o.cloudSyncLog]  nhật ký cloud-sync cho lệnh thước (mặc định trong thuMucLog)
 * @returns {{do: Map<string, object>, warn: string[], khongXet: Set<string>, trangThaiMoi: object, tomTat: {ten:string, chu:string}[]}}
 */
export function xetJob({ goiLenh, trangThai, dangMo = new Set(), bayGio, thuMucLog, cloudSyncLog, bang = BANG_JOB, chuaBat = CHUA_BAT }) {
  const tt = trangThaiJobRong(trangThai);
  const doMap = new Map();
  const warn = [];
  const khongXet = new Set();
  const tomTat = [];
  const luc = bayGio.toISOString();
  const csLog = cloudSyncLog ?? (thuMucLog ? path.join(thuMucLog, "cloud-sync.log") : null);

  const ds = goiLenh.lietKe();
  const doc = new Map(); // ten → kết quả đọc launchctl (null = không đo được)
  let phienMoi = false;
  // Không biết còn phiên cũ hay đã phiên mới thì chưa đếm job nào: số lượt launchd vẫn còn đó, lượt sau đọc được sẽ tính đủ và đúng một lần.
  let moPhien = false;
  if (ds !== null) {
    const d = ds.includes(NHAN_BO_DAY) ? docLaunchctl(goiLenh.inJob(NHAN_BO_DAY)) : null;
    if (d) phienMoi = nhanPhienMoi(tt, d);
    else moPhien = ds.includes(NHAN_BO_DAY) || tt.luotDay !== null;
  }
  if (ds === null || moPhien) {
    warn.push(
      ds === null
        ? "WARN canh-bao: launchctl list không đo được — bỏ qua mọi job lượt này"
        : "WARN canh-bao: không đọc được số lượt của bộ đẩy — bỏ qua mọi job lượt này, lượt sau xét lại",
    );
    for (const j of bang) {
      khongXet.add(khoaJob(j.ten));
      tomTat.push({ ten: j.ten, chu: "không đo được" });
    }
  } else {
    const theoBam = new Map(ds.map((n) => [bamNhan(n), n]));
    const biet = new Set([...bang, ...chuaBat].map((j) => j.bamNhan));
    for (const n of ds) if (!biet.has(bamNhan(n))) warn.push(`WARN canh-bao: nhãn launchd «${n}» không ở bảng bật hay chưa bật — chưa theo dõi`);
    for (const j of bang) {
      const nhan = theoBam.get(j.bamNhan);
      const d = nhan ? docLaunchctl(goiLenh.inJob(nhan)) : null;
      doc.set(j.ten, d);
      if (!d) {
        warn.push(`WARN canh-bao: job «${j.ten}» không đo được — ${nhan ? "launchctl print lỗi hay lạ khuôn" : `không thấy nhãn ${TIEN_TO}*`}`);
        khongXet.add(khoaJob(j.ten));
        tomTat.push({ ten: j.ten, chu: "không đo được" });
      }
    }
  }

  for (const j of bang) {
    const d = doc.get(j.ten);
    if (!d) continue;
    const st = { lien: null, tu: null, ma: null, biDung: false, tinHieu: null, deadlock: false, ...tt.job[j.ten] };
    const kc = ketCuc(st.xong, d, j.boQua);
    // Số lượt vừa xong kể từ vạch; không biết khi chưa có vạch, số lượt tụt, hay vừa sang phiên launchd mới.
    const soXong = !phienMoi && st.vach !== undefined && st.vach !== null && d.xong > st.xong ? d.xong - st.xong : undefined;
    st.xong = d.xong;
    tomTat.push({ ten: j.ten, chu: d.xong > 0 ? (d.biDung ? "bị hệ thống dừng" : `mã ${d.ma}`) : "chưa chạy từ lúc khởi động" });

    // Phần nhật ký của lượt vừa xong (ba job có đọc nhật ký).
    let x = null;
    let cx = null;
    const tep = j.nhatKy && thuMucLog ? tepNhatKy(thuMucLog, j.nhatKy) : null;
    if (tep && kc !== null) {
      const k = docKhoang(tep, st.vach ?? undefined);
      if (k) {
        const c = catLuot(j.ten, k.chu, d.dangChay, soXong);
        x = xetChu(c.luot, { ma: d.ma, biDung: d.biDung, tron: k.tron });
        if (j.ten === "cloud-sync") {
          const daXong = k.chu.slice(0, c.phanSau); // mọi lượt đã xong kể từ vạch, không chỉ lượt cuối
          cx = docChanXoa(daXong);
          tt.boNho = congBoNho(tt.boNho, docBoNho(daXong), luc, st.vach === undefined || st.vach === null);
        }
        if (j.ten.startsWith("s03-nap-")) {
          const n = docNhanhS03(k.chu.slice(0, c.phanSau));
          if (n.nhanh.length) tt.nhanh = congNhanh(tt.nhanh, n.nhanh);
          if (n.doiSoat) tt.doiSoat = n.doiSoat;
        }
        st.vach = d.dangChay ? k.den - Buffer.byteLength(k.chu.slice(c.phanSau)) : k.den;
      }
    } else if (tep && !d.dangChay) {
      const co = coTep(tep);
      if (co !== null) st.vach = co;
    }

    if (kc === "bo-qua") warn.push(`canh-bao: ${j.ten} mã ${d.ma} — trạng thái đã biết, không tính`);
    else if (kc === "do" && !x?.chiModel) {
      st.lien = (st.lien ?? 0) + 1;
      st.tu = st.tu ?? luc;
      st.deadlock = Boolean(st.deadlock || x?.deadlock);
      Object.assign(st, { ma: d.ma, biDung: d.biDung, tinHieu: d.tinHieu });
    } else if (kc === "xanh" || kc === "do") {
      Object.assign(st, { lien: 0, tu: null, deadlock: false, ma: d.ma, biDung: false, tinHieu: null });
    }
    // Bước model: thấy bước chạy xanh ở bất kỳ lượt nào (kể cả lượt đỏ vì bước khác) là hồi; chỉ lượt chỉ-lỗi-model cộng đếm hỏng.
    if (x) {
      for (const b of x.buocXanh) if (BUOC_MODEL.includes(b)) tt.buoc[b] = { lien: 0, tu: null, cuoi: luc, ma: 0 };
      if (x.chiModel) {
        for (const b of x.buocHong) {
          const sb = { lien: 0, tu: null, ...tt.buoc[b.buoc] };
          const moi = { lien: (sb.lien ?? 0) + 1, tu: sb.tu ?? luc, cuoi: luc, ma: b.ma };
          tt.buoc[b.buoc] = moi;
          warn.push(`WARN canh-bao: bước model «${b.buoc}» hỏng lần liền ${moi.lien} từ ${moi.tu}`);
        }
      }
    }
    tt.job[j.ten] = st;
    // Chặn xoá (HT85): một lượt có dòng chặn là mở; chỉ lượt đồng bộ xong mới gỡ. Lượt hỏng vì chuyện khác không nói gì về bảng ấy.
    if (cx?.chan.length) tt.chanXoa = { tu: tt.chanXoa.tu ?? luc, bang: cx.chan, ma: d.ma, lien: tt.chanXoa.lien + 1, biet: true };
    else if (cx) tt.chanXoa = { tu: null, bang: [], ma: null, lien: 0, biet: true };

    const khoa = khoaJob(j.ten);
    const mo = dangMo.has(khoa);
    if (st.lien === null) {
      if (mo) khongXet.add(khoa); // RF-3: chưa có kết cục nào từ lúc có trạng thái — không biết đã hồi chưa
      continue;
    }
    if (st.lien >= j.nguong || (st.deadlock && st.lien >= 1) || (mo && st.lien >= 1)) {
      doMap.set(khoa, {
        nguon: null,
        tinHieu: ["LAUNCHD", ...(st.deadlock ? ["DEADLOCK"] : [])],
        job: { ma: st.ma, biDung: st.biDung, tinHieu: st.tinHieu, lien: st.lien, tu: st.tu },
      });
    }
  }

  // Thước «Đồng bộ cloud» (HT27) cho khoá cloud-sync.
  const kcs = khoaJob("cloud-sync");
  if (csLog && bang.some((j) => j.ten === "cloud-sync")) {
    const kq = docThuoc(goiLenh.thuoc({ log: csLog, bayGio }));
    if (kq === "do" || kq === "het") tt.thuoc.biet = true;
    if (kq === "do") tt.thuoc.tu = tt.thuoc.tu ?? luc;
    else if (kq === "het") tt.thuoc.tu = null;
    else if (kq === "khong-do") warn.push("WARN canh-bao: thước Đồng bộ cloud không đo được — không mở, giữ issue thước đã mở");
    else warn.push("WARN canh-bao: thước Đồng bộ cloud trả đầu ra lạ — giữ issue");
    if (tt.thuoc.tu && kq !== "het") {
      const v = doMap.get(kcs);
      if (v) v.tinHieu = [...v.tinHieu, "DONG-BO-CLOUD"];
      else {
        const st = tt.job["cloud-sync"] ?? {};
        doMap.set(kcs, { nguon: null, tinHieu: ["DONG-BO-CLOUD"], job: { ma: null, biDung: false, tinHieu: null, lien: st.lien ?? 0, tu: tt.thuoc.tu } });
      }
      khongXet.delete(kcs);
    } else if ((kq === "la" || (kq === "khong-do" && !tt.thuoc.biet)) && dangMo.has(kcs) && !doMap.has(kcs)) {
      khongXet.add(kcs); // đầu ra lạ, hay mất trạng thái mà thước chưa kết luận: không biết thước đã hết đỏ chưa
    }
  }

  // Khoá chặn xoá: đỏ ngay từ lượt đầu bị chặn.
  const kcx = khoaJob(TEN_CHAN_XOA);
  const cx = tt.chanXoa;
  if (cx.tu) doMap.set(kcx, { nguon: null, muc: cx.bang.map((b) => b.bang ?? "bảng khác"), tinHieu: ["CHAN-XOA"], job: { ma: cx.ma, biDung: false, tinHieu: null, lien: cx.lien, tu: cx.tu, chan: cx.bang } });
  else if (!cx.biet && dangMo.has(kcx)) khongXet.add(kcx); // mất trạng thái: chưa thấy lượt nào chặn hay xong

  // HT130: khoá bộ nhớ của lượt đồng bộ. `muc` chỉ có khi tự huỷ: issue đang mở vì tỉ lệ mà lượt sau tràn thì nhắc ngay, không chờ nhịp nhắc.
  const kbn = khoaJob(TEN_BO_NHO);
  const bn = tt.boNho;
  if (bn.tu) doMap.set(kbn, { nguon: null, muc: ["tran", "tu-huy"].includes(bn.lyDo) ? [bn.lyDo] : [], tinHieu: ["BO-NHO"], job: { tu: bn.tu, lyDo: bn.lyDo, tiLe: bn.tiLe } });
  else if (!bn.biet && dangMo.has(kbn)) khongXet.add(kbn); // mất trạng thái: chưa thấy lượt nào mở hay đóng

  // PL22: lượt nhanh S03 quá giờ suốt một giờ, và đối soát đêm khác 0.
  const cachGio = (luc) => (bayGio.getTime() - Date.parse(luc)) / 3600e3;
  const n = tt.nhanh;
  const kn = khoaJob(TEN_NHANH_CHAM);
  if (!n) { if (dangMo.has(kn)) khongXet.add(kn); }
  else if (n.lien && cachGio(n.cuoi) <= CU_NHANH_GIO && (dangMo.has(kn) || Date.parse(n.cuoi) - Date.parse(n.tu) >= CHAM_PHUT * 60e3)) {
    doMap.set(kn, { nguon: null, tinHieu: ["LUOT-NHANH"], job: { lien: n.lien, tu: n.tu, lau: n.lau } });
  }
  const kd = khoaJob(TEN_DOI_SOAT);
  if (!tt.doiSoat) { if (dangMo.has(kd)) khongXet.add(kd); }
  else if (tt.doiSoat.khac > 0 && cachGio(tt.doiSoat.luc) <= CU_DOI_SOAT_GIO) {
    doMap.set(kd, { nguon: null, tinHieu: ["DOI-SOAT"], job: { tu: tt.doiSoat.luc, khac: tt.doiSoat.khac } });
  }

  // Khoá bước model: đỏ khi lần hỏng đầu và lần gần nhất cách nhau từ 20 giờ (không so với giờ hiện tại).
  for (const b of BUOC_MODEL) {
    const sb = tt.buoc[b];
    const khoa = khoaJob(b);
    const mo = dangMo.has(khoa);
    if (!sb) {
      if (mo) khongXet.add(khoa); // mất trạng thái: chưa thấy lượt nào của bước này — không biết đã hồi chưa
      continue;
    }
    if (!(sb.lien >= 1) || !sb.tu || !sb.cuoi) continue;
    // Issue đang mở thì một lần hỏng cũng giữ nó mở (đếm có thể vừa bắt đầu lại sau khi mất trạng thái).
    if (mo || new Date(sb.cuoi).getTime() - new Date(sb.tu).getTime() >= BUOC_MODEL_GIO * 3600e3) {
      doMap.set(khoa, { nguon: null, tinHieu: ["BUOC-MODEL"], job: { ma: sb.ma, biDung: false, tinHieu: null, lien: sb.lien, tu: sb.tu } });
    }
  }
  return { do: doMap, warn, khongXet, trangThaiMoi: tt, tomTat };
}
