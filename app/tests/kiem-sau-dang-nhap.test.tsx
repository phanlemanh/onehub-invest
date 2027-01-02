// kiem-sau-dang-nhap.test.tsx — VH6: quét QR ở /ops/sources rồi thấy bài S03 mới đầu tiên lúc mấy giờ, hoặc lời nhắc cần
// kiểm gì. Hồ sơ nghiệm thu: _acceptance/kiem-sau-dang-nhap-s03 (AC-1…AC-9). Tên ca mở đầu bằng mã VH6-AC-n.
//
// An toàn Zalo (.claude/rules/zalo-safety.md): CHỈ openclaw giả, HOME giả, nhật ký giả. Rào `assertRao` chạy trước ca đầu
// và trên MỌI bản sao đột biến. Kết quả mong đợi viết trước, không lấy từ mã đang thử.
// Ca không cần DB chạy được bằng --test-name-pattern; ca qua route mở lược đồ tạm khi cần (phienDb), chỉ chạy trên M5.
import { dom } from "./helpers/dom-gia" // đứng đầu: react-dom xem có DOM hay không ngay lúc nạp
import { after, before, test, type TestContext } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, truncateSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import pg from "pg"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"

import { luocDoPhienAdmin, taoNguoi } from "./helpers/phien-thu"
import { ZaloAccounts } from "../src/components/ops/sources/zalo-accounts"
import * as man from "../src/components/ops/sources/zalo-login-state"
import * as bd from "../src/lib/bai-dau-sau-dang-nhap"

type Bd = typeof bd
type Admin = typeof import("../src/lib/zalo-admin")
type Route = typeof import("../src/app/api/v1/ops/zalo/login/route")
type Than = { qrBase64: string | null; processAlive?: boolean; startedAt?: string; trangThai: bd.TrangThaiDangNhap | null; truoc?: bd.TrangThaiDangNhap | null }

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const RANG = join(APP, "../_acceptance/kiem-sau-dang-nhap-s03/rang")
const ADMIN_SRC = join(APP, "src/lib/zalo-admin.ts")
const ROUTE_SRC = join(APP, "src/app/api/v1/ops/zalo/login/route.ts")
const NGUON_UI = join(APP, "src/components/ops/sources")
const BD_SRC = join(APP, "src/lib/bai-dau-sau-dang-nhap.ts")

const ENV_KEYS = ["HOME", "PATH", "OPENCLAW_QR_DIR", "OPS_API_TOKEN", "DATABASE_URL", "VERCEL"] as const
const envCu: Partial<Record<(typeof ENV_KEYS)[number], string>> = {}
const HOME_THAT = process.env.HOME ?? homedir()
const TAI_KHOAN = ["default", "acc2", ...Array.from({ length: 35 }, (_, i) => `t${i + 1}`)]

/** Tên và hồ sơ tài khoản thu cấy sẵn: không được lọt ra phản hồi của route. */
const TEN_TK = "ten-tai-khoan-cay"
const HO_SO = "ho-so-cay"

let tmp = ""
let co = "" // thư mục cờ điều khiển openclaw giả
let qrDir = ""
let spyLog = ""
let hookLog = ""
let admin: Admin

/** Đường thật, kể cả khi chính tệp chưa có (theo thư mục cha). */
const thuc = (p: string): string => {
  try {
    return realpathSync(p)
  } catch {
    return dirname(p) === p ? p : join(thuc(dirname(p)), basename(p))
  }
}
/** Rào an toàn: mọi đường module dùng nằm dưới thư mục tạm. Sai → ném, không ca nào chạy. */
function assertRao(goc: string, p: ReturnType<Admin["zaloAdminPaths"]>, h: string = homedir()): void {
  const g = thuc(goc) + "/"
  for (const [ten, duong] of Object.entries({ HOME: h, ...p })) {
    if (!(thuc(duong) + "/").startsWith(g)) throw new Error(`rào: đường lạc — ${ten} nằm ngoài thư mục tạm`)
  }
}

/**
 * openclaw giả. Cờ trong thư mục `co`, theo tài khoản: `<id>.tre` giây chờ trước khi ghi ảnh · `<id>.khong-ma` không ghi
 * ảnh · `<id>.thoat` mã thoát (thiếu thì chạy mãi) · `<id>.li` bỏ qua SIGTERM · `<id>.dung-cham` giây chờ sau SIGTERM ·
 * `<id>.sach` thoát 0 khi nhận SIGTERM · `<id>.con` mở một tiến trình con bỏ qua SIGTERM, pid ghi vào `<id>.con-pid` ·
 * `status` đầu ra của `channels status` (thiếu thì thoát 1). `channels logout` thoát 0 ngay. Ảnh mang pid nên mỗi lượt một ảnh khác nhau.
 */
const OPENCLAW_GIA = (c: string, qr: string, spy: string) => `#!/bin/sh
printf '%s pid=%s\\n' "$*" "$$" >> "${spy}"
if [ "$2" = "status" ]; then [ -f "${c}/status" ] || exit 1; cat "${c}/status"; exit 0; fi
[ "$2" = "logout" ] && exit 0
for id in "$@"; do :; done
dung() { [ -f "${c}/$id.dung-cham" ] && sleep "$(cat "${c}/$id.dung-cham")"; printf 'dung pid=%s\\n' "$$" >> "${spy}"; exit 143; }
if [ -f "${c}/$id.li" ]; then trap '' TERM; elif [ -f "${c}/$id.sach" ]; then trap 'exit 0' TERM; else trap dung TERM; fi
if [ -f "${c}/$id.con" ]; then (trap '' TERM; exec sleep 30) & echo "$!" > "${c}/$id.con-pid"; fi
[ -f "${c}/$id.tre" ] && sleep "$(cat "${c}/$id.tre")"
[ -f "${c}/$id.khong-ma" ] || printf 'QR-%s-%s' "$id" "$$" > "${qr}/openclaw-zalouser-qr-$id.png"
while [ ! -f "${c}/$id.thoat" ]; do sleep 0.05; done
exit "$(cat "${c}/$id.thoat")"
`

before(async () => {
  tmp = mkdtempSync(join(tmpdir(), "vh6-"))
  const home = join(tmp, "home")
  co = join(tmp, "co")
  qrDir = join(tmp, "qr")
  spyLog = join(tmp, "spy.log")
  hookLog = join(home, ".openclaw/logs/oneinvest-zalo-pipe.log")
  for (const d of [co, qrDir, join(home, ".openclaw/bin"), join(home, ".openclaw/logs"), join(tmp, "bin")]) mkdirSync(d, { recursive: true })
  for (const d of [join(home, ".openclaw/bin"), join(tmp, "bin")]) {
    writeFileSync(join(d, "openclaw"), OPENCLAW_GIA(co, qrDir, spyLog))
    chmodSync(join(d, "openclaw"), 0o755)
  }
  writeFileSync(spyLog, "")
  writeFileSync(hookLog, "")
  writeFileSync(
    join(home, ".openclaw/openclaw.json"),
    JSON.stringify({ channels: { zalouser: { enabled: true, accounts: Object.fromEntries(TAI_KHOAN.map((id) => [id, { enabled: true, profile: HO_SO, name: TEN_TK }])) } } }),
  )
  for (const k of ENV_KEYS) envCu[k] = process.env[k]
  process.env.HOME = home
  process.env.PATH = `${join(tmp, "bin")}:${envCu.PATH ?? ""}`
  process.env.OPENCLAW_QR_DIR = qrDir
  delete process.env.VERCEL
  admin = await import("../src/lib/zalo-admin")
  assertRao(tmp, admin.zaloAdminPaths())
})
after(async () => {
  // Chỉ dừng openclaw giả do chính tệp này mở, theo pid nó tự ghi.
  for (const pid of pidSong()) process.kill(pid, "SIGKILL")
  if (phien) {
    const { pool } = await import("../src/lib/db")
    await pool.end().catch(() => {})
    await phien.don()
  }
  for (const k of ENV_KEYS) {
    if (envCu[k] === undefined) delete process.env[k]
    else process.env[k] = envCu[k]
  }
  if (tmp) rmSync(tmp, { recursive: true, force: true })
})

const ngu = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function choToi(dieuKien: () => boolean | Promise<boolean>, nhan: string, ms = 5000): Promise<void> {
  for (const het = performance.now() + ms; performance.now() < het; await ngu(25)) if (await dieuKien()) return
  assert.fail(`chờ quá ${ms} ms: ${nhan}`)
}
const datCo = (ten: string, v = "") => writeFileSync(join(co, ten), v)
const spy = () => readFileSync(spyLog, "utf8").split("\n").filter(Boolean)
const spyCua = (id: string) => spy().filter((l) => l.includes(`--account ${id} `))
const pidCua = (dongSpy: string) => Number(/pid=(\d+)/.exec(dongSpy)![1])
const songPid = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
const pidSong = () => spy().filter((l) => l.includes("channels login")).map(pidCua).filter(songPid)
const anh = (b64: string | null) => (b64 === null ? null : Buffer.from(b64, "base64").toString())

/** Bản sao của một tệp nguồn đã thay `tu` → `thanh` (khẳng định có đổi) — chiều đỏ của từng ca. */
function ghiBanSao(nguon: string, ten: string, doi: [string, string][]): string {
  let sao = readFileSync(nguon, "utf8")
  for (const [tu, thanh] of doi) {
    assert.ok(sao.includes(tu), `bản sao ${ten}: không thấy «${tu}» trong ${nguon}`)
    sao = sao.replace(tu, () => thanh)
  }
  const dir = join(tmp, `sao-${ten}`)
  mkdirSync(dir, { recursive: true })
  const f = join(dir, nguon.split("/").at(-1)!)
  writeFileSync(f, sao)
  return f
}
const saoAdmin = async (ten: string, doi: [string, string][]) => {
  const m = (await import(ghiBanSao(ADMIN_SRC, ten, doi))) as Admin
  assertRao(tmp, m.zaloAdminPaths())
  return m
}
const saoBd = async (ten: string, doi: [string, string][]) => (await import(ghiBanSao(BD_SRC, ten, doi))) as Bd

// ---------- AC-2, AC-4: một dòng nhật ký ----------

const GIO = "2026-12-28T12:39:59.955Z"
const MS = Date.parse(GIO)
const post = (o: { gio?: string; nhan?: number; nhom?: string; tk?: string; ten?: string; duoi?: string } = {}) =>
  `${o.gio ?? GIO} post 202 {"accepted":${o.nhan ?? 1},"duplicates":0} group=${o.nhom ?? "nhom-mau"} account=${o.tk ?? "default"} kev=off by=${o.ten ?? "nguoi-mau"}${o.duoi ?? ""}`
const GIA = "x account=acc2 kev=off by=y"

