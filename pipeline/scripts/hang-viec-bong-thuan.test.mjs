// hang-viec-bong-thuan.test.mjs — BT7 hang-viec-chay-bong-s06: ca KHÔNG DB (gom đợt từ manifest, luật quyết).
// Mỗi chiều đỏ phá một BẢN SAO của pipeline/hang-viec trong thư mục tạm rồi chạy lại đúng phép kiểm của mã thật.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { baoCao } from "../hang-viec/bao-cao.mjs";
import { CHUOI } from "../hang-viec/chuoi.mjs";
import { doiChieu, tachDoan } from "../hang-viec/doi-chieu.mjs";
import { docDot, vungGanDay } from "../hang-viec/dot.mjs";
import { phatLai } from "../hang-viec/phat-lai.mjs";
import { quyetDot, quyetHong } from "../hang-viec/quyet.mjs";
import { docLog } from "../so-luot-chay/doc.mjs";
import { JOBS } from "../so-luot-chay/job.mjs";
import { khopTen } from "../so-luot-chay/lich.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TMP = mkdtempSync(path.join(os.tmpdir(), "hvb-thuan-"));
after(() => rmSync(TMP, { recursive: true, force: true }));
let stt = 0;
const thuMuc = () => {
  const d = path.join(TMP, String(++stt));
  mkdirSync(d);
  return d;
};

const LOAI = "tin-thu";
const THU = { ...CHUOI, kind: LOAI };
const PHUT = 60_000;
const NGAY = 24 * 60 * PHUT;
const T0 = Date.parse("2026-12-24T05:30:00.000Z");
const luc = (phut) => new Date(T0 + phut * PHUT);
const DS = ["v1", "v2", "v3", "v4", "v5", "v6"]; // v6 luôn rỗng
const BIET = new Set([...DS, "vtat"]);
const GAN = new Set(["v1", "v2", "v3", "v4", "v5"]);
const CHU = (vungs) => vungs.flatMap((v) => [`${v} mục một: 20`, `${v} mục hai: 0`]);

/** Ghi một snapshot như bộ thu: thư mục <vùng>/<vùng>__<loại>__<giờ>. `chu`: ghi chú; `sua`: sửa manifest trước khi ghi. */
function ghiSnap(goc, vung, { bat = 0, xong, chu = CHU([vung]), loai = LOAI, sua = (m) => m, tho = null, suaLuc = luc(xong) } = {}) {
  const id = `${vung}__${loai}__${luc(xong).toISOString().replace(/[:.]/g, "-")}`;
  const d = path.join(goc, vung, id);
  mkdirSync(d, { recursive: true });
  const m = { schemaVersion: 1, snapshotId: id, city: vung, startedAt: luc(bat).toISOString(), finishedAt: luc(xong).toISOString(), coverage: { notes: chu } };
  const f = path.join(d, "manifest.json");
  writeFileSync(f, tho ?? JSON.stringify(sua(m)));
  utimesSync(f, suaLuc, suaLuc);
  return id;
}
/** Một lượt trọn danh sách: `vungs` là [vùng, phút xong], ghi chú cộng dồn; `loi`: vùng lỗi, có ghi chú mà không có snapshot. */
function ghiLuot(goc, vungs, { bat = 0, loi = [] } = {}) {
  const da = [];
  return vungs.flatMap(([v, xong]) => {
    da.push(v);
    return loi.includes(v) ? [] : [ghiSnap(goc, v, { bat, xong, chu: CHU(da) })];
  });
}
const MAT = { docDot, quyetDot, quyetHong };
const MAT_DU = { ...MAT, tachDoan, doiChieu, baoCao };
const quyet = (luat, goc, phut, { ds = DS, biet = BIET, gan = GAN } = {}) => {
  const { dot, hong } = luat.docDot(goc, THU, luc(phut));
  return [...dot.map((d) => luat.quyetDot(d, { dsVung: ds, vungBiet: biet, ganDay: gan, now: luc(phut) })), ...hong.map((h) => luat.quyetHong(h))];
};

/** Bản sao đã phá: `doi` = { <tệp>: [chữ cũ, chữ mới] }, chữ cũ phải có đúng một lần. */
async function banPha(doi) {
  const d = thuMuc();
  for (const t of ["hang-viec", "so-luot-chay"]) cpSync(path.join(GOC, "pipeline", t), path.join(d, t), { recursive: true });
  for (const [ten, [cu, moi]] of Object.entries(doi)) {
    const f = path.join(d, "hang-viec", ten);
    const chu = readFileSync(f, "utf8");
    assert.equal(chu.split(cu).length, 2, `chỗ phá không có đúng một lần trong ${ten}`);
    writeFileSync(f, chu.replace(cu, moi));
  }
  const nap = (ten) => import(pathToFileURL(path.join(d, "hang-viec", ten)).href);
  return { ...(await nap("dot.mjs")), ...(await nap("quyet.mjs")), ...(await nap("doi-chieu.mjs")), ...(await nap("bao-cao.mjs")) };
}

// ---- Khai chuỗi ----

