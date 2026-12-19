// do-noi-s06.mjs — hồ sơ noi-du-an-s06 (DA7) AC-7 / E7: thước trên BẢN CHÉP DB máy thu (db/db-thu.sh). Chạy các lệnh THẬT bằng tiến
// trình con: thẻ luật lượt hai (--the, --ap), tờ quyết (--to-quyet), điền tờ theo đề xuất đầu không mang cờ chưa biết tỉnh hoặc
// «tu-choi:thu», --kiem-quyet, --ap-quyet, rồi soát --doi-nguoi-quyet. So tập mã trên tờ với probes/dem-noi-s06.sql (đếm độc lập),
// số mã có trạng thái, chưa người quyết, lệch tỉnh, nút đúc trong lượt, mã đã nối trước lượt. Chỉ in số đếm và thời gian — không
// in mã, tên dự án hay chữ tin. Vi phạm → dòng «LỆCH …», thoát 1; DB không phải DB thử oneinvest_<việc> → thoát 2.
//   bash db/db-thu.sh oneinvest_da7_do && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_da7_do \
//     node pipeline/scripts/do-noi-s06.mjs
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import pg from "pg";

const PIPE = join(import.meta.dirname, "..");
const LENH = join(PIPE, "noi-du-an-s06.mjs");
const SOAT = join(PIPE, "scripts/soat-noi-s06.mjs");
const PROBE = join(PIPE, "../_acceptance/noi-du-an-s06/probes/dem-noi-s06.sql");
const DB_URL = process.env.DATABASE_URL ?? "";
const NGUOI = "do-noi-s06";
const CAP_XA = "submarket";

function chay(tep, args) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [tep, ...args], { env: { ...process.env, DATABASE_URL: DB_URL }, encoding: "utf8", maxBuffer: 64 << 20 });
  return { ma: r.status, out: r.stdout ?? "", err: r.stderr ?? "", giay: (Date.now() - t0) / 1000 };
}
const dongCuoi = (out) => out.trim().split("\n").at(-1) ?? "";
const so = (out, nhan) => {
  const m = out.match(new RegExp(`^${nhan}:? (\\d+)`, "m"));
  return m ? Number(m[1]) : null;
};
const nhom = (ds, khoa) => [...ds.reduce((m, x) => m.set(khoa(x), (m.get(khoa(x)) ?? 0) + 1), new Map())]
  .sort((a, b) => String(a[0]).localeCompare(String(b[0]))).map(([k, n]) => `${k} ${n}`).join(" · ") || "0";
const ngaCua = (r) => (r.status === "noi" ? `noi/${r.catalog_tier}` : r.status ? `chua_noi/${String(r.ly_do).startsWith("nguoi:") ? "nguoi" : r.ly_do}` : "(không dòng)");