type Dong = [ten: string, dong: string, tk: string, mong: "vao-kho" | "chua-vao-kho" | null]
const DONG_BAI: Dong[] = [
  ["dòng đúng", post(), "default", "vao-kho"],
  ["dòng đúng kèm ảnh", post({ duoi: " media=3" }), "default", "vao-kho"],
  ["kho báo toàn bài trùng (accepted 0)", post({ nhan: 0 }), "default", null],
  ["tài khoản khác", post({ tk: "acc2" }), "default", null],
  ["tên nhóm giả acc2, hỏi default", post({ nhom: GIA }), "default", null],
  ["tên nhóm giả acc2, hỏi acc2", post({ nhom: GIA }), "acc2", null],
  ["tên người đăng giả acc2, hỏi default", post({ ten: GIA }), "default", null],
  ["tên người đăng giả acc2, hỏi acc2", post({ ten: GIA }), "acc2", null],
  ["tên nhóm chỉ có chữ account=acc2, hỏi acc2", post({ nhom: "x account=acc2" }), "acc2", null],
  ["tên nhóm chỉ có chữ account=acc2, hỏi default", post({ nhom: "x account=acc2" }), "default", "vao-kho"],
  ["dòng cụt", post().slice(0, 52), "default", null],
  ["giờ hỏng", post({ gio: "hom-nay" }), "default", null],
  ["mã trả về khác 202", post().replace("post 202", "post 500"), "default", null],
  ["nhịp tim", `${GIO} heartbeat zalouser up`, "default", null],
  ["tin rỗng bị bỏ", `${GIO} skip (rỗng) group=nhom-mau account=default`, "default", null],
  ["dòng trống", "", "default", null],
]
const DONG_HONG: Dong[] = [
  ["giữ tạm", `${GIO} spool +1 group=nhom-mau account=default`, "default", "chua-vao-kho"],
  ["ghi hỏng, giữ tạm", `${GIO} post-error → spool fetch failed group=nhom-mau account=default`, "default", "chua-vao-kho"],
  ["ghi hỏng cả hai", `${GIO} post-error (spool cũng lỗi) fetch failed/ENOSPC group=nhom-mau account=default`, "default", "chua-vao-kho"],
  ["giữ tạm của tài khoản khác", `${GIO} spool +1 group=nhom-mau account=acc2`, "default", null],
  ["ghi hỏng của tài khoản khác", `${GIO} post-error → spool fetch failed group=nhom-mau account=acc2`, "default", null],
  ["ghi hỏng cả hai của tài khoản khác", `${GIO} post-error (spool cũng lỗi) a/b group=nhom-mau account=acc2`, "default", null],
  ["giữ tạm, tên nhóm giả acc2", `${GIO} spool +1 group=x account=acc2 account=default`, "acc2", null],
]

/** Tên các dòng mà `m` đọc khác kết quả viết trước. */
const dongLech = (m: Bd, ds: Dong[]) =>
  ds
    .filter(([, dong, tk, mong]) => {
      const kq = m.soiDong(dong, tk)
      return mong === null ? kq !== null : kq?.loai !== mong || kq.luc !== MS
    })
    .map(([ten]) => ten)

test("VH6-AC-2a dòng kho nhận bài: đúng tài khoản, có bài mới, tên giả không lừa được", async () => {
  assert.deepEqual(dongLech(bd, DONG_BAI), [])
  const khongLoc = await saoBd("bo-loc-tk", [["doan[0][1] !== accountId", "false"]])
  assert.deepEqual(dongLech(khongLoc, DONG_BAI), ["tài khoản khác", "tên nhóm chỉ có chữ account=acc2, hỏi acc2"])
  const khongNhan = await saoBd("bo-accepted", [["!(nhan >= 1)", "false"]])
  assert.deepEqual(dongLech(khongNhan, DONG_BAI), ["kho báo toàn bài trùng (accepted 0)"])
  const motLan = await saoBd("bo-dem-mot-lan", [["doan.length !== 1", "doan.length === 0"]])
  assert.deepEqual(dongLech(motLan, DONG_BAI), ["tên nhóm giả acc2, hỏi acc2", "tên người đăng giả acc2, hỏi default"])
})

test("VH6-AC-4a dòng giữ tạm và ghi hỏng của đúng tài khoản là bài chưa vào kho", async () => {
  assert.deepEqual(dongLech(bd, DONG_HONG), [])
  const boNhanh = await saoBd("bo-chua-vao-kho", [['loai: "chua-vao-kho" }', 'loai: "vao-kho" }']])
  assert.deepEqual(dongLech(boNhanh, DONG_HONG), ["giữ tạm", "ghi hỏng, giữ tạm", "ghi hỏng cả hai"])
})

/** Khuôn dòng nhật ký rút từ chính hook ghi ra nó: mỗi lời gọi log(`…`) một khuôn, điền bằng giá trị của `v`. */
const HOOK = readFileSync(join(APP, "../collector/openclaw/handler.js"), "utf8")
function dongTuHook(moDau: string, v: Record<string, unknown>, nguon = HOOK): string {
  const khuon = nguon.split("\n").filter((d) => d.includes("log(`" + moDau))
  assert.equal(khuon.length, 1, `handler.js phải có đúng một dòng log «${moDau}»`)
  const chu = khuon[0].slice(khuon[0].indexOf("log(`") + 4, khuon[0].lastIndexOf(");"))
  return `${GIO} ${new Function(...Object.keys(v), `return ${chu}`)(...Object.values(v))}`
}
const GIA_TRI = {
  r: { status: 202, body: '{"accepted":1,"duplicates":0}' },
  group: "nhom-mau",
  account: "default",
  ev: { metadata: { senderName: "nguoi-mau" } },
  hasMedia: true,
  mediaFacts: [1, 2],
  e: { message: "fetch failed" },
  e2: { message: "ENOSPC" },
}
const KHUON_HOOK: [moDau: string, mong: "vao-kho" | "chua-vao-kho"][] = [
  ["post ${r.status}", "vao-kho"],
  ["spool +1", "chua-vao-kho"],
  ["post-error → spool", "chua-vao-kho"],
  ["post-error (spool cũng lỗi)", "chua-vao-kho"],
]

test("VH6-AC-4c bốn khuôn dòng rút từ chính hook: đọc đúng tài khoản; hook thêm trường ở cuối dòng thì ca này đỏ", () => {
  for (const [moDau, mong] of KHUON_HOOK) {
    const d = dongTuHook(moDau, GIA_TRI)
    assert.deepEqual(bd.soiDong(d, "default"), { luc: MS, loai: mong }, d)
    assert.equal(bd.soiDong(d, "acc2"), null, d)
  }
  const themTruong = HOOK.replace("spool +1 group=${group} account=${account}", "spool +1 group=${group} account=${account} ly-do=x")
  assert.notEqual(themTruong, HOOK, "không tìm thấy khuôn để đổi")
  assert.equal(bd.soiDong(dongTuHook("spool +1", GIA_TRI, themTruong), "default"), null, "thước phải thấy hook đổi khuôn")
})

// ---------- AC-3: hạn nhắc theo giờ đăng nhập (giờ VN) ----------

const vn = (gio: string) => Date.parse(`2027-01-02T${gio}:00+07:00`)
const HAN: [string, 10 | 30][] = [["06:59", 30], ["07:00", 10], ["21:59", 10], ["22:00", 30]]
const cho = (o: Partial<Parameters<Bd["trangThaiSauDangNhap"]>[0]> & { moc: number; now: number }) => ({
  baiLuc: null, hongLuc: null, loiDoc: false, kenh: true, ...o,
})
/** Các câu sai quanh hạn: 4 mốc × (1 giây trước, 1 giây sau). */
function lechHan(m: Bd): string[] {
  const sai: string[] = []
  for (const [gio, han] of HAN) {
    const moc = vn(gio)
    for (const [nhan, lech, mong] of [["trước", -1000, "cho-bai"], ["sau", 1000, "qua-han"]] as const) {
      const kq = m.trangThaiSauDangNhap(cho({ moc, now: moc + han * 60_000 + lech }))
      if (kq.ma !== mong || kq.han !== han || kq.nhacLuc !== new Date(moc + han * 60_000).toISOString()) sai.push(`${gio} ${nhan}`)
    }
  }
  return sai
}

test("VH6-AC-3a nhắc sau 10 phút ban ngày, 30 phút ban đêm; bài muộn thay lời nhắc", async () => {
  assert.deepEqual(HAN.map(([g]) => bd.hanPhut(vn(g))), [30, 10, 10, 30])
  assert.deepEqual(lechHan(bd), [])
  const moc = vn("07:00")
  const muon = bd.trangThaiSauDangNhap(cho({ moc, now: moc + 20 * 60_000, baiLuc: moc + 15 * 60_000 }))
  assert.deepEqual([muon.ma, muon.luc], ["co-bai", new Date(moc + 15 * 60_000).toISOString()])
  const caDem = await saoBd("10-phut-ca-dem", [["? 10 : 30", "? 10 : 10"]])
  assert.deepEqual(lechHan(caDem), ["06:59 trước", "06:59 sau", "22:00 trước", "22:00 sau"])
})

// ---------- AC-5: thứ tự khi nhiều trạng thái cùng đúng ----------

/** Thứ tự viết trong hợp đồng, từ thắng tới thua. */
const THU_TU = ["co-bai", "khong-doc-duoc", "khong-vao-kho", "mat-noi", "qua-han", "cho-bai"] as const

test("VH6-AC-5a mỗi cặp trạng thái cùng đúng ra đúng một, theo thứ tự hợp đồng; mất kết nối chỉ báo sau 60 giây", async () => {
  const moc = vn("10:00")
  const dat = {
    "co-bai": { baiLuc: moc + 5000 },
    "khong-doc-duoc": { loiDoc: true },
    "khong-vao-kho": { hongLuc: moc + 6000 },
    "mat-noi": { kenh: false },
    "qua-han": { now: moc + 11 * 60_000 },
    "cho-bai": {},
  } as const
  const lech = (m: Bd) => {
    const sai: string[] = []
    THU_TU.forEach((a, i) =>
      THU_TU.slice(i).forEach((b) => {
        const kq = m.trangThaiSauDangNhap(cho({ moc, now: moc + 2 * 60_000, ...dat[b], ...dat[a] }))
        if (kq.ma !== a) sai.push(`${a}+${b}`)
        if (kq.dangNhapLuc !== new Date(moc).toISOString()) sai.push(`${a}+${b}: giờ đăng nhập`)
      }),
    )
    return sai
  }
  assert.deepEqual(lech(bd), [])
  const hong = bd.trangThaiSauDangNhap(cho({ moc, now: moc + 1000, hongLuc: moc + 500 }))
  assert.equal(hong.luc, new Date(moc + 500).toISOString())
  const ma = (giay: number, kenh: boolean | null) => bd.trangThaiSauDangNhap(cho({ moc, now: moc + giay * 1000, kenh })).ma
  assert.deepEqual([ma(59, false), ma(61, false), ma(61, null), ma(601, null)], ["cho-bai", "mat-noi", "cho-bai", "qua-han"])
  const boHong = await saoBd("bo-nhanh-hong", [["v.hongLuc !== null", "false"]])
  assert.ok(lech(boHong).includes("khong-vao-kho+cho-bai"))
})

