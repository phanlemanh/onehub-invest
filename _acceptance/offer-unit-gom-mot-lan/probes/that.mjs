// that.mjs — phép đo trên bản chép DB máy thu (oneinvest_suite_*), gọi qua that.sh <view|so-600|noi-doc|toc-do>.
//   view    E2 (AC-1 b): offer_unit 138 và 160 bằng nhau hai chiều trên dữ liệu thật.
//   so-600  E3 (AC-2): câu 600 ra cùng số với hai bản view.
//   noi-doc E5 (AC-4): view offer_registry_link (148) và cột, kiểu, quyền của offer_unit giữ nguyên.
//   toc-do  E4 (AC-3): 600 nhanh lên, gom chạy một lần (đo trong chính câu 600).
// Mọi lần đổi view và chạy 600 nằm trong BEGIN … ROLLBACK: bản chép giữ nguyên bản view đang có sau lượt.
// Mã thoát: 0 đạt · 1 đỏ · 2 không đủ điều kiện đo.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import { napNhanhBai } from "../../../pipeline/lib/nhanh-bai-s03.mjs";
import { canKhiCoView, dinhViKhiCoView, toaKhiCoView } from "../../../pipeline/lib/than-600.mjs";
import { GOC, SQL_600, ThieuDieuKien, VIEW, boGiaoDich, boSoMoc, doiView, duongLech, kiemDieuKien } from "./that-chung.mjs";
import { CTE_600, cauChinh600, ketLuan, loopsGomTrongCte, msCte } from "./toc-do.mjs";

const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const VIEC = process.argv[2];
const URL_DB = (process.env.DATABASE_URL ?? "").replace(/\?.*$/, "");
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(URL_DB)) {
  console.error("that: chỉ chạy trên bản chép oneinvest_suite_*, gọi qua that.sh");
  process.exit(2);
}
if (!["view", "so-600", "noi-doc", "toc-do"].includes(VIEC)) {
  console.error("that: cần view | so-600 | noi-doc | toc-do");
  process.exit(2);
}
const TRAN_CAU_GIAY = 300;
const THU_MUC = path.join(GOC, ".acceptance-runs/offer-unit-gom-mot-lan");
const so = (x) => new Intl.NumberFormat("vi-VN").format(x);

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
const loi = [];
const kiem = (dk, thongDiep) => { console.log(`${dk ? "ĐẠT" : "ĐỎ "} ${thongDiep}`); if (!dk) loi.push(thongDiep); };
const dem = async (sql, p = []) => Number((await c.query(sql, p)).rows[0].n);
const lech = async (a, b) => dem(`SELECT count(*) AS n FROM (SELECT * FROM ${a} EXCEPT ALL SELECT * FROM ${b}) x`);
/** Chạy fn trong một giao dịch rồi ROLLBACK. */
async function trongGiaoDich(fn) {
  await c.query("BEGIN");
  try { return await fn(); } finally { await c.query("ROLLBACK"); }
}
/**
 * Hạ một tin mức căn xuống mức trục — đối chứng của so-600 và noi-doc. Thay định nghĩa (CREATE OR REPLACE giữ OID) chứ không
 * đổi tên rồi bọc: view 148 bám view theo OID, bọc bằng view mới thì 148 vẫn đọc bản cũ và đối chứng không bao giờ lệch.
 */
async function haMotTin(offerId) {
  const x = c.escapeLiteral(offerId);
  const buoc = [
    ["WHEN can IS NOT NULL THEN 'can' ELSE 'truc' END AS muc", `WHEN can IS NOT NULL AND offer_id <> ${x} THEN 'can' ELSE 'truc' END AS muc`],
    ["CASE WHEN can IS NOT NULL THEN tang[1] END AS floor", `CASE WHEN can IS NOT NULL AND offer_id <> ${x} THEN tang[1] END AS floor`],
    ["can AS unit_key", `CASE WHEN offer_id <> ${x} THEN can END AS unit_key`],
  ];
  const sql = buoc.reduce((s, [tu, thanh]) => {
    if (!s.includes(tu)) throw new Error(`haMotTin: không thấy «${tu}» trong 160`);
    return s.replace(tu, thanh);
  }, VIEW[160]);
  await c.query(sql);
}
/** Một tin S03 đang rao, mức căn ở offer_unit hiện có, có dòng ở offer_registry_link. */
const tinMucCan = async () => (await c.query(`
  SELECT u.offer_id FROM offer_unit u JOIN sale_offers o USING (offer_id)
   WHERE o.source = 'S03' AND u.status = 'gan' AND u.muc = 'can'
     AND EXISTS (SELECT 1 FROM offer_registry_link l WHERE l.offer_id = u.offer_id)
   ORDER BY 1 LIMIT 1`)).rows[0]?.offer_id;

