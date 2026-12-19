// E5/AC-5 — phần BỘ NẠP (ma-album-s03): chạy trên DB THỬ (executor dựng bằng
// db/db-thu.sh oneinvest_album_s03). Cột album_meta do test tự ADD IF NOT
// EXISTS hai lần (mô phỏng migration 077 idempotent — tệp 077 thuộc làn
// Claude); snapshot sinh bằng SnapshotWriter THẬT của collector (bản build
// dist); nạp bằng cách gọi pipeline/import-airbnb.mjs đúng như
// zalo-import-daily.sh chạy thật (tiến trình con, argv = thư mục snapshot).
// S4 vòng 2: gọi THẬT cả hai bộ nạp (import-airbnb, import-chotot) trên số schemaVersion mới, và transform S03 (runTransformZalo)
// trên bản chép, trong BEGIN…ROLLBACK — so số dòng và giá trị tin S03 khi có và khi không có album_meta.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "../..");
const NAP = join(REPO, "pipeline/import-airbnb.mjs");
const NAP_S06 = join(REPO, "pipeline/import-chotot.mjs");
// root repo không có node_modules — pipeline mượn pg từ checkout chính (bẫy đã ghi)
const pg = await import("/Users/manhphan/dev/onehub-invest/pipeline/node_modules/pg/lib/index.js").then((m) => m.default ?? m);
const { SnapshotWriter, KENH_TIN_SCHEMA_VERSION } = await import(join(REPO, "collector/dist/core/storage.js"));

// P0 (claudedp-0511-20): KHÔNG đọc DATABASE_URL (shell hai làn export trỏ DB
// THẬT oneinvest) — biến riêng + chặn cứng tên DB thử trước MỌI câu lệnh,
// vì itest ALTER/DROP cột: chạy nhầm là xoá cột thật sau khi 077 đã áp.
const DB = process.env.ALBUM_ITEST_DB ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_album_s03";
if (!/_album_s03$/.test(new URL(DB.replace("postgres://", "http://")).pathname.split("/").pop() ?? "")) {
  console.error("album-meta-nap: ALBUM_ITEST_DB phải là DB thử oneinvest_*_album_s03 — từ chối chạy trên DB khác");
  process.exit(2);
}
const c = new pg.Client({ connectionString: DB });

const ALBUM = { group_layout_id: "g-777", id_in_group: "5", total_item_in_group: 2 };

function tinAnhAlbum(ts) {
  return {
    source: "zalo-agent",
    sourceId: `album-${ts}`,
    kind: "post",
    fetchedAt: new Date(ts).toISOString(),
    payload: { text: `anh-album-${ts}.jpg`, group: "NhomX", agent_id: "t", senderName: null, senderId: "1", conversationId: "9", media: null },
    meta: { city: "hanoi", agent: "t", group: "NhomX", ts: new Date(ts).toISOString(), albumMeta: { ...ALBUM } },
  };
}
function tinCu(ts) {
  return {
    source: "zalo-agent",
    sourceId: `cu-${ts}`,
    kind: "post",
    fetchedAt: new Date(ts).toISOString(),
    payload: { text: `tin-cu-${ts}`, group: "NhomX", agent_id: "t" },
    meta: { city: "hanoi", agent: "t", group: "NhomX", ts: new Date(ts).toISOString() },
  };
}
async function sinhSnapshot(items, schemaVersion, source = "zalo-agent") {
  const root = mkdtempSync(join(tmpdir(), "mas3-snap-"));
  const w = new SnapshotWriter(root, "hanoi", source, { schemaVersion });
  await w.write(items);
  await w.finalize({ failed: 0 });
  return { root, dir: join(root, "hanoi", w.snapshotId) };
}
function nap(dir, tep = NAP) {
  const r = spawnSync(process.execPath, [tep, dir], { encoding: "utf8", timeout: 120_000, env: { ...process.env, DATABASE_URL: DB } }); // bộ nạp con nhận ĐÚNG biến DB-thử
  return { rc: r.status, out: (r.stdout || "") + (r.stderr || "") };
}
/** Một tin kênh S06 tối thiểu cho bộ nạp thứ hai; list_id bịa, xoá khi xong. */
const LIST_ID = 990777001;
const tinS06 = (ts) => ({
  source: "chotot-ads", sourceId: String(LIST_ID), kind: "listing", fetchedAt: new Date(ts).toISOString(),
  payload: { list_id: LIST_ID, region_v2: 12000, category: 1010, type: "s", subject: "tin thử E5", price: 1 }, meta: { city: "hanoi" },
});
const demBai = async () => Number((await c.query("SELECT count(*) FROM stg_zalo_posts")).rows[0].count);
/** Số dòng và băm giá trị mọi tin S03 (trừ updated_at). */
const dauS03 = async () => (await c.query(`SELECT count(*)::int AS n,
    md5(coalesce(string_agg(md5((to_jsonb(r) - 'updated_at')::text), '' ORDER BY r.offer_id), '')) AS bam
  FROM sale_offer_records r WHERE r.source = 'S03'`)).rows[0];