// ---------- AC-9, AC-2: đọc phần nhật ký ghi sau lúc bấm ----------

const MB = 1_048_576
const MOC = Date.parse("2026-12-28T12:39:40.000Z")
const gio = (lech: number) => new Date(MOC + lech * 1000).toISOString()
const dong = (lech: number, o: Parameters<typeof post>[0] = {}) => post({ gio: gio(lech), ...o }) + "\n"
/** Dòng vô hại dài ~200 byte, có chữ tiếng Việt, để độn tệp. */
const DON = `${gio(1)} post 202 {"accepted":0,"duplicates":1} group=nhóm mẫu đường số một account=default kev=off by=người mẫu\n`
const don = (byte: number) => DON.repeat(Math.ceil(byte / Buffer.byteLength(DON)))

const tep = (ten: string, noiDung = "") => {
  const f = join(tmp, ten)
  writeFileSync(f, noiDung)
  return f
}
const choCuoi = (f: string) => {
  const s = statSync(f)
  return { ino: s.ino, co: s.size }
}
/** Đọc `lan` lần liên tiếp, trả sổ đọc và số byte lớn nhất của một lần. */
async function doc(m: Bd, f: string, so: bd.SoDoc, lan = 1): Promise<number> {
  let max = 0
  for (let i = 0; i < lan; i++) {
    await m.docTiep(f, so, MOC, "default")
    max = Math.max(max, so.byteLanCuoi)
  }
  return max
}

test("VH6-AC-9a nhật ký 100 MB: mỗi lần đọc nhiều nhất 1 MB, chỉ phần ghi sau lúc bấm", async () => {
  const f = tep("9a.log")
  truncateSync(f, 100 * MB)
  const so = bd.moSoDoc(choCuoi(f))
  await doc(bd, f, so)
  assert.equal(so.byteLanCuoi, 0, "chưa có gì mới thì không đọc byte nào")
  appendFileSync(f, dong(5))
  await doc(bd, f, so)
  assert.deepEqual([so.baiLuc, so.byteLanCuoi], [MOC + 5000, Buffer.byteLength(dong(5))])
  // Lúc bấm chưa có tệp, lúc đọc tệp đã 100 MB: vẫn không quá 1 MB một lần.
  assert.equal(await doc(bd, f, bd.moSoDoc(null), 3), MB)
  const caTep = await saoBd("doc-ca-tep", [["Math.min(TRAN_BYTE, co - so.docToi)", "co - so.docToi"]])
  assert.ok((await doc(caTep, f, caTep.moSoDoc(null))) > MB, "bản sao đọc cả tệp phải vượt trần")
})

test("VH6-AC-9b dòng đúng nằm vắt ranh giới 1 MB, chỗ cắt rơi giữa một chữ tiếng Việt, vẫn ra giờ bài", async () => {
  const chu = dong(7, { nhom: "nhóm đường" })
  // Byte thứ 1.048.576 rơi vào giữa chữ «ó» (2 byte) của tên nhóm.
  const truocChu = Buffer.byteLength(chu.slice(0, chu.indexOf("ó")))
  const dau = don(MB - 4096)
  const thieu = MB - truocChu - 1 - Buffer.byteLength(dau)
  const f = tep("9b.log", dau + " ".repeat(thieu - 1) + "\n" + chu + don(1.5 * MB))
  const b = readFileSync(f)
  assert.ok(b[MB - 1] >= 0xc0 && (b[MB] & 0xc0) === 0x80, "chỗ cắt phải nằm giữa một chữ")
  const so = bd.moSoDoc(null)
  await doc(bd, f, so)
  assert.equal(so.baiLuc, null)
  const max = await doc(bd, f, so, 2)
  assert.deepEqual([so.baiLuc, max <= MB], [MOC + 7000, true])
  // Dòng ở cuối 2,5 MB: ba lần đọc thì tới.
  const g = tep("9b-2.log", don(2.5 * MB) + dong(8))
  const so2 = bd.moSoDoc(null)
  await doc(bd, g, so2, 2)
  assert.equal(so2.baiLuc, null)
  await doc(bd, g, so2)
  assert.equal(so2.baiLuc, MOC + 8000)
  const boDu = await saoBd("bo-dong-do", [["so.du = khuc.subarray(dau)", "so.du = RONG"]])
  const so3 = boDu.moSoDoc(null)
  await doc(boDu, f, so3, 3)
  assert.equal(so3.baiLuc, null, "bản sao bỏ phần dở phải sót dòng vắt ranh giới")
})

test("VH6-AC-9c nhật ký bị cắt ngắn hay thay tệp mới lớn hơn: đọc tiếp từ đầu", async () => {
  const cat = tep("9c-cat.log", don(4096))
  const so = bd.moSoDoc(choCuoi(cat))
  await doc(bd, cat, so)
  truncateSync(cat, 0)
  appendFileSync(cat, dong(9))
  await doc(bd, cat, so)
  assert.equal(so.baiLuc, MOC + 9000)

  const thay = tep("9c-thay.log", don(4096))
  const so2 = bd.moSoDoc(choCuoi(thay))
  renameSync(thay, `${thay}.1`)
  await doc(bd, thay, so2)
  assert.equal(so2.loiDoc, true, "giữa lúc thay, tệp vắng")
  writeFileSync(thay, dong(10) + don(8192))
  await doc(bd, thay, so2)
  assert.deepEqual([so2.baiLuc, so2.loiDoc], [MOC + 10_000, false])
  const boInode = await saoBd("bo-inode", [["st.ino !== so.ino", "false"]])
  const so3 = boInode.moSoDoc(choCuoi(`${thay}.1`))
  await doc(boInode, thay, so3)
  assert.equal(so3.baiLuc, null, "bản sao không so tệp phải sót bài ở đầu tệp mới")
})

test("VH6-AC-9d mất quyền đọc là «không đọc được»; có lại quyền thì đọc tiếp, không sót", async () => {
  const f = tep("9d.log", don(4096))
  const so = bd.moSoDoc(choCuoi(f))
  appendFileSync(f, dong(11))
  chmodSync(f, 0o000)
  await doc(bd, f, so)
  assert.deepEqual([so.loiDoc, so.baiLuc], [true, null])
  chmodSync(f, 0o600)
  await doc(bd, f, so)
  assert.deepEqual([so.loiDoc, so.baiLuc], [false, MOC + 11_000])
  // Lúc bấm không xem được tệp: bắt đầu từ 1 MB cuối, không đọc lại từ đầu.
  const lon = tep("9d-lon.log", dong(3) + don(1.5 * MB) + dong(12))
  const so2 = bd.moSoDoc("loi")
  await doc(bd, lon, so2)
  assert.deepEqual([so2.baiLuc, so2.byteLanCuoi], [MOC + 12_000, MB])
  // Chưa từng có nhật ký: không phải lỗi, chỉ là chưa có bài.
  const so3 = bd.moSoDoc(null)
  await doc(bd, join(tmp, "9d-chua-co.log"), so3)
  assert.equal(so3.loiDoc, false)
})

test("VH6-AC-9e hai lượt hỏi cùng lúc: đọc một lần, không sót", async () => {
  const f = tep("9e.log", don(1.5 * MB) + dong(13))
  const so = bd.moSoDoc(null)
  await Promise.all([bd.docTiep(f, so, MOC, "default"), bd.docTiep(f, so, MOC, "default")])
  assert.equal(so.docToi, MB)
  await Promise.all([bd.docTiep(f, so, MOC, "default"), bd.docTiep(f, so, MOC, "default")])
  assert.equal(so.baiLuc, MOC + 13_000)
  const boKhoa = await saoBd("bo-khoa-doc", [["if (so.dangDoc) return so.dangDoc", ""]])
  const so2 = boKhoa.moSoDoc(null)
  await Promise.all([boKhoa.docTiep(f, so2, MOC, "default"), boKhoa.docTiep(f, so2, MOC, "default")])
  assert.notEqual(so2.docToi, MB, "bản sao bỏ khoá phải đọc chồng")
})

test("VH6-AC-2b chỉ tính bài từ 30 giây trước mốc; đoạn thật 28/12 ra 19:39", async () => {
  const f = tep("2b.log", dong(-31) + dong(-29) + dong(4))
  const so = bd.moSoDoc(null)
  await doc(bd, f, so)
  assert.equal(so.baiLuc, MOC - 29_000)
  const cu = tep("2b-cu.log", dong(-31) + dong(3, { tk: "acc2" }) + dong(3, { nhan: 0 }))
  const so2 = bd.moSoDoc(null)
  await doc(bd, cu, so2)
  assert.equal(so2.baiLuc, null)
  const boMoc = await saoBd("bo-loc-moc", [["kq.luc < moc - NOI_TRUOC_MOC_MS", "false"]])
  const so3 = boMoc.moSoDoc(null)
  await doc(boMoc, cu, so3)
  assert.equal(so3.baiLuc, MOC - 31_000, "bản sao bỏ lọc mốc phải nhận dòng cũ 31 giây")

  const mau = JSON.parse(readFileSync(join(RANG, "moc-2812.json"), "utf8")) as { moc: string; mong: string }
  const so4 = bd.moSoDoc(null)
  await bd.docTiep(join(RANG, "doan-2812.txt"), so4, Date.parse(mau.moc), "default")
  assert.ok(so4.baiLuc)
  assert.equal(new Date(so4.baiLuc).toLocaleTimeString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }), mau.mong)
})

// ---------- AC-8: rào của chính tệp này ----------

test("VH6-AC-8a rào: đường ra ngoài thư mục tạm thì ném, nêu tên đường", () => {
  const p = admin.zaloAdminPaths()
  assert.doesNotThrow(() => assertRao(tmp, p))
  assert.throws(() => assertRao(tmp, p, HOME_THAT), /đường lạc — HOME/)
  for (const ten of ["openclaw", "config", "qrDir", "hookLog"] as const) {
    assert.throws(() => assertRao(tmp, { ...p, [ten]: "/var/khong-phai-tam" }), new RegExp(`đường lạc — ${ten}`))
  }
})

// ---------- AC-5: trạng thái kênh ----------

