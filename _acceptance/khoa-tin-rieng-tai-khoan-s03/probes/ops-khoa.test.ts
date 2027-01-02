// VHZ6 E1 (khoa-san) và E2 (tu-choi): khoá tin nhắn riêng ở mọi lần Ops ghi cấu hình S03.
// An toàn: HOME trỏ thư mục tạm TRƯỚC khi nạp zalo-admin (hằng CONFIG, OPENCLAW tính từ homedir() lúc nạp); rào ném nếu
// một đường nào nằm ngoài thư mục tạm. openclaw giả chỉ ghi lại lời gọi.
import assert from "node:assert/strict"
import fs from "node:fs"
import { syncBuiltinESMExports } from "node:module"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"

/* eslint-disable @typescript-eslint/no-explicit-any */
type Cfg = Record<string, any>
type Admin = {
  zaloAdminPaths: () => { openclaw: string; config: string }
  zaloConfigViolations: (cfg: unknown) => string[]
  createZaloAccount: (id: string, name?: string) => Promise<unknown>
  deleteZaloAccount: (id: string) => Promise<void>
  setZaloGroupEnabled: (id: string, g: string, on: boolean) => Promise<unknown>
}

const GOC = resolve(__dirname, "../../..")
const NGUON = join(GOC, "app/src/lib/zalo-admin.ts")
const TAM = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), "vhz6-ops-")))
const NHA = join(TAM, "home")
const CFG = join(NHA, ".openclaw/openclaw.json")
const SPY = join(TAM, "spy.log")
// Chuỗi cấy: tên và mã tài khoản không được lọt vào lời lỗi.
const MA2 = "may-thu-hai"
const TEN2 = "TEN-CAY-SAN"

const nhom = () => ({ enabled: true, requireMention: true })
const kenh = (z: Cfg): Cfg => ({ gateway: { mode: "local" }, bindings: [], channels: { zalouser: { enabled: true, ...z } } })
const tkChinh = (them: Cfg = {}) => ({ enabled: true, profile: "default", groupPolicy: "allowlist", groupAllowFrom: ["*"], ...them })
const tkHai = () => ({ enabled: true, profile: MA2, name: TEN2, groupPolicy: "allowlist", groupAllowFrom: ["*"], groups: { "group:h": nhom() } })

/** Bốn bố cục, không cái nào có khoá. */
const BO_CUC: Record<string, () => Cfg> = {
  "nhóm riêng": () => kenh({ accounts: { default: tkChinh({ groups: { "group:a": nhom() } }) } }),
  "thừa hưởng nhóm": () => kenh({ groupPolicy: "allowlist", groups: { "group:a": nhom() }, accounts: { default: tkChinh() } }),
  "bố cục cũ": () => kenh({ groupPolicy: "allowlist", groups: { "group:a": nhom() } }),
  "đã có tài khoản hai": () => kenh({ accounts: { default: tkChinh({ groups: { "group:a": nhom() } }), [MA2]: tkHai() } }),
}
const VIEC: Record<string, (a: Admin) => Promise<unknown>> = {
  "thêm tài khoản": (a) => a.createZaloAccount("may-moi", "Máy mới"),
  "bật nhóm": (a) => a.setZaloGroupEnabled("default", "group:moi", true),
  "tắt nhóm": (a) => a.setZaloGroupEnabled("default", "group:a", false),
}

const tk = (c: Cfg): [string, Cfg][] => Object.entries(c.channels.zalouser.accounts ?? {})
/** Ca sai ở đâu, null là đủ khoá. Câu này được ghim ở chiều đỏ. */
function thieuKhoa(c: Cfg): string | null {
  const ds = tk(c)
  if (!ds.length) return c.channels.zalouser.dmPolicy === "disabled" ? null : "cấp kênh thiếu khoá tin nhắn riêng"
  const i = ds.findIndex(([, a]) => a.dmPolicy !== "disabled")
  return i < 0 ? null : `tài khoản thứ ${i + 1} thiếu khoá tin nhắn riêng`
}
function boKhoa(c: Cfg): Cfg {
  const k = structuredClone(c)
  delete k.channels.zalouser.dmPolicy
  for (const [, a] of tk(k)) delete a.dmPolicy
  return k
}

