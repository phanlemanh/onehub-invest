#!/usr/bin/env node
// do-that.mjs <khop|nhanh|lam-tuoi> — HT108 E1, E3, E4 trên bản chép DB máy thu của riêng lượt (db/db-thu.sh --chay).
// Thoát 0 đạt · 1 không đạt · 2 thước không đo được (câu cũ quá trần, không cấy được chiều đỏ).
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import { GOC, VIEW, boDieuKien, dbLuot, sql190, sqlLui, thanCu, thanMoi } from "../../../pipeline/tests/dem-tin-theo-toa.than.mjs";

const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const PHAN = process.argv[2], NGUONG = 10, GIAM = 0.8, TRAN_CU = 1200;
const url = dbLuot();
const tai = () => os.loadavg()[0].toFixed(1);
const in1 = (chu) => console.log(`${PHAN}: ${chu} (tải ${tai()})`);
const dung = (ma, chu) => { in1(chu); throw Object.assign(new Error(chu), { ma }); };

const c = new pg.Client({ connectionString: url });
await c.connect();
const mot = async (sql, p) => Object.values((await c.query(sql, p)).rows[0])[0];
const tran = (giay) => c.query(`SET statement_timeout = '${giay}s'`);
/** Chạy câu dưới trần; trả {rows, giay}, rows null khi bị cắt. */
async function chay(sql, giayTran, p) {
  await tran(giayTran);
  const t = performance.now();
  let rows = null;
  try { rows = (await c.query(sql, p)).rows; } catch (e) { if (e.code !== "57014") throw e; }
  const giay = (performance.now() - t) / 1000;
  await tran(0);
  return { rows, giay };
}
const co190 = async () => /MATERIALIZED/.test(await mot(`SELECT pg_get_viewdef('${VIEW}'::regclass)`));
/** Thân cũ: của chính bản chép khi nó chưa có 190, không thì tệp lùi. */
async function layThanCu() {
  const lui = await co190();
  in1(`thân cũ lấy từ ${lui ? "tệp lùi, bản chép đã có 190" : "chính bản chép"}`);
  return lui ? thanCu() : (await mot(`SELECT pg_get_viewdef('${VIEW}'::regclass)`)).trim().replace(/;$/, "");
}
const soLech = (a, b) => mot(`SELECT count(*)::int FROM ((TABLE ${a} EXCEPT ALL TABLE ${b}) UNION ALL (TABLE ${b} EXCEPT ALL TABLE ${a})) x`);