async function viecView() {
  await trongGiaoDich(async () => {
    await doiView(c, "138");
    await c.query("CREATE TEMP TABLE ou138 ON COMMIT DROP AS SELECT * FROM offer_unit");
    await doiView(c, "160");
    await c.query("CREATE TEMP TABLE ou160 ON COMMIT DROP AS SELECT * FROM offer_unit");
    const n = await dem("SELECT count(*) AS n FROM ou138");
    kiem(n > 1000, `offer_unit bản 138 trên 1.000 dòng (${so(n)})`);
    kiem((await lech("ou138", "ou160")) === 0, "138 EXCEPT ALL 160 = 0 dòng");
    kiem((await lech("ou160", "ou138")) === 0, "160 EXCEPT ALL 138 = 0 dòng");
    await c.query("DELETE FROM ou138 WHERE ctid = (SELECT ctid FROM ou138 LIMIT 1)");
    kiem((await lech("ou160", "ou138")) === 1, "đối chứng: bỏ một dòng khỏi 138 → 160 EXCEPT ALL 138 = 1 dòng");
  });
}

async function viecSo600() {
  const ghim = (await c.query("SELECT now()::text AS t")).rows[0].t;
  await c.query("SELECT set_config('oneinvest.flow_now', $1, false)", [ghim]);
  console.log(`  flow_now ghim: ${ghim}`);
  const than = await canKhiCoView(c, await toaKhiCoView(c, await dinhViKhiCoView(c, boGiaoDich(SQL_600))));
  const chay = (ban, boc) => trongGiaoDich(async () => {
    await doiView(c, ban);
    if (boc) await boc();
    await c.query(than);
    const facts = Object.fromEntries((await c.query("SELECT time_window, facts FROM data_flow_snapshot")).rows.map((r) => [r.time_window, r.facts]));
    const [d] = (await c.query(`SELECT detail FROM dq_check_results WHERE check_name = 's03-moc-ngay' ORDER BY id DESC LIMIT 1`)).rows;
    return { facts, detail: d ? JSON.parse(d.detail) : null };
  });
  const a = await chay("138");
  const b = await chay("160");
  for (const w of ["7d", "30d", "all"]) {
    const ds = duongLech(a.facts[w], b.facts[w]);
    kiem(a.facts[w] && ds.length === 0, `facts ${w}: 138 và 160 bằng nhau${ds.length ? ` — lệch ở ${ds.slice(0, 5).join(", ")}` : ""}`);
  }
  const dsDetail = duongLech(a.detail, b.detail);
  kiem(a.detail && dsDetail.length === 0, `detail s03-moc-ngay: 138 và 160 bằng nhau${dsDetail.length ? ` — lệch ở ${dsDetail.join(", ")}` : ""}`);
  console.log(`  detail: ${JSON.stringify(b.detail)}`);
  kiem(b.detail?.unit_linked > 0, `unit_linked S03 trên 0 (${b.detail?.unit_linked})`);
  kiem(b.detail?.stack_linked > 0, `stack_linked S03 trên 0 (${b.detail?.stack_linked})`);
  const ngayS03 = (b.facts.all?.days ?? []).filter((x) => x.source === "S03" && x.unitLinked > 0).length;
  kiem(ngayS03 > 0, `days[].unitLinked của S03 trên 0 ở ít nhất một ngày (${ngayS03} ngày)`);

  // Đối chứng: hạ đúng một tin mức căn xuống mức trục.
  const x = await trongGiaoDich(async () => { await doiView(c, "160"); return tinMucCan(); });
  if (!x) throw new ThieuDieuKien("không có tin S03 mức căn để làm đối chứng");
  const h = await chay("160", () => haMotTin(x));
  kiem(h.detail?.unit_linked === b.detail.unit_linked - 1, `đối chứng: hạ tin ${x} → unit_linked ${b.detail.unit_linked} thành ${h.detail?.unit_linked} (giảm đúng 1)`);
  kiem(h.detail?.stack_linked === b.detail.stack_linked, "đối chứng: stack_linked giữ nguyên");
  const KHOA_GAN_CAN = /unitLinked|unit_linked|uniqueIdPending|deepest/;
  const dsHa = ["7d", "30d", "all"].flatMap((w) => duongLech(b.facts[w], h.facts[w]).map((p) => `${w}:${p}`));
  const ngoai = dsHa.filter((p) => !KHOA_GAN_CAN.test(p));
  kiem(dsHa.length > 0 && ngoai.length === 0,
    `đối chứng: facts lệch ${dsHa.length} chỗ, đều ở khoá gắn căn${ngoai.length ? ` — lệch ngoài: ${ngoai.slice(0, 5).join(", ")}` : ""}`);
}

