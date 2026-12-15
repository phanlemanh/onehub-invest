#!/usr/bin/env node
// dc-ac-1-tach-khoi-bo-chung E7 — bảng phủ ca: mọi eval của mọi hồ sơ nhắc «DC-AC-1» hay «dong-chay-cloud», kèm lệnh đã giải.
// Eval nêu ca «thời gian thật» mà lệnh đi qua `npm test` của app (trực tiếp hay suite/test app_ui) → vi phạm: ca ấy nay bị bộ chung
// bỏ qua, nên eval sẽ xanh mà không đo gì.
// --thu-pha: cấy một eval giả nêu «DC-AC-1 thời gian thật» trỏ executors.suite.app_ui → phải nêu đúng eval giả.
import { readdirSync, readFileSync, existsSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..")
const yaml = createRequire(join(ROOT, "app", "package.json"))("js-yaml")
const SLUG = "dc-ac-1-tach-khoi-bo-chung"

const cfg = yaml.load(readFileSync(join(ROOT, "_acceptance", "config.yaml"), "utf8"))
/** `config:executors.a.b` → lệnh; khác → chính chuỗi. */
export function giai(cmd) {
  if (typeof cmd !== "string" || !cmd.startsWith("config:")) return { ref: null, lenh: String(cmd ?? "") }
  const ref = cmd.slice(7)
  const v = ref.split(".").reduce((o, k) => (o == null ? o : o[k]), cfg)
  return { ref, lenh: typeof v === "string" ? v : `<ref không giải được: ${ref}>` }
}

const NHAC = /DC-AC-1|dong-chay-cloud/
export function quaNpmTestApp({ ref, lenh }) {
  return /^executors\.(suite|test)\.app_ui$/.test(ref ?? "") || /cd app && npm (run )?test\b/.test(lenh) || /suite-neu-doi\.mjs app_ui\b/.test(lenh)
}

export function quet(hoSo) {
  const dong = [], vp = []
  for (const { slug, evals } of hoSo) {
    for (const e of evals) {
      const text = [e.cmd, e.expected, ...(e.paths ?? [])].map(String).join(" ")
      if (!NHAC.test(text)) continue
      const g = giai(e.cmd)
      dong.push({ slug, id: e.id, ref: g.ref ?? e.cmd, lenh: g.lenh })
      if (/thời gian thật/.test(text) && quaNpmTestApp(g)) vp.push(`${slug} ${e.id}`)
    }
  }
  return { dong, vp }
}

const hoSo = [], canhBao = [], mu = []
for (const slug of readdirSync(join(ROOT, "_acceptance"))) {
  const f = join(ROOT, "_acceptance", slug, "evals.yaml")
  if (!existsSync(f)) continue
  const tho = readFileSync(f, "utf8")
  try { hoSo.push({ slug, evals: yaml.load(tho)?.evals ?? [] }) } catch (e) {
    // Không đọc được YAML: nhắc ca thì là điểm mù → tính vi phạm (đóng khi không biết); không nhắc thì chỉ cảnh báo.
    if (NHAC.test(tho)) mu.push(slug)
    canhBao.push(`${slug}: evals.yaml không đọc được (${e.message.split("\n")[0]})${NHAC.test(tho) ? " — CÓ nhắc ca" : ", không nhắc ca"}`)
  }
}
if (process.argv.includes("--thu-pha")) hoSo.push({ slug: "ho-so-gia", evals: [{ id: "EGIA", cmd: "config:executors.suite.app_ui", expected: "exit 0; ca DC-AC-1 thời gian thật xanh" }] })

const { dong, vp: vpQuet } = quet(hoSo)
const vp = [...vpQuet, ...mu.map((s) => `${s} (evals.yaml không đọc được)`)]
for (const d of dong) console.log(`${d.slug} ${d.id} · ${d.ref} · ${d.lenh}`)
for (const c of canhBao) console.log(`# cảnh báo: ${c}`)
const nhom = (ds) => new Set(ds.map((d) => d.slug)).size
const khac = dong.filter((d) => d.slug !== SLUG)
console.log(`# bang-phu: ${nhom(dong)} hồ sơ, ${dong.length} eval (trừ hồ sơ này: ${nhom(khac)} hồ sơ, ${khac.length} eval); vi phạm ${vp.length}`)
if (vp.length) { console.error(`eval đo ca thời gian thật qua npm test của app: ${vp.join(", ")}`); process.exit(1) }