test("chuỗi S06: năm bước lấy từ sổ lượt chạy, loại snapshot khớp đúng một chữ trong tệp bọc hằng ngày", () => {
  assert.deepEqual(CHUOI.steps, JOBS.find((j) => j.schedule === "s06-ngay").steps);
  assert.deepEqual([CHUOI.chain, CHUOI.source, CHUOI.steps.length, CHUOI.ruleVersion], ["s06-ngay", "S06", 5, 1]);
  const d = path.join(GOC, "scripts");
  const boc = readdirSync(d).filter((f) => f.endsWith(".sh")).map((f) => readFileSync(path.join(d, f), "utf8")).filter((s) => s.includes(`job_run ${JOBS[0].job} `));
  assert.equal(boc.length, 1);
  const chu = new Set(boc[0].match(/[a-z0-9]+(?:-[a-z0-9]+)+/g));
  assert.equal([...chu].filter((x) => khopTen(x, CHUOI.kind)).length, 1, "loại snapshot không có trong tệp bọc");
});

// ---- AC-2: đợt không phải lượt hằng ngày ----

const LA = "khong-phai-luot-hang-ngay";
/** Mỗi dòng một ô trục A không phải lượt hằng ngày: [ô, dựng, lý do, chữ đỏ khi thành «chạy»]. */
const O_BO_QUA = [
  ["thu thử một vùng không phải vùng đầu", (g) => ghiSnap(g, "v3", { xong: 9 }), LA, "đợt thử thành chạy"],
  ["lọc vùng: hai vùng giữa danh sách", (g) => ghiLuot(g, [["v2", 9], ["v4", 18]]), LA, "đợt lọc vùng thành chạy"],
  ["thu số người bán ở vùng đầu", (g) => ghiSnap(g, "v1", { xong: 9, chu: ["seller-phone pha 2"] }), LA, "đợt thu số thành chạy"],
  ["thu số người bán ở vùng khác", (g) => ghiSnap(g, "v4", { xong: 9, chu: ["seller-phone pha 2"] }), LA, "đợt thu số thành chạy"],
  ["bù số từ sổ, vùng đầu", (g) => ghiSnap(g, "v1", { xong: 9, chu: ["bù từ state — không gọi nguồn"] }), LA, "đợt thu số thành chạy"],
  ["thiếu finishedAt", (g) => ghiSnap(g, "v1", { xong: 9, sua: ({ finishedAt: _, ...m }) => m }), "manifest-hong", "manifest hỏng thành chạy"],
  ["giờ không đọc được", (g) => ghiSnap(g, "v1", { xong: 9, sua: (m) => ({ ...m, startedAt: "hôm nay" }) }), "manifest-hong", "manifest hỏng thành chạy"],
  ["JSON hỏng cũ hơn 5 phút", (g) => ghiSnap(g, "v1", { xong: 9, tho: '{"startedAt": "2026' }), "manifest-hong", "manifest hỏng thành chạy"],
  ["JSON là null", (g) => ghiSnap(g, "v1", { xong: 9, tho: "null" }), "manifest-hong", "manifest hỏng thành chạy"],
];
function kiemBoQua(luat) {
  for (const [o, dung, lyDo, chuDo] of O_BO_QUA) {
    const g = thuMuc();
    dung(g);
    const kq = quyet(luat, g, 200);
    assert.equal(kq.length, 1, `${o}: số quyết định`);
    assert.notEqual(kq[0].decision, "run", `${chuDo}: ${o}`);
    assert.deepEqual([kq[0].decision, kq[0].reason], ["skip", lyDo], o);
    assert.ok(kq[0].eligibleAt instanceof Date, o);
  }
}

test("HVB-AC-2 chín ô không phải lượt hằng ngày đều bỏ qua đúng lý do, không ô nào thành chạy", () => kiemBoQua(MAT));

test("HVB-AC-2 thư mục chưa có manifest và JSON đang ghi dở không ra gì; ghi đủ manifest rồi thì được xét", () => {
  const g = thuMuc();
  mkdirSync(path.join(g, "v1", `v1__${LOAI}__dang-thu`), { recursive: true });
  assert.deepEqual(docDot(g, THU, luc(200)), { dot: [], hong: [] });
  const dang = path.join(g, "v1", `v1__${LOAI}__dang-thu`, "manifest.json");
  writeFileSync(dang, '{"startedAt": "20');
  utimesSync(dang, luc(199), luc(199));
  assert.deepEqual(docDot(g, THU, luc(200)), { dot: [], hong: [] }, "tệp sửa 1 phút trước coi như chưa có");
  assert.equal(docDot(g, THU, luc(204)).hong.length, 1, "quá 5 phút thì gọi tên");
  writeFileSync(dang, JSON.stringify({ startedAt: luc(0).toISOString(), finishedAt: luc(198).toISOString(), coverage: { notes: CHU(["v1"]) } }));
  const { dot, hong } = docDot(g, THU, luc(200));
  assert.deepEqual([dot.length, hong.length, dot[0].snap[0].vung], [1, 0, "v1"]);
});

test("HVB-AC-2 chiều đỏ: bỏ luật đoạn đầu danh sách vùng, bỏ phép kiểm chữ lạ", async () => {
  const boDoanDau = await banPha({ "quyet.mjs": ["day.every((v, i) => v === sosanh[i])", "true"] });
  assert.throws(() => kiemBoQua(boDoanDau), /đợt thử thành chạy/);
  const boChuLa = await banPha({ "quyet.mjs": ["d.ghiChu.some((v) => !vungBiet.has(v))", "false"] });
  assert.throws(() => kiemBoQua(boChuLa), /đợt thu số thành chạy/);
});

// ---- Gom đợt ----

