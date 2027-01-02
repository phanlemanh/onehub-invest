// luot-thuong.mjs — thân của luot-thuong.sh (ZC25 AC-7). Chạy trong db/db-thu.sh --chay-trong; ZC25_GOC là cây của commit trước vòng.
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { chotDbThu } from "../../../pipeline/lib/db-thu-chot.mjs";
import { BO_NAP, KHO, chepBoNap, dungRoot, moc, nap, tam, vietBanThu } from "../../../pipeline/tests/gian-nap-lai-raw.mjs";

const URL_DB = chotDbThu({ ten: "luot-thuong" });
const CU = process.env.ZC25_GOC;
const pg = createRequire(join(KHO, "pipeline", "package.json"))("pg");
const urlTen = (ten) => { const u = new URL(URL_DB.replace(/^postgres:/, "http:")); u.pathname = `/${ten}`; return u.href.replace(/^http:/, "postgres:"); };
const DB_CU = "oneinvest_suite_zc25_thuong_cu";
const URL_CU = urlTen(DB_CU);
const nha = tam("zc25-thuong");

// DB thứ hai trong cùng cụm dùng một lần, chép từ DB trống của lượt
const quan = new pg.Client({ connectionString: urlTen("postgres") });
await quan.connect();
await quan.query(`CREATE DATABASE ${DB_CU} TEMPLATE ${new URL(URL_DB.replace(/^postgres:/, "http:")).pathname.slice(1)}`);
await quan.end();
const c = new pg.Client({ connectionString: URL_DB });
await c.connect();

const bai = (ts, n = 3) => Array.from({ length: n }, (_, i) => ({ id: `${ts}/${i}`, media: [`${ts}/${i}/a`, `${ts}/${i}/b`], anh: { [`${ts}/${i}/a`]: "ok", [`${ts}/${i}/b`]: i % 2 ? "timeout" : "ok" } }));
const goc = join(nha, "snapshots");
const TS = ["2026-12-01T000000000", "2026-12-01T001500000", "2026-12-01T003000000", "2026-12-01T004500000", "2026-12-01T010000000", "2026-12-01T011500000"];
const ten = TS.map((ts, i) => vietBanThu(goc, ts, [...bai(ts), ...(i ? [bai(TS[i - 1])[0]] : [])], { city: i % 2 ? "hcmc" : "hanoi" }));
const LAST = TS[1]; // hai bản đầu đã nạp

async function mot(cay, { doi = [], env = {}, phaBoc } = {}) {
  await c.query("DELETE FROM airbnb_snapshots");
  const r = dungRoot(cay, { snapshots: goc });
  try {
    if (phaBoc) {
      const tep = join(r.root, "scripts", "zalo-import-daily.sh");
      const s = readFileSync(tep, "utf8");
      assert.equal(s.split(phaBoc[0]).length, 2, "bản phá: mẫu không có đúng một chỗ");
      writeFileSync(tep, s.replace(phaBoc[0], () => phaBoc[1]));
    }
    r.datConTro(LAST);
    const k = await r.boc(env, doi).xong;
    const db = (await c.query("SELECT to_jsonb(p) AS b FROM stg_zalo_posts p ORDER BY post_id")).rows.map((x) => x.b);
    return { nap: r.dsNap(), conTro: r.conTro(), ma: k.ma, db, chu: k.chu };
  } finally {
    r.don();
  }
}
const gon = ({ nap: n, conTro, ma, db }) => ({ nap: n, conTro, ma, db });

