// do-that.mjs — phần soát số của E14 (AC-11), gọi từ do-that.sh sau lượt do-hang-ngay --write trên bản chép DB máy thu.
// Chỉ đọc; chỉ in số đếm và cờ, không in mã tin, SĐT, tên. Thoát 1 khi thiếu một nhóm dòng ('THIEU <check_name>') hay cặp ví dụ
// vắng ('CAP VI DU VANG'); thoát 2 khi DB không phải DB thử.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const { capNghiTach } = await import(path.join(GOC, "pipeline/do-mot-can-nha.mjs"));

const NGAY = process.argv[2];
const VI_DU = ["offer_3cbed8a9ffbec502", "offer_33cd107365c787fc"];
const NHOM = ["do2-gan-dung", "do2-tach-nham", "do2-gop-nham", "do2-tre-ngung-rao"];

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
let loi = 0;
try {
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (!/^oneinvest_[a-z0-9_]+$/.test(db) || db === "oneinvest") { console.log("do-that: không phải DB thử — dừng"); process.exit(2); }
  const { rows: dong } = await c.query(
    `SELECT check_name, entity, status, detail::jsonb AS d FROM dq_check_results WHERE check_name LIKE 'do2-%' AND detail::jsonb ->> 'ngay' = $1`, [NGAY]);
  for (const n of NHOM) {
    const k = dong.filter((r) => r.check_name === n);
    console.log(`${n}: ${k.length} dòng (${k.map((r) => `${r.entity}=${r.status}`).join(" ")})`);
    if (!k.length) { console.log(`THIEU ${n}`); loi = 1; }
  }
  const tach = dong.find((r) => r.check_name === "do2-tach-nham")?.d;
  console.log(`cap_nghi_tach: ${tach?.cap_nghi_tach ?? "—"} (cùng người ${tach?.cung_nguoi ?? "—"}, khác ${tach?.khac_nguoi ?? "—"}, chưa rõ ${tach?.chua_ro_nguoi ?? "—"})`);
  if (!(tach?.cap_nghi_tach > 0)) { console.log("cap_nghi_tach bằng 0"); loi = 1; }
  const cap = await capNghiTach(c);
  const co = cap.some((x) => VI_DU.includes(x.a) && VI_DU.includes(x.b));
  console.log(`cap-vi-du: ${co ? "co" : "vang"}`);
  if (!co) { console.log("CAP VI DU VANG"); loi = 1; }
  const gop = dong.find((r) => r.check_name === "do2-gop-nham")?.d;
  console.log(`gop: căn nhiều tin ${gop?.can_nhieu_tin ?? "—"}, cặp cùng căn ${gop?.cap_cung_can ?? "—"}, gt4 ${gop?.gt4 ? "co" : (gop?.ly_do_gt4 ?? "—")}`);
  const { rows: [t] } = await c.query(
    "SELECT count(*)::int AS n, count(*) FILTER (WHERE draft ->> 'muc' = 'can')::int AS can, count(*) FILTER (WHERE draft ->> 'muc' = 'truc')::int AS truc FROM eval_label_items WHERE lat = 'do2-tin-can' AND stratum = $1", [NGAY]);
  console.log(`the do2-tin-can ngày ${NGAY}: ${t.n} (căn ${t.can}, trục ${t.truc}, toà ${t.n - t.can - t.truc})`);
  if (!(t.n > 0)) { console.log("không thẻ soát nào"); loi = 1; }
  const { rows: [cp] } = await c.query("SELECT count(*)::int AS n FROM review_queue WHERE item_id LIKE 'gom:do2-%' AND evidence ->> 'ngay' = $1", [NGAY]);
  console.log(`thẻ cặp gom:do2- ngày ${NGAY}: ${cp.n}`);
  const s06 = dong.find((r) => r.check_name === "do2-tre-ngung-rao" && r.entity === "S06")?.d;
  console.log(`tre S06: rời chào ${s06?.roi_chao?.n ?? "—"} (p50 ${s06?.roi_chao?.p50 ?? "—"}), tồn đọng ${s06?.ton_dong?.n ?? "—"} (p50 ${s06?.ton_dong?.p50 ?? "—"})`);
  if (!(s06?.ton_dong?.n > 0)) { console.log("S06 tồn đọng bằng 0"); loi = 1; }
  const { rows: [h] } = await c.query("SELECT to_regproc('ghi_khong_thay_lai') IS NOT NULL AS co");
  const v6 = dong.filter((r) => r.check_name === "do2-tre-ngung-rao").map((r) => r.d.luat_v6);
  const khop = v6.every((x) => x === (h.co ? "co" : "chua-ap"));
  console.log(`luat_v6: ${[...new Set(v6)].join(",")} — hàm ghi_khong_thay_lai ${h.co ? "có" : "không có"} trên bản chép → ${khop ? "khớp" : "LỆCH"}`);
  if (!khop) loi = 1;
  const lech = dong.filter((r) => r.status === "fail").map((r) => `${r.check_name}/${r.entity}:${r.d.ten_soat}`);
  console.log(`tự soát lát: ${lech.length ? lech.join(" ") : "không lệch"}`);
  if (lech.length) loi = 1;
} finally {
  await c.end();
}
console.log(loi ? "do-that: ĐỎ" : "do-that: xanh");
process.exit(loi);
