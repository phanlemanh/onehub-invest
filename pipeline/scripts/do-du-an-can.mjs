// do-du-an-can.mjs — hồ sơ s06-du-an-len-tin-can (DS2) AC-5 / E5: thước trên bản chép DB máy thu (M5, db/db-thu.sh). Chạy
// resolve-properties THẬT bằng tiến trình con: một lượt công tắc tắt (mốc), bật công tắc, hai lượt, rồi hoàn tác. Chỉ in số đếm và
// mã nút, không in tên nguồn hay chữ tin. Vi phạm → dòng «LỆCH …», thoát 1; DB không phải DB thử → thoát 2.
//   bash db/db-thu.sh oneinvest_ds2_do && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_ds2_do \
//     node pipeline/scripts/do-du-an-can.mjs
//   --hai-phia   (E7, sau gộp và sau lời Mạnh) đếm căn có project_node ở máy thu (DATABASE_URL) và trên cloud, chỉ đọc
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const PIPE = join(import.meta.dirname, "..");
const RESOLVE = join(PIPE, "resolve-properties.mjs");
const PROBE = join(PIPE, "../_acceptance/s06-du-an-len-tin-can/probes/dem-du-an-can.sql");
const DB_URL = process.env.DATABASE_URL ?? "";
const NGUONG_TIN = 30;
// Năm cột khác viết liền thành một đoạn SQL: đây là tên cột của properties, không phải bộ mã từ vựng (vocab-lint VL-AC-5
// nhận nhầm mảng chuỗi tên cột là trục assertion_field/enrich_field).
const COT_KHAC = "street, bedrooms, bathrooms, area_id, property_type";

const dem = async (c) => Number((await c.query(`SELECT count(*) n FROM properties WHERE project_node IS NOT NULL`)).rows[0].n);
/** Băm năm cột khác của properties theo id — đổi bất kỳ ô nào là đổi băm. */
const bamNamCot = async (c) => (await c.query(
  `SELECT md5(string_agg(concat_ws('|', id, ${COT_KHAC}), E'\\n' ORDER BY id)) AS h FROM properties`)).rows[0].h;
/** Băm project_node và các mục project_node của enrichment_log theo id — thước đầu ra DB cho «lượt hai đổi 0 ô» (AC-5), không
 *  tin con số resolve tự in. Chỉ mục field project_node: bước khác của resolve được nối mục riêng của nó vào log mỗi lượt. */
const bamHaiCot = async (c) => (await c.query(
  `SELECT md5(string_agg(concat_ws('|', id, project_node,
    jsonb_path_query_array(coalesce(enrichment_log, '[]'::jsonb), '$[*] ? (@.field == "project_node")')::text), E'\\n' ORDER BY id)) AS h FROM properties`)).rows[0].h;

function chay(args = []) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [RESOLVE, ...args], { env: { ...process.env, DATABASE_URL: DB_URL }, encoding: "utf8", maxBuffer: 64 << 20 });
  return { ma: r.status, out: r.stdout ?? "", err: r.stderr ?? "", giay: (Date.now() - t0) / 1000 };
}
const dongDuAn = (out) => out.split("\n").filter((d) => d.startsWith("Stage A: điền dự án") || d.startsWith("Stage A: dự án căn"));
const so = (dong) => {
  const m = dong?.match(/^Stage A: điền dự án (\d+) căn · đổi (\d+) · rút (\d+) · xung đột (\d+)$/);
  return m ? { dien: +m[1], doi: +m[2], rut: +m[3], xungDot: +m[4] } : null;
};