test("gom đợt: cùng startedAt là một đợt, xếp theo giờ xong; loại khác, snapshot xong sau giờ nhịp thì chưa thấy", () => {
  const g = thuMuc();
  const [a, b] = ghiLuot(g, [["v1", 10], ["v2", 20]]);
  const [c] = ghiLuot(g, [["v1", 510]], { bat: 500 });
  ghiSnap(g, "v1", { xong: 12, loai: "loai-khac" });
  const { dot } = docDot(g, THU, luc(600));
  assert.deepEqual(dot.map((d) => d.snap.map((s) => s.id)), [[a, b], [c]]);
  assert.deepEqual(dot.map((d) => d.key), [luc(0).toISOString(), luc(500).toISOString()]);
  assert.deepEqual(dot[0].ghiChu, ["v1", "v2"], "chữ đầu mỗi ghi chú ở snapshot cuối, không lặp");
  assert.deepEqual(docDot(g, THU, luc(15)).dot.map((d) => d.snap.map((s) => s.id)), [[a]]);
  assert.deepEqual(docDot(path.join(g, "khong-co"), THU, luc(600)), { dot: [], hong: [] });
});

test("một vùng hỏng manifest trong lượt đủ vùng: phần còn lại vẫn chạy, bản hỏng gọi tên riêng", () => {
  const g = thuMuc();
  ghiLuot(g, [["v1", 10], ["v3", 30], ["v4", 40]]);
  // Ghi chú của lượt thật kể cả v2 (đã thu), chỉ manifest của v2 là hỏng.
  ghiSnap(g, "v5", { xong: 50, chu: CHU(["v1", "v2", "v3", "v4", "v5"]) });
  ghiSnap(g, "v2", { xong: 20, tho: "{" });
  const [chay, hong] = quyet(MAT, g, 60);
  assert.deepEqual([chay.decision, chay.missing, hong.reason], ["run", ["v2"], "manifest-hong"]);
});

test("vùng gần đây: có snapshot trong đúng 7 ngày trước, không tính chính đợt đang xét", () => {
  const g = thuMuc();
  ghiLuot(g, [["v1", 10]]);
  ghiLuot(g, [["v2", -7 * 24 * 60 + 1]], { bat: -7 * 24 * 60 - 20 });
  ghiLuot(g, [["v3", -7 * 24 * 60 - 1]], { bat: -7 * 24 * 60 - 30 });
  const { dot } = docDot(g, THU, luc(60));
  assert.deepEqual([...vungGanDay(dot, luc(0))], ["v2"]);
});

// ---- Luật quyết ----

const NAM = [["v1", 9], ["v2", 18], ["v3", 27], ["v4", 36], ["v5", 45]];
const buoc = (q) => q.steps.map((s) => (s.step === "nap" ? s.snapshotId.split("__")[0] : s.step));

/** Lượt đủ năm vùng, vùng sáu luôn rỗng: không quyết trước vùng năm, chờ tới phút thứ 5 sau nó. */
function kiemDuVung(luat) {
  const g = thuMuc();
  const ids = ghiLuot(g, NAM);
  for (const p of [9, 17, 26, 35, 44]) assert.equal(quyet(luat, g, p)[0].decision, "wait", `quyết sớm: phút ${p}`);
  assert.equal(quyet(luat, g, 49)[0].decision, "wait", "quyết sớm: phút thứ 4 sau vùng cuối có dữ liệu");
  const [q] = quyet(luat, g, 51);
  assert.equal(q.decision, "run", "chờ thừa: phút thứ 6 vẫn chưa quyết");
  assert.deepEqual(q.steps, [...ids.map((snapshotId) => ({ step: "nap", snapshotId })), ...CHUOI.steps.map((step) => ({ step, snapshotId: null }))], "sai thứ tự");
  assert.deepEqual([q.regions, q.missing, q.eligibleAt], [DS, [], luc(50)]);
}
test("đủ vùng trừ vùng luôn rỗng: bốn nhịp giữa lượt chưa quyết, phút 4 chờ, phút 6 chạy, mười bước đúng thứ tự", () => kiemDuVung(MAT));

test("vùng cuối danh sách đã xong thì chạy ngay, không chờ", () => {
  const g = thuMuc();
  ghiLuot(g, [...NAM, ["v6", 50]]);
  const [q] = quyet(MAT, g, 50);
  assert.deepEqual([q.decision, q.eligibleAt, q.steps.length], ["run", luc(50), 11]);
});

/** Vùng năm thường có dữ liệu mà lỗi lúc thu, không để lại gì. */
function kiemThieuCuoi(luat) {
  const g = thuMuc();
  ghiLuot(g, NAM.slice(0, 4));
  assert.equal(quyet(luat, g, 36 + 59)[0].decision, "wait", "quyết sớm: phút 59");
  const [q] = quyet(luat, g, 36 + 61);
  assert.equal(q.decision, "run", "đợt treo: phút 61 vẫn chờ");
  assert.deepEqual([q.missing, buoc(q).slice(0, 4), q.steps.length, q.eligibleAt], [["v5"], ["v1", "v2", "v3", "v4"], 9, luc(96)]);
}
test("thiếu vùng cuối thường có dữ liệu: phút 59 chờ, phút 61 chạy phần đã có và ghi tên vùng thiếu", () => kiemThieuCuoi(MAT));