/** Bốn mẫu thật của kho, đọc từ bộ canh S03 để không lệch. */
const MAU = Object.fromEntries(
  [...readFileSync(join(APP, "../scripts/l6d-down-keo-dai-ly-do/acceptance.mjs"), "utf8").matchAll(/^const (MAU_\w+) = "(- Zalo Personal default: [^"]+)";/gm)].map((m) => [m[1], m[2]]),
)
const KENH: [ten: string, dauRa: string, tk: string, mong: boolean | null][] = [
  ["nối", MAU.MAU_UP_THAT, "default", true],
  ["disconnected", MAU.MAU_DISCONNECTED, "default", false],
  ["chạy mà không báo nối", MAU.MAU_1311, "default", false],
  ["stopped", MAU.MAU_0911, "default", false],
  ["tài khoản có tên", "- Zalo Personal acc2 (Tên mẫu): enabled, configured, linked, running, connected, in:just now", "acc2", true],
  ["tên chứa «: connected»", "- Zalo Personal acc2 (a: connected, b): enabled, configured, linked, running, disconnected", "acc2", false],
  ["hai mã trùng tiền tố", `- Zalo Personal acc22: enabled, linked, running, connected\n- Zalo Personal acc2: enabled, linked, running, disconnected`, "acc2", false],
  ["gateway im", "Gateway not reachable; showing config-only status.\nMode: local\n\n- Zalo Personal default: enabled, configured, linked", "default", null],
]
const kenhLech = (m: Admin) => KENH.filter(([, ra, tk, mong]) => m.trangThaiKenh(ra, tk) !== mong).map(([ten]) => ten)

test("VH6-AC-5b chỉ dòng có chữ connected đứng riêng của đúng tài khoản mới là nối; gateway im là không biết", async () => {
  assert.equal(Object.keys(MAU).length, 4, "đủ bốn mẫu của kho")
  assert.deepEqual(kenhLech(admin), [])
  assert.equal(admin.trangThaiKenh("Gateway reachable.\n", "default"), null, "không có dòng của tài khoản")
  assert.equal(admin.trangThaiKenh("- Zalo Personal default: enabled, configured, linked", "default"), null, "dòng không nói gì về kênh")
  const cu = await saoAdmin("bieu-thuc-cu", [
    ['export function trangThaiKenh(stdout: string, accountId: string): boolean | null {', 'export function trangThaiKenh(stdout: string, accountId: string): boolean | null {\n  return new RegExp(`Zalo Personal(\\\\s+${accountId})?\\\\s*:[^\\\\n]*connected`).test(stdout);'],
  ])
  assert.ok(kenhLech(cu).includes("disconnected"), "biểu thức cũ phải đọc «disconnected» thành nối")
})

// ---------- AC-6: mã QR của đúng lượt, còn sống ----------

test("VH6-AC-6a ảnh QR cũ nằm sẵn: không phản hồi nào trả nó, kể cả trước khi có ảnh mới", async () => {
  const canhBao = async (m: Admin, id: string) => {
    writeFileSync(join(qrDir, `openclaw-zalouser-qr-${id}.png`), "QR-CU")
    datCo(`${id}.tre`, "1")
    const ra: (string | null)[] = []
    const lan = m.startZaloLogin(id)
    for (let i = 0; i < 6; i++) {
      ra.push(anh((await m.zaloLoginStatus(id)).qrBase64))
      await ngu(100)
    }
    ra.push(anh((await lan).qrBase64))
    await m.cancelZaloLogin(id)
    return ra
  }
  const ra = await canhBao(admin, "t1")
  assert.ok(!ra.includes("QR-CU"), JSON.stringify(ra))
  assert.match(ra.at(-1) ?? "", /^QR-t1-\d+$/)
  const cu = await saoAdmin("khong-so-dau-anh", [["if (h.anhCu && ", "if (false && h.anhCu && "]])
  assert.ok((await canhBao(cu, "t2")).includes("QR-CU"), "bản sao bỏ so ảnh phải trả ảnh cũ")
})

test("VH6-AC-6b mã QR ẩn sau 100 giây, lệnh vẫn chạy", async (t: TestContext) => {
  const { qrBase64 } = await admin.startZaloLogin("t3")
  assert.match(anh(qrBase64) ?? "", /^QR-t3-/)
  const { luot } = await admin.zaloLoginStatus("t3")
  t.mock.timers.enable({ apis: ["Date"], now: luot!.anhLuc! + 99_000 })
  assert.equal((await admin.zaloLoginStatus("t3")).qrBase64, qrBase64)
  t.mock.timers.setTime(luot!.anhLuc! + 101_000)
  const sau = await admin.zaloLoginStatus("t3")
  assert.deepEqual([sau.qrBase64, sau.processAlive], [null, true])
  t.mock.timers.reset()
  await admin.cancelZaloLogin("t3")
})

test("VH6-AC-6c «Mã QR mới» dừng lượt cũ trước rồi mới chạy lượt mới; lượt cũ thoát muộn không đổi lượt mới", async () => {
  datCo("t4.dung-cham", "0.6")
  const mot = await admin.startZaloLogin("t4")
  const hai = await admin.startZaloLogin("t4")
  assert.notEqual(hai.qrBase64, mot.qrBase64)
  const [l1, l2] = spyCua("t4")
  const thu = spy()
  assert.ok(thu.indexOf(`dung pid=${pidCua(l1)}`) < thu.indexOf(l2), "lượt đầu phải dừng xong trước lệnh thứ hai")
  assert.ok(thu.includes(`dung pid=${pidCua(l1)}`))
  const st = await admin.zaloLoginStatus("t4")
  assert.deepEqual([anh(st.qrBase64), st.processAlive, st.luot?.ketThuc], [`QR-t4-${pidCua(l2)}`, true, null])
  await admin.cancelZaloLogin("t4")
  assert.equal((await admin.zaloLoginStatus("t4")).luot, null)
  assert.deepEqual(spyCua("t4").map(pidCua).filter(songPid), [])

  const khongDung = await saoAdmin("khong-dung-cu", [["await dungLuot(logins.get(accountId));", ""]])
  await khongDung.startZaloLogin("t5")
  await khongDung.startZaloLogin("t5")
  const [cu, moi] = spyCua("t5").map(pidCua)
  assert.deepEqual([cu, moi].map(songPid), [true, true], "bản sao không dừng lượt cũ phải còn hai tiến trình")
  // Nhờ bản sao ấy có một lượt đầu còn sống sau lượt hai: cho nó thoát muộn.
  process.kill(cu, "SIGTERM")
  await choToi(() => !songPid(cu), "lượt đầu thoát")
  await ngu(50)
  const con = await khongDung.zaloLoginStatus("t5")
  assert.deepEqual([anh(con.qrBase64), con.processAlive, con.luot?.ketThuc], [`QR-t5-${moi}`, true, null], "sự kiện thoát muộn của lượt đầu không ghi vào lượt hai")
})

test("VH6-AC-6d hai lời xin mã cùng lúc: một tiến trình sống, mã đang hiện là của đúng tiến trình ấy", async () => {
  // Hai lời cùng lúc vào hàng đợi theo thứ tự nào cũng được; lời bị thay có thể về tay không, lời còn lại phải có mã.
  const ra = await Promise.all([admin.startZaloLogin("t6"), admin.startZaloLogin("t6")])
  const song = spyCua("t6").map(pidCua).filter(songPid)
  assert.equal(song.length, 1)
  assert.ok(ra.some((r) => anh(r.qrBase64) === `QR-t6-${song[0]}`))
  assert.equal(anh((await admin.zaloLoginStatus("t6")).qrBase64), `QR-t6-${song[0]}`)
  await admin.cancelZaloLogin("t6")
  // Khe giữa «dừng lượt cũ» và «chạy lệnh mới» mở cố định 300 ms ở cả hai bản sao, để kết quả không tuỳ tốc độ đọc tệp.
  const DUNG_CU = "await dungLuot(logins.get(accountId));"
  const KHE: [string, string] = [DUNG_CU, `${DUNG_CU} await new Promise((r) => setTimeout(r, 300));`]
  const songSau = async (id: string, m: Admin) => {
    await Promise.all([m.startZaloLogin(id), m.startZaloLogin(id)])
    return spyCua(id).map(pidCua).filter(songPid).length
  }
  assert.equal(await songSau("t35", await saoAdmin("co-khe", [KHE])), 1)
  const khongHang = await saoAdmin("bo-hang-doi", [KHE, ["(hangDoi.get(accountId) ?? Promise.resolve()).then(viec)", "viec()"]])
  assert.equal(await songSau("t7", khongHang), 2, "bản sao bỏ hàng đợi phải để hai tiến trình sống")
})

test("VH6-AC-6j lượt do trang dừng mà thoát 0 thì không phải đăng nhập thành công; tiến trình con lì cũng bị dừng", async () => {
  datCo("t14.sach")
  datCo("t14.con")
  await admin.startZaloLogin("t14")
  const con = Number(readFileSync(join(co, "t14.con-pid"), "utf8"))
  assert.ok(songPid(con))
  await admin.startZaloLogin("t14")
  const sau = await admin.zaloLoginStatus("t14")
  assert.equal(sau.thanhCong, null, "xin mã mới: lượt cũ không được tính là đăng nhập xong")
  await choToi(() => !songPid(con), "tiến trình con của lượt cũ")
  await admin.cancelZaloLogin("t14")
  assert.equal((await admin.zaloLoginStatus("t14")).thanhCong, null, "huỷ: không được tính là đăng nhập xong")
  await choToi(() => !songPid(Number(readFileSync(join(co, "t14.con-pid"), "utf8"))), "tiến trình con của lượt bị huỷ")
})

test("VH6-AC-6e lệnh hỏng thì trả ngay, không chờ đủ 20 giây", async () => {
  const nhanh = async (viec: () => Promise<unknown>) => {
    const t0 = performance.now()
    await viec()
    assert.ok(performance.now() - t0 < 3000, "quá 3 giây")
  }
  datCo("t8.khong-ma")
  datCo("t8.thoat", "1")
  await nhanh(async () => assert.equal((await admin.startZaloLogin("t8")).qrBase64, null))
  assert.deepEqual([(await admin.zaloLoginStatus("t8")).luot?.ketThuc?.ma, (await admin.zaloLoginStatus("t8")).luot?.anhLuc], [1, null])

  datCo("t9.khong-ma")
  await nhanh(async () => {
    const lan = admin.startZaloLogin("t9")
    await choToi(() => spyCua("t9").length === 1, "lệnh chạy")
    process.kill(pidCua(spyCua("t9")[0]), "SIGKILL")
    assert.equal((await lan).qrBase64, null)
  })
  const giet = await admin.zaloLoginStatus("t9")
  assert.deepEqual([giet.luot?.ketThuc?.ma, giet.processAlive], [null, false])

  const thieu = await saoAdmin("thieu-tep", [['".openclaw/bin/openclaw"', '".openclaw/bin/khong-co"']])
  await nhanh(async () => assert.equal((await thieu.startZaloLogin("t10")).qrBase64, null))
  const st = await thieu.zaloLoginStatus("t10")
  assert.deepEqual([st.luot?.ketThuc?.ma, st.processAlive], [null, false])
})

test("VH6-AC-6f lượt hỏng sau một lượt thành công giữ mốc của lượt thành công", async () => {
  datCo("t11.thoat", "0")
  await admin.startZaloLogin("t11")
  await choToi(async () => (await admin.zaloLoginStatus("t11")).thanhCong !== null, "lượt đầu thoát 0")
  const moc = (await admin.zaloLoginStatus("t11")).thanhCong!.ketThuc!.luc
  datCo("t11.thoat", "1")
  datCo("t11.khong-ma")
  await admin.startZaloLogin("t11")
  const st = await admin.zaloLoginStatus("t11")
  assert.deepEqual([st.luot?.ketThuc?.ma, st.thanhCong?.ketThuc?.luc], [1, moc])
  assert.notEqual(st.luot, st.thanhCong)
})

