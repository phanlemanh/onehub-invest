// hang-viec-bong-thuan.test.mjs — BT7 hang-viec-chay-bong-s06: ca KHÔNG DB (gom đợt từ manifest, luật quyết).
// Mỗi chiều đỏ phá một BẢN SAO của pipeline/hang-viec trong thư mục tạm rồi chạy lại đúng phép kiểm của mã thật.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { CHUOI } from "../hang-viec/chuoi.mjs";
import { docDot, vungGanDay } from "../hang-viec/dot.mjs";
import { quyetDot, quyetHong } from "../hang-viec/quyet.mjs";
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
  return { ...(await nap("dot.mjs")), ...(await nap("quyet.mjs")) };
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
    [["sau.some((v) => ganDay.has(v))", "sau.length > 0"], kiemDuVung, /chờ thừa/],
    [["CHO_VUNG_THIEU = 60 * PHUT", "CHO_VUNG_THIEU = 1e6 * PHUT"], kiemThieuCuoi, /đợt treo/],
    [["[...d.ghiChu, cuoi.vung]", "d.snap.map((s) => s.vung)"], kiemThieuGiua, /đợt bị bỏ qua/],
    [["dsVung.filter((v) => day.includes(v) || ganDay.has(v))", "dsVung"], kiemVungMoi, /đợt bị bỏ qua/],
    [["dsVung.flatMap((v) => d.snap.filter((s) => s.vung === v))", "d.snap"], kiemThuTu, /sai thứ tự/],
  ];
  for (const [doi, kiem, chu] of ca) {
    const luat = await banPha({ "quyet.mjs": doi });
    assert.throws(() => kiem(luat), chu);
  }
});