async function khop() {
  const cu = await layThanCu(), moi = thanMoi();
  // Câu cũ chạy với cách nối khác cho đỡ chờ; kết quả của câu không phụ thuộc cách nối, số giây ở đây không chấm.
  await c.query("SET enable_nestloop = off");
  const r = await chay(`CREATE TEMP TABLE kq_cu AS ${cu}`, TRAN_CU);
  await c.query("RESET enable_nestloop");
  if (!r.rows) dung(2, `câu cũ quá ${TRAN_CU} giây, chưa so được`);
  const m = await chay(`CREATE TEMP TABLE kq_moi AS ${moi}`, 120);
  if (!m.rows) dung(1, "HT108-AC-1 câu mới quá 120 giây");
  const [a, b] = [await mot("SELECT count(*)::int FROM kq_cu"), await mot("SELECT count(*)::int FROM kq_moi")];
  const thua = await mot("SELECT count(*)::int FROM (TABLE kq_moi EXCEPT ALL TABLE kq_cu) x"), thieu = await mot("SELECT count(*)::int FROM (TABLE kq_cu EXCEPT ALL TABLE kq_moi) x");
  in1(`câu cũ ${a} toà (${r.giay.toFixed(1)} giây), câu mới ${b} toà (${m.giay.toFixed(1)} giây); thừa ${thua}, thiếu ${thieu}`);
  // Chiều đỏ: một tin đang rao đã gắn toà bị đổi thành đã gỡ trong lược đồ phụ; bản đếm cả tin nghỉ phải lệch đúng toà ấy.
  const { rows: [tin] } = await c.query(`SELECT ob.offer_id::text AS id, ob.building_key FROM offer_building ob JOIN sale_offers o ON o.offer_id = ob.offer_id
    WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active' AND ob.building_key IN (SELECT building_key FROM kq_moi) ORDER BY ob.offer_id LIMIT 1`);
  if (!tin) dung(2, "không có tin nào để cấy chiều đỏ");
  await c.query(`CREATE SCHEMA gia_ht108; CREATE VIEW gia_ht108.sale_offers AS
    SELECT offer_id, CASE WHEN offer_id::text = ${c.escapeLiteral(tin.id)} THEN 'withdrawn' ELSE offer_status END AS offer_status FROM public.sale_offers`);
  await c.query("SET search_path = gia_ht108, public");
  await c.query(`CREATE TEMP TABLE kq_dung AS ${moi}`);
  await c.query(`CREATE TEMP TABLE kq_pha AS ${boDieuKien(moi, "dang-rao")}`);
  await c.query("RESET search_path");
  const toaLech = await mot(`SELECT count(DISTINCT building_key)::int FROM ((TABLE kq_dung EXCEPT ALL TABLE kq_pha) UNION ALL (TABLE kq_pha EXCEPT ALL TABLE kq_dung)) x`);
  in1(`chiều đỏ: đếm cả tin nghỉ → HT108-AC-1 lệch ${toaLech} toà`);
  const trung = await mot("SELECT EXISTS (SELECT 1 FROM ((TABLE kq_pha EXCEPT ALL TABLE kq_dung)) x WHERE building_key = $1)", [tin.building_key]);
  if (toaLech < 1 || !trung || (await soLech("kq_dung", "kq_moi")) === 0) dung(2, "thước không đỏ ở toà vừa cấy");
  // Lệnh kiểm của ap.md mục 4: sau khi áp 190 phải ra 0; view đọc bản tin đã cấy thì phải ra 1.
  const sauAp = async () => (await c.query(readFileSync(path.join(GOC, "_acceptance/dem-tin-theo-toa-nhanh-lai/rang/kiem-sau-ap.sql"), "utf8"))).flatMap((x) => x.rows)[0];
  await c.query(sql190());
  const t = performance.now(), k = await sauAp();
  in1(`lệnh kiểm sau áp: ${JSON.stringify(k)} (${((performance.now() - t) / 1000).toFixed(1)} giây)`);
  await c.query("SET search_path = gia_ht108, public");
  await c.query(`CREATE OR REPLACE VIEW public.${VIEW} AS ${moi}`);
  await c.query("RESET search_path");
  const kd = await sauAp();
  in1(`chiều đỏ lệnh kiểm sau áp: lệch ${kd.lech} toà`);
  if (kd.lech !== 1) dung(2, "lệnh kiểm sau áp không đỏ khi câu đếm sai một toà");
  if (k.lech !== 0 || k.toa_moi !== b) dung(1, `HT108-AC-1 lệnh kiểm sau áp lệch ${k.lech} toà`);
  if (thua || thieu || !a) dung(1, `HT108-AC-1 thừa ${thua}, thiếu ${thieu}, ${a} toà`);
}

