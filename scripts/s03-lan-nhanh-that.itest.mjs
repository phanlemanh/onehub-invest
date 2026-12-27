// bash db/db-thu.sh oneinvest_suite_pl22l --chay-trong node --test scripts/s03-lan-nhanh-that.itest.mjs
// PL22 duong-theo-tung-tin E9 phần hai (AC-7): tệp bọc nạp S03 THẬT (scripts/zalo-import-daily.sh) với bộ nạp và bộ dựng tin thật, trên cụm PostGIS
// dùng một lần. Cây tạm: tệp bọc chép nguyên, pipeline/ là liên kết tới từng mục thật trừ logs/ và bước model đọc (bước giả, dừng tới khi được thả).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pg = createRequire(path.join(REPO, "pipeline/package.json"))("pg");
const URL_DB = process.env.DATABASE_URL ?? "";
const GOC = mkdtempSync(path.join(realpathSync(tmpdir()), "s03-that-"));
const THA = path.join(GOC, ".di-tiep");
const DUNG = path.join(GOC, ".dang-dung");
const TS = (n) => `2026-12-26T0${n}0000000Z`;
let c;

const that = (...p) => path.join(GOC, ...p);
function snapshot(n, bai) {
  const id = `hanoi__zalo-agent__${TS(n)}`;
  const d = that("collector/snapshots/hanoi", id);
  mkdirSync(d, { recursive: true });
  const buf = gzipSync(JSON.stringify(bai.map(([sourceId, text]) => ({ source: "zalo-agent", sourceId, kind: "post", fetchedAt: `2026-12-26T0${n}:00:00Z`,
    payload: { text, group: "Nhóm PL22", senderId: "u-pl22", senderName: "Người thử", agent_id: "openclaw-hook" }, meta: {} }))));
  writeFileSync(path.join(d, "items-0001.json.gz"), buf);
  writeFileSync(path.join(d, "manifest.json"), JSON.stringify({ schemaVersion: 5, snapshotId: id, city: "hanoi", source: "zalo-agent",
    finishedAt: `2026-12-26T0${n}:00:00Z`, files: [{ name: "items-0001.json.gz", sha256: createHash("sha256").update(buf).digest("hex") }] }));
  return id;
}

before(async () => {
  assert.ok(URL_DB, "thiếu DATABASE_URL — chạy qua db/db-thu.sh --chay-trong");
  c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
  assert.equal((await c.query("SELECT count(*)::int AS n FROM stg_zalo_posts")).rows[0].n, 0, "DB đã có bài S03: chỉ chạy trên cụm dùng một lần");
  await c.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('test:pl22', 'phat-bieu:cat-chuyen', 'local', '{}'), ('test:pl22', 's03:lan-nhanh', 'local', '{\"che_do\":\"nap\"}')");
  for (const d of ["scripts/lib", "pipeline/logs", "agent/scripts"]) mkdirSync(that(d), { recursive: true });
  for (const f of ["scripts/zalo-import-daily.sh", "scripts/s03-nhip-15.sh", "scripts/lib/job-step.sh"]) copyFileSync(path.join(REPO, f), that(f));
  for (const t of readdirSync(path.join(REPO, "pipeline"))) {
    if (!["logs", "doc-gop-hang-ngay.sh"].includes(t)) symlinkSync(path.join(REPO, "pipeline", t), that("pipeline", t));
  }
  writeFileSync(that("pipeline/doc-gop-hang-ngay.sh"), `#!/bin/bash\n: > "${DUNG}"\nuntil [ -f "${THA}" ]; do sleep 0.2; done\n`);
  symlinkSync(realpathSync(path.join(REPO, "agent/node_modules")), that("agent/node_modules"));
  writeFileSync(that("agent/scripts/enrich-run.ts"), "");
  writeFileSync(that("pipeline/logs/apify-daily.state"), "2026-12-25T000000000Z\n");
});
after(async () => { writeFileSync(THA, ""); await c?.end(); rmSync(GOC, { recursive: true, force: true }); });

function khoi(tep, ...co) {
  const p = spawn("/bin/bash", [that(tep), ...co], { cwd: GOC, env: { ...process.env, DATABASE_URL: URL_DB } });
  let chu = "";
  for (const o of [p.stdout, p.stderr]) o.on("data", (d) => { chu += d; });
  return new Promise((ok) => p.on("close", (code) => ok({ code, chu })));
}
const baiCuaTin = async () => (await c.query("SELECT unnest(post_ids) AS p FROM sale_offers WHERE source = 'S03' ORDER BY 1")).rows.map((r) => r.p);
const xong = (r) => { assert.equal(r.code, 0, r.chu.slice(-1500)); assert.doesNotMatch(r.chu, /JOB FAIL|BỎ LƯỢT|bỏ lượt/, r.chu.slice(-1500)); };

