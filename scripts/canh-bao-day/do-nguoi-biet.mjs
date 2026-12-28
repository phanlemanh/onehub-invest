#!/usr/bin/env node
// do-nguoi-biet.mjs — HT111: thước vòng canh, tính tới lúc NGƯỜI biết chứ không dừng ở lúc máy báo.
//   node scripts/canh-bao-day/do-nguoi-biet.mjs --tu <YYYY-MM-DD> [--den <YYYY-MM-DD>] [--thu-dien-thoai]     (ngày giờ VN)
// Chỉ đọc, qua `gh` đang đăng nhập. Một dòng cho mỗi lần S03 mất phiên. «Người biết» là lúc người nhận thả 👍 ở issue hay ở một bình
// luận nhắc; bình luận tay và việc đóng issue không tính, vì phiên máy dùng chung tài khoản GitHub với người.
// Không có 👍 trước lúc hồi: đã hồi → «chậm nhất» (giờ máy báo hồi, không vào trung vị) · chưa hồi → «chưa ai biết» · đóng tay → không rõ.
// --thu-dien-thoai: đo issue thử của `canh-bao-day.mjs --thu-dien-thoai` thay cho S03. Thoát 0, hoặc 2 khi không đo được.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { laCanNguoi } from "../lib/canh-bao/can-nguoi.mjs";
import { KHO_MAC_DINH, NHAN } from "../lib/canh-bao/gui.mjs";
import { KHOA_THU } from "../lib/canh-bao/soan.mjs";

const phutGiua = (a, b) => Math.round((b - a) / 60_000);
const khoaCua = (than) => String(than ?? "").match(/^canh-bao-khoa: (\S+)$/m)?.[1] ?? null;
const lyDoCua = (than) => than.match(/^Lý do heartbeat: (\S+)$/m)?.[1];
const doTuCua = (than) => {
  const m = than.match(/^Đỏ từ: .*\((\S+Z)\)$/m);
  return m ? new Date(m[1]) : null;
};
const somNhat = (ds) => (ds.length ? new Date(Math.min(...ds)) : null);

/** Một issue của khoá đang đo → những gì cần để đo. */
function docIssue(it, { binhLuan, dau, khoa }) {
  // Chỉ tin bình luận do máy viết: người có thể chép lại chữ của máy.
  const may = (binhLuan[it.number] ?? []).filter((b) => b.user.type === "Bot" && khoaCua(b.body) === khoa);
  const than = [it.body, ...may.map((b) => b.body)];
  const nhac = may.filter((b) => /^Việc: (?:nhắc|thử nhắc)/m.test(b.body));
  const hoi = may.find((b) => /^Việc: (?:đã hồi|thử đóng)/m.test(b.body));
  return {
    so: it.number,
    mo: new Date(it.created_at),
    canNguoi: khoa === KHOA_THU || than.some((t) => laCanNguoi(khoa, lyDoCua(t))),
    doTu: somNhat(than.map(doTuCua).filter(Boolean)),
    hoi: hoi ? new Date(hoi.created_at) : null,
    dongTay: !hoi && it.state === "closed" ? new Date(it.closed_at) : null,
    nguoi: [...it.assignees.map((n) => n.login), ...nhac.flatMap((b) => [...b.body.matchAll(/^Gọi @([A-Za-z0-9_-]+):/gm)].map((m) => m[1]))],
    dau: [...(dau.issue[it.number] ?? []), ...nhac.flatMap((b) => dau.binhLuan[b.id] ?? [])].filter((d) => d.content === "+1"),
  };
}

/**
 * @param {object} o issues, binhLuan {số issue: []}, dau {issue: {số: []}, binhLuan: {id: []}} đúng khuôn trả lời của GitHub; `tu`, `den`
 *   lọc theo giờ mở của issue đầu, sau khi đã ghép, để không cắt đôi một lần đứt.
 * @returns {{dong: object[], trungVi: number|null, khongCanNguoi: number}}
 */
