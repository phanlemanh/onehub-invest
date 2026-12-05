// do-may-thu.mts — DA13 E17 (AC-12): đo trang dự án trên bản chép DB máy thu (M5), CHỈ ĐỌC. So bộ nạp thật của trang với hai câu
// đếm độc lập (dem-du-an-dat.sql, dem-tin-du-an.sql — viết từ đặc tả, không đọc view của hàng, view 148 hay mã app).
//   cd app && DATABASE_URL=<bản chép M5> node --import tsx ../_acceptance/trang-du-an-invest/probes/do-may-thu.mts
// Kiểm: (1) số dòng view = câu đếm, cùng tập nút (lệch 0); (2) trong ±5% của đích Hỏi-2 (Rộng, 417 đo 04/12); (3) in số dự án theo
// từng căn cứ vế (a) cạnh Coverage; (4) mọi chữ tiến độ S08 và trạng thái bán S09 có trên DB đều có dòng ở mappings.yaml (chữ lạ 0);
// (5) với mọi dự án có trang, số tin bán, thuê qua bộ nạp thật = câu đếm (lệch 0); (6) đối chứng đột biến: bộ nạp bỏ tin gắn mức
// toà thì (5) phải đỏ. Thoát 0 khi mọi mục đạt; 1 khi có mục hỏng; 2 khi không đo được (thiếu DB, thiếu view).
// `--ap-tam-164`: bản chép chưa áp migration 164 thì dựng view trong MỘT giao dịch rồi ROLLBACK (không để lại gì); chỉ dùng trên bản
// chép M5 — lệnh từ chối DB tên `oneinvest`; không COMMIT. Các mục khác không cần view (bộ nạp đếm tin qua offer_registry_link của 148).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Chỉ đọc ở mức phiên: đặt trước khi nạp pg.
process.env.PGOPTIONS = `${process.env.PGOPTIONS ?? ""} -c default_transaction_read_only=on`.trim();

const noi = dirname(fileURLToPath(import.meta.url));
const root = resolve(noi, "../../..");
const app = resolve(root, "app");
const nap = (r: string) => import(pathToFileURL(resolve(app, r)).href);
const { pool } = await nap("src/lib/db.ts");
const { countProjectOffers } = await nap("src/lib/projects-public.ts");

const DICH = 417;
const DUNG_SAI = 0.05;
/** Coverage của hợp đồng (vế a, đo 04/12) — chỉ in cạnh số đo, không chấm. */
const COVERAGE: Record<string, number> = { s08_the_luat: 154, s09_the_luat: 14, noi_tay: 2, s08_links: 2, s06_the_luat: 334 };

const hong: string[] = [];
const kiem = (ten: string, dat: boolean, chi: unknown) => {
  console.log(`${dat ? "đạt" : "HỎNG"} ${ten}: ${typeof chi === "string" ? chi : JSON.stringify(chi)}`);
  if (!dat) hong.push(ten);
};
const sql = (tep: string) => readFileSync(join(noi, tep), "utf8");

