#!/usr/bin/env node
// eval-classify.mjs — PL9 `eval-classify-wilson`: độ đúng từng ô (cách đọc × trường × phân khúc) theo cận dưới Wilson so
// với ngưỡng F3.
//   npm run eval:classify -- --lat ocp1 [--split test|dev] [--dry]   nhãn người (DB local) → dq_check_results
//   npm run eval:classify -- --tap-mau <tệp.jsonl>                   tập mẫu PL8 (label-mau.mjs --out) → chỉ in
// Nhãn người đọc trong giao dịch chỉ đọc; ghi mỗi ô một dòng `eval-classify` trong một giao dịch (--dry: không ghi). Tập
// mẫu không mở kết nối DB và không ghi gì (Hỏi-1): số mẫu dễ hơn tin thật, không đứng cạnh số người trên /ops/quality.
import { randomBytes } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { CAN_CU_NGOAI_TIN, chamO, docNhanNguoi, docTapMau, ghiKetQua } from "./lib/eval-classify.mjs";
import { COT_XUAT_XU, XUAT_XU, xuatXu, yeuNhat } from "./lib/xuat-xu-nhan.mjs";

function docCo(argv) {
  const co = { split: "test", dry: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry") co.dry = true;
    else if (["--lat", "--split", "--tap-mau"].includes(a) && i + 1 < argv.length) co[a.slice(2)] = argv[++i];
    else throw new Error(`eval-classify: cờ lạ «${a}» — chỉ nhận --lat --split --dry --tap-mau`);
  }
  if (co["tap-mau"]) {
    if (co.lat || co.dry) throw new Error("eval-classify: --tap-mau không đi cùng --lat/--dry (tập mẫu không ghi DB)");
    return co;
  }
  if (!co.lat) throw new Error("eval-classify: thiếu --lat (hoặc --tap-mau <tệp>)");
  if (!["test", "dev"].includes(co.split)) throw new Error("eval-classify: --split phải là test hoặc dev");
  return co;
}

const so = (x) => (x == null ? "—" : x.toFixed(4).replace(".", ","));

function inBang(o) {
  for (const x of o) {
    const ket = x.trang_thai === "skip" ? `bỏ qua (${x.ly_do})` : `${x.trang_thai} — cận dưới ${so(x.can_duoi)} / ngưỡng ${so(x.nguong)}`;
    console.log(`  ${x.phan_khuc}|${x.cach_doc}|${x.truong}  n ${x.n}  đúng ${x.dung ?? "—"}  ${ket}`);
  }
  const dem = (s) => o.filter((x) => x.trang_thai === s).length;
  console.log(`${o.length} ô · ${dem("pass")} đạt · ${dem("fail")} không đạt · ${dem("skip")} bỏ qua`);
}

/**
 * Xuất xứ của từng tin (NB2): yếu nhất trong các dòng nhãn đã vào phép chấm, tức ô còn trong `nhan` của tin (bỏ ô bất đồng) và không
 * lấy căn cứ ngoài tin. @returns {Map<string, string>} id tin → xuất xứ
 */
export function xuatXuTheoTin(tin, dong) {
  return new Map(tin.map((t) => [t.id, yeuNhat(dong
    .filter((d) => d.ref_id === t.id && d.basis !== CAN_CU_NGOAI_TIN && t.nhan[d.field]).map(xuatXu))]));
}

/** `chamO` trên từng nhóm xuất xứ. Mỗi tin ở đúng một nhóm, nên n và số đúng của các nhóm cộng lại bằng `chamO` trên cả tập. */
export function chamTheoXuatXu(tin, theoTin, { cachDoc } = {}) {
  return Object.fromEntries(XUAT_XU.map((x) => [x, chamO({ tin: tin.filter((t) => theoTin.get(t.id) === x), cachDoc })]));
}

/** Dòng nhãn kèm xuất xứ của một lát + split. Câu riêng, để `docNhanNguoi` trả đúng như trước; DB chưa áp 188 thì mọi dòng là unknown. */
export async function docXuatXuNhan(client, { lat, split = "test" }) {
  const { rows } = await client.query(
    `SELECT i.ref_id, l.field, l.basis, ${COT_XUAT_XU}
       FROM eval_labels l JOIN eval_label_items i USING (item_id)
      WHERE i.lat = $1 AND i.split = $2`, [lat, split]);
  return rows;
}

/** Cùng các ô «tat-ca» tách theo xuất xứ nhãn (NB2): chỉ in, không ghi DB. */
function inTheoXuatXu(tin, dong) {
  const theo = xuatXuTheoTin(tin, dong);
  console.log("theo xuất xứ nhãn (n các nhóm cộng lại bằng n chung):");
  for (const [x, o] of Object.entries(chamTheoXuatXu(tin, theo))) {
    console.log(`  ${x}: ${[...theo.values()].filter((v) => v === x).length} tin`);
    for (const r of o) if (r.phan_khuc === "tat-ca" && r.n > 0) console.log(`    ${r.cach_doc}|${r.truong}  n ${r.n}  đúng ${r.dung ?? "—"}`);
  }
}

async function main() {
  const co = docCo(process.argv.slice(2));
  if (co["tap-mau"]) {
    const tap = docTapMau(readFileSync(co["tap-mau"], "utf8"));
    console.log(`eval-classify: tập mẫu ${co["tap-mau"]} · lát ${tap.lat} · seed ${tap.seed} · ${tap.tin.length} tin — chỉ in, không ghi DB`);
    inBang(chamO({ tin: tap.tin }));
    return;
  }
  const { default: pg } = await import("pg");
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest",
  });
  await client.connect();
  try {
    const { tin, bat_dong, mat_chu, khong_chu, trung_co_nhan, danh_muc_cdt } = await docNhanNguoi(client, { lat: co.lat, split: co.split });
    const o = chamO({ tin });
    const run = `ecw-${new Date().toISOString().replace(/[-:.]/g, "").slice(0, 15)}-${randomBytes(3).toString("hex")}`;
    console.log(`eval-classify: nhãn người · lát ${co.lat} · split ${co.split} · ${tin.length} tin · bất đồng ${bat_dong} · mất chữ ${mat_chu} · không tin chữ ${khong_chu} · dòng trùng có nhãn ${trung_co_nhan} · danh_muc_cdt ${danh_muc_cdt} · run ${run}`);
    inBang(o);
    inTheoXuatXu(tin, await docXuatXuNhan(client, { lat: co.lat, split: co.split }));
    if (co.dry) console.log("--dry: không ghi dq_check_results");
    else console.log(`đã ghi ${await ghiKetQua(client, o, { lat: co.lat, run, tap: "nguoi", split: co.split, bat_dong, mat_chu })} dòng dq_check_results`);
  } finally {
    await client.end();
  }
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  });
}