export function doNguoiBiet({ issues, binhLuan, dau, nguoiCauHinh, bayGio, khoa = "s03", tu = null, den = null }) {
  const trongKhoang = (luc) => (!tu || luc >= tu) && (!den || luc < den);
  const moiLan = [];
  let khongCanNguoi = 0;
  for (const it of [...issues].sort((a, b) => a.number - b.number)) {
    const k = khoaCua(it.body);
    if (k !== khoa) {
      if (k !== KHOA_THU && trongKhoang(new Date(it.created_at))) khongCanNguoi++;
      continue;
    }
    const d = docIssue(it, { binhLuan, dau, khoa });
    // Đóng tay lúc còn đứt thì máy mở issue mới ở lượt nhắc sau: vẫn là lần đứt ấy, vì nó đỏ từ trước lúc đóng tay.
    const truoc = moiLan.at(-1);
    if (truoc?.at(-1).dongTay && d.doTu && d.doTu <= truoc.at(-1).dongTay) truoc.push(d);
    else moiLan.push([d]);
  }
  const lan = moiLan.filter((ds) => trongKhoang(ds[0].mo));
  // Lý do heartbeat có thể đã đổi khi issue sau mở; máy vẫn gọi người, nên chỉ cần một issue của lần đứt nêu mất phiên.
  const canNguoi = lan.filter((ds) => ds.some((d) => d.canNguoi));
  khongCanNguoi += lan.filter((ds) => !canNguoi.includes(ds)).flat().length;
  const dong = canNguoi.map((ds) => {
    const [dau0, cuoi] = [ds[0], ds.at(-1)];
    const doTu = somNhat(ds.map((d) => d.doTu).filter(Boolean));
    const tuLucBao = !doTu || doTu > dau0.mo;
    const hong = tuLucBao ? dau0.mo : doTu;
    const ten = ds.flatMap((d) => d.nguoi);
    const nhan = new Set((ten.length ? ten : [nguoiCauHinh]).map((t) => t.toLowerCase()));
    const dauSom = somNhat(ds.flatMap((d) => d.dau).filter((x) => nhan.has(x.user.login.toLowerCase())).map((x) => new Date(x.created_at)));
    // 👍 thả sau khi đã hồi không nói được người biết lúc nào: chỉ còn chặn trên là lúc hồi.
    const [kieu, biet] = dauSom && !(cuoi.hoi && dauSom > cuoi.hoi) ? ["biet", dauSom] : cuoi.hoi ? ["cham-nhat", cuoi.hoi] : cuoi.dongTay ? ["dong-tay", null] : ["chua", null];
    const phut = kieu === "dong-tay" ? null : phutGiua(hong, biet ?? bayGio);
    return { so: ds.map((d) => d.so), hong, tuLucBao, mo: dau0.mo, kieu, biet, phut };
  });
  const so = dong.filter((d) => d.kieu === "biet").map((d) => d.phut).sort((a, b) => a - b);
  const giua = so.length >> 1;
  const trungVi = !so.length ? null : so.length % 2 ? so[giua] : (so[giua - 1] + so[giua]) / 2;
  return { dong, trungVi, khongCanNguoi };
}

function gioVN(d) {
  const v = new Date(d.getTime() + 7 * 3600_000).toISOString();
  return `${v.slice(11, 16)} ${v.slice(8, 10)}/${v.slice(5, 7)}`;
}