try {
  for (const [nhan, doi] of [["lượt 15 phút", ["--luot-nhanh"]], ["lượt 00:00", []]]) {
    const cu = await mot(CU, { doi });
    const nay = await mot(KHO, { doi });
    assert.deepEqual(gon(nay), gon(cu), nhan);
    assert.deepEqual(nay.nap, ten.slice(2), `${nhan}: phải nạp đúng bốn bản mới, theo thứ tự`);
    assert.equal(nay.conTro, TS.at(-1));
    console.log(`✔ ${nhan}: cùng ${nay.nap.length} bản thu theo thứ tự, cùng con trỏ, cùng mã thoát ${nay.ma}, cùng dữ liệu bài`);

    const tran = { doi, env: { ZALO_IMPORT_TRAN_NAP: "8", NAP_CHAM: ten[3], NAP_CHAM_GIAY: "9" } };
    const [tCu, tNay] = [await mot(CU, tran), await mot(KHO, tran)];
    assert.deepEqual(gon(tNay), gon(tCu), `${nhan}, chạm trần`);
    assert.deepEqual([tNay.ma, tNay.conTro], [124, TS[3]]);
    console.log(`✔ ${nhan}, chạm trần nạp: mã 124, con trỏ dừng ở bản cuối đã nạp, như trước`);

    // bản thứ tư hỏng: dữ liệu lệch mã băm trong manifest
    const tep = join(goc, ten[4].split("__")[0], ten[4], "items-0001.json.gz");
    const giu = readFileSync(tep);
    writeFileSync(tep, Buffer.concat([giu, Buffer.from("x")]));
    try {
      const [hCu, hNay] = [await mot(CU, { doi }), await mot(KHO, { doi })];
      assert.deepEqual(gon(hNay), gon(hCu), `${nhan}, một bản hỏng`);
      assert.deepEqual([hNay.ma, hNay.conTro], [1, TS[3]], hNay.chu);
      console.log(`✔ ${nhan}, một bản nạp hỏng: mã 1, con trỏ dừng trước bản hỏng, như trước`);
    } finally {
      writeFileSync(tep, giu);
    }
  }
  const dao = await mot(KHO, { phaBoc: [`DANH_SACH=$(printf '%s\\n' "$LOC" | sort | awk`, `DANH_SACH=$(printf '%s\\n' "$LOC" | sort -r | awk`] });
  assert.notDeepEqual(dao.nap, ten.slice(2), "chiều đỏ: đảo thứ tự liệt kê mà danh sách nạp vẫn như cũ");
  console.log("✔ chiều đỏ: đảo thứ tự liệt kê thì danh sách nạp khác");

  // Giờ nạp: 200 bản thu, mỗi bản nạp bằng bộ nạp cũ vào DB cũ và bộ nạp mới vào DB mới, đổi lượt đi trước
  await c.query("DELETE FROM airbnb_snapshots");
  const gio = join(nha, "gio");
  const boCu = chepBoNap(CU, join(nha, "cu"));
  const boNay = chepBoNap(KHO, join(nha, "nay")); // cùng kiểu chép với bản cũ để so công bằng
  assert.notEqual(boNay, BO_NAP);
  const do2 = { cu: [], nay: [] };
  const bam = async (bo, dir, url) => { const t = process.hrtime.bigint(); await nap(dir, bo, { DATABASE_URL: url }); return Number(process.hrtime.bigint() - t) / 1e6; };
  for (let i = 0; i < 200; i++) {
    const ts = `2026-12-02T${String(Math.floor(i / 60)).padStart(2, "0")}${String(i % 60).padStart(2, "0")}00000`;
    const truoc = `2026-12-02T${String(Math.floor((i - 1) / 60)).padStart(2, "0")}${String((i + 59) % 60).padStart(2, "0")}00000`;
    const dir = join(gio, "hanoi", vietBanThu(gio, ts, [...bai(ts, 8), ...(i ? bai(truoc, 2) : [])]));
    const chayCu = async () => do2.cu.push(await bam(boCu, dir, URL_CU));
    const chayNay = async () => do2.nay.push(await bam(boNay, dir, URL_DB));
    if (i % 2) { await chayCu(); await chayNay(); } else { await chayNay(); await chayCu(); }
  }
  const giua = (a) => [...a].sort((x, y) => x - y)[a.length / 2];
  const [mCu, mNay] = [giua(do2.cu), giua(do2.nay)];
  console.log(`giờ nạp một bản thu, trung vị của 200 (bản cuối ${moc(ten.at(-1))}): cũ ${mCu.toFixed(0)} ms · mới ${mNay.toFixed(0)} ms · tỉ lệ ${(mNay / mCu).toFixed(3)}`);
  assert.ok(mNay <= mCu * 1.1, "nạp chậm đi quá 10%");
} finally {
  await c.end();
  rmSync(nha, { recursive: true, force: true });
}