async function nhanh() {
  const cu = await layThanCu();
  await c.query(sql190());
  const do1 = [];
  for (let i = 1; i <= 3; i++) {
    const r = await chay(`SELECT * FROM ${VIEW}`, 60);
    in1(`đọc trọn lần ${i}: ${r.rows ? `${r.giay.toFixed(1)} giây, ${r.rows.length} toà` : "quá 60 giây"}`);
    do1.push(r);
  }
  const ba = (do1[0].rows ?? []).slice(0, 3).map((x) => x.building_key);
  if (ba.length < 3) dung(1, "HT108-AC-3 không đủ ba toà để đọc lọc");
  const l = await chay(`SELECT * FROM ${VIEW} WHERE building_key = ANY($1)`, 60, [ba]);
  in1(`đọc lọc ba toà: ${l.rows ? `${l.giay.toFixed(1)} giây, ${l.rows.length} toà` : "quá 60 giây"}`);
  const d = await chay(`SELECT * FROM (${cu}) x`, NGUONG);
  in1(d.rows ? `chiều đỏ: câu cũ xong trong ${d.giay.toFixed(1)} giây` : `chiều đỏ: câu cũ bị cắt ở ${NGUONG} giây`);
  const cham = [...do1, l].filter((r) => !r.rows || r.giay > NGUONG).length;
  if (cham) dung(1, `HT108-AC-3 ${cham} lần đọc quá ${NGUONG} giây`);
  if (l.rows.length !== 3) dung(1, `HT108-AC-3 đọc lọc ra ${l.rows.length} toà, cần 3`);
  if (d.rows) dung(1, "HT108-AC-3 thước không phân biệt");
}

/** Lỗi khi lượt sau không ngắn hơn lượt trước đủ mức; chuỗi rỗng là đạt. */
const xetGiam = (truoc, sau) => (truoc > 0 && sau <= truoc * (1 - GIAM) ? "" : `HT108-AC-4 chỉ giảm ${truoc > 0 ? Math.round((1 - sau / truoc) * 100) : 0}%`);
async function lamTuoi() {
  if (await co190()) await c.query(sqlLui());
  await c.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [randomBytes(24).toString("hex")]);
  const luot = async (ten) => {
    const { rows } = await chay("SELECT lam_tuoi_ban_chieu() AS k", 2400);
    if (!rows) dung(2, `lượt ${ten} quá 40 phút`);
    in1(`lượt ${ten}: ${rows[0].k.giay} giây · ${JSON.stringify(rows[0].k.so_dong)}`);
    return Number(rows[0].k.giay);
  };
  const truoc = await luot("trước 190");
  await c.query(sql190());
  const sau = await luot("sau 190");
  const loi = xetGiam(truoc, sau), pha = xetGiam(truoc, truoc);
  in1(`giảm ${Math.round((1 - sau / truoc) * 100)}%, cần ít nhất ${GIAM * 100}%; chiều đỏ: ${pha}`);
  if (pha !== "HT108-AC-4 chỉ giảm 0%") dung(2, "thước không đỏ khi không giảm");
  const r = spawnSync(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=spec", "pipeline/tests/ban-chieu-tinh-san.itest.mjs"], { cwd: GOC, encoding: "utf8", maxBuffer: 1 << 28 });
  const ra = `${r.stdout}${r.stderr}`, so = (t) => Number(ra.match(new RegExp(`^ℹ ${t} (\\d+)`, "m"))?.[1] ?? -1);
  console.log(ra.split("\n").filter((x) => /^(✔|✖|ℹ (tests|pass|fail|skipped))/.test(x)).join("\n"));
  if (loi) dung(1, loi);
  if (r.status !== 0 || so("fail") !== 0 || so("skipped") !== 0 || so("pass") < 1) dung(1, `HT108-AC-4 bộ kiểm lượt làm tươi: mã ${r.status}, hỏng ${so("fail")}, bỏ qua ${so("skipped")}`);
}

let ma = 0;
try {
  const viec = { khop, nhanh, "lam-tuoi": lamTuoi }[PHAN];
  if (!viec) dung(2, "phần phải là khop, nhanh hoặc lam-tuoi");
  await viec();
  in1("ĐẠT");
} catch (e) {
  ma = e.ma ?? 1;
  if (!e.ma) console.error(`${PHAN}: LỖI ${e.code ?? ""} ${e.message}`);
} finally { await c.end(); }
process.exitCode = ma;
