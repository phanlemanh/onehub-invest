// so-thu-ban-pha.ts — bản sao của lib/so-thu-theo-ngay.ts bị phá đúng một chỗ, để chứng minh ca thử biết đỏ. Chép ra thư mục tạm nên chỗ nhập ./source-rights đổi thành đường tuyệt đối.
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

const GOC = path.resolve(import.meta.dirname, "../../src/lib/so-thu-theo-ngay.ts")
export async function banPha(cu: string, moi: string): Promise<typeof import("../../src/lib/so-thu-theo-ngay")> {
  const src = readFileSync(GOC, "utf8")
  assert.equal(src.split(cu).length, 2, `chỗ phá phải có đúng một lần: ${cu}`)
  const tep = path.join(mkdtempSync(path.join(tmpdir(), "bt34-")), "ban-pha.ts")
  writeFileSync(tep, src.replace(cu, () => moi).replace('"./source-rights"', () => JSON.stringify(path.join(path.dirname(GOC), "source-rights.ts"))))
  return import(tep)
}
