#!/usr/bin/env node
// do-danh-ba-cloud.mjs — DN4 danh bạ lên cloud, đường đo (E12, AC-10): gọi bốn đường danh bạ của một bản data-api đang chạy và in
// mã HTTP + meta.total từng đường, cùng số dự án, số toà, số căn của bản chiếu.
//
//   node pipeline/scripts/do-danh-ba-cloud.mjs --base https://vnre.io [--key-env VNRE_KHOA_DO] [--mau-du-an <tên>]
//        [--mau-can '<dự án>|<toà>|<số căn>'] [--dem-db] [--so-du-an] [--ma-da-giao <tệp> …]
//
//   --key-env    tên biến môi trường giữ khoá API (mặc định VNRE_KHOA_DO); vắng biến thì gọi không khoá. Khoá không bao giờ in.
//   --mau-du-an  tên dự án để tìm (/v1/projects?q=); vắng thì lấy dự án có toà đầu tiên trong danh sách.
//   --mau-can    một căn đã biết để tra (/v1/properties/lookup); có mà tra ra 0 căn thì thoát 1.
//   --dem-db     đếm thêm trên DATABASE_URL (chỉ đọc): toà của registry_buildings, căn active của registry_units.
//   --so-du-an   PB41: so số dự án đang dùng và số dòng phần đổi (updatedSince=1970) của API với sổ registry_projects trên DATABASE_URL.
//   --ma-da-giao PB41: mỗi tệp là mảng JSON mã dự án từng trả ra (chang-a/chup-ma.mjs ghi); mã nào API trả NOT_FOUND là mã mất.
//
// Mỗi đường in một dòng `<tên> <HTTP> <meta.total|->`. Thoát 1 khi: một lời gọi không trả 200 (in kèm mã lỗi, vd DIRECTORY_UNAVAILABLE),
// lời gọi hỏng mạng, không có dự án nào có toà, căn mẫu tra rỗng, `--dem-db`, `--so-du-an` mà
// thiếu DATABASE_URL, số của API lệch sổ, có mã mất, hay các tệp mã không có mã nào. Không in khoá, không in mã căn.
import { readFileSync, realpathSync } from "node:fs";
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
    soDuAn: argv.includes("--so-du-an"),
    tepMa: argv.includes("--ma-da-giao") ? nhieu(argv, argv.indexOf("--ma-da-giao")) : null,
  };
}

/** Mọi giá trị đứng sau cờ thứ i, tới cờ kế. */
function nhieu(argv, i) {
  const j = argv.findIndex((x, k) => k > i && x.startsWith("--"));
  return argv.slice(i + 1, j < 0 ? undefined : j);
}

/** Một câu chỉ đọc trên DB. */
async function docDb(dbUrl, viec) {
  const { default: pg } = await import("pg");
  const c = new pg.Client({ connectionString: dbUrl });
  await c.connect();
  try {
    await c.query("SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY");
    return await viec(c);
  } finally {
    await c.end();
  }
}

/** Chạy đo; trả { ma, dong } — ma = mã thoát, dong = các dòng in ra stdout. `fetchFn` thay được trong test. */
export async function doDanhBa({ base, khoa, mauDuAn, mauCan, demDb = false, soDuAn = false, maDaGiao = null, dbUrl, fetchFn = fetch }) {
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
    await docDb(dbUrl, async (c) => {
      const toa = (await c.query("SELECT count(*)::int AS n FROM registry_buildings")).rows[0].n;
      const can = (await c.query("SELECT count(*)::int AS n FROM registry_units WHERE status = 'active'")).rows[0].n;
      so.push(`toa=${toa}`, `can=${can}`);
    });
  }
  dong.push(`so ${so.join(" ")}`);

  const PHAN_DOI = "/v1/projects?updatedSince=1970-01-01T00:00:00Z&limit=100";
  const trang = soDuAn || maDaGiao ? await goi("phan-doi", PHAN_DOI) : null;
  const tongDoi = trang?.than?.meta?.total;
  // 5. Số dự án của API cạnh sổ.
  if (soDuAn && !dbUrl) {
    dong.push("so-du-an: thiếu DATABASE_URL");
    ma = 1;
  } else if (soDuAn) {
    const s = await docDb(dbUrl, async (c) =>
      (await c.query("SELECT count(*) FILTER (WHERE status = 'active')::int AS active, count(*)::int AS tong FROM registry_projects")).rows[0]);
    const active = tatCa.than?.meta?.total;
    dong.push(`du-an active ${active ?? "-"} · sổ ${s.active}`, `phan-doi ${tongDoi ?? "-"} · sổ ${s.tong}`);
    if (active !== s.active || tongDoi !== s.tong) ma = 1;
  }
  // 6. Mã từng giao ra: còn trong phần đổi (mọi trạng thái) là tra được; vắng thì hỏi riêng từng mã.
  if (maDaGiao && maDaGiao.length === 0) {
    dong.push("ma-da-giao: các tệp không có mã nào");
    ma = 1;
  } else if (maDaGiao && trang.status === 200) {
    const con = new Set(trang.than.data.map((d) => d.projectId));
    let docDu = true;
    for (let o = 100; o < tongDoi && docDu; o += 100) {
      const t = await goi(`phan-doi tu ${o}`, `${PHAN_DOI}&offset=${o}`);
      docDu = t.status === 200;
      for (const d of t.than?.data ?? []) con.add(d.projectId);
    }
    let mat = 0;
    for (const id of docDu ? new Set(maDaGiao) : []) {
      if (con.has(id)) continue;
      const r = await fetchFn(`${goc}/v1/projects/${id}`, { headers: khoa ? { Authorization: `Bearer ${khoa}` } : {} }).catch(() => null);
      const code = (await r?.json().catch(() => null))?.error?.code;
      if (code === "NOT_FOUND") mat += 1;
      else if (r?.status !== 200 && code !== "MERGED" && code !== "RETIRED") {
        dong.push(`ma-da-giao: không tra được một mã (${r?.status ?? "lỗi mạng"} ${code ?? ""})`);
        docDu = false;
        break;
      }
    }
    if (docDu) dong.push(`ma-mat ${mat}`);
    if (!docDu || mat > 0) ma = 1;
  }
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
    soDuAn: a.soDuAn,
    maDaGiao: a.tepMa && a.tepMa.flatMap((t) => JSON.parse(readFileSync(t, "utf8")).map(Number)),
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