/** Vùng ba lỗi lúc thu: có ghi chú, không có snapshot. */
function kiemThieuGiua(luat) {
  const g = thuMuc();
  ghiLuot(g, NAM, { loi: ["v3"] });
  const [q] = quyet(luat, g, 51, { ds: DS.slice(0, 5) });
  assert.notEqual(q.decision, "skip", "đợt bị bỏ qua");
  assert.deepEqual([q.decision, q.missing, buoc(q).slice(0, 4), q.eligibleAt], ["run", ["v3"], ["v1", "v2", "v4", "v5"], luc(45)]);
}
test("thiếu vùng giữa vì lỗi: vùng cuối xong là quyết ngay, vùng lỗi có tên và không có bước nạp", () => kiemThieuGiua(MAT));

test("vùng đầu lỗi lúc thu: vẫn là lượt hằng ngày", () => {
  const g = thuMuc();
  ghiLuot(g, NAM, { loi: ["v1"] });
  const [q] = quyet(MAT, g, 51);
  assert.deepEqual([q.decision, q.missing], ["run", ["v1"]]);
});

test("vùng tắt giữa lượt thu: đợt vẫn chạy với vùng còn lại, không nạp vùng đã tắt", () => {
  const g = thuMuc();
  ghiLuot(g, NAM);
  const [q] = quyet(MAT, g, 51, { ds: DS.filter((v) => v !== "v2") });
  assert.deepEqual([q.decision, buoc(q).slice(0, 4), q.missing], ["run", ["v1", "v3", "v4", "v5"], []]);
});

/** Vùng vừa bật giữa danh sách, sau khi lượt thu đã bắt đầu: chưa từng có snapshot. */
function kiemVungMoi(luat) {
  const g = thuMuc();
  ghiLuot(g, NAM);
  const ds = ["v1", "vmoi", ...DS.slice(1)];
  const [q] = quyet(luat, g, 51, { ds, biet: new Set([...BIET, "vmoi"]) });
  assert.notEqual(q.decision, "skip", "đợt bị bỏ qua");
  assert.deepEqual([q.decision, q.missing, q.regions], ["run", [], ds]);
}
test("vùng mới bật ở giữa danh sách: đợt đang thu vẫn chạy, vùng mới không tính là thiếu", () => kiemVungMoi(MAT));

test("hơn 7 ngày không thu gì: đợt thử một vùng vẫn là đợt thử, lượt trọn danh sách vẫn chạy", () => {
  const [thu, tron] = [thuMuc(), thuMuc()];
  ghiSnap(thu, "v3", { xong: 9 });
  ghiLuot(tron, NAM);
  assert.equal(quyet(MAT, thu, 200, { gan: new Set() })[0].decision, "skip");
  assert.equal(quyet(MAT, tron, 200, { gan: new Set() })[0].decision, "run");
  // Không biết vùng nào luôn rỗng: chờ như còn vùng thường có dữ liệu, không quyết khi mới xong vùng đầu.
  for (const p of [9 + 6, 45 + 59]) assert.equal(quyet(MAT, tron, p, { gan: new Set() })[0].decision, "wait", `quyết sớm: phút ${p}`);
  assert.equal(quyet(MAT, tron, 45 + 61, { gan: new Set() })[0].decision, "run");
});

test("mọi vùng của đợt đã tắt, hay danh sách rỗng: không ra quyết định chạy rỗng", () => {
  const g = thuMuc();
  ghiLuot(g, [["v1", 9]]);
  for (const ds of [[], ["v2", "v3"]]) assert.equal(quyet(MAT, g, 200, { ds })[0].decision, "skip");
});

/** Bước nạp theo danh sách vùng, không theo giờ xong hay chữ cái. */
function kiemThuTu(luat) {
  const g = thuMuc();
  const ds = ["z", "a", "m"];
  ghiSnap(g, "a", { xong: 5, chu: CHU(["z", "a"]) });
  ghiSnap(g, "z", { xong: 9, chu: CHU(["z", "a"]) });
  ghiSnap(g, "m", { xong: 20, chu: CHU(ds) });
  const [q] = quyet(luat, g, 20, { ds, biet: new Set(ds), gan: new Set(ds) });
  assert.deepEqual(buoc(q).slice(0, 3), ds, "sai thứ tự");
}
test("bước nạp xếp theo danh sách vùng", () => kiemThuTu(MAT));

test("quyết muộn sau ba ngày cho đúng quyết định và đúng giờ đủ điều kiện như quyết đúng hạn", () => {
  const g = thuMuc();
  ghiLuot(g, NAM);
  assert.deepEqual(quyet(MAT, g, 51 + 3 * (NGAY / PHUT)), quyet(MAT, g, 51));
});

test("chiều đỏ của luật chờ, vùng thiếu, vùng mới và thứ tự", async () => {
  const ca = [
    [["const sau = dsVung.slice(dsVung.indexOf(day.at(-1)) + 1);", "const sau = [];"], kiemDuVung, /quyết sớm/],
    [["sau.some((v) => thuong.has(v))", "sau.length > 0"], kiemDuVung, /chờ thừa/],
    [["CHO_VUNG_THIEU = 60 * PHUT", "CHO_VUNG_THIEU = 1e6 * PHUT"], kiemThieuCuoi, /đợt treo/],
    [["[...d.ghiChu, cuoi.vung]", "d.snap.map((s) => s.vung)"], kiemThieuGiua, /đợt bị bỏ qua/],
    [["dsVung.filter((v) => day.includes(v) || thuong.has(v))", "dsVung"], kiemVungMoi, /đợt bị bỏ qua/],
    [["dsVung.flatMap((v) => d.snap.filter((s) => s.vung === v))", "d.snap"], kiemThuTu, /sai thứ tự/],
  ];
  for (const [doi, kiem, chu] of ca) {
    const luat = await banPha({ "quyet.mjs": doi });
    assert.throws(() => kiem(luat), chu);
  }
});

