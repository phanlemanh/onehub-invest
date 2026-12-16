#!/usr/bin/env node
// do-danh-ba-cloud.mjs — DN4 danh bạ lên cloud, đường đo (E12, AC-10): gọi bốn đường danh bạ của một bản data-api đang chạy và in
// mã HTTP + meta.total từng đường, cùng số dự án, số toà, số căn của bản chiếu.
//
//   node pipeline/scripts/do-danh-ba-cloud.mjs --base https://vnre.io [--key-env VNRE_KHOA_DO] [--mau-du-an <tên>]
//        [--mau-can '<dự án>|<toà>|<số căn>'] [--dem-db]
//
//   --key-env    tên biến môi trường giữ khoá API (mặc định VNRE_KHOA_DO); vắng biến thì gọi không khoá. Khoá không bao giờ in.
//   --mau-du-an  tên dự án để tìm (/v1/projects?q=); vắng thì lấy dự án có toà đầu tiên trong danh sách.
//   --mau-can    một căn đã biết để tra (/v1/properties/lookup); có mà tra ra 0 căn thì thoát 1.
//   --dem-db     đếm thêm trên DATABASE_URL (chỉ đọc): toà của registry_buildings, căn active của registry_units.
//
// Mỗi đường in một dòng `<tên> <HTTP> <meta.total|->`. Thoát 1 khi: một lời gọi không trả 200 (in kèm mã lỗi, vd DIRECTORY_UNAVAILABLE),
// lời gọi hỏng mạng, không có dự án nào có toà, căn mẫu tra rỗng, hay `--dem-db` mà thiếu DATABASE_URL. Không in khoá, không in mã căn.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

function thamSo(argv) {
  const lay = (ten, macDinh) => {
    const i = argv.indexOf(ten);
    return i >= 0 ? argv[i + 1] : macDinh;
  };
  return {
    base: lay("--base"),
    keyEnv: lay("--key-env", "VNRE_KHOA_DO"),
    mauDuAn: lay("--mau-du-an"),
    mauCan: lay("--mau-can"),
    demDb: argv.includes("--dem-db"),
  };
}

/** Chạy đo; trả { ma, dong } — ma = mã thoát, dong = các dòng in ra stdout. `fetchFn` thay được trong test. */
export async function doDanhBa({ base, khoa, mauDuAn, mauCan, demDb = false, dbUrl, fetchFn = fetch }) {
  const dong = [];
  let ma = 0;
  const goc = String(base).replace(/\/+$/, "");
  const goi = async (ten, duong) => {
    let r;
    try {
      r = await fetchFn(`${goc}${duong}`, { headers: khoa ? { Authorization: `Bearer ${khoa}` } : {} });
    } catch (e) {
      dong.push(`${ten} loi-mang ${e?.cause?.code ?? e?.name ?? "?"}`);
      ma = 1;
      return { status: 0, than: null };
    }
    const than = await r.json().catch(() => null);
    const tong = than?.meta?.total ?? "-";
    dong.push(`${ten} ${r.status} ${tong}${r.status !== 200 && than?.error?.code ? ` ${than.error.code}` : ""}`);
    if (r.status !== 200) ma = 1;
    return { status: r.status, than };
  };

  // 1. Tìm dự án (và số dự án lên API).
  const tatCa = await goi("du-an-tong", "/v1/projects?limit=1");
  const tim = await goi("tim-du-an", `/v1/projects?limit=100${mauDuAn ? `&q=${encodeURIComponent(mauDuAn)}` : ""}`);
  const duAn = (tim.than?.data ?? []).find((d) => Number(d.buildingCount) > 0);
  // 2. Toà theo dự án.
  let toaDau = null;
  if (duAn) {
    const ds = await goi("toa-theo-du-an", `/v1/properties?project=${duAn.projectId}&limit=1`);
    toaDau = ds.than?.data?.[0] ?? null;
  } else {
    dong.push("toa-theo-du-an: không có dự án nào có toà");
    ma = 1;
  }
  // 3. Một toà.
  if (toaDau) await goi("mot-toa", `/v1/properties/${encodeURIComponent(toaDau.universalPropertyId)}`);
  else {
    dong.push("mot-toa: không có toà");
    ma = 1;
  }
  // 4. Tra căn.
  if (mauCan) {
    const [p, b, u] = String(mauCan).split("|");
    const r = await goi("tra-can", `/v1/properties/lookup?project=${encodeURIComponent(p ?? "")}&building=${encodeURIComponent(b ?? "")}&unitNumber=${encodeURIComponent(u ?? "")}`);
    if (r.status === 200 && Number(r.than?.meta?.total ?? 0) === 0) {
      dong.push("tra-can: căn mẫu không tra ra");
      ma = 1;
    }
  } else dong.push("tra-can bỏ qua — không có --mau-can");

  const so = [`du_an=${tatCa.than?.meta?.total ?? "-"}`];
  if (demDb && !dbUrl) {
    dong.push("dem-db: thiếu DATABASE_URL");
    ma = 1;
  }
  if (demDb && dbUrl) {
    const { default: pg } = await import("pg");
    const c = new pg.Client({ connectionString: dbUrl });
    await c.connect();
    try {
      await c.query("SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY");
      const toa = (await c.query("SELECT count(*)::int AS n FROM registry_buildings")).rows[0].n;
      const can = (await c.query("SELECT count(*)::int AS n FROM registry_units WHERE status = 'active'")).rows[0].n;
      so.push(`toa=${toa}`, `can=${can}`);
    } finally {
      await c.end();
    }
  }
  dong.push(`so ${so.join(" ")}`);
  return { ma, dong };
}

async function main() {
  const a = thamSo(process.argv.slice(2));
  if (!a.base || !/^https?:\/\//.test(a.base)) {
    console.error("do-danh-ba-cloud: cần --base <http(s)://…>");
    process.exit(2);
  }
  const { ma, dong } = await doDanhBa({
    base: a.base,
    khoa: process.env[a.keyEnv] || undefined,
    mauDuAn: a.mauDuAn,
    mauCan: a.mauCan,
    demDb: a.demDb,
    dbUrl: process.env.DATABASE_URL,
  });
  for (const d of dong) console.log(d);
  process.exit(ma);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`do-danh-ba-cloud: lỗi — ${e?.message ?? e}`);
    process.exit(1);
  });
}
