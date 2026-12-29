// khong-cham.mts — DA83 E9: nhánh không thêm migration, không thêm câu ghi nào vào asset_nodes; làm tươi sổ không đổi một byte của
// asset_nodes. Chạy: bash _acceptance/phan-khu-thay-cum/rang/chay.sh khong-cham
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

import { GOC, lamTuoi, pg, soThat, URL_LUOT } from "./chung.mts"

const git = (...a: string[]) => execFileSync("git", a, { cwd: GOC, encoding: "utf8", maxBuffer: 1 << 28 })
const LA_TEST = /(^|\/)tests?\/|\.(test|itest)\./
const GHI_NUT = /\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM|ALTER\s+TABLE|TRUNCATE)\b[^;]*\basset_nodes\b/i

/** Các dòng phạm luật của một diff: tệp dưới db/migrations, câu ghi vào asset_nodes ở dòng thêm của mã ngoài test. */
function soat(diff: string): string[] {
  let tep = ""
  return diff.split("\n").flatMap((d) => {
    if (d.startsWith("+++ ") || d.startsWith("--- ")) {
      const t = d.slice(4).replace(/^[ab]\//, "")
      if (t === "/dev/null") return []
      const lan = t !== tep
      tep = t
      return lan && t.startsWith("db/migrations/") ? [`migration: ${t}`] : []
    }
    return d.startsWith("+") && !LA_TEST.test(tep) && !tep.startsWith("_acceptance/") && !tep.startsWith("docs/") && GHI_NUT.test(d) ? [`${tep}: ${d.slice(1).trim()}`] : []
  })
}

test("DA83-khong-cham/diff: không migration, không câu ghi asset_nodes; diff mẫu có UPDATE thì đỏ đúng dòng", (t) => {
  const goc = git("merge-base", "HEAD", "origin/main").trim()
  const diff = git("diff", "-U0", goc, "HEAD")
  t.diagnostic(`so với ${goc.slice(0, 9)}: ${diff.split("\n").filter((d) => d.startsWith("+++ ")).length} tệp`)
  assert.deepEqual(soat(diff), [])
  const mau = "--- a/pipeline/x.mjs\n+++ b/pipeline/x.mjs\n@@ -0,0 +1 @@\n+await c.query(\"UPDATE asset_nodes SET name = $1\")\n--- /dev/null\n+++ b/db/migrations/999_x.sql\n+SELECT 1;"
  assert.deepEqual(soat(mau), ['pipeline/x.mjs: await c.query("UPDATE asset_nodes SET name = $1")', "migration: db/migrations/999_x.sql"])
})

test("DA83-khong-cham/bam: băm asset_nodes trước và sau khi làm tươi sổ bằng nhau", async (t) => {
  const c = new pg.Client({ connectionString: URL_LUOT })
  await c.connect()
  try {
    if ((await c.query("SELECT to_regclass('danh_ba_so_du_an') IS NULL AS thieu")).rows[0].thieu) await c.query(readFileSync(join(GOC, "db/migrations/180_so_du_an_cong_khai.sql"), "utf8"))
    const bam = async () => (await c.query("SELECT count(*)::int AS n, md5(string_agg(n::text, '|' ORDER BY id)) AS m FROM asset_nodes n")).rows[0] as { n: number; m: string }
    const truoc = await bam()
    const so = await lamTuoi(c, soThat)
    const sau = await bam()
    t.diagnostic(`${truoc.n} nút · md5 ${truoc.m} → ${sau.m} · sổ ${so.size} dòng`)
    assert.ok(truoc.n > 500)
    assert.deepEqual(sau, truoc)
    await c.query("BEGIN")
    await c.query("UPDATE asset_nodes SET name = name || ' ' WHERE id = (SELECT min(id) FROM asset_nodes)")
    assert.notEqual((await bam()).m, truoc.m, "chiều đỏ: đổi một tên mà băm không đổi")
    await c.query("ROLLBACK")
  } finally {
    await c.end()
  }
})