/** Bảng chữ, mỗi phần tử một dòng. */
export function inBang({ dong, trungVi, khongCanNguoi }) {
  const chu = {
    biet: (d) => `người biết ${gioVN(d.biet)} · ${d.phut} phút`,
    "cham-nhat": (d) => `không có 👍 trước lúc hồi, chậm nhất ${gioVN(d.biet)} (lúc hồi) · tối đa ${d.phut} phút`,
    chua: (d) => `chưa ai biết, đã ${d.phut} phút`,
    "dong-tay": () => "đóng tay, không rõ lúc hồi",
  };
  return [
    ...dong.map((d) => `${d.so.map((n) => `#${n}`).join(", ")} · hỏng ${gioVN(d.hong)}${d.tuLucBao ? " (tính từ lúc máy báo)" : ""} · mở ${gioVN(d.mo)} · ${chu[d.kieu](d)}`),
    ...(dong.length ? [] : ["Cần người: không có lần nào trong khoảng ngày này."]),
    trungVi === null ? "Trung vị từ lúc hỏng tới lúc người biết: chưa có số (chưa lần nào có 👍)" : `Trung vị từ lúc hỏng tới lúc người biết: ${trungVi} phút, ${dong.filter((d) => d.kieu === "biet").length} lần có 👍`,
    `Cảnh báo không cần người: ${khongCanNguoi} issue`,
  ];
}

/** `gh api` chỉ đọc (GET). `trang`: gộp mọi trang. `vang404`: 404 trả null thay vì ném. */
function docApi(duong, { trang = false, vang404 = false } = {}) {
  const r = spawnSync("gh", ["api", duong, ...(trang ? ["--paginate", "--slurp"] : [])], { encoding: "utf8", timeout: 60_000, maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(`gh api ${duong}: ${r.error.code ?? r.error.message}`);
  if (r.status !== 0) {
    if (vang404 && /HTTP 404/.test(r.stderr)) return null;
    throw new Error(`gh api ${duong}: ${r.stderr.replace(/\s+/g, " ").trim().slice(0, 200)}`);
  }
  const x = JSON.parse(r.stdout);
  return trang ? x.flat() : x;
}

const RE_NGAY = /^\d{4}-\d{2}-\d{2}$/;
function docNgay(chu, co) {
  const d = RE_NGAY.test(chu ?? "") ? new Date(`${chu}T00:00:00+07:00`) : new Date(NaN);
  if (Number.isNaN(d.getTime())) throw new Error(`${co} cần ngày dạng YYYY-MM-DD`);
  return d;
}

function chay(argv) {
  const o = { khoa: "s03" };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--tu") o.tu = docNgay(argv[++i], "--tu");
    else if (argv[i] === "--den") o.den = docNgay(argv[++i], "--den");
    else if (argv[i] === "--thu-dien-thoai") o.khoa = KHOA_THU;
    else throw new Error(`tham số lạ ${argv[i]}`);
  }
  if (!o.tu) throw new Error("thiếu --tu <YYYY-MM-DD>");
  const den = o.den ? new Date(o.den.getTime() + 24 * 3600_000) : null;
  const goc = `repos/${KHO_MAC_DINH}`;
  const issues = docApi(`${goc}/issues?labels=${NHAN}&state=all&per_page=100`, { trang: true });
  const nguoiCauHinh = docApi(`${goc}/actions/variables/NGUOI_NHAN`, { vang404: true })?.value || KHO_MAC_DINH.split("/")[0];
  const binhLuan = {};
  const dau = { issue: {}, binhLuan: {} };
  const docDau = (x, duong) => (x.reactions?.["+1"] ? docApi(`${goc}/issues/${duong}/reactions?per_page=100`, { trang: true }) : []);
  for (const it of issues.filter((i) => khoaCua(i.body) === o.khoa)) {
    binhLuan[it.number] = docApi(`${goc}/issues/${it.number}/comments?per_page=100`, { trang: true });
    dau.issue[it.number] = docDau(it, it.number);
    for (const b of binhLuan[it.number]) dau.binhLuan[b.id] = docDau(b, `comments/${b.id}`);
  }
  return inBang(doNguoiBiet({ issues, binhLuan, dau, nguoiCauHinh, bayGio: new Date(), khoa: o.khoa, tu: o.tu, den }));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(chay(process.argv.slice(2)).join("\n"));
  } catch (e) {
    console.error(`do-nguoi-biet: không đo được — ${e.message}`);
    process.exit(2);
  }
}