async function doBanChep() {
  if (!/\/oneinvest_[a-z0-9_]+$/.test(DB_URL) || /\/oneinvest_may_thu/.test(DB_URL)) {
    console.error("do-noi-s06: cần DATABASE_URL trỏ DB thử oneinvest_<việc> (bash db/db-thu.sh …), không DB máy thu hay bản chép nguồn");
    return 2;
  }
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  const tam = mkdtempSync(join(tmpdir(), "da7-do-"));
  const lech = [];
  const kiem = (dk, thongDiep) => { if (!dk) { lech.push(thongDiep); console.log(`LỆCH ${thongDiep}`); } };
  const probe = async () => (await c.query(readFileSync(PROBE, "utf8"))).rows;
  try {
    const truoc = await probe();
    const noiTruoc = new Map(truoc.filter((r) => r.status === "noi").map((r) => [r.ma, r.node_id]));
    console.log(`trước lượt: ${truoc.length} mã ≥10 tin · ${nhom(truoc, ngaCua)}`);
    const { rows: [luatTruoc] } = await c.query(`SELECT coalesce(max(id), 0)::int AS id FROM project_link_rules`);

    // 1. Thẻ luật lượt hai: dựng, áp đúng băm.
    const the = chay(LENH, ["--the", join(tam, "the.md")]);
    const bamThe = the.out.match(/băm ([0-9a-f]{64})/)?.[1];
    kiem(the.ma === 0 && bamThe, `--the thoát ${the.ma}: ${the.err.slice(-300)}`);
    const ap = chay(LENH, ["--ap", "--bam", String(bamThe), "--nguoi", NGUOI]);
    kiem(ap.ma === 0, `--ap thoát ${ap.ma}: ${ap.err.slice(-300)}`);
    console.log(`thẻ lượt hai: dựng ${the.giay.toFixed(1)} s · áp ${ap.giay.toFixed(1)} s · ${dongCuoi(ap.out)}`);
    const sauThe = await probe();
    console.log(`sau thẻ: ${nhom(sauThe, ngaCua)}`);

    // 2. Tờ quyết: tập mã trên tờ = hàng đếm độc lập.
    const tepTo = join(tam, "to.json");
    const to = chay(LENH, ["--to-quyet", tepTo]);
    kiem(to.ma === 0 && /^băm tờ trống: [0-9a-f]{64}$/.test(dongCuoi(to.out)), `--to-quyet thoát ${to.ma}, dòng cuối «${dongCuoi(to.out)}»`);
    const toJson = JSON.parse(readFileSync(tepTo, "utf8"));
    const hangProbe = new Set(sauThe.filter((r) => r.status === "chua_noi" && !r.nguoi_quyet && !String(r.ly_do).startsWith("nguoi:")).map((r) => r.ma));
    const tapTo = new Set(toJson.dong.map((d) => d.ma));
    const thua = [...tapTo].filter((m) => !hangProbe.has(m)).length;
    const thieu = [...hangProbe].filter((m) => !tapTo.has(m)).length;
    kiem(thua === 0 && thieu === 0, `tập mã trên tờ lệch probe: thừa ${thua}, thiếu ${thieu}`);
    const coDx = toJson.dong.filter((d) => d.de_xuat.length).length;
    const dxDung = toJson.dong.filter((d) => d.de_xuat[0] && !d.de_xuat[0].chua_biet_tinh).length;
    console.log(`tờ quyết: ${toJson.dong.length} mã (probe ${hangProbe.size}) · theo lý do máy ${nhom(toJson.dong, (d) => d.ly_do_may)}`
      + ` · ${toJson.dong.reduce((s, d) => s + d.de_xuat.length, 0)} đề xuất, ${coDx} mã có đề xuất, ${dxDung} mã nối theo đề xuất đầu · ${to.giay.toFixed(1)} s`);

    // 3. Điền tờ, kiểm, áp.
    for (const d of toJson.dong) d.quyet = d.de_xuat[0] && !d.de_xuat[0].chua_biet_tinh ? `noi:${d.de_xuat[0].node_id}` : "tu-choi:thu";
    writeFileSync(tepTo, JSON.stringify(toJson, null, 2));
    const kq = chay(LENH, ["--kiem-quyet", tepTo]);
    const bamDien = dongCuoi(kq.out).match(/^băm tờ đã điền: ([0-9a-f]{64})$/)?.[1];
    kiem(kq.ma === 0 && bamDien, `--kiem-quyet thoát ${kq.ma}: ${kq.out.split("\n").filter((x) => x.includes("ĐỎ")).length} dòng đỏ`);
    const apTo = chay(LENH, ["--ap-quyet", tepTo, "--bam", String(bamDien), "--nguoi", NGUOI]);
    kiem(apTo.ma === 0, `--ap-quyet thoát ${apTo.ma}: ${apTo.err.split("\n")[0]}`);
    console.log(`áp tờ: kiểm ${kq.giay.toFixed(1)} s · áp ${apTo.giay.toFixed(1)} s · ${dongCuoi(apTo.out)}`);

    // 4. Soát --doi-nguoi-quyet; số khớp probe.
    const sauTo = await probe();
    const soat = chay(SOAT, ["--doi-nguoi-quyet"]);
    const soatIn = soat.out.split("\n").filter((x) => !x.startsWith("ĐỎ")).join(" | ");
    console.log(`soát: thoát ${soat.ma} · ${soat.giay.toFixed(1)} s · ${soatIn}`);
    kiem(soat.ma === 0, `soát --doi-nguoi-quyet thoát ${soat.ma}: ${soat.out.split("\n").filter((x) => x.startsWith("ĐỎ")).map((x) => x.split(":")[0]).join(", ")}`);
    const coTrangThai = Number(soat.out.match(/có trạng thái (\d+)/)?.[1]);
    kiem(coTrangThai === sauTo.length && sauTo.every((r) => r.status), `có trạng thái ${coTrangThai} ≠ số mã ≥10 tin của probe ${sauTo.length}`);
    kiem(so(soat.out, "mã chưa người quyết") === 0, `mã chưa người quyết ${so(soat.out, "mã chưa người quyết")} ≠ 0`);
    kiem(so(soat.out, "cặp noi lệch tỉnh") === 0, `cặp noi lệch tỉnh ${so(soat.out, "cặp noi lệch tỉnh")} ≠ 0`);
    kiem(so(soat.out, "cặp noi không kiểm được tỉnh") === 0, `cặp noi không kiểm được tỉnh ${so(soat.out, "cặp noi không kiểm được tỉnh")} ≠ 0`);
    console.log(`sau tờ: ${nhom(sauTo, ngaCua)}`);

    // 5. Nút đúc trong lượt (meta.rule_id là luật mới) có area_ids[1] cấp xã.
    const { rows: nutMoi } = await c.query(`
      SELECT n.id, a.region_type FROM asset_nodes n LEFT JOIN areas a ON a.id = n.area_ids[1]
       WHERE n.node_type = 'project'
         AND CASE WHEN n.meta ->> 'rule_id' ~ '^[0-9]+$' THEN (n.meta ->> 'rule_id')::bigint END > $1`, [luatTruoc.id]);
    const khongXa = nutMoi.filter((n) => n.region_type !== CAP_XA).length;
    console.log(`nút đúc trong lượt: ${nutMoi.length} · không xã cấp phường ${khongXa}`);
    kiem(khongXa === 0, `${khongXa} nút đúc trong lượt không có xã cấp phường ở area_ids[1]`);

    // 6. Mã đã nối trước lượt vẫn nối vào cùng nút.
    const sauMap = new Map(sauTo.map((r) => [r.ma, r]));
    const doi = [...noiTruoc].filter(([m, n]) => sauMap.get(m) && !(sauMap.get(m).status === "noi" && sauMap.get(m).node_id === n)).length;
    const roiNguong = [...noiTruoc.keys()].filter((m) => !sauMap.has(m)).length;
    console.log(`mã đã nối trước lượt: ${noiTruoc.size} · đổi nút hay rời trạng thái noi ${doi} · rời ngưỡng 10 tin ${roiNguong}`);
    kiem(doi === 0, `${doi} mã đã nối trước lượt không còn nối vào cùng nút`);
  } finally {
    await c.end();
    rmSync(tam, { recursive: true, force: true });
  }
  console.log(lech.length ? `do-noi-s06: ${lech.length} lệch` : "do-noi-s06: khớp");
  return lech.length ? 1 : 0;
}

doBanChep().then((m) => { process.exitCode = m; }, (e) => { console.error(e.stack ?? e.message); process.exitCode = 1; });