// ---- Đối chiếu với log của lệnh cũ ----

const BC = CHUOI.steps;
const idCua = (vung, xong) => `${vung}__${LOAI}__${luc(xong).toISOString().replace(/[:.]/g, "-")}`;
const dongBuoc = (b, { ma = 0, xong = 60 } = {}) => `JOB STEP [${CHUOI.job}] bước ${b} mã ${ma} giây 60 nhanh 0 luc ${luc(xong).toISOString().replace(/\.\d{3}Z$/, "Z")}`;
/** Chữ log của một lượt lệnh cũ. `ok`: bản đã nạp, theo thứ tự; `buoc`: dòng bước chế biến. */
const chuLuot = ({ ds = DS, snap, ok = snap, buoc = BC.map((b, i) => dongBuoc(b, { xong: 60 + i })) }) => [
  `regions (source_groups): ${ds.join(", ")}`,
  ...snap.map((id) => `✅ ${id.split("__")[0]}: 20 ads → ${id}`),
  ...ok.map((id) => `manifest ok: ${id} — 20 items`),
  ...buoc,
].map((x) => `${x}\n`).join("");
const NAM_ID = NAM.map(([v, xong]) => idCua(v, xong));
const dotCua = (ds, bat = 0) => ({ key: luc(bat).toISOString(), startedAt: luc(bat), ghiChu: ds.map(([v]) => v), snap: ds.map(([vung, xong]) => ({ id: idCua(vung, xong), vung, finishedAt: luc(xong) })) });
/** Quyết định như đọc lại từ DB. */
const qd = (ids = NAM_ID, { bat = 0, quyetLuc = 51, ds = DS } = {}) => ({
  key: luc(bat).toISOString(), startedAt: luc(bat), snapshots: ids, regions: ds, decidedAt: luc(quyetLuc), eligibleAt: luc(quyetLuc - 1),
  steps: [...ids.map((snapshotId) => ({ step: "nap", snapshotId })), ...BC.map((step) => ({ step, snapshotId: null }))],
});
const soTu = (chu) => new Map(docLog(Buffer.from(chu), CHUOI.job).rows.map((r) => [r.lineHash, { step: r.step, exitCode: r.exitCode, endedAt: r.endedAt }]));
/** So một quyết định với log: `null` hoặc chữ `match` / lý do lệch. */
function so(luat, chu, { q = qd(), dot = dotCua(NAM), now = 100, gan = GAN, cu = [], soLuot = soTu(chu) } = {}) {
  const gioXong = new Map([...dot.snap.map((s) => [s.id, s.finishedAt]), ...cu.map((id) => [id, luc(-600)])]);
  const kq = luat.doiChieu(q, { dot, doan: luat.tachDoan(Buffer.from(chu), THU), so: soLuot, gioXong, ganDay: gan, now: luc(now) });
  if (kq === null) return null;
  assert.ok(kq.trace && typeof kq.trace === "object", "kết quả nào cũng có dấu vết");
  return kq.result === "match" ? "match" : kq.reason;
}
const SAU = 45 + 181; // quá 3 giờ sau snapshot cuối
const CU = idCua("v6", -700);
const MOI = idCua("v6", 55);
const DOT_SAU = [["v1", 509], ["v2", 518]];
const doiCho = (ds, i, j) => ds.map((x, k) => (k === i ? ds[j] : k === j ? ds[i] : x));
const DONG = BC.map((b, i) => dongBuoc(b, { xong: 60 + i }));

