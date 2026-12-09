// registry-nguon-chua-noi.test.tsx — hồ sơ _acceptance/bang-noi-ma-du-an (DA3), ca «BN-AC-8» (E8): ô «Mã nguồn chưa nối» ở
// /ops/registry đếm thêm S07, S16; S09 theo tập DA42 (v_s09_db_du_an) và project_links S09 do DA42 ghi — DA3 không ghi S09; mã chỉ
// có ở tập cũ (v_s09_du_an_moi) và S10 (không có vị trí) hiện dòng riêng, không cộng vào ô (Hỏi-3, Mạnh duyệt 28/11). Chạy trên DB của riêng
// lượt (db/db-thu.sh oneinvest_suite_* --chay) — bản chép DB máy thu — trong một giao dịch ROLLBACK; dòng nối dựng bằng chính apThe
// của pipeline (không chèn tay khuôn bên đọc). Chiều đỏ: bản chép registry-view.tsx cộng mọi nguồn thì ô dư đúng số chưa nối của S10.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import pg from "pg"
import { renderToStaticMarkup } from "react-dom/server"

import { docBanGhi } from "../../pipeline/lib/ban-ghi-nguon.mjs"
import { apThe, dungThe } from "../../pipeline/noi-du-an-nguon.mjs"
import { oSo, RegistryView } from "../src/components/ops/registry/registry-view"
import { docDanhBa, DONG_RIENG, type DanhBa, type TongDanhBa } from "../src/lib/ops/registry/doc"

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
// Bản đột biến đặt trong app/tests (khuôn RS8 của DA55) để còn tìm được node_modules của app; xoá khi xong.
const TAM = join(APP, "tests", `.da3-o-man-${process.pid}`)
// Thư mục tạm chỉ dựng khi ghi bản đột biến (ca bị bỏ qua trên CI không để lại thư mục).
const URL_DB = process.env.DATABASE_URL ?? ""
const c = new pg.Client({ connectionString: URL_DB })

let truoc: DanhBa
let sau: DanhBa

before(async () => {
  assert.match(new URL(URL_DB).pathname, /^\/oneinvest_suite_[a-z0-9_]+$/, "BN-AC-8 chỉ chạy trên DB của riêng lượt oneinvest_suite_*")
  await c.connect()
  await c.query("BEGIN")
  truoc = await docDanhBa(c)
  for (const nguon of ["S07", "S10", "S16"]) {
    const the = await dungThe(c, nguon)
    await apThe(c, { nguon, bam: the.bam, nguoi: "thu-bn-ac-8", giaoDich: "ngoai" })
  }
  sau = await docDanhBa(c)
})
after(async () => {
  await c.query("ROLLBACK").catch(() => {})
  await c.end().catch(() => {})
  rmSync(TAM, { recursive: true, force: true })
})

const dem = async (sql: string) => Number((await c.query(sql)).rows[0].n)
const TAP_CU = DONG_RIENG["S09:tap-cu"].lyDo
const dong = (d: DanhBa, s: string) => d.tong.danhMuc.find((x) => x.source === s && x.lyDoRieng !== TAP_CU)
const dongTapCu = (d: DanhBa) => d.tong.danhMuc.find((x) => x.lyDoRieng === TAP_CU)

test("BN-AC-8 S07, S16 co dong, da nap bang tap ban ghi, da noi bang project_links", async () => {
  const s07 = dong(sau, "S07")!, s16 = dong(sau, "S16")!
  assert.equal(s07.daNap, await dem(`SELECT count(*) AS n FROM (SELECT pj_id FROM stg_s07_project_card UNION SELECT pj_id FROM stg_s07_project) x`))
  assert.equal(s07.daNoi, await dem(`SELECT count(*) AS n FROM project_links WHERE source = 'S07' AND status = 'noi'`))
  assert.equal(s16.daNoi, await dem(`SELECT count(*) AS n FROM project_links WHERE source = 'S16' AND status = 'noi'`))
  // S16 đã nạp, chưa nối (S4 vòng 3): đếm độc lập từ tập bản ghi bộ chuyển DA3 đọc (docBanGhi của pipeline), không từ SQL của doc.ts.
  const maS16 = new Set((await docBanGhi(c, "S16")).map((b: { ma: string }) => b.ma))
  const noiS16 = new Set((await c.query(`SELECT source_project_id AS ma FROM project_links WHERE source = 'S16' AND status = 'noi'`)).rows.map((r) => r.ma))
  assert.ok(maS16.size > 0, "bản chép có bản ghi S16")
  assert.equal(s16.daNap, maS16.size, "S16 đã nạp = số mã dự án bộ chuyển S16 đọc")
  assert.equal(s16.chuaNoi, [...maS16].filter((m) => !noiS16.has(m)).length, "S16 chưa nối = mã đã nạp không có dòng noi")
  assert.ok(s07.tinhVaoO && s16.tinhVaoO)
})

