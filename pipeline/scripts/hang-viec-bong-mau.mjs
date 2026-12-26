// hang-viec-bong-mau.mjs — BT7 hang-viec-chay-bong-s06: dữ liệu mẫu dùng chung của hai bộ thử (thuần và có DB): snapshot, log của lệnh cũ, ma trận ca.
// Tên loại snapshot mang tên nguồn thật nên rút lúc chạy từ chính bộ thu trong kho, không viết ra chữ.
import { mkdirSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";

import { CHUOI } from "../hang-viec/chuoi.mjs";
import { docLog } from "../so-luot-chay/doc.mjs";
import { JOBS } from "../so-luot-chay/job.mjs";
import { khopTen } from "../so-luot-chay/lich.mjs";
import { GOC, tepBocCua } from "./so-luot-chay-tep-boc.mjs";

/** Tệp bọc của lệnh hằng ngày, và các tệp Node nó gọi, đường tính từ gốc kho; bộ thu là tệp đầu, bước nạp là tệp có chữ `import`. */
export const TEP_BOC = tepBocCua(JOBS.find((j) => j.schedule === CHUOI.chain));
export const TEP_GOI = [...new Set([...TEP_BOC.chu.matchAll(/\bpipeline\/([\w/-]+\.mjs)/g)].map((m) => `pipeline/${m[1]}`))];
export const BO_THU = TEP_GOI.find((t) => path.basename(t).startsWith("collect-"));
export const BUOC_NAP = TEP_GOI.find((t) => path.basename(t).startsWith("import-"));
/** Tên thật của loại snapshot, băm khớp khai báo của chuỗi. */
export const LOAI = [...readFileSync(path.join(GOC, BO_THU), "utf8").matchAll(/"([\w-]+)"/g)].map((m) => m[1]).find((x) => khopTen(x, CHUOI.kind));
if (!LOAI) throw new Error("không rút được loại snapshot từ bộ thu");

export const PHUT = 60_000;
export const NGAY = 24 * 60 * PHUT;
export const T0 = Date.parse("2026-12-24T05:30:00.000Z");
export const luc = (phut) => new Date(T0 + phut * PHUT);
/** Giờ trong tên snapshot, đúng phép bộ thu dùng; bộ thu đổi phép ấy thì nạp tệp này là lỗi. */
const PHEP_TEN = '.toISOString().replace(/[:.]/g, "").slice(0, 17)';
if (!readFileSync(path.join(GOC, BO_THU), "utf8").includes(PHEP_TEN)) throw new Error("bộ thu đổi khuôn giờ trong tên snapshot");
export const gioTen = (phut) => luc(phut).toISOString().replace(/[:.]/g, "").slice(0, 17);
export const DS = ["v1", "v2", "v3", "v4", "v5", "v6"]; // v6 luôn rỗng
export const BIET = new Set([...DS, "vtat"]);
export const GAN = new Set(["v1", "v2", "v3", "v4", "v5"]);
export const CHU = (vungs) => vungs.flatMap((v) => [`${v} mục một: 20`, `${v} mục hai: 0`]);

/** Ghi một snapshot như bộ thu: thư mục <vùng>/<vùng>__<loại>__<giờ>. `chu`: ghi chú; `sua`: sửa manifest trước khi ghi. */
export function ghiSnap(goc, vung, { bat = 0, xong, chu = CHU([vung]), loai = LOAI, sua = (m) => m, tho = null, suaLuc = luc(xong) } = {}) {
  const id = `${vung}__${loai}__${gioTen(xong)}`;
  const d = path.join(goc, vung, id);
  mkdirSync(d, { recursive: true });
  const m = { schemaVersion: 1, snapshotId: id, city: vung, startedAt: luc(bat).toISOString(), finishedAt: luc(xong).toISOString(), coverage: { notes: chu } };
  const f = path.join(d, "manifest.json");
  writeFileSync(f, tho ?? JSON.stringify(sua(m)));
  utimesSync(f, suaLuc, suaLuc);
  return id;
}
/** Một lượt trọn danh sách: `vungs` là [vùng, phút xong], ghi chú cộng dồn; `loi`: vùng lỗi, có ghi chú mà không có snapshot. */
export function ghiLuot(goc, vungs, { bat = 0, loi = [] } = {}) {
  const da = [];
  return vungs.flatMap(([v, xong]) => {
    da.push(v);
    return loi.includes(v) ? [] : [ghiSnap(goc, v, { bat, xong, chu: CHU(da) })];
  });
}
export const LA = "khong-phai-luot-hang-ngay";
export const NAM = [["v1", 9], ["v2", 18], ["v3", 27], ["v4", 36], ["v5", 45]];

// ---- Log của lệnh cũ, và ma trận đối chiếu ----

export const BC = CHUOI.steps;
export const idCua = (vung, xong) => `${vung}__${LOAI}__${gioTen(xong)}`;
export const dongBuoc = (b, { ma = 0, xong = 60 } = {}) => `JOB STEP [${CHUOI.job}] bước ${b} mã ${ma} giây 60 nhanh 0 luc ${luc(xong).toISOString().replace(/\.\d{3}Z$/, "Z")}`;
/** Dòng tệp bọc in khi một vùng nạp hỏng, trước khi thoát; chữ lấy từ chính tệp bọc. */
export const DONG_DUNG = /echo "(❌ import [^"]* dừng trước transform[^"]*)"/.exec(TEP_BOC.chu)?.[1];
if (!DONG_DUNG) throw new Error("không rút được dòng dừng của bước nạp từ tệp bọc");
/** Dòng bộ thu in khi xong một mục và khi nguồn chặn; bộ thu đổi chữ ấy thì nạp tệp này là lỗi. */
for (const x of ["`⛔ ${region.city}/${feed.note}: ${e.message} — DỪNG CẢ LƯỢT`", "`  ${region.city} ${feed.note}: ${feedCount} ads`", "`page ${page}: HTTP ${res.status}`"]) {
  if (!readFileSync(path.join(GOC, BO_THU), "utf8").includes(x)) throw new Error(`bộ thu đổi dòng log: ${x}`);
}
/** Chữ log của một lượt lệnh cũ. `chan`: [vùng, trang, số tin của từng mục đã xong] khi nguồn chặn ở mục kế của vùng ấy; `ok`: bản có dòng `manifest ok`, theo thứ tự; `dung`: tệp bọc dừng vì có vùng nạp hỏng; `buoc`: dòng bước chế biến. */
export const chuLuot = ({ ds = DS, snap, ok = snap, chan = null, dung = false, buoc = BC.map((b, i) => dongBuoc(b, { xong: 60 + i })) }) => [
  `regions (source_groups): ${ds.join(", ")}`,
  ...snap.map((id) => `✅ ${id.split("__")[0]}: 20 ads → ${id}`),
  ...(chan ? [...(chan[2] ?? []).map((n, i) => `  ${chan[0]} mục ${i}: ${n} ads`), `⛔ ${chan[0]}/mục kế: page ${chan[1]}: HTTP 429 — DỪNG CẢ LƯỢT`] : []),
  ...ok.map((id) => `manifest ok: ${id} — 20 items`),
  ...(dung ? [DONG_DUNG] : []),
  ...buoc,
].map((x) => `${x}\n`).join("");
export const NAM_ID = NAM.map(([v, xong]) => idCua(v, xong));
export const dotCua = (ds, bat = 0) => ({ key: luc(bat).toISOString(), startedAt: luc(bat), ghiChu: ds.map(([v]) => v), snap: ds.map(([vung, xong]) => ({ id: idCua(vung, xong), vung, soMuc: 2, finishedAt: luc(xong) })) });
/** Quyết định như đọc lại từ DB. */
export const qd = (ids = NAM_ID, { bat = 0, quyetLuc = 51, ds = DS } = {}) => ({
  key: luc(bat).toISOString(), startedAt: luc(bat), snapshots: ids, regions: ds, decidedAt: luc(quyetLuc), eligibleAt: luc(quyetLuc - 1),
  steps: [...ids.map((snapshotId) => ({ step: "nap", snapshotId })), ...BC.map((step) => ({ step, snapshotId: null }))],
});
export const soTu = (chu) => new Map(docLog(Buffer.from(chu), CHUOI.job).rows.map((r) => [r.lineHash, { step: r.step, exitCode: r.exitCode, endedAt: r.endedAt }]));
export const SAU = 45 + 181; // quá 3 giờ sau snapshot cuối
export const CU = idCua("v6", -700);
export const MOI = idCua("v6", 55);
export const DOT_SAU = [["v1", 509], ["v2", 518]];
export const doiCho = (ds, i, j) => ds.map((x, k) => (k === i ? ds[j] : k === j ? ds[i] : x));
export const DONG = BC.map((b, i) => dongBuoc(b, { xong: 60 + i }));

/** Đợt chỉ có vùng đầu, thu trọn (thu tay). `DO_V1`: bản dở bộ thu ghi khi bị chặn ở mục đầu, manifest chưa có mục nào. */
const CHI_V1 = { thu: [["v1", 9]], q: qd([idCua("v1", 9)], { quyetLuc: 70 }), dot: dotCua([["v1", 9]]) };
export const banDo = (d) => ({ ...d, ghiChu: [], snap: d.snap.map((s) => ({ ...s, soMuc: 0 })) });
const DO_V1 = { ...CHI_V1, dot: banDo(CHI_V1.dot) };
/** Lượt trước đã nạp, đang chế biến thì lượt này mở: năm bước của nó rơi vào đoạn này, trước `buoc` của chính lượt này. */
const CHONG = (buoc) => {
  const [dau, ...con] = chuLuot({ snap: NAM_ID, buoc }).split(/(?<=\n)/);
  return chuLuot({ snap: [idCua("v1", -20)], buoc: [] }) + dau + BC.map((b, i) => `${dongBuoc(b, { xong: 1 + i })}\n`).join("") + con.join("");
};

/**
 * Mỗi dòng một cách lệnh cũ có thể kết thúc: [ca, chữ log, tuỳ chọn, kết quả đúng]. `db`: cách bộ thử có DB dựng ca ấy: `hong` in dòng bước hỏng khuôn,
 * `chua-nap` không gọi bước nạp sổ, `bo` là ca nhịp thật không tạo ra được (vùng thường có dữ liệu thì bóng đã chờ nó).
 */
export const O_SO = [
  ["đủ và đúng thứ tự", chuLuot({ snap: NAM_ID }), {}, "match"],
  ["bước giữa mã khác 0, các bước sau vẫn chạy", chuLuot({ snap: NAM_ID, buoc: DONG.with(2, dongBuoc(BC[2], { ma: 7 })) }), {}, "match"],
  ["lượt trước cũng có trong log", chuLuot({ snap: [idCua("v1", -500)] }) + chuLuot({ snap: NAM_ID }), {}, "match"],
  ["lượt sau nạp lại một bản của đợt này", chuLuot({ snap: NAM_ID }) + chuLuot({ snap: [idCua("v2", 518)], ok: [NAM_ID[0], idCua("v2", 518)] }), { now: 600 }, "match"],
  ["nạp hỏng: không vùng nào vào", chuLuot({ snap: NAM_ID, ok: [], buoc: [] }), { now: SAU }, "nap-hong"],
  ["nạp hỏng: một vùng không vào", chuLuot({ snap: NAM_ID, ok: NAM_ID.slice(0, 4), buoc: [] }), { now: SAU }, "nap-hong"],
  ["nạp hỏng khi đang ghi: vùng nào cũng có dòng manifest ok", chuLuot({ snap: NAM_ID, dung: true, buoc: [] }), { now: SAU }, "nap-hong"],
  ["nạp hỏng khi đang ghi, chưa quá 3 giờ", chuLuot({ snap: NAM_ID, dung: true, buoc: [] }), { now: 45 + 179 }, null],
  ["vùng thiếu, lệnh cũ nạp lại bản cũ", chuLuot({ snap: NAM_ID, ok: [...NAM_ID, CU] }), { cu: [CU] }, "nap-lai-ban-cu"],
  ["vùng mới tới sau quyết định", chuLuot({ snap: [...NAM_ID, MOI] }), { dot: dotCua([...NAM, ["v6", 55]]) }, "vung-moi"],
  ["vùng thường có dữ liệu tới sau quyết định", chuLuot({ snap: [...NAM_ID, MOI] }), { dot: dotCua([...NAM, ["v6", 55]]), gan: new Set(DS), db: "bo" }, "khong-ro"],
  ["bản lạ không biết từ đâu", chuLuot({ snap: NAM_ID, ok: [...NAM_ID, CU] }), {}, "khong-ro"],
  ["nạp lại bản cũ nhưng sai chỗ", chuLuot({ snap: NAM_ID, ok: [CU, ...NAM_ID] }), { cu: [CU] }, "khong-ro"],
  ["nạp đúng bản, sai thứ tự", chuLuot({ snap: NAM_ID, ok: doiCho(NAM_ID, 1, 2) }), {}, "khong-ro"],
  ["hai bước chế biến đổi chỗ", chuLuot({ snap: NAM_ID, buoc: doiCho(DONG, 1, 2) }), {}, "khong-ro"],
  ["thiếu bước giữa", chuLuot({ snap: NAM_ID, buoc: DONG.toSpliced(2, 1) }), {}, "khong-ro"],
  ["thiếu bước cuối", chuLuot({ snap: NAM_ID, buoc: DONG.slice(0, 4) }), { now: SAU + 30 }, "khong-ro"],
  ["quá 3 giờ sau snapshot cuối nhưng bước vừa xong chưa quá 3 giờ", chuLuot({ snap: NAM_ID, buoc: DONG.slice(0, 4) }), { now: SAU }, null],
  ["bị chặn ngay ở vùng đầu: có snapshot, log không có tên nó", chuLuot({ snap: [idCua("v1", -700)] })  + chuLuot({ snap: [], buoc: [], chan: ["v1", 3] }), { now: SAU, ...DO_V1 }, "nap-hong"],
  ["thu tay vùng đầu sau khi lượt lịch bị chặn ngay trang đầu", chuLuot({ snap: [], buoc: [], chan: ["v1", 1] }), { now: SAU, ...CHI_V1 }, "ngoai-lich"],
  ["thu tay vùng đầu, lượt lịch bị chặn có bản dở của nó", chuLuot({ snap: [], buoc: [], chan: ["v1", 3] }), { now: SAU, ...CHI_V1 }, "ngoai-lich"],
  ["thu tay một vùng, log có một đoạn trống không bị chặn", chuLuot({ snap: [], buoc: [] }), { now: SAU, ...CHI_V1 }, "ngoai-lich"],
  ["thu tay cả lượt sau khi lượt lịch bị chặn ngay trang đầu", chuLuot({ snap: [], buoc: [], chan: ["v1", 1] }), { now: SAU }, "ngoai-lich"],
  ["hai lượt chồng nhau: lượt sau mở khi lượt trước đang chế biến", CHONG(DONG), { now: SAU }, "khong-ro"],
  ["hai lượt chồng nhau như trên, lượt sau thiếu một bước", CHONG(DONG.toSpliced(2, 1)), { now: SAU }, "khong-ro"],
  ["lượt sau không in dòng liệt vùng mà vẫn chế biến", chuLuot({ snap: NAM_ID }) + DONG.map((d) => `${d.replace("giây 60", "giây 61")}\n`).join(""), { now: SAU }, "match"],
  ["nạp đủ rồi chết, năm bước của lượt 12 giờ sau dính vào đoạn này", chuLuot({ snap: NAM_ID, buoc: BC.map((b, i) => dongBuoc(b, { xong: 780 + i })) }), { now: 900 }, "khong-ro"],
  ["nạp đủ rồi chết, năm bước của lượt trước dính vào đoạn này", chuLuot({ snap: NAM_ID, buoc: BC.map((b, i) => dongBuoc(b, { xong: 10 + i })) }), { now: SAU }, "khong-ro"],
  ["nạp đủ rồi chết, không bước nào", chuLuot({ snap: NAM_ID, buoc: [] }), { now: SAU }, "khong-ro"],
  ["dòng bước hỏng khuôn", chuLuot({ snap: NAM_ID, buoc: DONG }), { db: "hong", soLuot: new Map([...soTu(chuLuot({ snap: NAM_ID }))].map(([k, v]) => [k, v.step === BC[1] ? { step: null, exitCode: null, endedAt: null } : v])) }, "khong-ro"],
  ["hai lượt chồng nhau: lượt sau chen giữa lúc thu", chuLuot({ snap: NAM_ID.slice(0, 2), ok: [], buoc: [] }) + chuLuot({ snap: NAM_ID.slice(2), ok: NAM_ID }), { now: SAU }, "khong-ro"],
  ["hai lượt chồng nhau: lượt sau chen giữa lúc nạp", chuLuot({ snap: NAM_ID, ok: [], buoc: [] }) + chuLuot({ snap: DOT_SAU.map(([v, x]) => idCua(v, x)), ok: [...NAM_ID, ...DOT_SAU.map(([v, x]) => idCua(v, x))] }), { now: 600 }, "khong-ro"],
  ["không có trong log", chuLuot({ snap: [idCua("v1", 509)] }), { now: SAU }, "ngoai-lich"],
  ["không có trong log, chưa quá 3 giờ", chuLuot({ snap: [idCua("v1", 509)] }), { now: 45 + 179 }, null],
  ["đang thu", chuLuot({ snap: NAM_ID.slice(0, 3), ok: [], buoc: [] }), {}, null],
  ["đang nạp", chuLuot({ snap: NAM_ID, ok: NAM_ID.slice(0, 2), buoc: [] }), {}, null],
  ["đang chế biến", chuLuot({ snap: NAM_ID, buoc: DONG.slice(0, 3) }), {}, null],
  ["chết ở bước nạp, chưa quá 3 giờ", chuLuot({ snap: NAM_ID, ok: [], buoc: [] }), { now: 45 + 179 }, null],
  ["log có dòng bước mà sổ chưa nạp", chuLuot({ snap: NAM_ID }), { soLuot: new Map(), db: "chua-nap" }, null],
  ["dòng cuối đang ghi dở", chuLuot({ snap: NAM_ID }).slice(0, -1), {}, null],
];

// ---- Quãng chạy bóng, và ma trận báo cáo ----

export const NHIP = 720; // hai lượt mỗi ngày
export const MOC = -30;
/**
 * Dựng cả quãng chạy bóng: mỗi phần tử của `ds` là một lượt, cách nhau 12 giờ, bắt đầu từ `tu`. Dòng quyết định được so bằng doiChieu thật.
 * khop · nap-hong · hong-khi-ghi · nap-lai · khong-ro · bo-sot (không có dòng) · bo-qua (dòng skip) · muon · cho-so · cho-quyet (thiếu vùng cuối, bóng còn chờ) · dang-thu · mat-log
 * Lượt không ra snapshot: khong-snap (dừng ngay) · khong-snap-nap (lệnh cũ nạp lại bản cũ rồi chạy đủ bước) · khong-snap-hong (nạp lại bản cũ rồi hỏng)
 * Lệnh cũ làm khác thường: chan-dau (nguồn chặn ở vùng đầu, log không có tên snapshot) · khong-liet (không dòng liệt vùng, vẫn chế biến) · chet (nạp đủ rồi chết trước bước chế biến) · dong-som (so ra nạp hỏng ở giờ thứ ba, sau đó mới nạp và chế biến)
 * chong (hai lượt: lượt sau mở khi lượt trước sắp chế biến, năm bước của lượt trước rơi vào đoạn của lượt sau)
 * Thiếu bằng chứng: mat-dia, mat-dia-hong (có trong log, không còn trên đĩa, không có dòng; bản hỏng thì không bước nào) · lech-mat-log (đã so ra lệch, log không còn) · bo-sot-mat-log (không có dòng, log không còn)
 */
/** Kết quả đã ghi từ trước, không tính lại từ log lúc này. */
const EP = { "lech-mat-log": ["mismatch", "nap-lai-ban-cu"], "dong-som": ["mismatch", "nap-hong"] };
export function dungQuang(ds, { tu = 0 } = {}) {
  const [dot, batches, chu, gioDu] = [[], [], [], new Map()];
  const gioXong = new Map([[CU, luc(-700)]]);
  ds.forEach((loai, i) => {
    const bat = tu + i * NHIP;
    const buoc = BC.map((b, k) => dongBuoc(b, { xong: bat + 60 + k }));
    if (loai === "chong") {
      const [a, b] = [dotCua(NAM.map(([v, x]) => [v, bat + x]), bat), dotCua(NAM.map(([v, x]) => [v, bat + 58 + x]), bat + 58)];
      const [idA, idB] = [a, b].map((d) => d.snap.map((s) => s.id));
      const [dau, ...con] = chuLuot({ snap: idB, buoc: BC.map((x, k) => dongBuoc(x, { xong: bat + 120 + k })) }).split(/(?<=\n)/);
      chu.push(chuLuot({ snap: idA, buoc: [] }) + dau + buoc.map((x) => `${x}\n`).join("") + con.join(""));
      for (const [d, ids, tre] of [[a, idA, 0], [b, idB, 58]]) {
        dot.push(d);
        for (const s of d.snap) gioXong.set(s.id, s.finishedAt);
        gioDu.set(d.key, luc(bat + tre + 50));
        batches.push({ ...qd(ids, { bat: bat + tre, quyetLuc: bat + tre + 51 }), decision: "run", eligibleAt: luc(bat + tre + 50), result: null });
      }
      return undefined;
    }
    if (loai === "khong-liet") return chu.push(buoc.map((x) => `${x}\n`).join(""));
    const khongSnap = { "khong-snap": { buoc: [] }, "khong-snap-nap": { ok: [CU], buoc }, "khong-snap-hong": { ok: [CU], dung: true, buoc: [] } }[loai];
    if (khongSnap) return chu.push(chuLuot({ snap: [], ...khongSnap }));
    const vung = NAM.slice(0, { "dang-thu": 2, "cho-quyet": 4, "chan-dau": 1 }[loai] ?? 5).map(([v, x]) => [v, bat + x]);
    const d = loai === "chan-dau" ? banDo(dotCua(vung, bat)) : dotCua(vung, bat);
    const ids = d.snap.map((s) => s.id);
    if (loai.startsWith("mat-dia")) return chu.push(chuLuot({ snap: ids, buoc: loai === "mat-dia" ? buoc : [] }));
    dot.push(d);
    for (const s of d.snap) gioXong.set(s.id, s.finishedAt);
    const log = {
      "nap-hong": { snap: ids, ok: [], buoc: [] }, "hong-khi-ghi": { snap: ids, dung: true, buoc: [] }, "nap-lai": { snap: ids, ok: [...ids, CU], buoc }, "khong-ro": { snap: ids, ok: doiCho(ids, 0, 1), buoc }, "dang-thu": { snap: ids, ok: [], buoc: [] }, "chan-dau": { snap: [], buoc: [], chan: ["v1", 3] }, chet: { snap: ids, buoc: [] },
    }[loai] ?? { snap: ids, buoc };
    if (!loai.endsWith("mat-log")) chu.push(chuLuot(log));
    const du = bat + (loai === "cho-quyet" ? 36 + 60 : loai === "dang-thu" ? 18 + 60 : 50);
    gioDu.set(d.key, luc(du));
    if (["bo-sot", "bo-sot-mat-log", "cho-quyet", "dang-thu"].includes(loai)) return undefined;
    const q = qd(ids, { bat, quyetLuc: loai === "muon" ? du + 46 : du + 1 });
    if (loai === "bo-qua") return batches.push({ ...q, decision: "skip", reason: LA, result: null });
    return batches.push({ ...q, decision: "run", eligibleAt: luc(du), result: null, cho: loai === "cho-so", ...(EP[loai] && { ep: { result: EP[loai][0], reason: EP[loai][1], trace: {} } }) });
  });
  return { dot, batches, chu: chu.join(""), gioDu, gioXong };
}
export const lap = (n, x = "khop") => Array.from({ length: n }, () => x);
export const NGAY7 = MOC + 7 * 1440;

/** Mỗi dòng: [ca, các lượt, tuỳ chọn, mã, con số phải có]. */
export const O_BAO = [
  ["7 ngày, 14 lượt khớp", lap(14), {}, 0, { luot: 14, chayTron: 14, khop: 14, dungHan: 14 }],
  ["6 ngày 23 giờ", lap(14), { now: NGAY7 - 60 }, 4, { dungHan: 14 }],
  ["13 lượt khớp", lap(13), {}, 4, { dungHan: 13 }],
  ["14 lượt nạp hỏng", lap(14, "nap-hong"), {}, 4, { hong: 14, chayTron: 0, khop: 0 }],
  ["14 khớp, 1 nạp hỏng", [...lap(7), "nap-hong", ...lap(7)], { now: 8 * 1440 }, 0, { hong: 1, khop: 14 }],
  ["14 khớp, 1 hỏng khi đang ghi", [...lap(7), "hong-khi-ghi", ...lap(7)], { now: 8 * 1440 }, 0, { hong: 1, khop: 14, khongRo: 0 }],
  ["14 khớp, 1 nạp lại bản cũ", [...lap(14), "nap-lai"], { now: 8 * 1440 }, 1, { lech: 1 }],
  ["14 khớp, 1 không rõ", [...lap(14), "khong-ro"], { now: 8 * 1440 }, 1, { khongRo: 1 }],
  ["14 khớp, 1 bỏ sót", [...lap(14), "bo-sot"], { now: 8 * 1440 }, 1, { boSot: 1 }],
  ["bóng nghỉ ba ngày rồi quyết bù", [...lap(8), ...lap(6, "muon")], {}, 4, { muon: 6, khop: 14, dungHan: 8 }],
  ["đợt trước mốc và đợt vắt qua mốc", ["khong-ro", "bo-sot", ...lap(13)], { moc: [{ at: luc(NHIP + 10), reason: "bật" }], now: NHIP + 10 + 7 * 1440 }, 4, { luot: 13, dungHan: 13, boSot: 0, khongRo: 0 }],
  ["gọi giữa lượt đang thu", [...lap(14), "dang-thu"], { now: 14 * NHIP + 20 }, 0, { boSot: 0, dangChay: 1 }],
  ["log bị cắt", [...lap(6, "mat-log"), ...lap(8)], {}, 4, { luot: 8, ngoaiLich: 6 }],
  ["lệnh cũ xong mà bóng còn trong 60 phút chờ", [...lap(14), "cho-quyet"], { now: 14 * NHIP + 70 }, 4, { boSot: 0, choQuyet: 1 }],
  ["bóng chờ xong mà vẫn không quyết", [...lap(14), "cho-quyet"], { now: 14 * NHIP + 96 + 46 }, 1, { boSot: 1 }],
  ["đợt bị bỏ qua mà lệnh cũ đã chế biến", [...lap(14), "bo-qua"], { now: 8 * 1440 }, 1, { boSot: 1, boQua: 1 }],
  ["còn lượt chưa so", [...lap(14), "cho-so"], { now: 8 * 1440 }, 4, { choSo: 1 }],
  ["lượt không ra snapshot", [...lap(14), "khong-snap"], { now: 8 * 1440 }, 0, { khongSnap: 1, luot: 14 }],
  // Mỗi đường mà thiếu bằng chứng có thể thành «khớp».
  ["không ra snapshot mà lệnh cũ vẫn nạp và chế biến bản cũ", [...lap(14), "khong-snap-nap"], { now: 8 * 1440 }, 1, { khongSnap: 1, luot: 15, chayTron: 15, khop: 14, lech: 1 }],
  ["không ra snapshot, nạp bản cũ rồi hỏng", [...lap(14), "khong-snap-hong"], { now: 8 * 1440 }, 1, { khongSnap: 1, chayTron: 14, lech: 1 }],
  ["không ra snapshot mà vẫn nạp, ngay lượt đầu sau mốc", ["khop", "khong-snap-nap", ...lap(14)], { moc: [{ at: luc(300), reason: "bật" }], now: 9 * 1440 }, 1, { luot: 15, khop: 14, lech: 1 }],
  ["không ra snapshot mà vẫn nạp, ngay trước mốc", ["khop", "khong-snap-nap", ...lap(14)], { moc: [{ at: luc(NHIP + 300), reason: "bật" }], now: 9 * 1440 }, 0, { luot: 14, khop: 14, lech: 0 }],
  ["snapshot của một lượt không còn trên đĩa", [...lap(14), "mat-dia"], { now: 8 * 1440 }, 1, { khop: 14, khongRo: 1 }],
  ["snapshot không còn trên đĩa, ngay lượt đầu sau mốc", ["khop", "mat-dia", ...lap(14)], { moc: [{ at: luc(300), reason: "bật" }], now: 9 * 1440 }, 1, { khop: 14, khongRo: 1 }],
  ["snapshot không còn trên đĩa, không bước nào, ngay trước mốc", ["khop", "mat-dia-hong", ...lap(14)], { moc: [{ at: luc(NHIP + 300), reason: "bật" }], now: 9 * 1440 }, 0, { khop: 14, khongRo: 0 }],
  ["mọi snapshot không còn trên đĩa", lap(14, "mat-dia"), {}, 1, { luot: 0, khongRo: 14 }],
  ["lượt đã so ra lệch, log không còn lượt ấy", ["lech-mat-log", ...lap(14)], { now: 8 * 1440 }, 1, { khop: 14, lech: 1 }],
  ["log bị cắt đầu, phần còn lại đủ 14 lượt khớp", ["mat-log", ...lap(14)], { now: 8 * 1440 }, 4, { khop: 14, dungHan: 14, ngoaiLich: 1 }],
  ["bóng bỏ sót một lượt mà log không còn lượt ấy", [...lap(14), "bo-sot-mat-log"], { now: 8 * 1440 }, 4, { khop: 14, choQuyet: 1 }],
  ["so ra nạp hỏng ở giờ thứ ba rồi lệnh cũ mới chạy trọn", [...lap(14), "dong-som"], { now: 8 * 1440 }, 1, { luot: 15, chayTron: 15, khop: 14, hong: 0, khongRo: 1 }],
  ["bị chặn ngay ở vùng đầu", [...lap(7), "chan-dau", ...lap(7)], { now: 8 * 1440 }, 0, { luot: 15, chayTron: 14, khop: 14, hong: 1, ngoaiLich: 0 }],
  ["không in dòng liệt vùng mà vẫn chế biến", [...lap(14), "khong-liet"], { now: 8 * 1440 }, 1, { luot: 15, chayTron: 15, khop: 14, lech: 1 }],
  ["chết giữa lúc thu, rồi khớp, rồi không in dòng liệt vùng", [...lap(14), "nap-hong", "khop", "khong-liet"], { now: 9 * 1440 }, 1, { luot: 17, khop: 15, hong: 1, lech: 1, khongRo: 0 }],
  ["nạp đủ rồi chết, lượt sau không in dòng liệt vùng", [...lap(14), "chet", "khong-liet"], { now: 9 * 1440 }, 1, { khop: 14, khongRo: 1 }],
  ["hai lượt chồng nhau, đếm thừa một nhưng không bao giờ mã 0", [...lap(14), "chong"], { now: 9 * 1440 }, 1, { luot: 17, khop: 14, lech: 1, khongRo: 2, khongSnap: 1 }],
  ["log rỗng", lap(14, "mat-log"), {}, 4, { luot: 0, khop: 0 }],
  ["không lượt nào", [], {}, 4, { luot: 0, khop: 0 }],
  ["sổ lượt chạy không còn dòng bước nào", lap(14), { matSo: true }, 4, { khop: 0, choSo: 14 }],
];