async function imLang(fn) {
  const giu = [console.log, console.warn];
  console.log = console.warn = () => {};
  try { return await fn(); } finally { [console.log, console.warn] = giu; }
}
const albumCua = async (postId) =>
  (await c.query("SELECT album_meta FROM stg_zalo_posts WHERE post_id = $1", [postId])).rows[0]?.album_meta;

test("E5: 077-idempotent + nạp album_meta đúng + hai bộ nạp nhận số mới + transform S03 không đổi + snapshot cũ NULL + DB thiếu cột vẫn nạp", async () => {
  await c.connect();
  // dọn dấu vết lần chạy trước (nạp lại idempotent vẫn phải pass cả khi có sẵn)
  await c.query("DELETE FROM stg_zalo_posts WHERE post_id LIKE 'album-%' OR post_id LIKE 'cu-%'");
  // (1) cột như 077: nếu migration thật có trên nhánh thì ÁP ĐÚNG TỆP ĐÓ hai
  // lần (idempotent như AC-5), không thì ADD IF NOT EXISTS mô phỏng (077 của
  // làn Claude chưa gộp xuống đây)
  const fs = await import("node:fs");
  const mig = fs.readdirSync(join(REPO, "db/migrations")).filter((f) => /^077_.*\.sql$/.test(f))[0];
  const psql = (f) => spawnSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", "one-invest-db",
    "psql", "-U", "oneinvest", "-h", "localhost", "-d", DB.split("/").pop(), "-v", "ON_ERROR_STOP=1", "-f", "-"],
    { input: fs.readFileSync(join(REPO, "db/migrations", f)), encoding: "utf8", timeout: 60_000 });
  for (let i = 0; i < 2; i++) {
    if (mig) {
      const r = psql(mig);
      if (r.status !== 0) throw new Error(`áp 077 thật (${mig}) lần ${i + 1} lỗi: ${(r.stderr || "").slice(0, 200)}`);
    } else {
      await c.query("ALTER TABLE stg_zalo_posts ADD COLUMN IF NOT EXISTS album_meta jsonb");
    }
  }
  // (2) SnapshotWriter THẬT sinh snapshot v6 có meta.albumMeta → cột đúng
  const tsA = Date.now();
  const s1 = await sinhSnapshot([tinAnhAlbum(tsA), tinCu(tsA)], KENH_TIN_SCHEMA_VERSION);
  const r1 = nap(s1.dir);
  assert.equal(r1.rc, 0, `nạp snapshot 6 rc=0 (out: ${r1.out.slice(0, 300)})`);
  const am = await albumCua(`album-${tsA}`);
  assert.ok(am && am.group_layout_id === ALBUM.group_layout_id && am.id_in_group === ALBUM.id_in_group && am.total_item_in_group === ALBUM.total_item_in_group, `cột album_meta đúng giá trị (${JSON.stringify(am)})`);
  assert.equal(await albumCua(`cu-${tsA}`), null, "tin không albumMeta → album_meta IS NULL");
  // nạp LẦN HAI cùng snapshot (bộ nạp đọc số schemaVersion mới nhận lại):
  const r1b = nap(s1.dir);
  assert.equal(r1b.rc, 0, "nạp lại snapshot 6 rc=0 (idempotent)");
  const nSau = Number((await c.query("SELECT count(*) FROM stg_zalo_posts WHERE post_id IN ($1,$2)", [`album-${tsA}`, `cu-${tsA}`])).rows[0].count);
  assert.equal(nSau, 2, "số bài không nhân đôi");
  // (3) snapshot CŨ (v4, không albumMeta) vẫn nạp; bài mới của nó album_meta NULL
  const tsB = tsA + 1;
  const s2 = await sinhSnapshot([tinCu(tsB)], 4);
  const r2 = nap(s2.dir);
  assert.equal(r2.rc, 0, "nạp snapshot v4 rc=0");
  assert.equal(await albumCua(`cu-${tsB}`), null, "bài từ snapshot cũ → album_meta IS NULL");
  const nB = await demBai();
  assert.equal(nap(s2.dir).rc, 0, "nạp lại snapshot v4 rc=0");
  assert.equal(await demBai(), nB, "nạp lại snapshot cũ: số bài không đổi");
  // (3b) bộ nạp THỨ HAI nhận số mới; cả hai bộ nạp từ chối số chưa hỗ trợ (chiều đỏ)
  const s4 = await sinhSnapshot([tinS06(tsA)], KENH_TIN_SCHEMA_VERSION, "chotot-ads");
  const r4 = nap(s4.dir, NAP_S06);
  assert.equal(r4.rc, 0, `bộ nạp thứ hai nhận schemaVersion ${KENH_TIN_SCHEMA_VERSION} (out: ${r4.out.slice(0, 300)})`);
  const n4 = Number((await c.query("SELECT count(*) FROM stg_chotot_ads WHERE list_id = $1", [LIST_ID])).rows[0].count);
  assert.equal(n4, 1, "bộ nạp thứ hai ghi đúng một dòng");
  const s5 = await sinhSnapshot([tinCu(tsA + 9)], 999);
  const s6 = await sinhSnapshot([tinS06(tsA)], 999, "chotot-ads");
  for (const [ten, r] of [["import-airbnb", nap(s5.dir)], ["import-chotot", nap(s6.dir, NAP_S06)]]) {
    assert.notEqual(r.rc, 0, `${ten} phải từ chối schemaVersion 999`);
    assert.match(r.out, /schemaVersion 999 chưa hỗ trợ/, `${ten}: từ chối đúng lý do`);
  }
  await c.query("DELETE FROM stg_chotot_ads WHERE list_id = $1", [LIST_ID]);
  // (3c) transform S03 thật: cùng dữ liệu, chỉ khác album_meta → số dòng và giá trị tin S03 không đổi
  const { runTransformZalo } = await import(join(REPO, "pipeline/transform-zalo.mjs"));
  await c.query("BEGIN");
  try {
    const chay = () => imLang(() => runTransformZalo(c));
    await c.query("UPDATE stg_zalo_posts SET album_meta = NULL");
    await chay(); // lượt đầu đưa bản chép về trạng thái ổn định
    await chay();
    const khong = await dauS03();
    assert.ok(khong.n > 0, "phép đo mù: bản chép không có tin S03 nào");
    await chay();
    assert.deepEqual(await dauS03(), khong, "đối chứng: chạy lại transform trên cùng dữ liệu phải ra y hệt");
    const { rowCount } = await c.query("UPDATE stg_zalo_posts SET album_meta = $1", [JSON.stringify(ALBUM)]);
    assert.ok(rowCount > 0, "phép đo mù: không bài nào được gắn album_meta");
    await chay();
    assert.deepEqual(await dauS03(), khong, "transform S03: số dòng hay giá trị tin đổi khi bài có album_meta");
    // chiều đỏ: đổi chữ mọi bài của một tin S03 → phép so phải thấy
    const { rows: [tin] } = await c.query(`SELECT post_ids FROM sale_offer_records
      WHERE source = 'S03' AND retired_at IS NULL AND cardinality(post_ids) > 0 ORDER BY offer_id LIMIT 1`);
    assert.ok(tin, "phép đo mù: không có tin S03 sống nào mang bài");
    await c.query("UPDATE stg_zalo_posts SET text = 'chữ đã đổi, không còn giá' WHERE post_id = ANY($1::text[])", [tin.post_ids]);
    await chay();
    assert.notDeepEqual(await dauS03(), khong, "chiều đỏ: đổi chữ bài mà phép so vẫn bằng");
  } finally {
    await c.query("ROLLBACK");
  }
  // (4) DB CHƯA có 077 (DROP cột) → snapshot 6 vẫn nạp + cảnh báo, không mất bài
  await c.query("ALTER TABLE stg_zalo_posts DROP COLUMN IF EXISTS album_meta");
  const tsC = tsA + 2;
  const s3 = await sinhSnapshot([tinAnhAlbum(tsC)], KENH_TIN_SCHEMA_VERSION);
  const r3 = nap(s3.dir);
  assert.equal(r3.rc, 0, "DB thiếu cột: nạp rc=0 (không dừng chuỗi)");
  assert.ok(r3.out.includes("WARN"), `in cảnh báo (out: ${r3.out.slice(0, 200)})`);
  const nC = Number((await c.query("SELECT count(*) FROM stg_zalo_posts WHERE post_id = $1", [`album-${tsC}`])).rows[0].count);
  assert.equal(nC, 1, "bài vẫn vào stg dù bỏ trường");
  // dọn: trả lại cột cho lần chạy kế (nếu lượt chấm chạy cùng DB)
  await c.query("ALTER TABLE stg_zalo_posts ADD COLUMN IF NOT EXISTS album_meta jsonb");
  for (const s of [s1, s2, s3, s4, s5, s6]) rmSync(s.root, { recursive: true, force: true });
  await c.end();
});