async function viecNoiDoc() {
  const cot = `SELECT column_name, data_type, ordinal_position FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'offer_unit' ORDER BY ordinal_position`;
  const quyen = `SELECT grantee, privilege_type FROM information_schema.role_table_grants
                  WHERE table_schema = 'public' AND table_name = 'offer_unit' ORDER BY 1, 2`;
  const chup = async () => JSON.stringify([(await c.query(cot)).rows, (await c.query(quyen)).rows]);
  await trongGiaoDich(async () => {
    await doiView(c, "138");
    await c.query("CREATE TEMP TABLE orl138 ON COMMIT DROP AS SELECT * FROM offer_registry_link");
    const vo138 = await chup();
    const x = await tinMucCan();
    await doiView(c, "160");
    await c.query("CREATE TEMP TABLE orl160 ON COMMIT DROP AS SELECT * FROM offer_registry_link");
    const n = await dem("SELECT count(*) AS n FROM orl138");
    kiem(n > 0, `offer_registry_link khác rỗng (${so(n)} dòng)`);
    kiem((await lech("orl138", "orl160")) === 0, "offer_registry_link: 138 EXCEPT ALL 160 = 0 dòng");
    kiem((await lech("orl160", "orl138")) === 0, "offer_registry_link: 160 EXCEPT ALL 138 = 0 dòng");
    kiem(vo138 === (await chup()), "offer_unit: tên, kiểu, thứ tự cột và quyền giữ nguyên");

    if (!x) throw new ThieuDieuKien("không có tin S03 mức căn để làm đối chứng");
    await c.query("SAVEPOINT ha");
    await haMotTin(x);
    await c.query("CREATE TEMP TABLE orl_ha ON COMMIT DROP AS SELECT * FROM offer_registry_link");
    const l = (await lech("orl160", "orl_ha")) + (await lech("orl_ha", "orl160"));
    kiem(l > 0, `đối chứng: hạ tin ${x} → offer_registry_link lệch (${l} dòng)`);
    await c.query("ROLLBACK TO SAVEPOINT ha");

    await c.query("SAVEPOINT cot");
    const them = VIEW[160].replace(/can AS unit_key\n  FROM xet;/, "can AS unit_key, 1 AS cot_them\n  FROM xet;");
    if (them === VIEW[160]) throw new Error("noi-doc: không dựng được bản thêm cột");
    await c.query(them);
    kiem(vo138 !== (await chup()), "đối chứng: thêm một cột → phép so cột đỏ");
    await c.query("ROLLBACK TO SAVEPOINT cot");
  });
}