test("BN-AC-8 du an noi o hai noi dem mot lan: ma S10 noi o ca s10_project_links lan project_links", async () => {
  await c.query("SAVEPOINT hai_noi")
  try {
    // Cấy: một mã S10 đã nối ở bảng tay s10_project_links thêm một dòng noi ở project_links (cùng nút) — dự án nối ở hai nơi.
    // Bảng tay s10_project_links trên bản chép có thể trống (04/12: 0 dòng noi), và apThe S10 ở before() đã ghi project_links cho mọi
    // mã S10. Nên ca tự dựng dữ liệu trong savepoint: một mã S10 đang nạp, nối ở bảng tay tới một nút dự án, project_links của nó
    // không phải noi (chua_noi do apThe, hoặc chưa có dòng) — rồi mới cấy dòng noi thứ hai ở project_links.
    const { rows: [m] } = await c.query(`SELECT p.project_id AS ma,
        (SELECT id FROM asset_nodes WHERE node_type = 'project' ORDER BY id LIMIT 1) AS nut
      FROM (SELECT DISTINCT project_id FROM stg_s10_project) p
      WHERE NOT EXISTS (SELECT 1 FROM project_links pl WHERE pl.source = 'S10' AND pl.source_project_id = p.project_id AND pl.status = 'noi')
      ORDER BY p.project_id LIMIT 1`)
    assert.ok(m && m.nut, "bản chép có mã S10 đã nạp chưa nối ở project_links và có nút dự án")
    await c.query(`INSERT INTO s10_project_links (project_id, asset_node_id, status, ly_do) VALUES ($1, $2, 'noi', NULL)
      ON CONFLICT (project_id) DO UPDATE SET asset_node_id = EXCLUDED.asset_node_id, status = 'noi', ly_do = NULL`, [m.ma, m.nut])
    const truocCay = dong(await docDanhBa(c), "S10")!
    const { rows: [r] } = await c.query(`INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by)
      VALUES ('S10', 'thu-hai-noi', $1, 1, 'thu-bn-ac-8') RETURNING id::int AS id`, ["0".repeat(64)])
    await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, ly_do, rule_id)
      VALUES ('S10', $1, $2, 'noi', 'thu-hai-noi', NULL, $3)
      ON CONFLICT (source, source_project_id) DO UPDATE SET asset_node_id = EXCLUDED.asset_node_id, status = 'noi',
        can_cu = EXCLUDED.can_cu, ly_do = NULL, rule_id = EXCLUDED.rule_id`, [m.ma, m.nut, r.id])
    const sauCay = dong(await docDanhBa(c), "S10")!
    assert.equal(sauCay.daNoi, truocCay.daNoi, "dự án nối ở hai nơi đếm một lần ở đã nối")
    assert.equal(sauCay.daNap, truocCay.daNap, "đã nạp không đổi")
    const doc = await dem(`SELECT count(*) AS n FROM (SELECT DISTINCT project_id FROM stg_s10_project) p WHERE EXISTS (
      SELECT 1 FROM project_links pl WHERE pl.source = 'S10' AND pl.source_project_id = p.project_id AND pl.status = 'noi') OR EXISTS (
      SELECT 1 FROM s10_project_links l WHERE l.project_id = p.project_id AND l.status = 'noi')`)
    assert.equal(sauCay.daNoi, doc, "đã nối S10 = số mã nối ở ít nhất một nơi (đếm độc lập)")
  } finally {
    await c.query("ROLLBACK TO SAVEPOINT hai_noi")
  }
})

test("BN-AC-8 S09 theo tap DA42: da nap, da noi doc tu project_links S09; DA3 khong doi dong S09", async () => {
  const s09 = dong(sau, "S09")!
  assert.equal(s09.daNap, await dem(`SELECT count(DISTINCT du_an_id) AS n FROM v_s09_db_du_an`), "đã nạp = tập DA42")
  const n = await dem(`SELECT count(*) AS n FROM project_links pl JOIN (SELECT DISTINCT du_an_id FROM v_s09_db_du_an) d
    ON pl.source = 'S09' AND pl.source_project_id = d.du_an_id WHERE pl.status = 'noi'`)
  assert.ok(n > 0, "DA42 đã nối dự án S09 trên bản chép")
  assert.equal(s09.daNoi, n, "đã nối đọc từ project_links S09, không còn hằng 0")
  assert.ok(s09.tinhVaoO)
  assert.deepEqual(dong(sau, "S09"), dong(truoc, "S09"), "áp S07, S10, S16 không đổi dòng S09")
})

test("BN-AC-8 S09 tap cu: ma chi co o v_s09_du_an_moi hien dong rieng, khong cong vao o, ma co o hai tap dem mot lan", async () => {
  const cu = dongTapCu(sau)!
  assert.ok(cu, "có dòng S09 tập cũ")
  const chiCu = await dem(`SELECT count(*) AS n FROM (SELECT DISTINCT project_id::text FROM v_s09_du_an_moi EXCEPT SELECT du_an_id FROM v_s09_db_du_an) x`)
  assert.equal(cu.daNap, chiCu, "dòng tập cũ bằng số mã chỉ có ở tập cũ")
  assert.equal(cu.source, "S09")
  assert.equal(cu.tinhVaoO, false)
  const tapMoi = await dem(`SELECT count(DISTINCT du_an_id) AS n FROM v_s09_db_du_an`)
  const hop = await dem(`SELECT count(*) AS n FROM (SELECT project_id::text FROM v_s09_du_an_moi UNION SELECT du_an_id FROM v_s09_db_du_an) x`)
  assert.equal(dong(sau, "S09")!.daNap + cu.daNap, hop, "mã chung hai tập đếm một lần, theo tập DA42")
  assert.equal(tapMoi + chiCu, hop)
})

test("BN-AC-8 S10 hien rieng, khong cong vao o; S06, S08 nhu truoc", () => {
  const s10 = dong(sau, "S10")!
  assert.equal(s10.tinhVaoO, false)
  assert.equal(s10.lyDoRieng, "không có vị trí")
  for (const s of ["S06", "S08"]) assert.deepEqual(dong(sau, s), dong(truoc, s), `${s} không đổi`)
  const lyDo = new Set(sau.chuaNoi.filter((m) => m.source === "S10").map((m) => m.lyDo))
  assert.deepEqual([...lyDo], ["khong-vi-tri"], "S10 chưa nối mang lý do «khong-vi-tri»")
})

test("BN-AC-8 danh sach chua noi mang ly do cua dong project_links tung ma (S07, S10, S16)", async () => {
  // Quan hệ theo từng mã (review vòng 4): lý do trên danh sách = ly_do của đúng dòng project_links chua_noi cùng (nguồn, mã) —
  // không chỉ «chuỗi có mặt», vì doc.ts có hằng rơi về 'khong-vi-tri' cho S10.
  const ly = async () => new Map((await c.query(`SELECT source || '|' || source_project_id AS k, ly_do FROM project_links
    WHERE source IN ('S07', 'S10', 'S16') AND status = 'chua_noi'`)).rows.map((r) => [r.k, r.ly_do]))
  const soSanh = (d: DanhBa, m: Map<string, string>) => d.chuaNoi.filter((x) => m.has(`${x.source}|${x.ma}`))
    .filter((x) => x.lyDo !== m.get(`${x.source}|${x.ma}`)).map((x) => `${x.source}:${x.lyDo}`)
  const m0 = await ly()
  assert.ok(m0.size > 0, "bản chép có dòng project_links chua_noi sau áp")
  assert.ok(sau.chuaNoi.filter((x) => m0.has(`${x.source}|${x.ma}`)).length > 0, "danh sách chưa nối có mã của project_links")
  assert.deepEqual(soSanh(sau, m0), [], "lý do từng mã bằng ly_do của dòng project_links")
  // Chiều đỏ: đổi ly_do của một dòng S10 sang giá trị lạ thì danh sách phải mang đúng giá trị ấy (hằng rơi về không qua được).
  await c.query("SAVEPOINT ly_do_la")
  try {
    const { rowCount } = await c.query(`UPDATE project_links SET ly_do = 'thu-ly-do-la' WHERE (source, source_project_id) =
      (SELECT source, source_project_id FROM project_links WHERE source = 'S10' AND status = 'chua_noi' ORDER BY source_project_id LIMIT 1)`)
    assert.equal(rowCount, 1, "có dòng S10 chưa nối để đổi lý do")
    const d = await docDanhBa(c)
    assert.ok(d.chuaNoi.some((x) => x.source === "S10" && x.lyDo === "thu-ly-do-la"), "chiều đỏ: lý do lạ của project_links hiện trên danh sách")
    assert.deepEqual(soSanh(d, await ly()), [], "sau đổi, lý do từng mã vẫn bằng project_links")
  } finally {
    await c.query("ROLLBACK TO SAVEPOINT ly_do_la")
  }
})

test("BN-AC-8 S07 dem mot lan trong danh sach chua noi", () => {
  assert.equal(sau.chuaNoi.filter((m) => m.source === "S07").length, dong(sau, "S07")!.chuaNoi, "mỗi dự án đếm một lần")
})

/** Kiểm con số ô dựng ra: bằng tổng chưa nối của S06, S07, S08, S09 (tập DA42), S16; dòng S10 và dòng S09 tập cũ hiện riêng.
 *  Số mong tính độc lập theo nguồn và nhãn, không đọc cờ tinhVaoO; lệch thì thông điệp gọi tên phần bị cộng thừa. */
function kiemO(fn: typeof oSo, tong: TongDanhBa = sau.tong) {
  const o = fn(tong).find((x) => x.title === "Mã nguồn chưa nối")!
  const laTapCu = (d: TongDanhBa["danhMuc"][number]) => d.lyDoRieng === TAP_CU
  const mong = tong.danhMuc.filter((d) => d.source !== "S10" && !laTapCu(d)).reduce((a, d) => a + d.chuaNoi, 0)
  const s10 = tong.danhMuc.find((d) => d.source === "S10")?.chuaNoi ?? 0
  const cu = tong.danhMuc.find(laTapCu)?.chuaNoi ?? 0
  const lech = Number(String(o.value).replace(/\./g, "")) - mong
  const thua = [lech === s10 || lech === s10 + cu ? "S10" : "", lech === cu || lech === s10 + cu ? "tap-cu" : ""].filter(Boolean).join(" + ")
  assert.equal(lech, 0, `ô không được cộng ${thua || "phần lạ"} (lệch ${lech})`)
  assert.match(String(o.footer), /S10 \d[\d.]*\/\d[\d.]* không có vị trí/)
  assert.match(String(o.footer), /S09 \d[\d.]*\/\d[\d.]* chưa có ở danh bạ S09 mới/)
}

test("BN-AC-8 o dung ra tren man bang tong nam nguon, khong cong S10, khong cong S09 tap cu", () => {
  kiemO(oSo)
  const html = renderToStaticMarkup(<RegistryView mode="local" tong={sau.tong} rows={[]} chuaNoi={sau.chuaNoi} />)
  assert.match(html, /không có vị trí/)
})

/** Bản chép tệp ra thư mục tạm, đổi đúng một chỗ, import tương đối và «@/» viết lại thành đường tuyệt đối. */
function banChep(tep: string, tu: string, thanh: string): string {
  const goc = readFileSync(join(APP, tep), "utf8")
  assert.ok(goc.includes(tu), `đột biến không áp được: ${tu}`)
  const thu = dirname(join(APP, tep))
  const ban = goc.replace(tu, thanh).replace(/from "([^"]+)"/g, (_m, ten: string) => {
    if (!ten.startsWith(".") && !ten.startsWith("@/")) return `from "${ten}"`
    const g = ten.startsWith("@/") ? join(APP, "src", ten.slice(2)) : join(thu, ten)
    const f = [".ts", ".tsx", "/index.ts", "/index.tsx", ""].map((d) => g + d).find((x) => existsSync(x) && !statSync(x).isDirectory())
    return `from "${pathToFileURL(f ?? g).href}"`
  })
  mkdirSync(TAM, { recursive: true })
  const f = join(TAM, `dot-${tep.split("/").pop()}`)
  writeFileSync(f, ban)
  return f
}

test("BN-AC-8 chieu do: cong moi nguon vao o thi ca S10 do", async () => {
  const f = banChep("src/components/ops/registry/registry-view.tsx", "const vaoO = tong.danhMuc.filter((d) => d.tinhVaoO)", "const vaoO = tong.danhMuc")
  const m = (await import(pathToFileURL(f).href)) as { oSo: typeof oSo }
  assert.throws(() => kiemO(m.oSo), /ô không được cộng S10/)
})

test("BN-AC-8 chieu do: tinh dong S09 tap cu vao o thi ca tap-cu do", async () => {
  const f = banChep("src/lib/ops/registry/doc.ts", "&& !(r.source in DONG_RIENG),", ",")
  const m = (await import(pathToFileURL(f).href)) as { docDanhBa: typeof docDanhBa }
  const dot = await m.docDanhBa(c)
  assert.throws(() => kiemO(oSo, dot.tong), /ô không được cộng tap-cu/)
})