test("VH6-AC-7f gỡ tài khoản thì quên lần đăng nhập cũ; lệnh đang chạy không bị dừng, kết thúc muộn cũng không dựng lại mốc", async () => {
  const con = async (id: string) => {
    const { luot, thanhCong } = await admin.zaloLoginStatus(id)
    return [luot, thanhCong]
  }
  datCo("t31.thoat", "0")
  await admin.startZaloLogin("t31")
  await choToi(async () => (await admin.zaloLoginStatus("t31")).thanhCong !== null, "t31 thoát 0")
  await admin.deleteZaloAccount("t31")
  assert.deepEqual(await con("t31"), [null, null])

  await admin.startZaloLogin("t32")
  const { luot } = await admin.zaloLoginStatus("t32")
  await admin.deleteZaloAccount("t32")
  await ngu(300)
  assert.equal(luot!.ketThuc, null, "gỡ tài khoản không được dừng lệnh đăng nhập đang chạy")
  datCo("t32.thoat", "0") // ai đó vẫn quét mã sau khi tài khoản đã gỡ
  await choToi(() => luot!.ketThuc?.ma === 0, "t32 thoát 0")
  assert.deepEqual(await con("t32"), [null, null], "lệnh kết thúc muộn dựng lại mốc cho tài khoản đã gỡ")
})

test("VH6-AC-6g ảnh ra sau khi lời xin mã đã thôi chờ: lần hỏi trạng thái sau vẫn nhận ảnh", async () => {
  datCo("t12.tre", "1.5")
  const ngan = await saoAdmin("cho-ngan", [["const CHO_QR_MS = 20_000", "const CHO_QR_MS = 500"]])
  assert.equal((await ngan.startZaloLogin("t12")).qrBase64, null)
  await choToi(async () => (await ngan.zaloLoginStatus("t12")).qrBase64 !== null, "ảnh ra muộn")
  await ngan.cancelZaloLogin("t12")
})

test("VH6-AC-6h lệnh lì không nghe tín hiệu dừng thì bị buộc dừng, lượt mới vẫn chạy", async () => {
  datCo("t13.li")
  const gon = await saoAdmin("cho-dung-ngan", [["const CHO_DUNG_MS = 5_000", "const CHO_DUNG_MS = 400"]])
  await gon.startZaloLogin("t13")
  await gon.startZaloLogin("t13")
  const [p1, p2] = spyCua("t13").map(pidCua)
  assert.deepEqual([songPid(p1), songPid(p2)], [false, true])
  await gon.cancelZaloLogin("t13")
  assert.equal(songPid(p2), false)
})

// ---------- Qua route thật (cần DB của riêng lượt: route đọc phiên và ghi audit) ----------

let phien: Awaited<ReturnType<typeof luocDoPhienAdmin>> | undefined
let route: Route
/** Mở lược đồ tạm và nạp route ở ca đầu tiên cần nó — ca thuần không đụng DB. */
async function moRoute(): Promise<Route> {
  if (!phien) {
    phien = await luocDoPhienAdmin("vh6")
    process.env.DATABASE_URL = phien.url
    route = await import("../src/app/api/v1/ops/zalo/login/route")
  }
  return route
}
/** Bản sao route: đổi lối tắt «@/» thành đường tuyệt đối để nạp từ thư mục tạm; dùng chung zalo-admin với route thật. */
async function saoRoute(ten: string, doi: [string, string][]): Promise<Route> {
  await moRoute()
  const f = ghiBanSao(ROUTE_SRC, ten, doi)
  const chu = readFileSync(f, "utf8").replaceAll('"@/lib/', `"${APP}/src/lib/`).replace('"next/server"', `"${APP}/node_modules/next/server.js"`)
  writeFileSync(f, chu)
  return (await import(f)) as Route
}
const URL_LOGIN = "http://localhost/api/v1/ops/zalo/login"
const than = async (r: Response) => {
  const chu = await r.text()
  assert.equal(r.status, 200, chu)
  return JSON.parse(chu) as Than
}
const xin = async (id: string, r: Route = route) =>
  than(await r.POST(new Request(URL_LOGIN, { method: "POST", headers: { cookie: phien!.cookie, "content-type": "application/json" }, body: JSON.stringify({ accountId: id }) })))
const hoi = async (id: string, r: Route = route) =>
  than(await r.GET(new Request(`${URL_LOGIN}?account=${encodeURIComponent(id)}`, { headers: { cookie: phien!.cookie } })))
/** Cho openclaw giả thoát và chờ module ghi nhận. */
async function thoat(id: string, ma: string): Promise<void> {
  datCo(`${id}.thoat`, ma)
  await choToi(async () => (await admin.zaloLoginStatus(id)).processAlive === false, `${id} thoát ${ma}`)
}
const ghiHook = (d: string) => appendFileSync(hookLog, d + "\n")
const mocCua = async (id: string) => (await admin.zaloLoginStatus(id)).thanhCong!.ketThuc!.luc
const KENH_NOI = "Gateway reachable.\n- Zalo Personal ID: enabled, configured, linked, running, connected, in:just now\n"

test("VH6-AC-1 kênh còn báo nối mà chưa quét thì vẫn «chờ quét»; lệnh thoát 0 mới là đã đăng nhập", async () => {
  await moRoute()
  datCo("status", KENH_NOI.replace("ID", "t20"))
  const chay = async (id: string, r: Route) => {
    const dau = await xin(id, r)
    return [dau, await hoi(id, r)] as const
  }
  const [dau, sau] = await chay("t20", route)
  for (const kq of [dau, sau]) {
    assert.equal(kq.trangThai?.ma, "cho-quet")
    assert.ok(!("connected" in kq), "không còn cờ nối")
    assert.match(anh(kq.qrBase64) ?? "", /^QR-t20-/)
  }
  const t0 = Date.now()
  await thoat("t20", "0")
  const xong = await hoi("t20")
  assert.equal(xong.trangThai?.ma, "cho-bai")
  const luc = Date.parse(xong.trangThai!.dangNhapLuc!)
  assert.ok(luc >= t0 && luc <= Date.now(), "giờ đăng nhập là giờ lệnh thoát")
  assert.deepEqual([xong.qrBase64, xong.processAlive], [null, false])

  const tuLucBam = await saoRoute("moc-luc-bam", [
    ["const moc = luot?.ketThuc?.luc;", "const moc = luot?.startedAt;"],
    ["if (!luot || luot === thanhCong) return ra(await sauDangNhap(accountId, thanhCong));", "if (luot) return ra(await sauDangNhap(accountId, luot));"],
  ])
  assert.notEqual((await chay("t21", tuLucBam))[0].trangThai?.ma, "cho-quet", "bản sao lấy mốc từ lúc bấm phải sai ở «chờ quét»")
})

test("VH6-AC-2c qua route: bài của đúng tài khoản ra giờ bài, bài trước mốc 31 giây và của tài khoản khác thì không", async () => {
  await moRoute()
  await xin("t22")
  await thoat("t22", "0")
  const moc = await mocCua("t22")
  const luc = (ms: number) => new Date(ms).toISOString()
  ghiHook(post({ gio: luc(moc - 31_000), tk: "t22" }))
  ghiHook(post({ gio: luc(moc + 500), tk: "t23" }))
  ghiHook(post({ gio: luc(moc + 600), tk: "t22", nhan: 0 }))
  assert.equal((await hoi("t22")).trangThai?.ma, "cho-bai")
  ghiHook(post({ gio: luc(moc - 29_000), tk: "t22" }))
  const kq = await hoi("t22")
  assert.deepEqual([kq.trangThai?.ma, kq.trangThai?.luc], ["co-bai", luc(moc - 29_000)])
})

test("VH6-AC-3c AC-4b qua route: bài tới mà không vào kho, rồi vào kho; quá hạn rồi bài muộn", async (t: TestContext) => {
  await moRoute()
  await xin("t24")
  await thoat("t24", "0")
  const moc = await mocCua("t24")
  const luc = (ms: number) => new Date(ms).toISOString()
  datCo("status", KENH_NOI.replace("ID", "t24"))
  const han = bd.hanPhut(moc)
  t.mock.timers.enable({ apis: ["Date"], now: moc + han * 60_000 + 1000 })
  const qua = await hoi("t24")
  assert.deepEqual([qua.trangThai?.ma, qua.trangThai?.han], ["qua-han", han])
  ghiHook(`${luc(moc + 1000)} spool +1 group=nhom-mau account=t24`)
  assert.equal((await hoi("t24")).trangThai?.ma, "khong-vao-kho")
  ghiHook(post({ gio: luc(moc + 2000), tk: "t24" }))
  assert.deepEqual([(await hoi("t24")).trangThai?.ma, (await hoi("t24")).trangThai?.luc], ["co-bai", luc(moc + 2000)])
  t.mock.timers.reset()
})

test("VH6-AC-5e đồng hồ máy lùi lại thì không dùng trạng thái kênh đã nhớ từ giờ tương lai", async (t: TestContext) => {
  const luc = Date.now()
  t.mock.timers.enable({ apis: ["Date"], now: luc + 45 * 60_000 }) // không trùng mốc 10 hay 30 phút của ca 3c: câu nhớ dùng chung cả tệp
  datCo("status", KENH_NOI.replace("ID", "t28"))
  assert.equal(await admin.kenhNoi("t28"), true)
  datCo("status", KENH_NOI.replace("ID", "t28").replace(" connected", " disconnected"))
  assert.equal(await admin.kenhNoi("t28"), true, "trong 10 giây dùng lại câu đã nhớ")
  t.mock.timers.setTime(luc)
  assert.equal(await admin.kenhNoi("t28"), false)
  t.mock.timers.reset()
  rmSync(join(co, "status"))
})

test("VH6-AC-5d tám đầu ra trạng thái kênh qua route: chỉ kênh không nối thật mới ra «mất kết nối», và sau 60 giây", async (t: TestContext) => {
  await moRoute()
  for (const id of ["default", "acc2"]) {
    await xin(id)
    await thoat(id, "0")
  }
  const mocMuon = Math.max(await mocCua("default"), await mocCua("acc2"))
  const dat = (ms: number) => t.mock.timers.setTime(ms)
  t.mock.timers.enable({ apis: ["Date"], now: mocMuon })
  datCo("status", MAU.MAU_DISCONNECTED)
  dat((await mocCua("default")) + 59_000)
  assert.equal((await hoi("default")).trangThai?.ma, "cho-bai", "59 giây chưa báo")
  for (const [i, [ten, ra, tk, mong]] of KENH.entries()) {
    datCo("status", ra)
    dat(mocMuon + 61_000 + i * 20_000) // quá hạn nhớ 10 giây của đầu ra trước
    assert.equal((await hoi(tk)).trangThai?.ma, mong === false ? "mat-noi" : "cho-bai", ten)
  }
  rmSync(join(co, "status")) // gateway chết: lệnh thoát 1
  dat(mocMuon + 61_000 + KENH.length * 20_000)
  assert.equal((await hoi("default")).trangThai?.ma, "cho-bai", "lệnh trạng thái hỏng là không biết")
  t.mock.timers.reset()
})

