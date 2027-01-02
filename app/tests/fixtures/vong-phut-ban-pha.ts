// vong-phut-ban-pha.ts — bản sao của bốn tệp vòng phút bị phá đúng một chỗ, để chứng minh ca thử biết đỏ. Chép ra thư mục tạm có liên kết node_modules;
// chỗ nhập lẫn nhau trỏ vào bản sao, chỗ nhập khác trỏ về mã thật.
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

const APP = path.resolve(import.meta.dirname, "../..")
const TEP = { lib: "src/lib/vong-phut-theo-ngay.ts", khoi: "src/components/ops/data-flow/vong-phut.tsx", hinh: "src/components/ops/data-flow/vong-phut-hinh.tsx", dau: "src/components/ops/data-flow/vong-phut-dau.tsx" }
type Lib = typeof import("../../src/lib/vong-phut-theo-ngay")
type Khoi = typeof import("../../src/components/ops/data-flow/vong-phut")
export type Ban = { lib: Lib; Khoi: Khoi["VongPhutKhoi"] }

export async function banPha(tep: keyof typeof TEP, cu: string, moi: string): Promise<Ban> {
  const dir = mkdtempSync(path.join(tmpdir(), "bt37-"))
  process.once("exit", () => rmSync(dir, { recursive: true, force: true }))
  symlinkSync(path.join(APP, "node_modules"), path.join(dir, "node_modules"))
  for (const [k, f] of Object.entries(TEP)) {
    let src = readFileSync(path.join(APP, f), "utf8")
    if (k === tep) { assert.equal(src.split(cu).length, 2, `chỗ phá phải có đúng một lần: ${cu}`); src = src.replace(cu, () => moi) }
    writeFileSync(path.join(dir, path.basename(f)), src.replaceAll('"@/lib/vong-phut-theo-ngay"', '"./vong-phut-theo-ngay"').replaceAll('"@/', `"${APP}/src/`))
  }
  return { lib: await import(path.join(dir, "vong-phut-theo-ngay.ts")), Khoi: (await import(path.join(dir, "vong-phut.tsx"))).VongPhutKhoi }
}