/** Mỗi dòng một cách lệnh cũ có thể kết thúc: [ca, chữ log, tuỳ chọn, kết quả đúng]. */
const O_SO = [
  ["đủ và đúng thứ tự", chuLuot({ snap: NAM_ID }), {}, "match"],
  ["bước giữa mã khác 0, các bước sau vẫn chạy", chuLuot({ snap: NAM_ID, buoc: DONG.with(2, dongBuoc(BC[2], { ma: 7 })) }), {}, "match"],
  ["lượt trước cũng có trong log", chuLuot({ snap: [idCua("v1", -500)] }) + chuLuot({ snap: NAM_ID }), {}, "match"],
  ["lượt sau nạp lại một bản của đợt này", chuLuot({ snap: NAM_ID }) + chuLuot({ snap: [idCua("v2", 518)], ok: [NAM_ID[0], idCua("v2", 518)] }), { now: 600 }, "match"],
  ["nạp hỏng: không vùng nào vào", chuLuot({ snap: NAM_ID, ok: [], buoc: [] }), { now: SAU }, "nap-hong"],
  ["nạp hỏng: một vùng không vào", chuLuot({ snap: NAM_ID, ok: NAM_ID.slice(0, 4), buoc: [] }), { now: SAU }, "nap-hong"],
  ["vùng thiếu, lệnh cũ nạp lại bản cũ", chuLuot({ snap: NAM_ID, ok: [...NAM_ID, CU] }), { cu: [CU] }, "nap-lai-ban-cu"],
  ["vùng mới tới sau quyết định", chuLuot({ snap: [...NAM_ID, MOI] }), { dot: dotCua([...NAM, ["v6", 55]]) }, "vung-moi"],
  ["vùng thường có dữ liệu tới sau quyết định", chuLuot({ snap: [...NAM_ID, MOI] }), { dot: dotCua([...NAM, ["v6", 55]]), gan: new Set(DS) }, "khong-ro"],
  ["bản lạ không biết từ đâu", chuLuot({ snap: NAM_ID, ok: [...NAM_ID, CU] }), {}, "khong-ro"],
  ["nạp lại bản cũ nhưng sai chỗ", chuLuot({ snap: NAM_ID, ok: [CU, ...NAM_ID] }), { cu: [CU] }, "khong-ro"],
  ["nạp đúng bản, sai thứ tự", chuLuot({ snap: NAM_ID, ok: doiCho(NAM_ID, 1, 2) }), {}, "khong-ro"],
  ["hai bước chế biến đổi chỗ", chuLuot({ snap: NAM_ID, buoc: doiCho(DONG, 1, 2) }), {}, "khong-ro"],
  ["thiếu bước giữa", chuLuot({ snap: NAM_ID, buoc: DONG.toSpliced(2, 1) }), {}, "khong-ro"],
  ["thiếu bước cuối", chuLuot({ snap: NAM_ID, buoc: DONG.slice(0, 4) }), { now: SAU }, "khong-ro"],
  ["nạp đủ rồi chết, không bước nào", chuLuot({ snap: NAM_ID, buoc: [] }), { now: SAU }, "khong-ro"],
  ["dòng bước hỏng khuôn", chuLuot({ snap: NAM_ID, buoc: DONG }), { soLuot: new Map([...soTu(chuLuot({ snap: NAM_ID }))].map(([k, v]) => [k, v.step === BC[1] ? { step: null, exitCode: null, endedAt: null } : v])) }, "khong-ro"],
  ["hai lượt chồng nhau: lượt sau chen giữa lúc thu", chuLuot({ snap: NAM_ID.slice(0, 2), ok: [], buoc: [] }) + chuLuot({ snap: NAM_ID.slice(2), ok: NAM_ID }), { now: SAU }, "khong-ro"],
  ["hai lượt chồng nhau: lượt sau chen giữa lúc nạp", chuLuot({ snap: NAM_ID, ok: [], buoc: [] }) + chuLuot({ snap: DOT_SAU.map(([v, x]) => idCua(v, x)), ok: [...NAM_ID, ...DOT_SAU.map(([v, x]) => idCua(v, x))] }), { now: 600 }, "khong-ro"],
  ["không có trong log", chuLuot({ snap: [idCua("v1", 509)] }), { now: SAU }, "ngoai-lich"],
  ["không có trong log, chưa quá 3 giờ", chuLuot({ snap: [idCua("v1", 509)] }), { now: 45 + 179 }, null],
  ["đang thu", chuLuot({ snap: NAM_ID.slice(0, 3), ok: [], buoc: [] }), {}, null],
  ["đang nạp", chuLuot({ snap: NAM_ID, ok: NAM_ID.slice(0, 2), buoc: [] }), {}, null],
  ["đang chế biến", chuLuot({ snap: NAM_ID, buoc: DONG.slice(0, 3) }), {}, null],
  ["chết ở bước nạp, chưa quá 3 giờ", chuLuot({ snap: NAM_ID, ok: [], buoc: [] }), { now: 45 + 179 }, null],
  ["log có dòng bước mà sổ chưa nạp", chuLuot({ snap: NAM_ID }), { soLuot: new Map() }, null],
  ["dòng cuối đang ghi dở", chuLuot({ snap: NAM_ID }).slice(0, -1), {}, null],
];
function kiemSo(luat) {
  for (const [ca, chu, tuy, dung] of O_SO) {
    const kq = so(luat, chu, tuy);
    if (dung === null) assert.equal(kq, null, `kết luận sớm: ${ca}`);
    else assert.equal(kq, dung, ca);
  }
}
test("đối chiếu: mỗi cách lệnh cũ kết thúc cho đúng một kết quả, lượt chưa đóng thì để trống", () => kiemSo(MAT_DU));

test("đối chiếu: đọc log thật khuôn, bỏ snapshot loại khác, đoạn mở ở dòng liệt vùng", () => {
  const la = "v1__loai-khac__x";
  const chu = `dòng trước mọi lượt → ${NAM_ID[0]}\n${chuLuot({ snap: [NAM_ID[0], la], ok: [la, NAM_ID[0]], buoc: DONG.slice(0, 1) })}JOB STEP [viec-khac] bước a mã 0 giây 1 nhanh 0\n${chuLuot({ ds: ["v1"], snap: [], ok: [], buoc: [] })}`;
  const doan = tachDoan(Buffer.from(chu), THU);
  assert.deepEqual(doan.map(({ regions, snap, ok, stepHashes }) => [regions, snap, ok, stepHashes.length]), [[DS, [NAM_ID[0]], [NAM_ID[0]], 1], [["v1"], [], [], 0]]);
  assert.deepEqual(doan[0].stepHashes, [...soTu(chu).keys()], "băm dòng bước giống bộ nạp sổ");
});

test("đối chiếu, chiều đỏ: bỏ luật đóng lượt, bỏ phép so bước, bỏ phép nhận chồng nhau", async () => {
  const ca = [
    [["if (!dong) return null;", ""], /kết luận sớm/],
    [["giong(buoc.ten, q.steps.filter((s) => s.step !== NAP).map((s) => s.step))", "true"], /hai bước chế biến đổi chỗ/],
    [["if (cua.length > 1 || napNoiKhac) return lech(\"khong-ro\", \"hai lượt chồng nhau\");", ""], /chồng nhau/],
  ];
  for (const [doi, chu] of ca) {
    const luat = await banPha({ "doi-chieu.mjs": doi });
    assert.throws(() => kiemSo(luat), chu);
  }
});