test("VH6-AC-6i qua route: mã hết hạn, chưa có mã, chưa đăng nhập được; lượt hỏng giữ trạng thái lần trước ở `truoc`", async (t: TestContext) => {
  await moRoute()
  datCo("t25.khong-ma")
  datCo("t25.thoat", "1")
  const khong = await xin("t25")
  assert.deepEqual([khong.qrBase64, khong.trangThai?.ma], [null, "chua-co-ma"])
  assert.equal((await hoi("t25")).truoc, null)

  await xin("t26")
  const { luot } = await admin.zaloLoginStatus("t26")
  t.mock.timers.enable({ apis: ["Date"], now: luot!.anhLuc! + 101_000 })
  const het = await hoi("t26")
  assert.deepEqual([het.trangThai?.ma, het.qrBase64, het.processAlive], ["ma-het-han", null, true])
  t.mock.timers.reset()
  await thoat("t26", "1")
  assert.equal((await hoi("t26")).trangThai?.ma, "chua-dang-nhap")

  await xin("t27")
  await thoat("t27", "0")
  const moc = await mocCua("t27")
  datCo("t27.khong-ma")
  datCo("t27.thoat", "1")
  await xin("t27")
  const sau = await hoi("t27")
  assert.deepEqual([sau.trangThai?.ma, sau.truoc?.ma, sau.truoc?.dangNhapLuc], ["chua-co-ma", "cho-bai", new Date(moc).toISOString()])
})

test("VH6-AC-7b tải lại trang: phút 59 còn trạng thái, phút 61 thì hết", async (t: TestContext) => {
  await moRoute()
  await xin("t28")
  await thoat("t28", "0")
  const moc = await mocCua("t28")
  ghiHook(post({ gio: new Date(moc + 1000).toISOString(), tk: "t28" }))
  t.mock.timers.enable({ apis: ["Date"], now: moc + 59 * 60_000 })
  assert.equal((await hoi("t28")).trangThai?.ma, "co-bai")
  t.mock.timers.setTime(moc + 61 * 60_000)
  assert.equal((await hoi("t28")).trangThai, null)
  t.mock.timers.reset()
})

test("VH6-AC-8b chỉ một lệnh đăng nhập mỗi lần xin mã, không ghi gì, không lộ tên, vai thiếu quyền vẫn bị chặn", async (t: TestContext) => {
  await moRoute()
  const bam = (f: string) => createHash("sha256").update(readFileSync(f)).digest("hex")
  const CAY = ["Nhóm Cấy Sẵn", "Người Cấy Sẵn", TEN_TK, HO_SO]
  const now = new Date().toISOString()
  await xin("t29")
  ghiHook(post({ gio: now, tk: "t29", nhom: CAY[0], ten: CAY[1] }))
  const truoc = [hookLog, admin.zaloAdminPaths().config].map(bam)
  const n = spy().length
  const chu = [JSON.stringify(await xin("t29")), JSON.stringify(await hoi("t29"))]
  await thoat("t29", "0")
  const co1 = await hoi("t29")
  assert.equal(co1.trangThai?.ma, "cho-bai", "dòng ghi trước lúc bấm không tính")
  chu.push(JSON.stringify(co1))
  // Đầu ra trạng thái kênh mang tên tài khoản; route đọc nó khi quá 60 giây chưa có bài.
  const KENH_TEN = `Gateway reachable.\n- Zalo Personal t29 (${TEN_TK}): enabled, configured, linked, running, disconnected\n`
  datCo("status", KENH_TEN)
  t.mock.timers.enable({ apis: ["Date"], now: (await mocCua("t29")) + 7 * 60_000 })
  const co15 = await hoi("t29")
  t.mock.timers.reset()
  assert.equal(co15.trangThai?.ma, "mat-noi")
  chu.push(JSON.stringify(co15))
  assert.deepEqual([hookLog, admin.zaloAdminPaths().config].map(bam), truoc, "nhật ký và cấu hình không đổi")
  ghiHook(post({ gio: new Date().toISOString(), tk: "t29", nhom: CAY[0], ten: CAY[1] }))
  const co2 = await hoi("t29")
  assert.equal(co2.trangThai?.ma, "co-bai")
  chu.push(JSON.stringify(co2))
  const lo = (ds: string[]) => CAY.filter((c) => ds.some((d) => d.includes(c)))
  assert.deepEqual(lo(chu), [])

  const lenh = spy().slice(n).filter((l) => !l.startsWith("dung "))
  const dangNhap = lenh.filter((l) => l.startsWith("channels login --channel zalouser --account t29 "))
  assert.equal(dangNhap.length, 1)
  assert.deepEqual(lenh.filter((l) => !dangNhap.includes(l) && !l.startsWith("channels status ")), [])

  const lo1 = await saoRoute("lo-dong", [
    ["return NextResponse.json(await docTrangThai(accountId));", 'return NextResponse.json({ ...(await docTrangThai(accountId)), dong: (await import("node:fs")).readFileSync(zaloAdminPaths().hookLog, "utf8") });'],
  ])
  assert.deepEqual(lo([JSON.stringify(await hoi("t29", lo1))]), CAY.slice(0, 2), "bản sao trả nguyên dòng nhật ký phải lộ tên cấy")
  const lo2 = await saoRoute("lo-tai-khoan", [
    ["return NextResponse.json(await docTrangThai(accountId));", 'return NextResponse.json({ ...(await docTrangThai(accountId)), cau_hinh: (await import("node:fs")).readFileSync(zaloAdminPaths().config, "utf8") });'],
  ])
  assert.deepEqual(lo([JSON.stringify(await hoi("t29", lo2))]), CAY.slice(2), "bản sao trả nguyên cấu hình phải lộ tên và hồ sơ tài khoản")

  const c = new pg.Client({ connectionString: phien!.url })
  await c.connect()
  try {
    const ops = await taoNguoi(c, "ops")
    for (const [cookie, ma] of [["", 401], [ops.cookie, 403]] as const) {
      const h = { cookie, "content-type": "application/json" }
      const m = spy().length
      assert.equal((await route.GET(new Request(`${URL_LOGIN}?account=t29`, { headers: h }))).status, ma)
      assert.equal((await route.POST(new Request(URL_LOGIN, { method: "POST", headers: h, body: '{"accountId":"t29"}' }))).status, ma)
      assert.equal(spy().length, m, "không lệnh openclaw nào chạy")
    }
  } finally {
    await c.end()
  }
})

test("VH6-AC-9f bài ghi trong lúc còn chờ quét không bị bỏ sót", async () => {
  await moRoute()
  const chay = async (id: string, r: Route) => {
    await xin(id, r)
    const gioBai: string[] = []
    for (let i = 0; i < 3; i++) {
      const g = new Date().toISOString()
      gioBai.push(g)
      ghiHook(post({ gio: g, tk: id }))
      assert.equal((await hoi(id, r)).trangThai?.ma, "cho-quet")
    }
    await thoat(id, "0")
    return { kq: (await hoi(id, r)).trangThai, dau: gioBai[0] }
  }
  const { kq, dau } = await chay("t30", route)
  assert.deepEqual([kq?.ma, kq?.luc], ["co-bai", dau])
  const doiCho = await saoRoute("doi-cho-doc-som", [
    ["if (!luot.ketThuc) return", "if (!luot.ketThuc) {\n    const so = soDoc.get(luot) ?? moSoDoc(luot.nhatKy);\n    soDoc.set(luot, so);\n    await docTiep(zaloAdminPaths().hookLog, so, Infinity, accountId);\n  }\n  if (!luot.ketThuc) return"],
  ])
  assert.equal((await chay("t19", doiCho)).kq?.ma, "cho-bai", "bản sao dời chỗ đọc khi chưa có mốc phải sót bài")
})

test("VH6-AC-9g qua route: mất quyền đọc là «không đọc được»; có lại quyền, cắt ngắn, thay tệp, dòng vắt ranh giới 1 MB đều ra giờ bài", async () => {
  await moRoute()
  const luc = (ms: number) => new Date(ms).toISOString()
  const giuLai = `${hookLog}.giu`
  renameSync(hookLog, giuLai) // ca này cắt và thay nhật ký: dùng tệp riêng, xong trả lại
  try {
    // Thay tệp bằng đổi tên như khi xoay nhật ký. Xoá rồi tạo lại thì Linux có thể cấp lại đúng số inode cũ.
    const ca: [id: string, lam: (moc: number) => void, soLan: number][] = [
      ["t33", (moc) => (truncateSync(hookLog, 0), ghiHook(post({ gio: luc(moc + 1000), tk: "t33" }))), 1],
      ["t34", (moc) => (renameSync(hookLog, `${hookLog}.cu`), writeFileSync(hookLog, post({ gio: luc(moc + 1000), tk: "t34" }) + "\n" + don(8192))), 1],
      ["t20", (moc) => appendFileSync(hookLog, don(MB - 40) + post({ gio: luc(moc + 1000), tk: "t20" }) + "\n" + don(1.4 * MB)), 2],
    ]
    for (const [id, lam, soLan] of ca) {
      writeFileSync(hookLog, don(4096))
      rmSync(join(co, `${id}.thoat`), { force: true })
      await xin(id)
      await thoat(id, "0")
      const moc = await mocCua(id)
      assert.equal((await hoi(id)).trangThai?.ma, "cho-bai", id)
      lam(moc)
      let kq = await hoi(id)
      for (let i = 1; i < soLan; i++) kq = await hoi(id)
      assert.deepEqual([kq.trangThai?.ma, kq.trangThai?.luc], ["co-bai", luc(moc + 1000)], id)
    }
    writeFileSync(hookLog, don(4096))
    rmSync(join(co, "t22.thoat"), { force: true })
    await xin("t22")
    await thoat("t22", "0")
    const moc = await mocCua("t22")
    ghiHook(post({ gio: luc(moc + 1000), tk: "t22" }))
    chmodSync(hookLog, 0o000)
    assert.equal((await hoi("t22")).trangThai?.ma, "khong-doc-duoc")
    chmodSync(hookLog, 0o600)
    assert.equal((await hoi("t22")).trangThai?.ma, "co-bai")
  } finally {
    rmSync(hookLog, { force: true })
    renameSync(giuLai, hookLog)
  }
})

// ---------- AC-3, AC-5, AC-7: chữ trên màn ----------