try {
  const { rows: co } = await pool.query(`SELECT to_regclass('project_public_profiles') IS NOT NULL AS co`);
  const DOC_VIEW = `SELECT project_node_id::text AS id, eligibility_basis FROM project_public_profiles`;
  let view: { id: string }[];
  if (co[0]?.co) {
    view = (await pool.query(DOC_VIEW)).rows;
  } else if (process.argv.includes("--ap-tam-164")) {
    // Dựng tạm chỉ trên bản chép (M5: oneinvest_may_thu), không bao giờ trên DB máy thu tên `oneinvest`.
    const { rows: ten } = await pool.query(`SELECT current_database() AS db`);
    if (ten[0]?.db === "oneinvest") {
      console.error("KHÔNG ĐO ĐƯỢC: --ap-tam-164 từ chối DB tên oneinvest (DB máy thu); chỉ chạy trên bản chép");
      process.exit(2);
    }
    const c = await pool.connect();
    try {
      await c.query("BEGIN READ WRITE");
      await c.query(readFileSync(join(root, "db/migrations/164_project_public_profiles.sql"), "utf8"));
      view = (await c.query(DOC_VIEW)).rows;
    } finally {
      await c.query("ROLLBACK").catch(() => {});
      c.release();
    }
    console.log("view dựng tạm trong giao dịch đã lùi (164 chưa áp trên bản chép)");
  } else {
    console.error("KHÔNG ĐO ĐƯỢC: DB chưa có view project_public_profiles (migration 164 chưa áp); bản chép M5 thì thêm --ap-tam-164");
    process.exit(2);
  }

  // (1)(2)(3) Tập dự án đạt.
  const { rows: dem } = await pool.query(sql("dem-du-an-dat.sql"));
  const tapView = new Set<string>(view.map((r: { id: string }) => r.id));
  const tapDem = new Set<string>(dem.map((r: { project_node_id: string | number }) => String(r.project_node_id)));
  const chiView = [...tapView].filter((x) => !tapDem.has(x));
  const chiDem = [...tapDem].filter((x) => !tapView.has(x));
  kiem("số dòng view = câu đếm độc lập", view.length === dem.length && view.length === tapView.size, { view: view.length, dem: dem.length });
  kiem("cùng tập nút", !chiView.length && !chiDem.length, { chi_view: chiView.slice(0, 5), chi_dem: chiDem.slice(0, 5) });
  const lech = Math.abs(view.length - DICH) / DICH;
  kiem(`trong ±${DUNG_SAI * 100}% của đích Hỏi-2 (${DICH})`, lech <= DUNG_SAI, `${view.length} (lệch ${(lech * 100).toFixed(1)}%)`);
  console.log("vế (a) theo căn cứ | câu đếm | Coverage 04/12");
  for (const k of ["s08_the_luat", "s09_the_luat", "s06_the_luat", "khac_the_luat", "noi_tay", "s08_links"]) {
    console.log(`  ${k} | ${dem.filter((r: Record<string, boolean>) => r[k]).length} | ${COVERAGE[k] ?? "—"}`);
  }

  // (4) Chữ nguồn đều có dòng ánh xạ.
  const yaml = readFileSync(join(root, "pipeline/mappings.yaml"), "utf8");
  const khoi = yaml.slice(yaml.indexOf("project_status_map:"));
  const raw = new Set([...khoi.matchAll(/raw: "?([^",}]+?)"?\s*,\s*code:/g)].map((m) => m[1].trim()));
  const { rows: tienDo } = await pool.query(
    `SELECT DISTINCT btrim(progress_raw) AS v FROM stg_s08_project WHERE NULLIF(btrim(progress_raw), '') IS NOT NULL ORDER BY 1`);
  const { rows: ban } = await pool.query(
    `SELECT DISTINCT trang_thai_ban AS v FROM v_s09_db_quy_can WHERE trang_thai_ban IS NOT NULL ORDER BY 1`);
  const la = [...tienDo, ...ban].map((r: { v: string }) => r.v).filter((v) => !raw.has(v));
  kiem("chữ tiến độ S08, trạng thái bán S09 đều có dòng ánh xạ (chữ lạ = 0)", la.length === 0,
    la.length ? la : `${tienDo.length} chữ tiến độ, ${ban.length} chữ trạng thái bán`);

  // (5) Tin mỗi dự án qua bộ nạp thật.
  const { rows: tin } = await pool.query(sql("dem-tin-du-an.sql"));
  const demTin = new Map<string, { sale: number; rent: number }>(tin.map((r: { project_node_id: string | number; sale: string; rent: string }) =>
    [String(r.project_node_id), { sale: Number(r.sale), rent: Number(r.rent) }]));
  const soSanh = async (dem: (id: string) => Promise<{ sale: number; rent: number }>) => {
    const sai: string[] = [];
    let tong = 0;
    for (const id of [...tapView].sort((a, b) => Number(a) - Number(b))) {
      const c = await dem(id);
      const k = demTin.get(id) ?? { sale: 0, rent: 0 };
      tong += c.sale + c.rent;
      if (c.sale !== k.sale || c.rent !== k.rent) sai.push(`${id}: bộ nạp ${c.sale}/${c.rent} ≠ đếm ${k.sale}/${k.rent}`);
    }
    return { sai, tong };
  };
  const t0 = Date.now();
  const that = await soSanh(countProjectOffers);
  kiem("tin mỗi dự án qua bộ nạp thật = câu đếm (bán/thuê)", that.sai.length === 0,
    that.sai.length ? `${that.sai.length} dự án lệch, đầu tiên ${that.sai[0]}` : `${tapView.size} dự án, ${that.tong} tin, ${Date.now() - t0} ms`);

  // (6) Đối chứng: bản chép bộ nạp bỏ tin gắn mức toà phải lệch câu đếm.
  const { rows: toa } = await pool.query(`SELECT count(*)::int AS n FROM offer_building WHERE status = 'gan' AND muc = 'toa'`);
  if (toa[0].n === 0) {
    kiem("đối chứng đột biến (bỏ tin gắn mức toà)", false, "DB không có tin gắn mức toà — phép đo không phân biệt được");
  } else {
    const thu = join(noi, `.dot-bien-${process.pid}`);
    mkdirSync(thu, { recursive: true });
    try {
      const chep = (rel: string, doi: [string, string][], ten: string) => {
        let src = readFileSync(join(app, rel), "utf8");
        for (const [tu, thanh] of doi) {
          if (!src.includes(tu)) throw new Error(`đột biến không áp được: ${tu}`);
          src = src.replaceAll(tu, thanh);
        }
        src = src.replace(/from "\.\/([\w./-]+)"/g, (_m, t: string) => `from "${pathToFileURL(join(app, dirname(rel), t)).href}.ts"`);
        writeFileSync(join(thu, ten), src);
        return join(thu, ten);
      };
      const op = chep("src/lib/offers-public.ts",
        [["WHERE l.project_node_id = $${n}::bigint)", "WHERE l.project_node_id = $${n}::bigint AND l.muc IS DISTINCT FROM 'toa')"]], "offers-public.ts");
      const pp = chep("src/lib/projects-public.ts", [], "projects-public.ts").replace(/\\/g, "/");
      // projects-public bản chép trỏ offers-public đột biến.
      writeFileSync(pp, readFileSync(pp, "utf8").replace(`${pathToFileURL(join(app, "src/lib/offers-public")).href}.ts`, pathToFileURL(op).href));
      const { countProjectOffers: demDotBien } = await import(pathToFileURL(pp).href);
      const db = await soSanh(demDotBien);
      kiem("đối chứng đột biến: bỏ tin gắn mức toà thì lệch", db.sai.length > 0, `${db.sai.length} dự án lệch`);
    } finally {
      rmSync(thu, { recursive: true, force: true });
    }
  }
} catch (e) {
  console.error(`KHÔNG ĐO ĐƯỢC: ${(e as Error).message}`);
  await pool.end().catch(() => {});
  process.exit(2);
}
await pool.end();
console.log(hong.length ? `HỎNG ${hong.length} mục: ${hong.join(" · ")}` : "đạt mọi mục");
process.exit(hong.length ? 1 : 0);