test("PL22-AC-7/that: lượt đêm đứng ở bước model đọc, lượt nhanh nạp tin mới; lượt đêm đi tiếp xong thì tin mới còn sống, mỗi snapshot vào đúng một lần", async () => {
  const s1 = snapshot(1, [["p1", "Bán căn hộ chung cư 2 phòng ngủ 71.3m2 giá 3.95 tỷ tầng 12"], ["p2", "Bán căn hộ chung cư 3 phòng ngủ 88.1m2 giá 5.15 tỷ"]]);
  const dem = khoi("scripts/zalo-import-daily.sh");
  for (let i = 0; !existsSync(DUNG); i++) {
    assert.ok(i < 900, "lượt đêm không tới được bước model đọc sau 3 phút");
    await new Promise((ok) => setTimeout(ok, 200));
  }
  assert.deepEqual(await baiCuaTin(), ["p1", "p2"]);
  const s2 = snapshot(2, [["p3", "Bán căn hộ chung cư 1 phòng ngủ 45.5m2 giá 2.2 tỷ"]]);
  const nhanh = await khoi("scripts/zalo-import-daily.sh", "--luot-nhanh");
  xong(nhanh);
  assert.match(nhanh.chu, /^LƯỢT NHANH S03 xong .* tin ghi 1 /m);
  assert.deepEqual(await baiCuaTin(), ["p1", "p2", "p3"], "tin mới chưa vào kho trong lúc lượt đêm còn đọc");
  writeFileSync(THA, "");
  const d = await dem;
  xong(d);
  assert.match(d.chu, /^ĐỐI SOÁT ĐÊM S03: 0 tin khác /m);
  assert.deepEqual(await baiCuaTin(), ["p1", "p2", "p3"], "lượt đêm đi tiếp làm mất tin mới");
  const nap = [...`${d.chu}\n${nhanh.chu}`.matchAll(/^manifest ok: (\S+)/gm)].map((m) => m[1]).sort();
  assert.deepEqual(nap, [s1, s2]);
  assert.equal(readFileSync(that("pipeline/logs/apify-daily.state"), "utf8").trim(), TS(2));
});

test("PL22-AC-7/that-nhip-15: ba bước 15 phút chạy trọn trên cùng DB, không bước nào hỏng", async () => {
  const r = await khoi("scripts/s03-nhip-15.sh");
  xong(r);
  assert.deepEqual([...r.chu.matchAll(/^JOB STEP \[s03-nhip-15\] bước (\S+) mã 0 /gm)].map((m) => m[1]), ["transform-media", "refresh-bait-gap", "xep-hang-gia"]);
});

test("PL22-AC-7/that-khoa-db: bước nhịp 15 phút giữ dòng tin một lúc thì lượt nhanh chờ rồi vẫn ghi xong; giữ quá trần chờ thì bỏ lượt, lượt kế ghi nốt", async () => {
  const giaP1 = async () => (await c.query("SELECT price_vnd::float8 AS g FROM sale_offers WHERE 'p1' = ANY (post_ids)")).rows[0].g;
  const giu = new pg.Client({ connectionString: URL_DB });
  await giu.connect();
  try {
    // Cùng dạng khoá với bước giá mồi: một giao dịch sửa mọi dòng tin S03 rồi còn mở.
    const giuDong = async () => { await giu.query("BEGIN"); assert.ok((await giu.query("UPDATE sale_offer_records SET stories = stories WHERE source = 'S03'")).rowCount >= 3); };
    snapshot(3, [["p1", "Bán căn hộ chung cư 2 phòng ngủ 71.3m2 giá 3.75 tỷ tầng 12"]]);
    await giuDong();
    let xongRoi = false;
    const cho = khoi("scripts/zalo-import-daily.sh", "--luot-nhanh").finally(() => { xongRoi = true; });
    let doi = 0;
    for (let i = 0; !doi && i < 600; i++) {
      await new Promise((ok) => setTimeout(ok, 100));
      doi = (await c.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'")).rows[0].n;
    }
    assert.ok(doi > 0 && !xongRoi, "lượt nhanh không gặp khoá: ca không đo gì");
    await giu.query("COMMIT");
    xong(await cho);
    assert.equal(await giaP1(), 3.75e9);

    snapshot(4, [["p1", "Bán căn hộ chung cư 2 phòng ngủ 71.3m2 giá 3.55 tỷ tầng 12"]]);
    await giuDong();
    process.env.S03_NHANH_LOCK_TIMEOUT = "1s";
    const bo = await khoi("scripts/zalo-import-daily.sh", "--luot-nhanh");
    delete process.env.S03_NHANH_LOCK_TIMEOUT;
    await giu.query("COMMIT");
    assert.equal(bo.code, 0, bo.chu.slice(-1500));
    assert.match(bo.chu, /BỎ LƯỢT \[zalo-import-daily\] bước transform-zalo/);
    assert.equal(await giaP1(), 3.75e9);
    xong(await khoi("scripts/zalo-import-daily.sh", "--luot-nhanh"));
    assert.equal(await giaP1(), 3.55e9, "lượt kế không ghi nốt phần bị bỏ");
  } finally {
    delete process.env.S03_NHANH_LOCK_TIMEOUT;
    await giu.end();
  }
});