const tt = (ma: bd.MaTrangThai, o: Partial<bd.TrangThaiDangNhap> = {}): bd.TrangThaiDangNhap => ({ ma, dangNhapLuc: null, luc: null, han: null, nhacLuc: null, ...o })
const utc = (gioVn: string) => new Date(vn(gioVn)).toISOString()
const SAU = { dangNhapLuc: utc("19:38"), han: 10 as const, nhacLuc: utc("19:48") }
const chuCua = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/ ([,.:])/g, "$1").trim()
const loi = (t: bd.TrangThaiDangNhap, truoc: bd.TrangThaiDangNhap | null = null) => {
  const el = <man.LoiDangNhap trangThai={t} truoc={truoc} />
  return chuCua(renderToStaticMarkup(el))
}
const KIEM =
  "Bấm Xem nhóm: nhóm cần thu còn bật không. Mở Thu thập: kênh còn báo nối không. Quá 15 phút vẫn không có: mở sổ tay «Kênh S03 đứt», làm đủ bước 5."

/** Chữ viết trước theo bản mẫu đã duyệt: trạng thái → nhãn, màu nhãn, lời trong hộp, nút. */
const MAN: [bd.TrangThaiDangNhap, nhan: string, mau: string, loi: string, nut: string[]][] = [
  [tt("sinh-ma"), "Đang xin mã QR", "outline", "", ["huy"]],
  [tt("cho-quet"), "Đang chờ quét", "outline", "", ["huy", "ma-moi"]],
  [tt("ma-het-han"), "Mã đã hết hạn", "warning-light", "Mã QR chỉ dùng được 100 giây Bấm «Mã QR mới» khi đã cầm điện thoại.", ["huy", "ma-moi"]],
  [tt("chua-co-ma"), "Chưa có mã QR", "warning-light", "Lệnh đăng nhập dừng trước khi có mã Thường gặp khi tài khoản vẫn còn phiên: quét lại không giúp. Mở Thu thập xem kênh còn nối không.", ["ma-moi"]],
  [tt("chua-dang-nhap"), "Chưa đăng nhập được", "warning-light", "Lần quét không thành, hoặc bị từ chối trên điện thoại Bấm «Mã QR mới» khi đã cầm điện thoại.", ["ma-moi"]],
  [tt("cho-bai", SAU), "Chờ bài đầu tiên", "info-light", "Đã đăng nhập lúc 19:38 Đang chờ bài đầu tiên từ các nhóm. Chưa có trước 19:48 thì trang sẽ nhắc cần kiểm gì. Đóng hộp này vẫn xem được ở hàng tài khoản.", []],
  [tt("co-bai", { ...SAU, luc: utc("19:39") }), "Bài mới đầu tiên lúc 19:39", "success-light", "S03 đã chảy lại Đăng nhập lúc 19:38, bài đầu tiên vào kho lúc 19:39.", []],
  [tt("qua-han", SAU), "Chưa có bài sau 10 phút", "warning-light", `Đã đăng nhập lúc 19:38 nhưng chưa có bài ${KIEM}`, ["xem-nhom"]],
  [tt("qua-han", { dangNhapLuc: utc("01:10"), han: 30, nhacLuc: utc("01:40") }), "Chưa có bài sau 30 phút", "warning-light", `Đã đăng nhập lúc 01:10 nhưng chưa có bài ${KIEM}`, ["xem-nhom"]],
  [tt("khong-vao-kho", { ...SAU, luc: utc("19:39") }), "Bài tới máy, chưa vào kho", "destructive-light", "Đăng nhập tốt, chỗ hỏng ở bước ghi Bài đầu tiên tới lúc 19:39 nhưng dịch vụ nhận bài không ghi được. Kiểm dịch vụ nhận bài. Không cần quét lại QR.", []],
  [tt("mat-noi", SAU), "Mất kết nối", "destructive-light", "Kênh báo mất nối sau khi đăng nhập Quét lại không giúp vì tài khoản đã có phiên. Mở Thu thập xem kênh, rồi làm theo sổ tay «Kênh S03 đứt».", []],
  [tt("khong-doc-duoc", SAU), "Không đọc được nhật ký", "destructive-light", "Đã đăng nhập lúc 19:38, chưa biết có bài hay không Trang không đọc được nhật ký nhận bài. Mở Thu thập xem giờ bài cuối.", []],
]

test("VH6-AC-3b quá hạn nêu đủ ba việc cần kiểm, có đường sang Thu thập", () => {
  for (const [t] of MAN.filter(([t]) => t.ma === "qua-han")) {
    const h = renderToStaticMarkup(<man.LoiDangNhap trangThai={t} truoc={null} />)
    assert.equal([...h.matchAll(/<li/g)].length, 3)
    assert.match(h, /href="\/ops\/collections"/)
    assert.match(h, /role="note"/)
  }
})

test("VH6-AC-5c mỗi trạng thái một nhãn, một lời, đúng chữ bản mẫu; không chỗ nào còn nói «đã nối»", () => {
  for (const [t, nhan, mau, mong, nut] of MAN) {
    const h = renderToStaticMarkup(<man.NhanDangNhap trangThai={t} />)
    assert.equal(chuCua(h), nhan)
    assert.match(h, /role="status"/, nhan)
    assert.equal(man.MAU_NHAN[t.ma], mau, nhan)
    assert.equal(loi(t), mong, nhan)
    assert.deepEqual(man.nutCuaHop(t.ma), nut, nhan)
  }
  assert.equal(new Set(MAN.map(([t]) => t.ma)).size, Object.keys(man.MAU_NHAN).length, "mỗi mã trạng thái có ít nhất một ca")
  const khongMa = loi(tt("chua-co-ma"), tt("cho-bai", SAU))
  assert.ok(khongMa.endsWith("Lần đăng nhập thành công gần nhất: 19:38."), khongMa)

  for (const f of readdirSync(NGUON_UI)) assert.ok(!readFileSync(join(NGUON_UI, f), "utf8").includes("Đã kết nối"), f)
  const runbook = readFileSync(join(APP, "../docs/ops/de-xuat-van-hanh-on-dinh-1411.md"), "utf8")
  const muc6 = runbook.slice(runbook.indexOf("## 6. "), runbook.indexOf("## 7. "))
  assert.ok(muc6.length > 500)
  assert.ok(!muc6.includes("đã nối"), "runbook §6")
  assert.ok(muc6.includes("Bài mới đầu tiên lúc"), "runbook §6 nói chữ của trang")
})

test("VH6-AC-7a hỏi mọi tài khoản còn đổi được, không chỉ tài khoản đang chọn; hàng giữ trạng thái lần trước", async () => {
  const kq = (trangThai: bd.TrangThaiDangNhap | null, truoc: bd.TrangThaiDangNhap | null = null): man.KetQuaHoi => ({ qrBase64: null, processAlive: false, trangThai, truoc })
  const bang: [string, man.KetQuaHoi | undefined, boolean][] = [
    ["chưa hỏi lần nào", undefined, true],
    ["không có lượt nào, hay đã quá 60 phút", kq(null), false],
    ["đang xin mã", kq(tt("sinh-ma")), true],
    ["chờ quét", kq(tt("cho-quet")), true],
    ["mã hết hạn, lệnh còn chạy", kq(tt("ma-het-han")), true],
    ["chờ bài", kq(tt("cho-bai", SAU)), true],
    ["quá hạn", kq(tt("qua-han", SAU)), true],
    ["bài không vào kho", kq(tt("khong-vao-kho", SAU)), true],
    ["mất kết nối", kq(tt("mat-noi", SAU)), true],
    ["không đọc được", kq(tt("khong-doc-duoc", SAU)), true],
    ["có bài, còn trong 60 phút", kq(tt("co-bai", SAU)), true],
    ["chưa có mã", kq(tt("chua-co-ma")), true],
    ["chưa đăng nhập được", kq(tt("chua-dang-nhap")), true],
    ["chưa có mã, lần trước còn chờ bài", kq(tt("chua-co-ma"), tt("cho-bai", SAU)), true],
  ]
  for (const [ten, v, mong] of bang) assert.deepEqual(man.canHoi(["acc2"], { acc2: v }), mong ? ["acc2"] : [], ten)

  const hai = { default: kq(tt("cho-bai", SAU)), acc2: kq(tt("cho-bai", SAU)) }
  const thieu = (m: typeof man) => ["default", "acc2"].filter((id) => !m.canHoi(["default", "acc2"], hai).includes(id))
  assert.deepEqual(thieu(man), [])
  const nguon = readFileSync(join(NGUON_UI, "zalo-login-state.tsx"), "utf8").replaceAll('"@/', `"${APP}/src/`).replaceAll(/from "(next\/link|react|lucide-react)"/g, (_, m) => `from "${APP}/node_modules/${m}"`)
  const f = join(tmp, "zalo-login-state.tsx")
  writeFileSync(f, `import React from "${APP}/node_modules/react"\n${nguon}`) // ngoài app không có tsconfig: JSX kiểu cũ
  const motThoi = (await import(ghiBanSao(f, "chi-dang-chon", [["return accountIds.filter(", 'return accountIds.filter((id) => id === "default").filter(']]))) as typeof man
  assert.deepEqual(thieu(motThoi), ["acc2"], "bản sao chỉ hỏi tài khoản đang chọn phải bỏ sót acc2")

  assert.equal(man.trangThaiHang(undefined), null)
  assert.equal(man.trangThaiHang(kq(tt("cho-quet")))?.ma, "cho-quet")
  assert.equal(man.trangThaiHang(kq(tt("chua-co-ma")))?.ma, "chua-co-ma")
  assert.equal(man.trangThaiHang(kq(tt("chua-co-ma"), tt("co-bai", SAU)))?.ma, "co-bai")
})

