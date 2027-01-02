// so-chu.mjs — TV19 E6: chữ nhìn thấy của ba trang, trước và sau khi sửa mã, trên cùng dữ liệu giả và cùng giờ. Chỉ chạy cho hồ sơ này, không vào `npm test`.
// `--chup <sha>`: ghi bản chụp `chu-truoc.json`, chỉ dùng trên mã chưa sửa. Tên nguồn trong chữ đổi thành dấu chỗ «⟦S0x⟧» trước khi ghi và trước khi so.
import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"

import { APP, che, dungBaTrang } from "../../../app/tests/helpers/dung-trang-ops.mjs"

const { JSDOM } = createRequire(`${APP}/package.json`)("jsdom")
const TEP = new URL("./chu-truoc.json", import.meta.url)
const CA = [["cloud", "moi"], ["cloud", "cu"], ["cloud", "chua-co"], ["may-thu", "moi"]]
/** Câu duy nhất được đổi, ở trang Nguồn trên cloud. */
const CAU_CU = "Quản trị nguồn: tài khoản ⟦S03⟧, nhóm thu — chỉ quyền quản trị, không đồng bộ lên máy chủ."
const CAU_MOI = "Quản trị nguồn: tài khoản thu, nhóm thu — chỉ quyền quản trị, không đồng bộ lên máy chủ."

/** Từng đoạn chữ theo thứ tự trên trang, kèm nhãn trợ năng. */
function chu(html) {
  const { document, NodeFilter } = new JSDOM(html).window
  document.querySelectorAll("script, style, template").forEach((e) => e.remove())
  const ra = []
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  while (w.nextNode()) {
    const n = w.currentNode
    const t = n.nodeType === 3 ? [n.data] : ["aria-label", "title", "placeholder"].map((a) => n.getAttribute(a) ?? "")
    for (const x of t) if (x.trim()) ra.push(che(x.replace(/\s+/g, " ").trim()))
  }
  return ra
}

const ra = {}
await Promise.all(CA.map(async ([cheDo, tin]) => {
  const r = await dungBaTrang({ lop: "html", cheDo, tin })
  if (r.loi.length) throw new Error(`dữ liệu giả thiếu: ${r.loi.join(" · ")}`)
  for (const [t, { buf, loi }] of Object.entries(r.trang)) {
    if (loi.length) throw new Error(`${t} · ${cheDo} · ${tin} dựng lỗi: ${loi[0]}`)
    ra[`${t} · ${cheDo} · ${tin}`] = chu(buf)
  }
}))

const i = process.argv.indexOf("--chup")
if (i > 0) {
  const khoa = Object.keys(ra).sort()
  writeFileSync(TEP, `{"sha":${JSON.stringify(process.argv[i + 1])},"chu":{\n${khoa.map((k) => `${JSON.stringify(k)}:${JSON.stringify(ra[k])}`).join(",\n")}\n}}\n`)
  console.log(`đã chụp ${khoa.length} trang, ${khoa.reduce((n, k) => n + ra[k].length, 0)} đoạn chữ`)
} else {
  const { sha, chu: truoc } = JSON.parse(readFileSync(TEP, "utf8"))
  const khac = []
  let doan = 0, doi = 0
  for (const k of new Set([...Object.keys(truoc), ...Object.keys(ra)])) {
    const a = truoc[k] ?? [], b = ra[k] ?? []
    if (a.length !== b.length) khac.push(`${k}: ${a.length} đoạn chữ trước, ${b.length} đoạn sau`)
    a.forEach((x, j) => {
      doan++
      if (x === b[j]) return
      if (k.startsWith("Nguồn · cloud") && x === CAU_CU && b[j] === CAU_MOI) doi++
      else khac.push(`${k}, đoạn ${j + 1}: «${x.slice(0, 90)}» → «${(b[j] ?? "").slice(0, 90)}»`)
    })
  }
  if (doi !== 3) khac.push(`câu mô tả trang Nguồn trên cloud đổi ${doi}/3 trạng thái bản tin`)
  for (const x of khac.slice(0, 12)) console.error(`TV19-AC-6 chữ khác: ${x}`)
  console.log(`so với main ${sha.slice(0, 9)}: ${Object.keys(truoc).length} trang, ${doan} đoạn chữ, khác ${khac.length} chỗ ngoài câu mô tả, câu mô tả đổi ${doi}/3`)
  process.exit(khac.length ? 1 : 0)
}
