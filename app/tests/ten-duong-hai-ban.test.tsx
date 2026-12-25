// ten-duong-hai-ban.test.tsx — PB43-AC-6 (so-nha-khong-ra-ngoai): luật cắt số nhà của app và data-api là một, so băm từng byte.
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const ROOT = join(import.meta.dirname, "../..")
const bam = (v: Buffer | string) => createHash("sha256").update(v).digest("hex")
const soat = (a: Buffer | string, b: Buffer | string) => assert.equal(bam(a), bam(b), "PB43 hai bản ten-duong.ts lệch nhau")

test("PB43-AC-6 hai bản ten-duong.ts giống nhau từng byte", () => {
  const app = readFileSync(join(ROOT, "app/src/lib/ten-duong.ts"))
  const api = readFileSync(join(ROOT, "data-api/src/lib/ten-duong.ts"))
  assert.ok(app.length > 1000)
  soat(app, api)
  assert.throws(() => soat(app.toString("utf8").replace("Hẻm", "Hẽm"), api), /PB43 hai bản ten-duong\.ts lệch nhau/)
})