test("VH6-AC-8c khối dành cho máy chủ dựng ra như trước", () => {
  // Chụp ở main c6bdddee2, bỏ class (class do bộ ReUI giữ).
  const TRUOC =
    '<div><div data-slot="frame"><div data-slot="frame-panel"><div><div data-slot="frame-panel-title" role="heading" aria-level="3">Tài khoản Zalo</div><div data-slot="frame-panel-description">Thêm tài khoản bằng QR · gán nhóm thu · 1 nhóm – 1 tài khoản</div></div></div></div><div data-slot="frame"><div data-slot="frame-panel"><div data-slot="skeleton"></div></div></div><p>Danh sách từ máy thu (cập nhật mỗi 15 phút). Thêm tài khoản, QR, bật/tắt nhóm chỉ làm được trên máy thu.</p></div>'
  assert.equal(renderToStaticMarkup(<ZaloAccounts isCloud />).replace(/ class="[^"]*"/g, ""), TRUOC)
})

// ---------- Trang thật trong jsdom, máy chủ giả, đồng hồ giả: vòng hỏi, hộp QR, huỷ ----------

type LoiGoi = { m: string; id: string; tra: (v: man.KetQuaHoi) => void; hong: () => void }
const KQ = (o: Partial<man.KetQuaHoi> = {}): man.KetQuaHoi => ({ qrBase64: null, processAlive: false, trangThai: null, truoc: null, ...o })
const QUET = (qr: string) => KQ({ qrBase64: qr, processAlive: true, trangThai: tt("cho-quet") })

async function moTrang(t: TestContext, ids: string[], tuDong: (g: LoiGoi) => void) {
  const w = dom.window
  const goc = w.document.body.appendChild(w.document.createElement("div"))
  const root = createRoot(goc)
  const g = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
  const fetchCu = g.fetch
  g.IS_REACT_ACT_ENVIRONMENT = true
  t.after(async () => {
    await act(async () => root.unmount())
    t.mock.timers.reset()
    goc.remove()
    g.fetch = fetchCu
    g.IS_REACT_ACT_ENVIRONMENT = false
  })

  const goi: LoiGoi[] = []
  const taiKhoan = [...ids]
  const ok = (b: unknown) => Promise.resolve(new Response(JSON.stringify(b), { headers: { "content-type": "application/json" } }))
  g.fetch = ((url: string, o: RequestInit = {}) => {
    const m = o.method ?? "GET"
    const than = typeof o.body === "string" ? (JSON.parse(o.body) as { id?: string; accountId?: string }) : {}
    if (url.includes("zalo/groups")) return ok({ groups: [] })
    if (url.includes("zalo/accounts")) {
      if (m === "POST") taiKhoan.push(than.id!)
      return ok(m === "POST" ? { account: { accountId: than.id } } : { accounts: taiKhoan.map((id) => ({ accountId: id, name: null, profile: id, explicitGroups: true, enabledGroups: [] })) })
    }
    return new Promise((tra, hong) => {
      const g: LoiGoi = { m, id: than.accountId ?? new URL(url, w.location.href).searchParams.get("account")!, tra: (v) => void ok(v).then(tra), hong: () => hong(new TypeError("fetch failed")) }
      o.signal?.addEventListener("abort", () => hong(o.signal!.reason))
      goi.push(g)
      tuDong(g)
    })
  }) as typeof fetch
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.parse(utc("19:38")) })
  const yen = () => act(async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)) })
  const qua = async (giay: number) => {
    for (let i = 0; i < giay; i++) {
      await act(async () => t.mock.timers.tick(1000))
      await yen()
    }
  }
  await act(async () => root.render(<ZaloAccounts />))
  await yen()
  const hop = () => w.document.querySelector("[role=dialog]")
  const nut = (chu: string, trong: ParentNode = w.document) => [...trong.querySelectorAll("button")].find((b) => b.textContent?.trim() === chu)
  return {
    goi,
    w,
    yen,
    qua,
    hop,
    nut,
    bam: async (chu: string, trong?: ParentNode) => {
      const b = nut(chu, trong)
      assert.ok(b, `không có nút «${chu}»`)
      await act(async () => b.click())
      await yen()
    },
    /** Hàng tài khoản: khối chứa mã tài khoản và nhãn của nó. */
    hang: (id: string) => [...w.document.querySelectorAll("[data-slot=item]")].find((e) => e.textContent?.includes(id))?.textContent ?? "",
    dem: (m: string, id: string) => goi.filter((g) => g.m === m && g.id === id).length,
  }
}

test("VH6-AC-7c trang hỏi cả tài khoản không được chọn khi hộp đã đóng; hết 60 phút thì nhãn mất", async (t: TestContext) => {
  let kq = KQ({ trangThai: tt("cho-bai", SAU) })
  const tr = await moTrang(t, ["default", "acc2"], (g) => g.tra(g.id === "acc2" ? kq : KQ()))
  assert.match(tr.hang("acc2"), /Chờ bài đầu tiên/)
  assert.doesNotMatch(tr.hang("default"), /Chờ bài/)
  kq = KQ({ trangThai: tt("co-bai", { ...SAU, luc: utc("19:39") }) })
  await tr.qua(10)
  assert.match(tr.hang("acc2"), /Bài mới đầu tiên lúc 19:39/)
  kq = KQ() // máy chủ thôi giữ trạng thái
  await tr.qua(10)
  assert.doesNotMatch(tr.hang("acc2"), /Bài mới/)
  const n = tr.dem("GET", "acc2")
  await tr.qua(30)
  assert.equal(tr.dem("GET", "acc2"), n, "không còn gì để theo thì thôi hỏi")
})

test("VH6-AC-7d mất mạng một nhịp hay một lời hỏi treo: giữ nhãn đang có, nhịp sau hỏi tiếp", async (t: TestContext) => {
  let lam: (g: LoiGoi) => void = (g) => g.tra(KQ({ trangThai: tt("cho-bai", SAU) }))
  const tr = await moTrang(t, ["default"], (g) => lam(g))
  lam = (g) => g.hong()
  await tr.qua(10)
  assert.match(tr.hang("default"), /Chờ bài đầu tiên/)
  lam = () => {} // treo, không bao giờ trả lời
  await tr.qua(10)
  const n = tr.dem("GET", "default")
  lam = (g) => g.tra(KQ({ trangThai: tt("co-bai", { ...SAU, luc: utc("19:39") }) }))
  await tr.qua(35)
  assert.ok(tr.dem("GET", "default") > n, "lời hỏi treo không được làm đứng vòng hỏi")
  assert.match(tr.hang("default"), /Bài mới đầu tiên lúc 19:39/)
})

test("VH6-AC-7e nút đang giữ tiêu điểm biến mất khi trạng thái đổi thì tiêu điểm vẫn ở trong hộp, không rơi ra trang phía sau", async (t: TestContext) => {
  let kq = QUET("QQ==")
  const tr = await moTrang(t, ["default"], (g) => g.tra(kq))
  await tr.bam("Đăng nhập QR")
  const nut = tr.nut("Huỷ đăng nhập", tr.hop()!)!
  await act(async () => nut.focus())
  // so đúng sai, không so nút: in cây DOM làm ca đỏ thành treo
  assert.ok(tr.w.document.activeElement === nut, "chưa đặt được tiêu điểm vào nút huỷ")
  kq = KQ({ trangThai: tt("cho-bai", SAU) })
  await tr.qua(10)
  assert.ok(!tr.nut("Huỷ đăng nhập", tr.hop()!), "nút huỷ phải mất khi đã đăng nhập xong")
  assert.ok(tr.hop()!.contains(tr.w.document.activeElement), "tiêu điểm rơi ra ngoài hộp")
  const xong = tr.nut("Xong", tr.hop()!)!
  await act(async () => xong.focus())
  kq = KQ({ trangThai: tt("co-bai", { ...SAU, luc: utc("19:39") }) })
  await tr.qua(10)
  assert.ok(tr.w.document.activeElement === xong, "nút còn đó thì không được dời tiêu điểm")
})

test("VH6-AC-6k thêm tài khoản: hộp giữ «Đang xin mã QR» và nút huỷ suốt lúc chờ mã", async (t: TestContext) => {
  let post: LoiGoi | undefined
  const tr = await moTrang(t, ["default"], (g) => {
    if (g.m === "POST") post = g
    else g.tra(KQ())
  })
  const o = tr.w.document.querySelector<HTMLInputElement>("input[aria-label='Mã tài khoản mới']")!
  await act(async () => {
    Object.getOwnPropertyDescriptor(tr.w.HTMLInputElement.prototype, "value")!.set!.call(o, "acc9")
    o.dispatchEvent(new tr.w.Event("input", { bubbles: true }))
  })
  await act(async () => void o.form!.dispatchEvent(new tr.w.Event("submit", { bubbles: true, cancelable: true })))
  await tr.qua(6)
  assert.ok(post, "chưa gửi lời xin mã")
  assert.match(tr.hop()?.textContent ?? "", /Đang xin mã QR/)
  assert.ok(!!tr.nut("Huỷ đăng nhập", tr.hop()!))
  post.tra(QUET("QQ=="))
  await tr.yen()
  assert.match(tr.hop()?.textContent ?? "", /Đang chờ quét/)
  assert.ok(tr.hop()!.querySelector("img")?.src.endsWith("QQ=="))
})

test("VH6-AC-6l mất mạng quá 100 giây thì trang tự ẩn mã; xin mã mới hay huỷ thì phản hồi cũ về muộn bị bỏ", async (t: TestContext) => {
  let dut = false
  const post: LoiGoi[] = []
  const tr = await moTrang(t, ["default"], (g) => {
    if (g.m === "POST") post.push(g)
    else if (g.m === "DELETE") g.tra(KQ())
    else if (dut) g.hong()
    else g.tra(post.length ? QUET("QQ==") : KQ())
  })
  await tr.bam("Đăng nhập QR")
  post[0].tra(QUET("QQ=="))
  await tr.yen()
  dut = true
  await tr.qua(95)
  assert.ok(!!tr.hop()!.querySelector("img"), "95 giây mã còn quét được")
  await tr.qua(6)
  assert.ok(!tr.hop()!.querySelector("img"), "quá 100 giây mà mã còn hiện")
  assert.match(tr.hop()!.textContent ?? "", /Mã đã hết hạn/)

  await tr.bam("Mã QR mới", tr.hop()!)
  assert.match(tr.hop()!.textContent ?? "", /Đang xin mã QR/)
  await tr.bam("Huỷ đăng nhập", tr.hop()!)
  assert.equal(tr.dem("DELETE", "default"), 1)
  post[1].tra(QUET("Qg=="))
  await tr.yen()
  assert.ok(!tr.hop(), "mã về sau khi huỷ không mở lại hộp")
  assert.doesNotMatch(tr.hang("default"), /Đang chờ quét/)
})

test("VH6-AC-6m máy chủ trả lời xin mã mà không còn lượt nào (tab khác đã huỷ): hộp đóng, không kẹt ở khung chờ", async (t: TestContext) => {
  const post: LoiGoi[] = []
  const tr = await moTrang(t, ["default"], (g) => (g.m === "POST" ? void post.push(g) : g.tra(KQ())))
  await tr.bam("Đăng nhập QR")
  assert.match(tr.hop()?.textContent ?? "", /Đang xin mã QR/)
  post[0].tra(KQ())
  await tr.yen()
  assert.ok(!tr.hop(), "hộp kẹt ở khung chờ")
})

test("VH6-AC-6n lời huỷ trả về muộn không xoá trạng thái của lượt xin mã mới", async (t: TestContext) => {
  let huy: LoiGoi | undefined
  const post: LoiGoi[] = []
  const tr = await moTrang(t, ["default"], (g) => {
    if (g.m === "POST") post.push(g)
    else if (g.m === "DELETE") huy = g
    else g.tra(KQ())
  })
  await tr.bam("Đăng nhập QR")
  await tr.bam("Huỷ đăng nhập", tr.hop()!)
  assert.ok(huy && !tr.hop(), "huỷ thì hộp đóng ngay")
  await tr.bam("Đăng nhập QR")
  assert.equal(post.length, 2)
  huy.tra(KQ())
  await tr.yen()
  assert.match(tr.hop()?.textContent ?? "", /Đang xin mã QR/)
  assert.ok(!!tr.nut("Huỷ đăng nhập", tr.hop()!), "mất nút huỷ")
})
