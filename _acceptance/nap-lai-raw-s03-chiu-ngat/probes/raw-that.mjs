// raw-that.mjs — thân của raw-that.sh (ZC25 AC-8). Chỉ in số đếm: không chữ bài, không tên nhóm, không link, không đầu ra của bộ nạp.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { chotDbThu } from "../../../pipeline/lib/db-thu-chot.mjs";
import { KHO, MOC_0, demTuTep, dungRoot, moc } from "../../../pipeline/tests/gian-nap-lai-raw.mjs";

const URL_DB = chotDbThu({ ten: "raw-that" });
assert.ok(process.env.DB_THU_CONTAINER?.startsWith("one-invest-db-thu-"), "DB đích phải là cụm dùng một lần");
const { RAW_THAT, ZC25_GOC } = process.env;
const t0 = Date.now();
const giay = () => `${Math.round((Date.now() - t0) / 1000)}s`;
setTimeout(() => { console.error("raw-that: quá 24 phút, dừng"); process.exit(1); }, 24 * 60_000).unref();

const pg = createRequire(join(KHO, "pipeline", "package.json"))("pg");
const urlTen = (ten) => { const u = new URL(URL_DB.replace(/^postgres:/, "http:")); u.pathname = `/${ten}`; return u.href.replace(/^http:/, "postgres:"); };
const quan = new pg.Client({ connectionString: urlTen("postgres") });
await quan.connect();
await quan.query(`CREATE DATABASE oneinvest_suite_zc25_raw_cu TEMPLATE ${new URL(URL_DB.replace(/^postgres:/, "http:")).pathname.slice(1)}`);
await quan.end();

// chọn bản thu: mọi bản gốc mang tên ngày 22/11 và mọi bản bù tính tới 30/12
const goc = [];
const bu = [];
for (const tp of readdirSync(RAW_THAT)) {
  for (const t of readdirSync(join(RAW_THAT, tp))) {
    if (t.startsWith(".") || !t.includes("__zalo-agent__")) continue;
    const ngay22 = moc(t).startsWith("2026-11-22T");
    if (!ngay22 && (moc(t) < "2026-11-21" || moc(t) >= "2026-12-31")) continue;
    const m = join(RAW_THAT, tp, t, "manifest.json");
    if (!existsSync(m)) continue;
    const laBu = JSON.parse(readFileSync(m, "utf8")).coverage?.loai === "tai-bu-anh-2511";
    if (laBu) bu.push([tp, t]); else if (ngay22) goc.push([tp, t]);
  }
}
const chonBan = [...goc, ...bu];
console.log(`${goc.length} bản gốc ngày 22/11, ${bu.length} bản bù (${giay()})`);
const soHopDong = Number(/(\d+) bản bù tính tới 30\/12/.exec(readFileSync(join(KHO, "collector/docs/DATA-CONTRACT.md"), "utf8"))?.[1]);
assert.equal(bu.length, soHopDong, "số bản bù trên đĩa khác số ghi ở điều 7");

const bamRaw = () => {
  const h = createHash("sha256");
  for (const [tp, t] of chonBan) {
    const d = join(RAW_THAT, tp, t);
    for (const f of readdirSync(d, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => join(x.parentPath, x.name)).sort()) h.update(f).update(readFileSync(f));
  }
  return h.digest("hex");
};
const bamTruoc = bamRaw();
console.log(`băm raw xong (${giay()})`);

/** Nạp từ mốc 0 với trần 60 giây, chạy lại tới hết. Trả số lần bị ngắt và hai số đếm. */
async function napHet(cay, url) {
  const r = dungRoot(cay);
  for (const tp of new Set(chonBan.map(([x]) => x))) {
    mkdirSync(join(r.banThu, tp), { recursive: true });
    const ds = chonBan.filter(([x]) => x === tp).map(([, t]) => join(RAW_THAT, tp, t));
    for (let i = 0; i < ds.length; i += 200) execFileSync("/bin/cp", ["-Rpc", ...ds.slice(i, i + 200), join(r.banThu, tp)]); // -c: bản sao APFS, không tốn đĩa
  }
  r.datConTro(MOC_0);
  let ngat = 0;
  for (;;) {
    const k = await r.boc({ DATABASE_URL: url, ZALO_IMPORT_TRAN_NAP: "60" }, [], 180_000).xong;
    if (k.ma === 0) break;
    assert.equal(k.ma, 124, `tệp bọc dừng vì lý do khác trần nạp: mã ${k.ma}`);
    ngat += 1;
    assert.ok(ngat < 30, "chạy lại 30 lần chưa xong");
  }
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  const [x] = (await c.query(`SELECT count(*)::int AS bai, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(media_files) = 'array' THEN media_files ELSE '[]'::jsonb END) e WHERE e->>'file' IS NOT NULL AND e->>'error' IS NULL))::int AS co_anh,
    (SELECT count(*)::int FROM airbnb_snapshots) AS ban FROM stg_zalo_posts`)).rows;
  await c.end();
  return { ...x, ngat, tep: r.banThu };
}
const [nay, cu] = await Promise.all([napHet(KHO, URL_DB), napHet(ZC25_GOC, urlTen("oneinvest_suite_zc25_raw_cu"))]);
const dung = demTuTep(nay.tep);
console.log(`đếm từ raw trong lượt này: ${dung.bai} bài, ${dung.coAnh} bài có ảnh (số 30/12: 24850 và 17497)`);
console.log(`bộ nạp mới, ngắt ${nay.ngat} lần: ${nay.bai} bài, ${nay.co_anh} bài có ảnh, ${nay.ban}/${chonBan.length} bản thu`);
console.log(`bộ nạp cũ, ngắt ${cu.ngat} lần: ${cu.bai} bài, ${cu.co_anh} bài có ảnh, ${cu.ban}/${chonBan.length} bản thu (${giay()})`);
assert.ok(nay.ngat >= 2 && cu.ngat >= 2, "phải bị ngắt ít nhất hai lần");
assert.deepEqual([nay.bai, nay.co_anh, nay.ban], [dung.bai, dung.coAnh, chonBan.length]);
assert.ok(cu.co_anh < nay.co_anh, "đối chứng: bộ nạp cũ phải ra ít bài có ảnh hơn");
assert.equal(bamRaw(), bamTruoc, "raw bị đổi trong lúc chạy");
console.log(`raw giữ nguyên băm; xong sau ${giay()}`);
