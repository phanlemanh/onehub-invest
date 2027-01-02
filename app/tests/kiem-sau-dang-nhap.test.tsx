// kiem-sau-dang-nhap.test.tsx — VH6: quét QR ở /ops/sources rồi thấy bài S03 mới đầu tiên lúc mấy giờ, hoặc lời nhắc cần
// kiểm gì. Hồ sơ nghiệm thu: _acceptance/kiem-sau-dang-nhap-s03 (AC-1…AC-9). Tên ca mở đầu bằng mã VH6-AC-n.
//
// An toàn Zalo (.claude/rules/zalo-safety.md): CHỈ openclaw giả, HOME giả, nhật ký giả. Rào `assertRao` chạy trước ca đầu
// và trên MỌI bản sao đột biến. Kết quả mong đợi viết trước, không lấy từ mã đang thử.
// Ca không cần DB chạy được bằng --test-name-pattern; ca qua route mở lược đồ tạm khi cần (phienDb), chỉ chạy trên M5.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import * as bd from "../src/lib/bai-dau-sau-dang-nhap"

type Bd = typeof bd

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const BD_SRC = join(APP, "src/lib/bai-dau-sau-dang-nhap.ts")

let tmp = ""
before(() => {
  tmp = mkdtempSync(join(tmpdir(), "vh6-"))
})
after(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true })
})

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