// Đếm lần ghi: bọc writeFile trước khi nạp module.
const lanGhi: string[] = []
const ghiThat = fs.promises.writeFile
fs.promises.writeFile = (async (p: any, d: any, ...r: any[]) => {
  if (String(p) === CFG) lanGhi.push(String(d))
  return (ghiThat as any)(p, d, ...r)
}) as typeof fs.promises.writeFile
syncBuiltinESMExports()

const dat = (c: Cfg) => {
  for (const f of fs.readdirSync(dirname(CFG))) if (f.startsWith("openclaw.json.bak-")) fs.rmSync(join(dirname(CFG), f))
  fs.writeFileSync(CFG, JSON.stringify(c, null, 2))
  fs.rmSync(SPY, { force: true })
  lanGhi.length = 0
}
const doc = (): Cfg => JSON.parse(fs.readFileSync(CFG, "utf8"))
const soBak = () => fs.readdirSync(dirname(CFG)).filter((f) => f.startsWith("openclaw.json.bak-")).length
const spy = () => (fs.existsSync(SPY) ? fs.readFileSync(SPY, "utf8").trim().split("\n") : [])

async function nap(ten: string, nguon?: string): Promise<Admin> {
  const d = join(TAM, `mod-${ten}`)
  fs.mkdirSync(d, { recursive: true })
  fs.writeFileSync(join(d, "zalo-admin.ts"), nguon ?? fs.readFileSync(NGUON, "utf8"))
  const a = (await import(join(d, "zalo-admin.ts"))) as Admin
  for (const p of Object.values(a.zaloAdminPaths()).slice(0, 2))
    if (!resolve(p).startsWith(TAM + "/")) throw new Error(`rào: ${p} nằm ngoài thư mục tạm`)
  return a
}
/** Bản phá: phải đổi đúng số chỗ đã khai, không thì bản phá không chứng được gì. */
function pha(tim: RegExp, thay: string, so: number): string {
  const s = fs.readFileSync(NGUON, "utf8")
  const n = (s.match(tim) ?? []).length
  assert.equal(n, so, `bản phá: cần đúng ${so} chỗ khớp ${tim}, thấy ${n}`)
  return s.replace(tim, thay)
}

/** 15 ca; trả các lỗi, rỗng là đạt. `goc` là bản không có bước điền, dùng để so mọi khoá khác. */
async function khoaSan(a: Admin, goc: Admin | null, chiViec?: string): Promise<{ dem: number; loi: string[] }> {
  const loi: string[] = []
  let dem = 0
  const mot = async (ten: string, c: () => Cfg, lam: (x: Admin) => Promise<unknown>) => {
    dem++
    dat(c())
    try {
      await lam(a)
    } catch (e) {
      return void loi.push(`${ten}: ném ${(e as Error).message}`)
    }
    const thieu = thieuKhoa(doc())
    if (thieu) return void loi.push(`${ten}: ${thieu}`)
    if (lanGhi.length !== 1 || soBak() !== 1) return void loi.push(`${ten}: ghi ${lanGhi.length} lần, ${soBak()} bản sao lưu`)
    const luc = thieuKhoa(JSON.parse(lanGhi[0]))
    if (luc) return void loi.push(`${ten}: lúc ghi ${luc}`)
    const sau = doc()
    const coDs = tk(sau).length > 0
    if (coDs && "dmPolicy" in sau.channels.zalouser) return void loi.push(`${ten}: ghi thừa khoá ở cấp kênh`)
    if (goc) {
      dat(c())
      await lam(goc)
      try {
        assert.deepEqual(boKhoa(sau), doc())
      } catch {
        loi.push(`${ten}: khoá khác bị đổi`)
      }
    }
  }
  for (const [b, c] of Object.entries(BO_CUC))
    for (const [v, lam] of Object.entries(VIEC)) if (!chiViec || chiViec === v) await mot(`${b}, ${v}`, c, lam)
  if (!chiViec || chiViec === "gỡ")
    for (const b of ["nhóm riêng", "thừa hưởng nhóm", "đã có tài khoản hai"])
      await mot(`${b}, gỡ tài khoản hai`, () => {
        const c = BO_CUC[b]()
        c.channels.zalouser.accounts[MA2] ??= { ...tkHai(), groups: {} }
        return c
      }, (x) => x.deleteZaloAccount(MA2))
  // Bố cục cũ bật tắt nhóm thì vẫn là bố cục cũ.
  if (!chiViec) {
    dat(BO_CUC["bố cục cũ"]())
    await VIEC["bật nhóm"](a)
    if ("accounts" in doc().channels.zalouser) loi.push("bố cục cũ: bật nhóm làm đổi bố cục")
  }
  return { dem, loi }
}

