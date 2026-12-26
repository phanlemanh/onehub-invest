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
import { doiChieu, ganChan, tachDoan } from "../hang-viec/doi-chieu.mjs";
import { docDot, vungGanDay } from "../hang-viec/dot.mjs";
import { phatLai } from "../hang-viec/phat-lai.mjs";
import { quyetDot, quyetHong } from "../hang-viec/quyet.mjs";
import { docLog } from "../so-luot-chay/doc.mjs";
import { JOBS } from "../so-luot-chay/job.mjs";
import { khopTen } from "../so-luot-chay/lich.mjs";
import { BC, BIET, CHU, DONG, DS, GAN, LA, LOAI, MOC, NAM, NAM_ID, NGAY, NGAY7, NHIP, O_BAO, O_SO, PHUT, T0, chuLuot, doiCho, dotCua, dungQuang, ghiLuot, ghiSnap, lap, luc, qd, soTu } from "./hang-viec-bong-mau.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TMP = mkdtempSync(path.join(os.tmpdir(), "hvb-thuan-"));
after(() => rmSync(TMP, { recursive: true, force: true }));
let stt = 0;
const thuMuc = () => {
  const d = path.join(TMP, String(++stt));
  mkdirSync(d);
  return d;
};

const MAT = { docDot, quyetDot, quyetHong };
const MAT_DU = { ...MAT, vungGanDay, tachDoan, ganChan, doiChieu, baoCao };
const quyet = (luat, goc, phut, { ds = DS, biet = BIET, gan = GAN } = {}) => {
  const { dot, hong } = luat.docDot(goc, CHUOI, luc(phut));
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

/** Mỗi dòng một ô trục A không phải lượt hằng ngày: [ô, dựng, lý do, chữ đỏ khi thành «chạy»]. */
const O_BO_QUA = [
  ["thu thử một vùng không phải vùng đầu", (g) => ghiSnap(g, "v3", { xong: 9 }), LA, "đợt thử thành chạy"],
  ["lọc vùng: hai vùng giữa danh sách", (g) => ghiLuot(g, [["v2", 9], ["v4", 18]]), LA, "đợt lọc vùng thành chạy"],
  ["lọc vùng: vùng đầu và vùng ba", (g) => ghiLuot(g, [["v1", 9], ["v3", 18]]), LA, "đợt lọc vùng thành chạy"],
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

test("HVB-AC-2 mười ô không phải lượt hằng ngày đều bỏ qua đúng lý do, không ô nào thành chạy", () => kiemBoQua(MAT));

test("HVB-AC-2 thư mục chưa có manifest và JSON đang ghi dở không ra gì; ghi đủ manifest rồi thì được xét", () => {
  const g = thuMuc();
  mkdirSync(path.join(g, "v1", `v1__${LOAI}__dang-thu`), { recursive: true });
  assert.deepEqual(docDot(g, CHUOI, luc(200)), { dot: [], hong: [] });
  const dang = path.join(g, "v1", `v1__${LOAI}__dang-thu`, "manifest.json");
  writeFileSync(dang, '{"startedAt": "20');
  utimesSync(dang, luc(199), luc(199));
  assert.deepEqual(docDot(g, CHUOI, luc(200)), { dot: [], hong: [] }, "tệp sửa 1 phút trước coi như chưa có");
  assert.equal(docDot(g, CHUOI, luc(204)).hong.length, 1, "quá 5 phút thì gọi tên");
  writeFileSync(dang, JSON.stringify({ startedAt: luc(0).toISOString(), finishedAt: luc(198).toISOString(), coverage: { notes: CHU(["v1"]) } }));
  const { dot, hong } = docDot(g, CHUOI, luc(200));
  assert.deepEqual([dot.length, hong.length, dot[0].snap[0].vung], [1, 0, "v1"]);
});

test("HVB-AC-2 chiều đỏ: bỏ luật đoạn đầu danh sách vùng, bỏ phép kiểm chữ lạ", async () => {
  const boDoanDau = await banPha({ "quyet.mjs": ["day.every((v, i) => v === sosanh[i])", "true"] });
  assert.throws(() => kiemBoQua(boDoanDau), /đợt lọc vùng thành chạy: lọc vùng: vùng đầu và vùng ba/);
  const boChuLa = await banPha({ "quyet.mjs": ["d.ghiChu.some((v) => !vungBiet.has(v))", "false"] });
  assert.throws(() => kiemBoQua(boChuLa), /đợt thu số thành chạy/);
});

// ---- Gom đợt ----

test("gom đợt: cùng startedAt là một đợt, xếp theo giờ xong; loại khác, snapshot xong sau giờ nhịp thì chưa thấy", () => {
  const g = thuMuc();
  const [a, b] = ghiLuot(g, [["v1", 10], ["v2", 20]]);
  const [c] = ghiLuot(g, [["v1", 510]], { bat: 500 });
  ghiSnap(g, "v1", { xong: 12, loai: "loai-khac" });
  const { dot } = docDot(g, CHUOI, luc(600));
  assert.deepEqual(dot.map((d) => d.snap.map((s) => s.id)), [[a, b], [c]]);
  assert.deepEqual(dot.map((d) => d.key), [luc(0).toISOString(), luc(500).toISOString()]);
  assert.deepEqual(dot[0].ghiChu, ["v1", "v2"], "chữ đầu mỗi ghi chú ở snapshot cuối, không lặp");
  assert.deepEqual(docDot(g, CHUOI, luc(15)).dot.map((d) => d.snap.map((s) => s.id)), [[a]]);
  assert.deepEqual(docDot(path.join(g, "khong-co"), CHUOI, luc(600)), { dot: [], hong: [] });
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

test("vùng gần đây: 7 ngày trước đợt, hay bảy lượt hằng ngày gần nhất khi chúng trải dài hơn; chưa có lượt nào thì rỗng", () => {
  const BAY = -7 * 24 * 60;
  const mot = (v, xong) => dotCua([[v, xong]], xong - 5);
  const luot = (tu) => Array.from({ length: 7 }, (_, i) => dotCua([["v1", tu + i * 720 + 9], ["v2", tu + i * 720 + 18], ["v4", tu + i * 720 + 27], ["v5", tu + i * 720 + 36]], tu + i * 720));
  const gan = (dot) => [...vungGanDay(dot, luc(0), { dsVung: DS, vungBiet: BIET })].sort();
  assert.deepEqual(gan([mot("v3", BAY + 1), mot("v6", BAY - 1), ...luot(-5040), mot("v6", 10)]), ["v1", "v2", "v3", "v4", "v5"]);
  assert.deepEqual(gan([mot("v6", -20001), ...luot(-20000), mot("v3", -100)]), ["v1", "v2", "v3", "v4", "v5"]);
  assert.deepEqual(gan([mot("v3", -100), mot("v1", -90)]), []);
});

// ---- Luật quyết ----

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

/** Vùng đầu, hay cả nguồn, tắt khi mới có vài vùng: bộ thu đã đọc danh sách từ đầu nên vẫn thu tiếp. */
function kiemTatSom(luat) {
  const [mot, ba, het] = [thuMuc(), thuMuc(), thuMuc()];
  ghiLuot(mot, NAM.slice(0, 1));
  ghiLuot(ba, NAM.slice(0, 3));
  ghiLuot(het, NAM);
  const con = { ds: DS.slice(1) };
  assert.equal(quyet(luat, mot, 15, con)[0].decision, "wait", "tắt vùng đầu làm cả đợt bị bỏ qua");
  assert.equal(quyet(luat, ba, 28, { ds: [] })[0].decision, "wait", "tạm dừng nguồn làm cả đợt bị bỏ qua");
  const [q] = quyet(luat, het, 51, con);
  assert.deepEqual([q.decision, buoc(q).slice(0, 4), q.missing], ["run", ["v2", "v3", "v4", "v5"], []]);
  assert.deepEqual([68, 70].map((p) => quyet(luat, mot, p, con)[0].decision), ["wait", "skip"], "im đủ 60 phút thì mới bỏ qua");
}
test("vùng đầu hay cả nguồn tắt giữa lượt thu: chờ, không bỏ qua đợt; im 60 phút mới bỏ qua", () => kiemTatSom(MAT));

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

test("hơn 7 ngày không thu gì, thu thử cùng một vùng nhiều lần: đợt đã bỏ qua không làm vùng ấy thành «gần đây»", () => {
  const g = thuMuc();
  for (const bat of [0, 200, 400]) ghiSnap(g, "v3", { bat, xong: bat + 9 });
  const { dot } = docDot(g, CHUOI, luc(600));
  for (const d of dot) {
    const q = quyetDot(d, { dsVung: DS, vungBiet: BIET, ganDay: vungGanDay(dot, d.startedAt, { dsVung: DS, vungBiet: BIET }), now: luc(600) });
    assert.equal(q.decision, "skip", "đợt thử thành chạy");
  }
});

/** Quyết lần lượt từng đợt như bóng, mỗi đợt xét ở phút thứ `cho` sau snapshot cuối. */
const quyetNoi = (luat, dot, { ds = DS, cho = 61 } = {}) => dot.map((d) => luat.quyetDot(d, {
  dsVung: ds, vungBiet: BIET, ganDay: luat.vungGanDay(dot, d.startedAt, { dsVung: ds, vungBiet: BIET }), now: new Date(+d.snap.at(-1).finishedAt + cho * PHUT),
}).decision);
const cachDeu = (n, vungs, tu = 0) => Array.from({ length: n }, (_, i) => dotCua(vungs.map(([v, x]) => [v, tu + i * 720 + x]), tu + i * 720));
const NGHI = 14 * 720 + 8 * 1440; // sau 14 lượt đều đặn rồi nghỉ hơn 7 ngày
const V = (...vs) => vs.map((v, i) => [v, 9 * (i + 1)]);

function kiemVungThu(luat) {
  const dot = [...cachDeu(2, NAM), dotCua([["v6", 1000]], 990), dotCua(NAM.map(([v, x]) => [v, 1440 + x]), 1440)];
  assert.deepEqual(quyetNoi(luat, dot, { cho: 6 }), ["wait", "run", "skip", "wait"], "quyết sớm: không chờ vùng vừa thu thử");
}
test("vùng vừa bật, đã thu thử riêng một lần: lượt hằng ngày sau đó vẫn chờ nó", () => kiemVungThu(MAT_DU));

function kiemTuHoi(luat) {
  const kq = quyetNoi(luat, [...cachDeu(2, NAM), ...cachDeu(40, NAM.filter(([v]) => v !== "v3"), 1440)]);
  assert.equal(kq[2], "skip");
  assert.deepEqual(kq.slice(-20), lap(20, "run"), "bỏ qua mãi");
}
test("vùng giữa đang bật mà bộ thu bỏ nó: bỏ qua tới khi hết 7 ngày rồi tự hồi, không bỏ qua mãi", () => kiemTuHoi(MAT_DU));

/** Nghỉ thu hơn 7 ngày, rồi `truoc`, rồi lượt hằng ngày trọn: mới có bốn vùng thì chưa được quyết ở phút thứ 6. */
const O_NGHI = [
  ["không có gì", []],
  ["thu tay vùng đầu để dò", cachDeu(1, V("v1"), NGHI)],
  ["thu tay vùng đầu tám lần", cachDeu(8, V("v1"), NGHI)],
  ["thu số người bán tám lần, hơn nửa số vùng", cachDeu(8, V("v1", "v2", "v3", "v4"), NGHI).map((d) => ({ ...d, ghiChu: ["seller-phone"] }))],
  ["lượt đầu bị chặn ở vùng hai", cachDeu(1, V("v1", "v2"), NGHI)],
  ["lọc bốn vùng giữa", cachDeu(1, V("v2", "v3", "v4"), NGHI)],
  ["lượt đầu thiếu vùng năm", cachDeu(1, NAM.slice(0, 4), NGHI)],
];
function kiemNghiDai(luat) {
  for (const [ca, truoc] of O_NGHI) {
    const dot = [...cachDeu(14, NAM), ...truoc, ...cachDeu(1, NAM.slice(0, 4), NGHI + 9 * 720)];
    assert.equal(quyetNoi(luat, dot, { cho: 6 }).at(-1), "wait", `quyết sớm sau quãng nghỉ: ${ca}`);
  }
}
test("nghỉ thu hơn 7 ngày: lượt hằng ngày đầu tiên vẫn chờ đủ vùng, dù trước nó có thu tay, thu số, lọc vùng hay lượt bị chặn", () => kiemNghiDai(MAT_DU));

/** Đợt không bắt đầu từ vùng đầu danh sách: không bao giờ thành «chạy». */
function kiemKhongTuDau(luat) {
  const ca = {
    "thu thử v3 bốn lần": cachDeu(4, V("v3")), "lọc hai vùng bốn lần": cachDeu(4, V("v2", "v4")), "lọc bốn vùng giữa chín lần rồi thu thử v2": [...cachDeu(9, V("v2", "v3", "v4", "v5")), ...cachDeu(1, V("v2"), 9 * 720)],
  };
  for (const [ten, dot] of Object.entries(ca)) assert.deepEqual(quyetNoi(luat, dot), lap(dot.length, "skip"), `đợt lọc vùng thành chạy: ${ten}`);
  const dot = [...cachDeu(20, NAM.slice(1)), ...cachDeu(1, V("v2"), 20 * 720)];
  assert.equal(quyetNoi(luat, dot).at(-1), "skip", "đợt lọc vùng thành chạy: vùng đầu vừa bật lại");
}
test("đợt không bắt đầu từ vùng đầu danh sách: lần nào cũng bỏ qua, kể cả sau quãng nghỉ dài hay khi vùng đầu vừa bật lại", () => kiemKhongTuDau(MAT_DU));

/** Hơn nửa danh sách luôn rỗng: đủ bảy lượt đều đặn thì chỉ chờ thêm 5 phút; mới sáu đợt thì chưa biết, chờ đủ 60 phút. */
function kiemPhanLonRong(luat) {
  const q = (n) => {
    const dot = cachDeu(n, V("v1", "v2"));
    const d = dot.at(-1);
    return luat.quyetDot(d, { dsVung: DS, vungBiet: BIET, ganDay: luat.vungGanDay(dot, d.startedAt, { dsVung: DS, vungBiet: BIET }), now: new Date(+d.snap.at(-1).finishedAt + 6 * PHUT) });
  };
  assert.deepEqual([q(8).decision, q(8).missing], ["run", []], "vùng luôn rỗng làm chờ thừa");
  assert.equal(q(7).decision, "wait", "vài đợt thu thử bị coi là lượt hằng ngày");
}
test("phần lớn danh sách luôn rỗng: vẫn chỉ chờ thêm 5 phút khi đã đủ bảy lượt trước đó", () => kiemPhanLonRong(MAT_DU));

test("đúng nửa số vùng có dữ liệu vẫn là lượt hằng ngày: vùng lâu không có dữ liệu thôi được chờ", () => {
  const ds = ["v1", "v2", "v3", "v4"];
  const dot = [...cachDeu(8, V("v1", "v2", "v3")), ...cachDeu(20, V("v1", "v2"), 8 * 720)];
  assert.equal(quyetNoi(MAT_DU, dot, { ds, cho: 6 }).at(-1), "run");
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
    [["if (nap.length === 0) {", "if (nap.length === 0) return boQua;\n  if (false) {"], kiemTatSom, /tắt vùng đầu làm cả đợt bị bỏ qua/],
    [["(day.length > 0 && day[0] !== dsVung[0]) || ", ""], kiemKhongTuDau, /đợt lọc vùng thành chạy/],
    [["dsVung.flatMap((v) => d.snap.filter((s) => s.vung === v))", "d.snap"], kiemThuTu, /sai thứ tự/],
  ];
  for (const [doi, kiem, chu] of ca) {
    const luat = await banPha({ "quyet.mjs": doi });
    assert.throws(() => kiem(luat), chu);
  }
  const gan = [
    ["Math.min(truoc - GAN_DAY, luot.at(-LUOT_GAN) ?? luot[0])", "truoc - GAN_DAY", kiemNghiDai, /quyết sớm sau quãng nghỉ/],
    ["size >= n)", "size >= 0)", kiemNghiDai, /quyết sớm sau quãng nghỉ: thu tay vùng đầu tám lần/],
    [" && d.ghiChu.every((v) => vungBiet.has(v))", "", kiemNghiDai, /quyết sớm sau quãng nghỉ: thu số người bán/],
    ["if (luot.length === 0) {", "if (false) {", kiemPhanLonRong, /vùng luôn rỗng làm chờ thừa/],
    ["if (luot.length < LUOT_GAN) return new Set();", "", kiemPhanLonRong, /vài đợt thu thử bị coi là lượt hằng ngày/],
    ["for (const d of dot) for", "for (const d of dot.filter((x) => 2 * x.snap.length >= dsVung.length)) for", kiemVungThu, /quyết sớm/],
  ];
  for (const [cu, moi, kiem, chu] of gan) {
    const luat = await banPha({ "dot.mjs": [cu, moi] });
    assert.throws(() => kiem(luat), chu);
  }
});

// ---- Đối chiếu với log của lệnh cũ ----

/** So một quyết định với log: `null` hoặc chữ `match` / lý do lệch. */
function so(luat, chu, { q = qd(), dot = dotCua(NAM), now = 100, gan = GAN, cu = [], soLuot = soTu(chu) } = {}) {
  const gioXong = new Map([...dot.snap.map((s) => [s.id, s.finishedAt]), ...cu.map((id) => [id, luc(-600)])]);
  const doan = luat.tachDoan(Buffer.from(chu), CHUOI);
  const kq = luat.doiChieu(q, { dot, doan, biChan: luat.ganChan([dot], doan), so: soLuot, gioXong, ganDay: gan, now: luc(now) });
  if (kq === null) return null;
  assert.ok(kq.trace && typeof kq.trace === "object", "kết quả nào cũng có dấu vết");
  return kq.result === "match" ? "match" : kq.reason;
}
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
  const doan = tachDoan(Buffer.from(chu), CHUOI);
  assert.deepEqual(doan.map(({ regions, snap, ok, stepHashes }) => [regions, snap, ok, stepHashes.length]), [[DS, [NAM_ID[0]], [NAM_ID[0]], 1], [["v1"], [], [], 0]]);
  assert.deepEqual(doan[0].stepHashes, [...soTu(chu).keys()], "băm dòng bước giống bộ nạp sổ");
});

function kiemGanChan({ ganChan, tachDoan }) {
  const mot = (bat, soMuc, ghiChu) => {
    const d = dotCua([["v1", bat + 9]], bat);
    return { ...d, ghiChu, snap: [{ ...d.snap[0], soMuc }] };
  };
  const [truoc, sau] = [dotCua(NAM), dotCua(NAM.map(([v, x]) => [v, 1440 + x]), 1440)];
  const [ten, chu] = [(d) => d.snap.map((s) => s.id), (trang, muc) => chuLuot({ snap: ten(truoc) }) + chuLuot({ snap: [], buoc: [], chan: ["v1", trang, muc] }) + chuLuot({ snap: ten(sau) })];
  const dot = [mot(-100, 0, []), truoc, mot(300, 0, ["seller-phone"]), mot(400, 2, ["v1"]), mot(720, 0, []), mot(900, 0, []), sau, mot(2000, 0, [])];
  assert.deepEqual([...ganChan(dot, tachDoan(Buffer.from(chu(3)), CHUOI))], [dot[4].key]);
  assert.deepEqual([...ganChan(dot, tachDoan(Buffer.from(chu(1)), CHUOI))], [], "chặn ở trang đầu thì không có bản dở nào");
  // Chặn ở mục sau: bản dở mang đúng số mục đã xong; các mục trước đều 0 tin thì cũng không có bản nào.
  const haiMuc = [truoc, mot(300, 0, []), mot(400, 2, ["v1"]), sau];
  assert.deepEqual([...ganChan(haiMuc, tachDoan(Buffer.from(chu(1, [20, 0])), CHUOI))], [haiMuc[2].key], "chặn ở mục ba: nhận sai bản dở");
  assert.deepEqual([...ganChan(haiMuc, tachDoan(Buffer.from(chu(1, [0, 0])), CHUOI))], [], "hai mục đầu 0 tin mà vẫn nhận bản dở");
  assert.deepEqual([...ganChan([truoc, sau, mot(2000, 0, [])], tachDoan(Buffer.from(chu(3)), CHUOI))], [], "bản dở sau lượt kế không phải của lượt bị chặn");
}
test("lượt bị chặn nhận đúng một bản dở của nó: không nhận đợt thu số, thu tay trọn vùng, bản dở thứ hai, hay bản của lượt khác", () => kiemGanChan({ ganChan, tachDoan }));

test("bản dở của lượt bị chặn, chiều đỏ: bỏ đếm mục đã xong, bỏ phép xét có tin, bỏ hai đầu mốc giờ", async () => {
  for (const [doi, chu] of [
    [["if (xongMuc) d.muc.push", "if (false) d.muc.push"], /chặn ở mục ba/],
    [[" || cua.some(([, n]) => n > 0)", ""], /chặn ở mục ba/],
    [["cua.some(([, n]) => n > 0)", "cua.length > 0"], /hai mục đầu 0 tin/],
    [[" && !(sau <= d.startedAt)", ""], /bản dở sau lượt kế/],
  ]) {
    const luat = await banPha({ "doi-chieu.mjs": doi });
    assert.throws(() => kiemGanChan(luat), chu);
  }
});

test("đối chiếu, chiều đỏ: bỏ luật đóng lượt, bỏ phép so bước, bỏ phép nhận chồng nhau, bỏ dòng dừng của tệp bọc", async () => {
  const ca = [
    [["if (!dong) return null;", ""], /kết luận sớm/],
    [["giong(buoc.ten, q.steps.filter((s) => s.step !== NAP).map((s) => s.step))", "true"], /hai bước chế biến đổi chỗ/],
    [["if (cua.length > 1 || napNoiKhac) return lech(\"khong-ro\", \"hai lượt chồng nhau\");", ""], /chồng nhau/],
    [["cua.some((d) => d.dung) || ", ""], /nạp hỏng khi đang ghi/],
    [["filter((t) => t && t <= now)", "filter(() => false)"], /kết luận sớm: quá 3 giờ/],
    [["cua.length === 0 && biChan.has(dot.key)", "false"], /bị chặn ngay ở vùng đầu/],
    [["d.snap[0].soMuc === x.chan.xong", "true"], /thu tay vùng đầu, lượt lịch bị chặn có bản dở/],
    [["gioBuoc[0] - snapCuoi > HET_CHO", "false"], /năm bước của lượt 12 giờ sau dính/],
    [["gioBuoc.some((t) => t < snapCuoi - GIAY)", "false"], /năm bước của lượt trước dính|lượt sau mở khi lượt trước đang chế biến/],
    [["if (xong && buoc === chuoi.steps[0])", "if (false)"], /lượt sau không in dòng liệt vùng/],
  ];
  for (const [doi, chu] of ca) {
    const luat = await banPha({ "doi-chieu.mjs": doi });
    assert.throws(() => kiemSo(luat), chu);
  }
});

// ---- Báo cáo ----

/** Chạy báo cáo trên quãng đã dựng. `now`: phút kể từ T0. */
function bao(luat, q, { now, matSo = false, moc = [{ at: luc(MOC), reason: "bật lần đầu" }] }) {
  const doan = luat.tachDoan(Buffer.from(q.chu), CHUOI);
  const soLuot = soTu(q.chu);
  const batches = q.batches.map(({ cho, ep, ...b }) => {
    if (ep) return { ...b, result: ep.result, mismatchReason: ep.reason };
    if (b.decision !== "run" || cho) return b;
    const kq = doiChieu(b, { dot: q.dot.find((d) => d.key === b.key), doan, biChan: ganChan(q.dot, doan), so: soLuot, gioXong: q.gioXong, ganDay: GAN, now: luc(now) });
    return kq ? { ...b, result: kq.result, mismatchReason: kq.reason } : b;
  });
  return luat.baoCao({ moc, dot: q.dot, batches, doan, so: matSo ? new Map() : soLuot, gioDu: q.gioDu, now: luc(now) });
}
function kiemBao(luat) {
  for (const [ca, ds, { now = NGAY7, moc, matSo } = {}, ma, dung] of O_BAO) {
    const kq = bao(luat, dungQuang(ds), { now, matSo, ...(moc && { moc }) });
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

test("báo cáo, chiều đỏ: đếm từ bảng của bóng thì mất bỏ sót; bỏ phép đếm muộn thì đủ sớm; bỏ từng rào thiếu bằng chứng thì ra khớp sai", async () => {
  const ca = [
    [["for (const [key, cua] of luot) {", "for (const [key, cua] of [...luot].filter(([k]) => chay.has(k))) {"], /mã thoát: 14 khớp, 1 bỏ sót/],
    [["if (!muon) s.dungHan += 1;", "s.dungHan += 1;"], /mã thoát: bóng nghỉ ba ngày/],
    [["if (x.ok.length === 0 && x.stepHashes.length === 0 && !x.dung) continue;", "continue;"], /mã thoát: không ra snapshot mà lệnh cũ vẫn nạp và chế biến/],
    [["(gioDoan[i] ?? gioDoan.slice(i + 1).find(Boolean) ?? now) <= tu", "!(truoc > tu)"], /mã thoát: không ra snapshot mà vẫn nạp, ngay lượt đầu sau mốc/],
    [['s.khongRo.push([ten, "khong-ro, snapshot của lượt không đọc được"]);', ""], /mã thoát: snapshot của một lượt không còn trên đĩa/],
    [['else if (b.result === "mismatch" && b.mismatchReason !== "ngoai-lich")', "else if (false)"], /mã thoát: lượt đã so ra lệch, log không còn/],
    [['b.result === "match" || b.startedAt < dauLog', "false"], /mã thoát: log bị cắt đầu/],
    [["now - gioDu.get(d.key) > MUON) s.choQuyet += 1;", "false) s.choQuyet += 1;"], /mã thoát: bóng bỏ sót một lượt mà log/],
    [['b.mismatchReason === "nap-hong" && buoc.ten.length === 0', 'b.mismatchReason === "nap-hong"'], /mã thoát: so ra nạp hỏng ở giờ thứ ba/],
    [["!b.result || buoc.chuaNap", "!b.result"], /sổ lượt chạy không còn dòng bước nào/],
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
  const dem = (chu, them = {}) => phatLai({ tho, buf: Buffer.from(chu), so: soTu(chu), chuoi: CHUOI, ...them });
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
