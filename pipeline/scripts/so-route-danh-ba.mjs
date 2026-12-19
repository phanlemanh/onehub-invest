#!/usr/bin/env node
// so-route-danh-ba.mjs — DN4 danh bạ lên cloud, E11 (AC-6): so route /v1/properties MỚI (đọc bản chiếu registry_*, migration 173)
// với route PB6 CŨ chép từ origin/main (đọc bảng gốc) trên cùng một bản chép DB máy thu. Hai bản app nạp từ hai thư mục nên mỗi
// bản một pool; cùng DATABASE_URL (DB của riêng lượt, đã áp 173 ngay trong lệnh này).
//
//   cd data-api && node --import tsx ../pipeline/scripts/so-route-danh-ba.mjs --cu <thư mục data-api của origin/main> --moi .
//   [--cay-lech]   chiều đỏ: sửa một khoá trong một trả lời của bản mới → phải ra lệch chặn đúng khoá đó, thoát 1
//
// Mẫu (hạt giống DN4_HAT, in ra): 50 toà active ngoài L4 + tối đa 5 toà L4, 200 căn active của toà ngoài L4 + tối đa 10 căn của toà
// L4, mọi dự án của các toà mẫu, tối đa 100 lời tra căn (/lookup) cho căn mẫu có mã căn của nguồn.
// Lệch được phép — khai TRƯỚC khi chạy (contract AC-6, kế hoạch Task 6), không thêm sau khi thấy số:
//   1. toà đổi nút vùng (v_toa_nut_vung.region_node_id khác buildings.region_node_id): khoá complexName, subdivisionName, projectId,
//      city; toà vào/ra danh sách ?project= của dự án cũ/mới; /lookup theo dự án cũ trả rỗng ở bản mới.
//   2. toà L4 (v_toa_l4): bản mới 404 NOT_FOUND ở chi tiết toà và chi tiết căn, vắng khỏi danh sách, /lookup rỗng.
//   3. (vòng 2, ghi sổ trước lượt chấm) city: route cũ null vì lọc phường bằng `ward`; route mới có tên phường `submarket`.
// Lệch khác: in «<loại đường> <khoá>» (không giá trị, không đường dẫn — đường tra căn mang mã nguồn), thoát 1.
// Chỉ in số đếm và tên khoá.
import { randomBytes } from "node:crypto";
import { realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import pg from "pg";

import { apDanhBaCloud } from "../lib/ap-danh-ba-cloud.mjs";

export const KHOA_DOI_NUT = ["complexName", "subdivisionName", "projectId", "city"];

/** So hai trả lời; trả mảng lệch `{khoa, duocPhep}`. `boQua` = tập khoá được phép lệch cho toà này. */
export function soTraLoi(cu, moi, boQua = new Set()) {
  const lech = [];
  if (cu.status !== moi.status) return [{ khoa: `status ${cu.status}→${moi.status}`, duocPhep: false }];
  if (cu.status !== 200) {
    const a = cu.than?.error?.code, b = moi.than?.error?.code;
    return a === b ? [] : [{ khoa: `error.code ${a}→${b}`, duocPhep: false }];
  }
  const ds = (x) => (Array.isArray(x) ? x : [x]);
  const a = ds(cu.than?.data), b = ds(moi.than?.data);
  if (a.length !== b.length) return [{ khoa: `data.length ${a.length}→${b.length}`, duocPhep: false }];
  a.forEach((x, i) => {
    const y = b[i] ?? {};
    for (const k of new Set([...Object.keys(x ?? {}), ...Object.keys(y)])) {
      if (JSON.stringify(x?.[k] ?? null) !== JSON.stringify(y[k] ?? null) || !(k in (x ?? {})) || !(k in y)) {
        // Lệch thứ ba được phép (khai ở sổ quyết định vòng 2, trước lượt chấm): route cũ lọc phường bằng `ward` — loại không có trong
        // areas — nên city luôn null; route mới đọc `submarket`. Chỉ nhận chiều null → có tên, không nhận đổi tên này sang tên khác.
        const suaCity = k === "city" && (x?.[k] ?? null) === null && typeof y[k] === "string" && y[k] !== "";
        lech.push({ khoa: k, duocPhep: boQua.has(k) || suaCity, city: suaCity });
      }
    }
  });
  return lech;
}

function thamSo(argv) {
  const lay = (ten) => {
    const i = argv.indexOf(ten);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  return { cu: lay("--cu"), moi: lay("--moi"), cayLech: argv.includes("--cay-lech") };
}

async function napApp(thuMuc) {
  const mod = await import(pathToFileURL(path.resolve(thuMuc, "src/app.ts")).href);
  return mod.default;
}

async function main() {
  const { cu, moi, cayLech } = thamSo(process.argv.slice(2));
  if (!cu || !moi) {
    console.error("so-route-danh-ba: dùng --cu <data-api origin/main> --moi <data-api mới> [--cay-lech]");
    process.exit(2);
  }
  const url0 = process.env.DATABASE_URL ?? "";
  if (!/\/oneinvest_suite_[a-z0-9_]+(\?|$)/.test(url0)) {
    console.error("so-route-danh-ba: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_* (chạy qua danh-ba-cloud-db.sh dung)");
    process.exit(2);
  }
  // Khoá thử: GUC cho view 173 (qua options của URL — mọi kết nối của hai pool) và env cho route mới.
  const khoa = randomBytes(24).toString("hex");
  const u = new URL(url0);
  u.searchParams.set("options", `${u.searchParams.get("options") ? `${u.searchParams.get("options")} ` : ""}-c onehub.danh_ba_khoa=${khoa}`);
  process.env.DATABASE_URL = u.toString();
  process.env.DANH_BA_HMAC_KEY = khoa;
  process.env.NODE_ENV = "test";
  delete process.env.DATA_API_KEYS;
  delete process.env.DATA_API_AUTH;

  await apDanhBaCloud(url0, { khoa }); // DN8: sau 175 route đọc bảng tĩnh — làm tươi bằng đúng khoá thử của lượt
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const hat = process.env.DN4_HAT || randomBytes(4).toString("hex");
  console.log(`so-route-danh-ba: hạt giống DN4_HAT=${hat}`);

  const tap = async (q, p = []) => new Set((await c.query(q, p)).rows.map((r) => String(r.k)));
  const l4 = await tap(`SELECT building_key AS k FROM v_toa_l4`);
  const doiNut = await tap(
    `SELECT b.building_key AS k FROM buildings b JOIN v_toa_nut_vung v ON v.building_key = b.building_key
      WHERE b.status = 'active' AND v.region_node_id IS DISTINCT FROM b.region_node_id`,
  );
  const toaMau = (await c.query(
    `(SELECT building_key, upi, building_key IN (SELECT building_key FROM v_toa_l4) AS la_l4 FROM buildings
       WHERE status = 'active' AND building_key NOT IN (SELECT building_key FROM v_toa_l4) ORDER BY md5(building_key || $1) LIMIT 50)
     UNION ALL
     (SELECT b.building_key, b.upi, true FROM buildings b JOIN v_toa_l4 l ON l.building_key = b.building_key
       WHERE b.status = 'active' ORDER BY md5(b.building_key || $1) LIMIT 5)`,
    [hat],
  )).rows;
  const canMau = (await c.query(
    `(SELECT u.unit_key, b.building_key, b.upi FROM units u JOIN buildings b ON b.building_key = u.building_key
       WHERE u.status = 'active' AND b.status = 'active' AND b.building_key NOT IN (SELECT building_key FROM v_toa_l4)
       ORDER BY md5(u.unit_key || $1) LIMIT 200)
     UNION ALL
     (SELECT u.unit_key, b.building_key, b.upi FROM units u JOIN buildings b ON b.building_key = u.building_key
       JOIN v_toa_l4 l ON l.building_key = b.building_key
       WHERE u.status = 'active' AND b.status = 'active' ORDER BY md5(u.unit_key || $1) LIMIT 10)`,
    [hat],
  )).rows;
  // Mã căn của nguồn cho /lookup (phần sau «/»), chỉ giữ trong bộ nhớ — không in.
  const maCan = new Map((await c.query(
    `SELECT DISTINCT ON (a.object_key) a.object_key, btrim(split_part(a.value, '/', 2)) AS so
       FROM registry_aliases a
      WHERE a.object_key = ANY($1) AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
        AND btrim(split_part(a.value, '/', 2)) <> ''
      ORDER BY a.object_key, a.first_seen, a.id`,
    [canMau.map((r) => r.unit_key)],
  )).rows.map((r) => [String(r.object_key), String(r.so)]));
  await c.end();

  const appCu = await napApp(cu);
  const appMoi = await napApp(moi);
  let daCay = false;
  const goi = async (app, duong) => {
    const r = await app.request(duong);
    return { status: r.status, than: await r.json().catch(() => null) };
  };
  const goiMoi = async (duong) => {
    const r = await goi(appMoi, duong);
    if (cayLech && !daCay && r.status === 200 && r.than?.data && !Array.isArray(r.than.data)) {
      r.than.data.unitCount = Number(r.than.data.unitCount ?? 0) + 1;
      daCay = true;
    }
    return r;
  };

  const dem = { toa: 0, can: 0, du_an: 0, tra_can: 0, phep_doi_nut: 0, phep_l4: 0, phep_city: 0 };
  const chan = new Map();
  const ghiChan = (loai, khoa) => chan.set(`${loai} ${khoa}`, (chan.get(`${loai} ${khoa}`) ?? 0) + 1);
  const xet = (loai, key, cuR, moiR) => {
    if (l4.has(key) && cuR.status === 200 && moiR.status === 404 && moiR.than?.error?.code === "NOT_FOUND") {
      dem.phep_l4++;
      return;
    }
    for (const x of soTraLoi(cuR, moiR, doiNut.has(key) ? new Set(KHOA_DOI_NUT) : new Set())) {
      if (x.city) dem.phep_city++;
      else if (x.duocPhep) dem.phep_doi_nut++;
      else ghiChan(loai, x.khoa);
    }
  };

  // Chi tiết toà.
  const duAn = new Map();
  const tenToa = new Map();
  for (const t of toaMau) {
    const d = `/v1/properties/${encodeURIComponent(t.upi)}`;
    const a = await goi(appCu, d);
    const b = await goiMoi(d);
    xet("toa", t.building_key, a, b);
    dem.toa++;
    if (a.status === 200) {
      tenToa.set(t.building_key, { projectId: a.than.data.projectId, buildingName: a.than.data.buildingName });
      if (a.than.data.projectId != null) duAn.set(String(a.than.data.projectId), true);
    }
  }
  // Danh sách toà theo dự án.
  const traHet = async (app, id) => {
    const ra = new Map();
    let status = 200;
    for (let offset = 0; offset < 20_000; offset += 100) {
      const r = await (app === appMoi ? goiMoi : (x) => goi(appCu, x))(`/v1/properties?project=${id}&limit=100&offset=${offset}`);
      status = r.status;
      if (r.status !== 200) break;
      for (const x of r.than.data) ra.set(String(x.buildingKey), x);
      if (offset + 100 >= Number(r.than.meta?.total ?? 0)) break;
    }
    return { status, ra };
  };
  for (const id of duAn.keys()) {
    const a = await traHet(appCu, id);
    const b = await traHet(appMoi, id);
    dem.du_an++;
    if (a.status !== b.status) {
      ghiChan("du-an", `status ${a.status}→${b.status}`);
      continue;
    }
    for (const k of new Set([...a.ra.keys(), ...b.ra.keys()])) {
      if (!b.ra.has(k)) {
        if (l4.has(k)) dem.phep_l4++;
        else if (doiNut.has(k)) dem.phep_doi_nut++;
        else ghiChan("du-an", "toà vắng ở bản mới");
        continue;
      }
      if (!a.ra.has(k)) {
        if (doiNut.has(k)) dem.phep_doi_nut++;
        else ghiChan("du-an", "toà thừa ở bản mới");
        continue;
      }
      xet("du-an", k, { status: 200, than: { data: a.ra.get(k) } }, { status: 200, than: { data: b.ra.get(k) } });
    }
  }
  // Chi tiết căn.
  for (const r of canMau) {
    const d = `/v1/properties/${encodeURIComponent(r.upi)}/units/${encodeURIComponent(r.unit_key)}`;
    xet("can", r.building_key, await goi(appCu, d), await goiMoi(d));
    dem.can++;
  }
  // Tra căn theo dự án + toà + mã căn (xen kẽ buildingKey và tên toà để đi cả nhánh tên).
  let i = 0;
  for (const r of canMau) {
    const so = maCan.get(String(r.unit_key));
    const toa = tenToa.get(String(r.building_key)) ?? null;
    if (!so || dem.tra_can >= 100) continue;
    const info = toa ?? (await goi(appCu, `/v1/properties/${encodeURIComponent(r.upi)}`)).than?.data;
    if (!info || info.projectId == null) continue;
    const toaQ = i++ % 2 === 0 || !info.buildingName ? r.building_key : info.buildingName;
    const d = `/v1/properties/lookup?project=${info.projectId}&building=${encodeURIComponent(toaQ)}&unitNumber=${encodeURIComponent(so)}`;
    const a = await goi(appCu, d);
    const b = await goiMoi(d);
    const rongMoi = b.status === 200 && Array.isArray(b.than?.data) && b.than.data.length === 0;
    if (rongMoi && a.status === 200 && (l4.has(r.building_key) || doiNut.has(r.building_key))) {
      if (l4.has(r.building_key)) dem.phep_l4++;
      else dem.phep_doi_nut++;
    } else xet("tra-can", r.building_key, a, b);
    dem.tra_can++;
  }

  const soChan = [...chan.values()].reduce((s, n) => s + n, 0);
  console.log(`so-route-danh-ba: mẫu ${dem.toa} toà (L4 trong mẫu: ${toaMau.filter((t) => t.la_l4).length}), ${dem.can} căn, ${dem.du_an} dự án, ${dem.tra_can} lời tra căn`);
  console.log(`so-route-danh-ba: lệch được phép — đổi nút vùng ${dem.phep_doi_nut}, toà L4 ${dem.phep_l4}, city null → tên phường ${dem.phep_city}; lệch chặn ${soChan}`);
  for (const [k, n] of chan) console.log(`  CHẶN ${k} ×${n}`);
  if (dem.toa < 50 || dem.can < 200) {
    console.error(`so-route-danh-ba: mẫu thiếu (${dem.toa} toà, ${dem.can} căn; cần ≥ 50, ≥ 200)`);
    process.exit(1);
  }
  if (cayLech && !daCay) {
    console.error("so-route-danh-ba: --cay-lech không cấy được (không có trả lời chi tiết 200 nào)");
    process.exit(1);
  }
  process.exit(soChan > 0 ? 1 : 0);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`so-route-danh-ba: lỗi — ${e?.message ?? e}`);
    process.exit(1);
  });
}