const SAI: [string, unknown][] = [["pairing", "pairing"], ["open", "open"], ["allowlist", "allowlist"], ["null", null], ["rỗng", ""], ["số", 0]]

async function tuChoi(a: Admin): Promise<{ dem: number; loi: string[] }> {
  const loi: string[] = []
  let dem = 0
  for (const [tenSai, sai] of SAI)
    for (const cho of ["ở tài khoản", "ở cấp kênh"])
      for (const [v, lam] of Object.entries(VIEC)) {
        const ten = `${tenSai} ${cho}, ${v}`
        const c = BO_CUC["đã có tài khoản hai"]()
        if (cho === "ở tài khoản") c.channels.zalouser.accounts[MA2].dmPolicy = sai
        else c.channels.zalouser.dmPolicy = sai
        dem++
        dat(c)
        const truoc = fs.readFileSync(CFG, "utf8")
        let nem = ""
        try {
          await lam(a)
        } catch (e) {
          nem = (e as Error).message
        }
        if (fs.readFileSync(CFG, "utf8") !== truoc || lanGhi.length) loi.push(`${ten}: tệp bị ghi`)
        else if (!nem) loi.push(`${ten}: không ném`)
        else if (!nem.includes("dmPolicy: " + (cho === "ở tài khoản" ? "tài khoản thứ 2" : "cấp kênh"))) loi.push(`${ten}: lời lỗi không nêu đúng chỗ`)
        else if (nem.includes(MA2) || nem.includes(TEN2)) loi.push(`${ten}: lời lỗi lộ tên tài khoản`)
        else if (soBak()) loi.push(`${ten}: có bản sao lưu mới`)
      }
  // Gỡ chính tài khoản sai: được, phần còn lại có khoá, đúng một lệnh đăng xuất.
  for (const [tenSai, sai] of SAI) {
    const c = BO_CUC["đã có tài khoản hai"]()
    c.channels.zalouser.accounts[MA2].dmPolicy = sai
    dat(c)
    try {
      await a.deleteZaloAccount(MA2)
      const t = thieuKhoa(doc())
      if (t) loi.push(`gỡ tài khoản ${tenSai}: ${t}`)
      if (MA2 in doc().channels.zalouser.accounts) loi.push(`gỡ tài khoản ${tenSai}: còn nguyên`)
      if (spy().length !== 1) loi.push(`gỡ tài khoản ${tenSai}: ${spy().length} lệnh openclaw`)
    } catch (e) {
      loi.push(`gỡ tài khoản ${tenSai}: ném ${(e as Error).message}`)
    }
  }
  // Tài khoản khác cũng sai: từ chối TRƯỚC khi đăng xuất, không gỡ nửa chừng.
  const c = BO_CUC["đã có tài khoản hai"]()
  c.channels.zalouser.accounts.default.dmPolicy = "pairing"
  c.channels.zalouser.accounts[MA2].dmPolicy = "pairing"
  dat(c)
  await a.deleteZaloAccount(MA2).then(() => loi.push("hai tài khoản sai: vẫn gỡ"), () => {})
  if (spy().filter(Boolean).length) loi.push("hai tài khoản sai: đã đăng xuất rồi mới từ chối")
  return { dem, loi }
}