async function doBanChep() {
  if (!/\/oneinvest_[a-z0-9_]+$/.test(DB_URL) || /\/oneinvest_may_thu/.test(DB_URL)) {
    console.error("do-du-an-can: cần DATABASE_URL trỏ DB thử oneinvest_<việc> (bash db/db-thu.sh …), không DB máy thu hay bản chép nguồn");
    return 2;
  }
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  const lech = [];
  const kiem = (dk, thongDiep) => { if (!dk) { lech.push(thongDiep); console.log(`LỆCH ${thongDiep}`); } };
  try {
    const truoc = await dem(c);
    console.log(`mốc: ${truoc} căn có project_node`);
    kiem(truoc === 0, `bản chép đã có ${truoc} căn mang project_node trước lượt — câu đếm độc lập chỉ đúng cho ô trống`);
    const { rows: [ct] } = await c.query(`SELECT count(*) n FROM ops_audit WHERE action = 'danh-ba:du-an-can'`);
    kiem(Number(ct.n) === 0, `bản chép đã có ${ct.n} dòng công tắc dự án căn`);

    // Lượt mốc, công tắc tắt.
    const r0 = chay();
    kiem(r0.ma === 0, `lượt mốc thoát ${r0.ma}: ${r0.err.slice(-300)}`);
    kiem(dongDuAn(r0.out).join() === "Stage A: dự án căn — công tắc tắt", `lượt mốc không in dòng công tắc tắt: ${dongDuAn(r0.out).join(" | ")}`);
    kiem((await dem(c)) === 0, "lượt công tắc tắt đổi project_node");
    const bamMoc = await bamNamCot(c);
    console.log(`lượt mốc (tắt): ${r0.giay.toFixed(1)} s`);

    const { rows: [p] } = await c.query(readFileSync(PROBE, "utf8"));
    const tiLe = (100 * p.tin_s06_co_du_an) / Math.max(1, p.tin_s06_can_ho);
    console.log(`câu đếm độc lập: ${p.can_du_an} căn một dự án · ${p.xung_dot} xung đột · tin S06 căn hộ sống có dự án ${p.tin_s06_co_du_an}/${p.tin_s06_can_ho} = ${tiLe.toFixed(1)}%`);
    kiem(tiLe >= NGUONG_TIN, `tỉ lệ tin S06 căn hộ sống có dự án ${tiLe.toFixed(1)}% < ${NGUONG_TIN}%`);

    const bat = chay(["--cong-tac-du-an", "bat", "--ly-do", "do-du-an-can trên bản chép"]);
    kiem(bat.ma === 0, `bật công tắc thoát ${bat.ma}`);
    const r1 = chay();
    const s1 = so(dongDuAn(r1.out)[0]);
    kiem(r1.ma === 0 && s1, `lượt bật thoát ${r1.ma}, dòng «${dongDuAn(r1.out).join(" | ")}»`);
    const sau1 = await dem(c);
    console.log(`lượt bật: ${r1.giay.toFixed(1)} s · ${dongDuAn(r1.out)[0]} · ${sau1} căn có project_node`);
    kiem(sau1 === p.can_du_an, `căn có project_node ${sau1} ≠ câu đếm độc lập ${p.can_du_an}`);
    kiem(s1?.dien === p.can_du_an && s1?.doi === 0 && s1?.rut === 0, `dòng in lượt bật lệch câu đếm: ${JSON.stringify(s1)}`);
    kiem(s1?.xungDot === p.xung_dot, `xung đột in ${s1?.xungDot} ≠ câu đếm độc lập ${p.xung_dot}`);
    kiem((await bamNamCot(c)) === bamMoc, `băm năm cột (${COT_KHAC}) sau lượt bật khác lượt mốc`);
    const { rows: hang } = await c.query(`SELECT coalesce(n.catalog_tier, '(không hạng)') AS hang, count(*)::int AS n
      FROM properties p JOIN asset_nodes n ON n.id = p.project_node GROUP BY 1 ORDER BY 1`);
    console.log(`theo catalog_tier: ${hang.map((h) => `${h.hang} ${h.n}`).join(" · ")}`);

    const bamSau1 = await bamHaiCot(c);
    const r2 = chay();
    const s2 = so(dongDuAn(r2.out)[0]);
    console.log(`lượt hai: ${r2.giay.toFixed(1)} s · ${dongDuAn(r2.out)[0]}`);
    kiem(r2.ma === 0 && s2 && s2.dien + s2.doi + s2.rut === 0, `lượt hai đổi ô: ${JSON.stringify(s2)}`);
    kiem((await bamNamCot(c)) === bamMoc, "băm năm cột sau lượt hai khác lượt mốc");
    const bamSau2 = await bamHaiCot(c);
    console.log(`lượt hai trên DB: băm project_node + enrichment_log ${bamSau2 === bamSau1 ? "không đổi" : "ĐỔI"} so với sau lượt bật`);
    kiem(bamSau2 === bamSau1, "lượt hai đổi project_node hoặc enrichment_log trên DB (băm hai cột khác sau lượt bật)");
    // Chiều đỏ của thước, trong giao dịch lùi: một căn nhận thêm mục project_node, một căn đổi project_node → băm phải đổi.
    await c.query("BEGIN");
    try {
      const { rowCount: phaLog } = await c.query(`UPDATE properties SET enrichment_log = coalesce(enrichment_log, '[]'::jsonb)
        || '[{"src":"do-du-an-can-pha","field":"project_node"}]'::jsonb
        WHERE id = (SELECT min(id) FROM properties WHERE project_node IS NOT NULL)`);
      const bamPhaLog = await bamHaiCot(c);
      await c.query("ROLLBACK"); await c.query("BEGIN");
      const { rowCount: phaNut } = await c.query(`UPDATE properties SET project_node = NULL
        WHERE id = (SELECT max(id) FROM properties WHERE project_node IS NOT NULL)`);
      const bamPhaNut = await bamHaiCot(c);
      console.log(`chiều đỏ thước lượt hai: thêm mục log ${phaLog} căn → băm ${bamPhaLog !== bamSau2 ? "đổi" : "KHÔNG đổi"} · xoá nút ${phaNut} căn → băm ${bamPhaNut !== bamSau2 ? "đổi" : "KHÔNG đổi"}`);
      kiem(phaLog === 1 && bamPhaLog !== bamSau2, "chiều đỏ: thêm một mục project_node vào log mà băm hai cột không đổi");
      kiem(phaNut === 1 && bamPhaNut !== bamSau2, "chiều đỏ: xoá project_node một căn mà băm hai cột không đổi");
    } finally {
      await c.query("ROLLBACK");
    }
    kiem((await bamHaiCot(c)) === bamSau2, "chiều đỏ không lùi sạch: băm hai cột khác sau ROLLBACK");

    const lui = chay(["--hoan-tac-du-an"]);
    console.log(`hoàn tác: ${lui.giay.toFixed(1)} s · ${lui.out.trim().split("\n").at(-1)}`);
    kiem(lui.ma === 0, `hoàn tác thoát ${lui.ma}: ${lui.err.slice(-300)}`);
    kiem((await dem(c)) === 0, `sau hoàn tác còn ${await dem(c)} căn có project_node`);
  } finally {
    await c.end();
  }
  console.log(lech.length ? `do-du-an-can: ${lech.length} lệch` : "do-du-an-can: khớp — mốc, bật, hai lượt, hoàn tác");
  return lech.length ? 1 : 0;
}

/** E7: cùng một câu đếm ở máy thu và cloud (cloud chỉ đọc qua Management API). Không in token. */
async function haiPhia() {
  const { mgmtExec } = await import("../sync-cloud.mjs");
  const { homedir } = await import("node:os");
  const env = readFileSync(`${homedir()}/.oneinvest/cloud.env`, "utf8");
  const token = process.env.SUPABASE_MGMT_TOKEN ?? env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  const cau = `SELECT count(*)::int AS n FROM properties WHERE project_node IS NOT NULL`;
  const c = new pg.Client({ connectionString: DB_URL || "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    const may = Number((await c.query(cau)).rows[0].n);
    const [cl] = await mgmtExec(token)(`BEGIN READ ONLY; ${cau}`);
    console.log(`căn có project_node: máy thu ${may} · cloud ${cl.n}`);
    return may === Number(cl.n) ? 0 : 1;
  } finally {
    await c.end();
  }
}

process.exitCode = process.argv.includes("--hai-phia") ? await haiPhia() : await doBanChep();
