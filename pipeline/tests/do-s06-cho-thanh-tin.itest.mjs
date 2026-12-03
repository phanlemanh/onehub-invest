// PL38 AC-10 — lệnh đo trên bộ mồi. bash db/db-thu.sh oneinvest_suite_pl38o --chay-trong node --test … pipeline/tests/do-s06-cho-thanh-tin.itest.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { do_, docSoLuot, MAU_IT_NHAT } from "../scripts/do-s06-cho-thanh-tin.mjs";
import { donBo, gieoNen, PIPE, tin, TRONG_CUM } from "./pl38-gieo.mjs";

let c;
after(() => donBo(c));
const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới --chay-trong", timeout: 120_000 }, fn);
test("PL38 chạy trong cụm dùng một lần", () => assert.ok(TRONG_CUM));
const PHUT = 60_000;
const thu = (id, phut) => { snap([String(id)], phut); return c.query("UPDATE stg_chotot_ads SET captured_at = now() - make_interval(mins => $2) WHERE list_id = $1", [id, phut]); };
const THU_DU = (dk) => c.query(`UPDATE stg_chotot_ads SET snapshot_id = 'pl38-du', captured_at = now() - interval '5 minutes' WHERE ${dk}`);
const snapDu = () => c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('pl38-du', 'hcmc', 'chotot', '{"coverage":{"notes":["hcmc"]}}') ON CONFLICT DO NOTHING`);
const dong = (phutTruoc, d) => JSON.stringify({ luc: new Date(Date.now() - phutTruoc * PHUT).toISOString(), ...d });
const tep = () => join(mkdtempSync(join(tmpdir(), "pl38-so-")), "so.jsonl");
let goc;
let demSnap = 0;
/** Một snapshot thu đuôi thật trên đĩa (đúng hình bộ thu ghi), thu `phut` phút trước. */
function snap(ids, phut, them = {}, meta = { region_v2: 13000 }) {
  const luc = new Date(Date.now() - phut * PHUT);
  const ten = `hcmc__chotot-ads__${luc.toISOString().slice(0, 19).replaceAll(":", "").replace("T", "T")}-${++demSnap}`;
  const dir = join(goc, "snapshots/hcmc", ten);
  mkdirSync(dir, { recursive: true });
  const buf = gzipSync(JSON.stringify(ids.map((id) => ({ source: "chotot-ads", meta, payload: { list_id: Number(id), ...them } }))));
  writeFileSync(join(dir, "items-0001.json.gz"), buf);
  writeFileSync(join(dir, "manifest.json"), JSON.stringify({ schemaVersion: 1, snapshotId: ten, city: "hcmc", source: "chotot-ads", startedAt: luc.toISOString(),
    finishedAt: luc.toISOString(), counts: { items: ids.length, failed: 0 }, coverage: { notes: ["thu-duoi 1000/u"] },
    files: [{ name: "items-0001.json.gz", sha256: createHash("sha256").update(buf).digest("hex") }] }));
  return ten;
}
/** Làm hỏng một bản thu; `dau`: bộ thu đã ghi dấu bản ấy. */
function lamHong(ten, dau) {
  writeFileSync(join(goc, "snapshots/hcmc", ten, "items-0001.json.gz"), "hỏng");
  if (dau) writeFileSync(join(goc, "bo-qua-hong.json"), JSON.stringify({ [ten]: { lyDo: "checksum sai", luc: new Date().toISOString() } }));
}
/** Bản hỏng đã có dấu, thu 400′ trước (trước mốc 300′). */
const hongCu = async () => { const so = await mau(); lamHong(snap(["20"], 400, DU), true); return so; };
/** Một tin đủ giá, m², loại mà cả payload lẫn meta thiếu region_v2. */
const thieuVung = async () => { const so = await mau(); snap(["30"], 60, DU, {}); return so; };
/** Nền của một ca: DB mới, kho thu đuôi mới. */
async function nen() { c = await gieoNen(c); goc = mkdtempSync(join(tmpdir(), "pl38-goc-")); }
/** Tin đã thành tin; `gio` = phút trước lúc có phát biểu đầu tiên (giờ vớt). */
async function coTin(id, gio) {
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, originating_system_key) VALUES ($1, 'rent_lt', now(), now(), 'S06', $2)`, [`pl38-${id}`, String(id)]);
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at, created_at)
    VALUES ($1, 'bedrooms', '2', 'fact', 'source_field', 'thử', 'rooms', '{}', now(), now() - make_interval(mins => $2))`, [`S06:${id}`, gio]);
}
let dauId;
/** `n` tin đuôi thu 120′ trước, lượt nhỏ ghi sau `tre[i]` phút. Trả dòng nhật ký, gồm một lượt nhỏ 300′ trước làm mốc. */
async function mau({ n = MAU_IT_NHAT, sau = 5, tre = Array(n).fill(sau) } = {}) {
  dauId = 1000;
  const ids = tre.map((_, i) => String(dauId + i));
  snap(ids, 120);
  for (const [i, id] of ids.entries()) await coTin(id, 120 - tre[i]);
  return [dong(300, { loai: "nho", list_ids: ["1"] }), ...ids.map((id, i) => dong(120 - tre[i], { loai: "nho", list_ids: [id] }))];
}
const DAY = (phut) => dong(phut, { loai: "day-du", moc: "xong" });
/** Chạy CLI thật. */
function cli(dongs, { args = [], tepLenh = join(PIPE, "scripts/do-s06-cho-thanh-tin.mjs") } = {}) {
  const f = tep();
  if (dongs) writeFileSync(f, dongs.map((d) => d + "\n").join(""));
  const r = spawnSync(process.execPath, [tepLenh, ...args], { env: { ...process.env, S06_SO_LUOT: f, THU_DUOI_S06_GOC: goc }, encoding: "utf8" });
  return { ma: r.status, ra: r.stdout + r.stderr };
}
/** Bản sao CLI đột biến trên đĩa trong lúc chạy `fn`. */
async function voiCli(thay, fn) {
  const goc = join(PIPE, "scripts/do-s06-cho-thanh-tin.mjs");
  let ma = readFileSync(goc, "utf8");
  for (const [cu, moi] of thay) { assert.ok(ma.includes(cu), `đột biến không khớp: «${cu}»`); ma = ma.replace(cu, () => moi); }
  const sao = goc.replace(/\.mjs$/, `.dotbien-${process.pid}.mjs`);
  writeFileSync(sao, ma);
  try { return await fn(sao); } finally { unlinkSync(sao); }
}

/** Đòi đúng mã thoát VÀ đúng câu: lệnh hỏng (thoát 4) hay thoát vì lý do khác thì đỏ. */
function doi(r, ma, ...cau) {
  assert.equal(r.ma, ma, `mã thoát: ${r.ra}`);
  for (const x of cau) assert.match(r.ra, x);
}
async function gieoKet() {
  const so = await mau();
  await tin(c, 1); await thu(1, 16);          // kẹt
  await tin(c, 2); await thu(2, 14);          // chưa quá 15 phút
  await tin(c, 3, { gia: 0 }); await thu(3, 60);
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('pl38-du', 'hcmc', 'chotot', '{"coverage":{"notes":["hcmc"]}}')`);
  await tin(c, 5); await c.query("UPDATE stg_chotot_ads SET snapshot_id = 'pl38-du', captured_at = now() - interval '60 minutes' WHERE list_id = 5"); // chỉ lượt quét đủ thấy
  return so;
}
/** Tin đuôi thu 290′ trước, chưa thành tin, lượt thu đủ 5′ trước đã ghi đè snapshot_id và captured_at của stg. */
async function ketBiGhiDe() {
  const so = await mau();
  await tin(c, 7); await thu(7, 290); await snapDu(); await THU_DU("list_id = 7");
  return [...so, DAY(180)];
}
t("PL38-AC-10 tin kẹt bị lượt thu đủ ghi đè dấu thu vẫn là tin kẹt", async () => {
  await nen();
  doi(cli(await ketBiGhiDe()), 1, /chưa thành tin: 1 /, /^không đạt: 1 tin kẹt quá 15′$/m);
});
const DU = { price: 8_000_000, size: 40, type: "u" };
/** Bước nạp hỏng: tin 9 đã thu về đĩa 60′ trước mà stg không có. Ba tin cạnh nó không đáng tính. */
async function chuaNap() {
  const so = await mau();
  snap(["9"], 60, DU);
  snap(["10"], 60, { ...DU, price: 0 }); snap(["11"], 60, { ...DU, size: null }); snap(["12"], 60, { ...DU, type: "k" });
  snap(["13"], 14, DU); // chưa quá 15 phút
  return so;
}
t("PL38-AC-10 tin đã thu mà chưa nạp vào stg vẫn là tin kẹt; thiếu giá, thiếu m², loại khác, dưới 15′ thì không", async () => {
  await nen();
  doi(cli(await chuaNap()), 1, /chưa thành tin: 1 /, /^không đạt: 1 tin kẹt quá 15′$/m);
});
t("PL38-AC-10 tin đã nạp thì xét giá của stg, không xét đĩa", async () => {
  await nen();
  const so = await mau();
  await tin(c, 14, { gia: 0 }); snap(["14"], 60, DU);
  doi(cli(so), 0, /chưa thành tin: 0 /, /^đạt$/m);
});
t("PL38-AC-10 tin chưa nạp thu nhiều lần: xét bản thu mới nhất", async () => {
  await nen();
  const so = await mau();
  snap(["15"], 60, DU); snap(["15"], 30, { ...DU, price: 0 });
  snap(["16"], 60, { ...DU, price: 0 }); snap(["16"], 30, DU);
  doi(cli(so), 1, /chưa thành tin: 1 /);
});
t("PL38-AC-10 tin kẹt thu trước mốc, thu lại sau mốc: vẫn kẹt, giờ thu là lần đầu", async () => {
  await nen();
  const so = await mau();
  await tin(c, 8); await thu(8, 400); snap(["8"], 5);
  doi(cli(so), 1, /^không đạt: 1 tin kẹt quá 15′$/m);
});
t("PL38-AC-10 snapshot mang source lạ thì lệnh hỏng, không thoát 0", async () => {
  await nen();
  const so = await mau();
  const [x] = readdirSync(join(goc, "snapshots/hcmc"));
  const f = join(goc, "snapshots/hcmc", x, "manifest.json");
  writeFileSync(f, readFileSync(f, "utf8").replace('"chotot-ads"', '"khac"'));
  doi(cli(so), 4, /lệnh hỏng:.*manifest\.source lạ/s);
});
t("PL38-AC-10 bản thu hỏng đã có dấu, trước mốc: đếm và in riêng, không làm lệnh hỏng mãi", async () => {
  await nen();
  doi(cli(await hongCu()), 0, /^bản thu hỏng đã có dấu: 1 \(sau mốc 0\)$/m, /checksum sai/, /^đạt$/m);
});
t("PL38-AC-10 bản thu hỏng đã có dấu, sau mốc: không đạt vì mẫu thiếu", async () => {
  await nen();
  const so = await mau(); lamHong(snap(["21"], 60, DU), true);
  doi(cli(so), 1, /\(sau mốc 1\)/, /^không đạt: 1 bản thu hỏng sau mốc, mẫu thiếu tin của nó$/m);
});
t("PL38-AC-10 bản thu hỏng chưa có dấu: lệnh hỏng, kể cả khi bản khác đã có dấu", async () => {
  await nen();
  const so = await hongCu(); lamHong(snap(["22"], 500, DU), false);
  doi(cli(so), 4, /lệnh hỏng:.*checksum sai/s);
});
t("PL38-AC-10 tin bộ nạp cố ý bỏ vì thiếu region_v2 không phải tin kẹt, in riêng", async () => {
  await nen();
  doi(cli(await thieuVung()), 0, /chưa thành tin: 0 /, /^tin bộ nạp cố ý bỏ \(thiếu region_v2\), không tính kẹt: 1$/m, /^đạt$/m);
});
t("PL38-AC-10 tin có bản thu bị bỏ và bản thu được nạp: vẫn là tin kẹt", async () => {
  await nen();
  const so = await mau(); snap(["31"], 90, DU); snap(["31"], 60, DU, {});
  doi(cli(so), 1, /^tin bộ nạp cố ý bỏ .*: 0$/m, /^không đạt: 1 tin kẹt quá 15′$/m);
});
t("PL38-AC-10 đếm đúng tin kẹt của lượt đuôi", async () => {
  await nen();
  doi(cli(await gieoKet()), 1, /chưa thành tin: 1 \(nền 859\)/, /^không đạt: 1 tin kẹt quá 15′$/m);
});
t("PL38-AC-10 lệnh không tham số: mốc là lượt nhỏ đầu tiên, đạt thì thoát 0", async () => {
  await nen();
  doi(cli(await mau()), 0, /mốc bắt đầu: \d{4}-/, /20 tin \(lượt nhỏ 20, lượt đầy đủ vớt 0\), trung vị 5\.0′, p90 5\.0′/, /^đạt$/m);
});
// Mẫu lệch: trung vị, trung bình, p90, lớn nhất là bốn số khác nhau.
const LECH = [...Array(10).fill(3), ...Array(7).fill(5)];
t("PL38-AC-10 p90 trên mẫu lệch: 3 trong 20 tin trễ 40′ thì không đạt vì p90", async () => {
  await nen();
  doi(cli(await mau({ tre: [40, ...LECH, 40, 40] })), 1, /trung vị 3\.0′, p90 40\.0′/, /^không đạt: p90 40\.0′ vượt trần 10′$/m);
});
t("PL38-AC-10 p90 trên mẫu lệch: 2 trong 20 tin trễ 40′ thì đạt", async () => {
  await nen();
  doi(cli(await mau({ tre: [40, ...LECH, 8, 40] })), 0, /trung vị 3\.0′, p90 8\.0′/, /^đạt$/m);
});
/** Lượt nhỏ hỏng rồi lượt đầy đủ vớt: `k` tin thu 290′ trước, thành tin 180′ trước, không có tên ở dòng lượt nhỏ. */
async function vot(k) {
  const ids = Array.from({ length: k }, (_, i) => String(5000 + i));
  snap(ids, 290);
  for (const id of ids) {
    await tin(c, Number(id));
    await coTin(id, 180);
  }
  // Lượt thu đủ đã ghi đè dấu của stg: snapshot khác, giờ thu mới. Lệnh đo không được dựa vào hai cột ấy.
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('pl38-du', 'hcmc', 'chotot', '{"coverage":{"notes":["hcmc"]}}') ON CONFLICT DO NOTHING`);
  await c.query("UPDATE stg_chotot_ads SET snapshot_id = 'pl38-du', captured_at = now() - interval '181 minutes' WHERE list_id >= 5000");
}
t("PL38-AC-10 ca trộn: một tin lượt nhỏ làm lỡ, lượt đầy đủ vớt thì không đạt dù p90 và tin kẹt đều đẹp", async () => {
  await nen();
  const so = await mau(); await vot(1);
  doi(cli([...so, DAY(180)]), 1, /chưa thành tin: 0/, /21 tin \(lượt nhỏ 20, lượt đầy đủ vớt 1\), trung vị 5\.0′, p90 5\.0′/, /^không đạt: 1 tin chờ quá 15′ rồi lượt đầy đủ mới vớt$/m);
});
t("PL38-AC-10 ca trộn: nhiều tin được vớt kéo p90 lên", async () => {
  await nen();
  const so = await mau(); await vot(5);
  doi(cli([...so, DAY(180)]), 1, /25 tin \(lượt nhỏ 20, lượt đầy đủ vớt 5\), trung vị 5\.0′, p90 110\.0′/, /5 tin chờ quá 15′ rồi lượt đầy đủ mới vớt; p90 110\.0′ vượt trần 10′/);
});
t("PL38-AC-10 lượt đầy đủ vớt kịp trong 15′ thì vẫn tính vào mẫu và đạt", async () => {
  await nen();
  const so = await mau();
  snap(["6000"], 190); await coTin("6000", 182);
  doi(cli([...so, DAY(182)]), 0, /21 tin \(lượt nhỏ 20, lượt đầy đủ vớt 1\)/, /^đạt$/m);
});
t("PL38-AC-10 tin đã có từ trước khi thu đuôi gặp thì không tính", async () => {
  await nen();
  const so = await mau();
  snap(["6001"], 100); await coTin("6001", 5000);
  doi(cli(so), 0, /20 tin \(lượt nhỏ 20, lượt đầy đủ vớt 0\)/);
});
const THIEU = [
  ["chưa có lượt nhỏ", async () => { await mau(); return [DAY(180)]; }, /^chưa đủ mẫu: nhật ký chưa có lượt nhỏ nào$/m],
  ["nhật ký vắng", async () => { await mau(); return null; }, /^chưa đủ mẫu: nhật ký chưa có lượt nhỏ nào$/m],
  ["19 tin", () => mau({ n: MAU_IT_NHAT - 1 }), /^chưa đủ mẫu: cần ít nhất 20 tin do lượt nhỏ ghi, mới có 19$/m],
  ["mọi tin do lượt đầy đủ ghi", async () => { const s = await mau(); return [s[0], DAY(115)]; }, /^chưa đủ mẫu: cần ít nhất 20 tin do lượt nhỏ ghi, mới có 0$/m],
  ["lượt đầy đủ xong 30′ trước, không gặp tin mới nào", async () => [...await mau(), DAY(30)], /^chưa đủ mẫu: lượt đầy đủ chạy trong 1 giờ qua$/m],
  ["lượt đầy đủ bắt đầu 90′ trước, chưa có dòng xong", async () => [...await mau(), dong(90, { loai: "day-du", moc: "bat-dau" })], /^chưa đủ mẫu: lượt đầy đủ gần nhất đã bắt đầu mà chưa có dòng xong$/m],
  ["lượt đầy đủ chạy ngoài main(), chỉ thấy qua tin vớt 30′ trước", async () => { const s = await mau(); snap(["6002"], 35); await coTin("6002", 30); return s; }, /^chưa đủ mẫu: lượt đầy đủ chạy trong 1 giờ qua$/m],
];
for (const [ten, gieo, mauCau] of THIEU) t(`PL38-AC-10 chưa đủ mẫu: ${ten}`, async () => {
  await nen();
  doi(cli(await gieo()), 3, mauCau);
});
t("PL38-AC-10 lượt đầy đủ cách hơn 1 giờ không chặn; --tu bỏ tin thu trước mốc; --tu sai thoát 2; lệnh hỏng thoát 4", async () => {
  await nen();
  const so = await mau();
  doi(cli([...so, dong(75, { loai: "day-du", moc: "bat-dau" }), DAY(70)]), 0, /^đạt$/m);
  doi(cli(so, { args: ["--tu", new Date(Date.now() - 60 * PHUT).toISOString()] }), 3, /mới có 0$/m);
  doi(cli(so, { args: ["--tu", "hôm qua"] }), 2, /dùng: do-s06/);
  const [x] = readdirSync(join(goc, "snapshots/hcmc"));
  writeFileSync(join(goc, "snapshots/hcmc", x, "items-0001.json.gz"), "hỏng");
  doi(cli(so), 4, /lệnh hỏng:.*checksum sai/s);
});
t("PL38-AC-10 dòng lượt thật: lượt nhỏ ghi tên tin, lượt đầy đủ ghi bắt đầu và xong, lượt rỗng không ghi", async () => {
  await nen(); await tin(c, 1);
  const f = tep();
  const chay = (...a) => assert.equal(spawnSync(process.execPath, [join(PIPE, "transform-chotot.mjs"), ...a], { env: { ...process.env, S06_SO_LUOT: f } }).status, 0);
  chay("--phan-moi"); chay("--phan-moi"); chay();
  assert.deepEqual(docSoLuot(f).map(({ loai, moc, list_ids }) => ({ loai, moc, list_ids })), [
    { loai: "nho", moc: undefined, list_ids: ["1"] }, { loai: "day-du", moc: "bat-dau", list_ids: undefined }, { loai: "day-du", moc: "xong", list_ids: undefined }]);
});
t("PL38-AC-10 phiên chỉ đọc", async () => {
  await nen();
  const cau = [];
  await do_({ query: (q, ...a) => { cau.push(String(q)); return c.query(q, ...a); } }, { so: [], goc });
  assert.equal(cau[0], "BEGIN READ ONLY");
});
// [tên, thay, gieo, bản thật: mã + câu, bản sao: mã + câu]. Bản sao phải SAI đúng kiểu đã cấy, không phải hỏng (thoát 4).
const votMot = async () => { const s = await mau(); await vot(1); return [...s, DAY(180)]; };
const DO = [
  ["bản hỏng có dấu vẫn ném (lỗi vòng 3)", [["if (!dau.has(ten)) throw e;", "throw e;"]], hongCu, [0, /^đạt$/m], [4, /lệnh hỏng:.*checksum sai/s]],
  ["nuốt bản hỏng chưa có dấu", [["if (!dau.has(ten)) throw e;", ""]], async () => { const so = await mau(); lamHong(snap(["23"], 400, DU), false); return so; }, [4, /lệnh hỏng:.*checksum sai/s], [0, /^đạt$/m]],
  ["không chặn bản hỏng sau mốc", [["if (hongSauMoc.length)", "if (false)"]], async () => { const so = await mau(); lamHong(snap(["24"], 60, DU), true); return so; }, [1, /bản thu hỏng sau mốc/], [0, /^đạt$/m]],
  ["đếm tin bộ nạp bỏ là kẹt (lỗi vòng 3)", [["ban.nap.has(id) && ", ""]], thieuVung, [0, /^đạt$/m], [1, /^không đạt: 1 tin kẹt quá 15′$/m]],
  ["bỏ tin chưa nạp vào stg", [["THEN t.id = ANY($2::bigint[])", "THEN false AND t.id = ANY($2::bigint[])"]], chuaNap, [1, /^không đạt: 1 tin kẹt quá 15′$/m], [0, /^đạt$/m]],
  ["đếm kẹt theo dấu thu của stg (lỗi vòng 2)", [["ELSE s.price > 0", "ELSE s.captured_at < now() - interval '15 minutes' AND s.price > 0"]], ketBiGhiDe, [1, /^không đạt: 1 tin kẹt quá 15′$/m], [0, /^đạt$/m]],
  ["bỏ mốc 15 phút của tin kẹt", [[".filter(([, x]) => bayGio - x.ms > PHUT_KET * 60_000)", ""]], gieoKet, [1, /^không đạt: 1 tin kẹt quá 15′$/m], [1, /^không đạt: 2 tin kẹt quá 15′$/m]],
  ["bỏ tin vớt khỏi mẫu", [[".filter((x) => x.ms >= duoi.get(x.id))", ".filter((x) => !x.vot && x.ms >= duoi.get(x.id))"]], votMot, [1, /rồi lượt đầy đủ mới vớt$/m], [0, /^đạt$/m]],
  ["không chặn theo tin vớt", [["if (votTre > 0)", "if (false)"]], votMot, [1, /rồi lượt đầy đủ mới vớt$/m], [0, /^đạt$/m]],
  ["lấy trung vị thay p90", [["const p90 = pc(0.9);", "const p90 = pc(0.5);"]], () => mau({ tre: [40, ...LECH, 40, 40] }), [1, /p90 40\.0′ vượt trần/], [0, /p90 3\.0′/]],
  ["lấy lớn nhất thay p90", [["const p90 = pc(0.9);", "const p90 = pc(1);"]], () => mau({ tre: [40, ...LECH, 8, 40] }), [0, /p90 8\.0′/], [1, /p90 40\.0′ vượt trần/]],
  ["lấy trung bình thay p90", [["const p90 = pc(0.9);", "const p90 = phut.length ? phut.reduce((a, b) => a + b, 0) / phut.length : null;"]], () => mau({ tre: [40, ...LECH, 40, 40] }), [1, /p90 40\.0′ vượt trần/], [0, /p90 9\.[23]′/]],
  ["không sắp xếp", [["const phut = d.map((x) => x.phut).sort((a, b) => a - b);", "const phut = d.sort((a, b) => a.id - b.id).map((x) => x.phut);"]], () => mau({ tre: [40, 40, 40, ...LECH] }), [1, /p90 40\.0′ vượt trần/], [0, /p90 5\.0′/]],
  ["bỏ chặn lượt đầy đủ trong 1 giờ", [["gioDayDu !== null && gioDayDu < GIO_CACH", "false"]], async () => [...await mau(), DAY(30)], [3, /trong 1 giờ qua$/m], [0, /^đạt$/m]],
  ["bỏ chặn lượt đầy đủ chưa xong", [['cuoi?.moc === "bat-dau"', "false"]], async () => [...await mau(), dong(90, { loai: "day-du", moc: "bat-dau" })], [3, /chưa có dòng xong$/m], [0, /^đạt$/m]],
  ["không nhận lượt đầy đủ qua tin vớt", [["...day.map((x) => x.ms), ...cacVot.map((x) => x.ms)", "...day.map((x) => x.ms)"]], async () => { const s = await mau(); snap(["6002"], 35); await coTin("6002", 30); return s; }, [3, /trong 1 giờ qua$/m], [0, /^đạt$/m]],
  ["thoát 0 khi chưa đủ mẫu", [["process.exit(k.ma);", "process.exit(0);"]], () => mau({ n: 3 }), [3, /mới có 3$/m], [0, /mới có 3$/m]],
  ["bỏ câu «chưa đủ mẫu»", [["console.log(`chưa đủ mẫu: ${k.lyDo}`);", "{}"]], () => mau({ n: 3 }), [3, /chưa đủ mẫu/], [3, /^(?![\s\S]*chưa đủ mẫu)[\s\S]*lượt nhỏ 3,/]],
];
for (const [ten, thay, gieo, that, sai] of DO) t(`PL38-AC-10 đỏ: bản sao ${ten}`, async () => {
  await nen();
  const so = await gieo();
  doi(cli(so), ...that);
  await voiCli(thay, (sao) => doi(cli(so, { tepLenh: sao }), ...sai));
});