// ---- Báo cáo ----

const NHIP = 720; // hai lượt mỗi ngày
const MOC = -30;
/**
 * Dựng cả quãng chạy bóng: mỗi phần tử của `ds` là một lượt, cách nhau 12 giờ, bắt đầu từ `tu`. Dòng quyết định được so bằng doiChieu thật.
 * khop · nap-hong · nap-lai · khong-ro · bo-sot (không có dòng) · bo-qua (dòng skip) · muon · cho-so · cho-quyet (thiếu vùng cuối, bóng còn chờ) · dang-thu · khong-snap · mat-log
 */
function dungQuang(ds, { tu = 0 } = {}) {
  const [dot, batches, chu, gioDu] = [[], [], [], new Map()];
  const gioXong = new Map([[CU, luc(-700)]]);
  ds.forEach((loai, i) => {
    const bat = tu + i * NHIP;
    if (loai === "khong-snap") return chu.push(chuLuot({ snap: [], buoc: [] }));
    const vung = NAM.slice(0, { "dang-thu": 2, "cho-quyet": 4 }[loai] ?? 5).map(([v, x]) => [v, bat + x]);
    const d = dotCua(vung, bat);
    const ids = d.snap.map((s) => s.id);
    dot.push(d);
    for (const s of d.snap) gioXong.set(s.id, s.finishedAt);
    const buoc = BC.map((b, k) => dongBuoc(b, { xong: bat + 60 + k }));
    const log = {
      "nap-hong": { snap: ids, ok: [], buoc: [] }, "nap-lai": { snap: ids, ok: [...ids, CU], buoc }, "khong-ro": { snap: ids, ok: doiCho(ids, 0, 1), buoc }, "dang-thu": { snap: ids, ok: [], buoc: [] },
    }[loai] ?? { snap: ids, buoc };
    if (loai !== "mat-log") chu.push(chuLuot(log));
    const du = bat + (loai === "cho-quyet" ? 36 + 60 : loai === "dang-thu" ? 18 + 60 : 50);
    gioDu.set(d.key, luc(du));
    if (["bo-sot", "cho-quyet", "dang-thu"].includes(loai)) return undefined;
    const q = qd(ids, { bat, quyetLuc: loai === "muon" ? du + 46 : du + 1 });
    if (loai === "bo-qua") return batches.push({ ...q, decision: "skip", reason: LA, result: null });
    return batches.push({ ...q, decision: "run", eligibleAt: luc(du), result: null, cho: loai === "cho-so" });
  });
  return { dot, batches, chu: chu.join(""), gioDu, gioXong };
}
/** Chạy báo cáo trên quãng đã dựng. `now`: phút kể từ T0. */
function bao(luat, q, { now, moc = [{ at: luc(MOC), reason: "bật lần đầu" }] }) {
  const doan = luat.tachDoan(Buffer.from(q.chu), THU);
  const soLuot = soTu(q.chu);
  const batches = q.batches.map(({ cho, ...b }) => {
    if (b.decision !== "run" || cho) return b;
    const kq = doiChieu(b, { dot: q.dot.find((d) => d.key === b.key), doan, so: soLuot, gioXong: q.gioXong, ganDay: GAN, now: luc(now) });
    return kq ? { ...b, result: kq.result, mismatchReason: kq.reason } : b;
  });
  return luat.baoCao({ moc, dot: q.dot, batches, doan, so: soLuot, gioDu: q.gioDu, now: luc(now) });
}
const lap = (n, x = "khop") => Array.from({ length: n }, () => x);
const NGAY7 = MOC + 7 * 1440;

/** Mỗi dòng: [ca, các lượt, tuỳ chọn, mã, con số phải có]. */
const O_BAO = [
  ["7 ngày, 14 lượt khớp", lap(14), {}, 0, { luot: 14, chayTron: 14, khop: 14, dungHan: 14 }],
  ["6 ngày 23 giờ", lap(14), { now: NGAY7 - 60 }, 4, { dungHan: 14 }],
  ["13 lượt khớp", lap(13), {}, 4, { dungHan: 13 }],
  ["14 lượt nạp hỏng", lap(14, "nap-hong"), {}, 4, { hong: 14, chayTron: 0, khop: 0 }],
  ["14 khớp, 1 nạp hỏng", [...lap(7), "nap-hong", ...lap(7)], { now: 8 * 1440 }, 0, { hong: 1, khop: 14 }],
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
];
function kiemBao(luat) {
  for (const [ca, ds, { now = NGAY7, moc } = {}, ma, dung] of O_BAO) {
    const kq = bao(luat, dungQuang(ds), { now, ...(moc && { moc }) });
    assert.equal(kq.ma, ma, `mã thoát: ${ca}\n${kq.dong.join("\n")}`);
    for (const [k, v] of Object.entries(dung)) assert.equal(Array.isArray(kq.so[k]) ? kq.so[k].length : kq.so[k], v, `${ca}: ${k}`);
    assert.equal(/KẾT LUẬN/.test(kq.dong.join("\n")), ma !== 4, `${ca}: chưa đủ thì không in kết luận`);
    if (ma === 4) assert.match(kq.dong.at(-1), /^chưa đủ: /, ca);
  }
}
test("báo cáo: mỗi cảnh một mã thoát và con số; chưa đủ thì không kết luận", () => kiemBao(MAT_DU));