async function main(): Promise<number> {
  process.env.HOME = NHA
  const oc = join(NHA, ".openclaw/bin/openclaw")
  fs.mkdirSync(dirname(oc), { recursive: true })
  fs.writeFileSync(oc, `#!/bin/sh\necho "$*" >> "${SPY}"\n`, { mode: 0o755 })
  const cheDo = process.argv[2]
  const a = await nap("that")
  const bao = (loi: string[]) => {
    for (const l of loi) console.log(`ĐỎ  ${l}`)
    return loi.length
  }

  if (cheDo === "khoa-san") {
    const s = fs.readFileSync(NGUON, "utf8")
    const goi = [...s.matchAll(/(?<!function )\bwriteCfg\(([^;]*)\);/g)].map((m) => m[1])
    const tran = goi.filter((g) => !/^dienKhoaTinRieng\(\w+\)$/.test(g))
    const tinh = goi.length === 3 && tran.length === 0
    if (!tinh) console.log(`ĐỎ  thước tĩnh: ${tran.length}/${goi.length} lời gọi hàm ghi không đi qua bước điền khoá`)
    const goc = tinh ? await nap("khong-dien", pha(/writeCfg\(dienKhoaTinRieng\((\w+)\)\)/g, "writeCfg($1)", 3)) : null
    const r = await khoaSan(a, goc)
    if (bao(r.loi) || !tinh) return 1
    assert.equal(r.dem, 15)
    // Chiều đỏ: bỏ bước điền ở từng nơi gọi, đúng việc ấy phải đỏ đúng câu.
    const NOI: [string, RegExp, string[]][] = [
      ["thêm", /(groups: \{\},\n {2}\}\);\n {2}await )writeCfg\(dienKhoaTinRieng\((\w+)\)\)/g, ["thêm tài khoản"]],
      ["gỡ", /(delete z\.accounts\[accountId\];\n {2}await )writeCfg\(dienKhoaTinRieng\((\w+)\)\)/g, ["gỡ"]],
      ["nhóm", /(\n {2}await )writeCfg\(dienKhoaTinRieng\((\w+)\)\)(?=;\n {2}return \{ conflictWith: null \})/g, ["bật nhóm", "tắt nhóm"]],
    ]
    for (const [ten, re, viec] of NOI) {
      const m = await nap(`pha-${ten}`, pha(re, "$1writeCfg($2)", 1))
      for (const v of viec) {
        const x = await khoaSan(m, null, v)
        const dung = x.loi.length === x.dem && x.loi.every((l) => /(tài khoản thứ \d|cấp kênh) thiếu khoá tin nhắn riêng$/.test(l))
        if (!dung) return bao([`bản phá «${ten}», ${v}: không đỏ đúng câu (${x.loi.length}/${x.dem}): ${x.loi[0] ?? "xanh"}`])
      }
    }
    console.log("chiều đỏ: bỏ bước điền ở từng nơi trong ba nơi gọi đều đỏ đúng câu")
    console.log("VHZ6-AC-1 đạt: 15 ca")
    return 0
  }
  if (cheDo === "tu-choi") {
    const r = await tuChoi(a)
    if (bao(r.loi)) return 1
    assert.equal(r.dem, 36)
    const m = await nap("pha-lop", pha(/o\.dmPolicy !== "disabled"/g, "false", 1))
    const x = await tuChoi(m)
    const ghi = x.loi.filter((l) => l.endsWith("tệp bị ghi")).length
    if (ghi !== 36) return bao([`bản phá bỏ lớp dmPolicy: ${ghi}/36 ca đỏ «tệp bị ghi»`])
    console.log("chiều đỏ: bỏ lớp dmPolicy thì cả 36 ca đỏ «tệp bị ghi»")
    console.log("VHZ6-AC-2 đạt: 36 ca")
    return 0
  }
  console.log("dùng: ops.sh khoa-san | tu-choi")
  return 2
}
main()
  .catch((e) => (console.log(`HỎNG ${(e as Error).stack}`), 2))
  .then((ma) => {
    fs.rmSync(TAM, { recursive: true, force: true })
    process.exit(ma)
  })