async function viecTocDo() {
  const VONG = 5;
  const TOI_DA = 10;
  const TAI_TRAN = 8;
  const thanDu = await canKhiCoView(c, await toaKhiCoView(c, await dinhViKhiCoView(c, boGiaoDich(SQL_600))));
  const thanNen = await canKhiCoView(c, await toaKhiCoView(c, await dinhViKhiCoView(c, boGiaoDich(boSoMoc(SQL_600)))));
  const doMot = (ban, sql) => trongGiaoDich(async () => {
    await doiView(c, ban);
    const t0 = performance.now();
    await c.query(sql);
    return performance.now() - t0;
  });
  console.log("  làm nóng (không tính)");
  for (const ban of ["138", "160"]) { await doMot(ban, thanDu); await doMot(ban, thanNen); }

  const so_ = { du138: [], du160: [], nen138: [], nen160: [] };
  const nhat = [];
  for (let lan = 0; so_.du160.length < VONG && lan < TOI_DA; lan++) {
    const tai = os.loadavg()[0];
    if (tai > TAI_TRAN) { nhat.push({ lan, tai, bo: true }); console.log(`  lượt ${lan}: tải ${tai.toFixed(2)} > ${TAI_TRAN} — bỏ`); continue; }
    const thuTu = so_.du160.length % 2 ? ["160", "138"] : ["138", "160"];
    const v = { lan, tai, thuTu: thuTu.join("→") };
    for (const ban of thuTu) {
      v[`du${ban}`] = await doMot(ban, thanDu);
      v[`nen${ban}`] = await doMot(ban, thanNen);
    }
    for (const k of Object.keys(so_)) so_[k].push(v[k]);
    nhat.push(v);
    console.log(`  vòng ${so_.du160.length}: tải ${tai.toFixed(2)} · ${v.thuTu} · đủ 138 ${Math.round(v.du138)} ms · đủ 160 ${Math.round(v.du160)} ms · nền 138 ${Math.round(v.nen138)} ms · nền 160 ${Math.round(v.nen160)} ms`);
  }
  if (so_.du160.length < VONG) throw new ThieuDieuKien(`chỉ có ${so_.du160.length}/${VONG} vòng hợp lệ sau ${TOI_DA} lượt (tải máy trên ${TAI_TRAN})`);

  // Đo bước gom BÊN TRONG câu 600 (EXPLAIN ANALYZE câu chính WITH … INSERT), không đọc view đứng riêng: đọc riêng ra loops=1
  // với cả bản 138 (lượt chấm M5 04/12), không tái hiện vòng lặp mà hàng sửa.
  const cau600 = cauChinh600(thanDu);
  const loops = { 138: [], 160: [] };
  const msCteBan = { 138: [], 160: [] };
  for (const ban of ["138", "160"]) {
    const plan = await trongGiaoDich(async () => {
      await doiView(c, ban);
      for (const truoc of thanDu.slice(0, thanDu.search(/^WITH$/m)).split(/;\s*\n/).map((x) => x.trim()).filter(Boolean)) {
        await c.query(truoc);
      }
      return (await c.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${cau600}`)).rows[0]["QUERY PLAN"];
    });
    for (const ten of CTE_600) {
      const l = loopsGomTrongCte(plan, ten);
      const t = msCte(plan, ten);
      loops[ban].push(l);
      msCteBan[ban].push(t);
      console.log(`  EXPLAIN 600, CTE ${ten}, bản ${ban}: Aggregate dưới gom loops=${l} · CTE chạy ${Math.round(t)} ms`);
    }
  }
  const kq = ketLuan({ du138: so_.du138, du160: so_.du160, nen160: so_.nen160, loops160: loops[160], ms138: msCteBan[138], ms160: msCteBan[160] });
  for (const [ten, ok, chi] of kq.dieuKien) kiem(ok, `${ten}: ${chi}`);
  mkdirSync(THU_MUC, { recursive: true });
  writeFileSync(path.join(THU_MUC, "toc-do.json"), `${JSON.stringify({ at: new Date().toISOString(), vong: nhat, loops, msCte: msCteBan, dieuKien: kq.dieuKien }, null, 2)}\n`);
  console.log(`  số thô: ${path.join(".acceptance-runs/offer-unit-gom-mot-lan", "toc-do.json")}`);
}

let ma = 0;
try {
  await c.connect();
  await c.query(`SET statement_timeout = '${TRAN_CAU_GIAY}s'`);
  const [{ db, ghi }] = (await c.query(
    "SELECT current_database() AS db, shobj_description(oid, 'pg_database') AS ghi FROM pg_database WHERE datname = current_database()")).rows;
  console.log(`that ${VIEC}: DB ${db}${ghi ? ` · nguồn chép: ${ghi}` : ""} · máy ${os.hostname()}`);
  await c.query("ANALYZE");
  const nhanh = await napNhanhBai(c);
  console.log(`  nhánh bài S03 đã nạp: ${JSON.stringify(nhanh)}`);
  await kiemDieuKien(c);
  await { view: viecView, "so-600": viecSo600, "noi-doc": viecNoiDoc, "toc-do": viecTocDo }[VIEC]();
  console.log(`that ${VIEC}: ${loi.length ? `ĐỎ — ${loi.length} điều kiện` : "đạt"}`);
  ma = loi.length ? 1 : 0;
} catch (e) {
  if (e instanceof ThieuDieuKien) { console.error(`that ${VIEC}: ${e.message}`); ma = 2; }
  else { console.error(`that ${VIEC}: lỗi ${e.message}`); ma = 1; }
} finally {
  await c.end().catch(() => {});
}
process.exit(ma);