test("báo cáo: gọi tên từng lượt không khớp bằng giờ và lý do, không in tên snapshot", () => {
  const { dong } = bao(MAT_DU, dungQuang([...lap(12), "nap-lai", "khong-ro", "bo-sot"]), { now: 8 * 1440 });
  const chu = dong.join("\n");
  for (const [i, lyDo] of [[12, "nap-lai-ban-cu"], [13, "khong-ro"], [14, "bo-sot"]]) assert.ok(chu.includes(`lượt ${luc(i * NHIP).toISOString().slice(0, 16)}Z: ${lyDo}`), chu);
  assert.ok(!chu.includes(LOAI), "in tên loại snapshot");
});

test("báo cáo: mốc mới sau ca đỏ thì đủ 14 lượt là 0, số của mốc cũ vẫn in; chưa có mốc thì chưa đủ", () => {
  const q = dungQuang(["khong-ro", ...lap(15)]);
  const moc = [{ at: luc(MOC), reason: "bật lần đầu" }, { at: luc(NHIP + 300), reason: "sửa luật chờ" }];
  const kq = bao(MAT_DU, q, { now: NHIP + 300 + 7 * 1440 + 90, moc });
  assert.equal(kq.ma, 0, kq.dong.join("\n"));
  assert.deepEqual([kq.so.luot, kq.so.khongRo.length], [14, 0]);
  assert.match(kq.dong.join("\n"), /mốc trước .*bật lần đầu.*lượt 2 .*khớp 1 .*không rõ 1/);
  const chua = bao(MAT_DU, q, { now: 100, moc: [] });
  assert.deepEqual([chua.ma, chua.dong], [4, ["chưa đủ: chưa có mốc, bóng chưa bật"]]);
});

test("báo cáo: độ trễ và số lượt quyết sau khi lệnh cũ xong bằng số tính tay", () => {
  // Snapshot cuối phút 45. Ba lượt quyết ở phút 51 (trễ 6, trước bước cuối phút 64), hai lượt muộn quyết ở phút 96 (trễ 51, sau bước cuối).
  const { so: s, dong } = bao(MAT_DU, dungQuang([...lap(3), "muon", "muon"]), { now: 5 * NHIP });
  assert.deepEqual([s.treGiua, s.treMax, s.quyetSau], [6, 51, 2]);
  assert.match(dong.join("\n"), /giữa 6 phút, lớn nhất 51 phút · quyết sau khi lệnh cũ xong 2/);
});

test("báo cáo, chiều đỏ: đếm từ bảng của bóng thì mất bỏ sót; bỏ phép đếm muộn thì đủ sớm", async () => {
  const ca = [
    [["for (const [key, cua] of luot) {", "for (const [key, cua] of [...luot].filter(([k]) => chay.has(k))) {"], /mã thoát: 14 khớp, 1 bỏ sót/],
    [["if (!muon) s.dungHan += 1;", "s.dungHan += 1;"], /mã thoát: bóng nghỉ ba ngày/],
  ];
  for (const [doi, chu] of ca) {
    const luat = await banPha({ "bao-cao.mjs": doi });
    assert.throws(() => kiemBao(luat), chu);
  }
});

// ---- Phát lại ----

test("phát lại: số đếm đúng ở mọi pha nhịp; đảo hai dòng nạp hay bỏ một dòng bước ra đúng một không rõ; lượt không có dòng bước chỉ so thứ tự nạp", () => {
  const q = dungQuang([...lap(3), "nap-hong", "mat-log"]);
  const le = dotCua([["v3", -15000]], -15010); // đợt thu thử hơn 7 ngày trước, không có trong log
  const tho = { snap: [le, ...q.dot].flatMap((d) => d.snap.map((s, i) => ({ ...s, key: d.key, startedAt: d.startedAt, ghiChu: d.ghiChu.slice(0, i + 1) }))) };
  const dem = (chu, them = {}) => phatLai({ tho, buf: Buffer.from(chu), so: soTu(chu), chuoi: THU, ...them });
  const dung = { snapshots: 26, batches: 6, runs: 4, runsByRegions: { 6: 4 }, loadMatch: 3, loadFailed: 1, stepRuns: 3, stepMatch: 3, missed: 0, unclear: 0, outOfSchedule: 1, skipped: 1, early: 0 };
  for (const pha of [0, 4, 9, 14]) assert.deepEqual(dem(q.chu, { pha }), dung, `pha ${pha}`);
  const dong = q.chu.split("\n");
  const nap = dong.findIndex((x) => x.startsWith("manifest ok"));
  assert.deepEqual(dem(doiCho(dong, nap, nap + 1).join("\n")), { ...dung, loadMatch: 2, stepMatch: 2, unclear: 1 });
  const buoc = dong.findIndex((x) => x.includes(`bước ${BC[2]} `));
  assert.deepEqual(dem(dong.toSpliced(buoc, 1).join("\n")), { ...dung, loadMatch: 2, stepMatch: 2, unclear: 1 });
  const khongBuoc = dong.filter((x, i) => !(x.startsWith("JOB STEP") && i < dong.indexOf(dong[0], 1))).join("\n");
  assert.deepEqual(dem(khongBuoc), { ...dung, stepRuns: 2, stepMatch: 2 });
  assert.notEqual(dem(q.chu, { dsCoDinh: ["v1", "v2"] }).loadMatch, 3);
});
