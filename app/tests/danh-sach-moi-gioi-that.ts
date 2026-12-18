// danh-sach-moi-gioi-that.ts — hồ sơ danh-sach-moi-gioi (NG3), eval E9 + E14: đo danh sách môi giới trên BẢN CHÉP DB máy thu.
//
// Chỉ đọc (phiên mở với default_transaction_read_only). Chạy: cd app && DATABASE_URL=<DB thử oneinvest_*> node --import tsx tests/danh-sach-moi-gioi-that.ts
// Thoát 2 khi DB không phải DB thử oneinvest_*, thiếu bảng NG1, hay NG1 cũ hơn tin. Thoát 1 khi một vế lệch (thông điệp ghim).
//
// Câu đếm độc lập ở đây viết tay từ định nghĩa của thiết kế (docs/superpowers/specs/2026-12-05-danh-sach-moi-gioi-design.md):
// chỉ đọc parties, party_roles, registry_aliases, sale_offer_records, areas (và offer_project cho dự án); KHÔNG import people-loc.ts,
// people.ts hay mã NG1, không đọc party_activity_* để đếm. Hai chỗ đọc party_activity_stats có chủ đích: max(as_of) (mốc «tin mới
// 30 ngày» và chốt NG1 cũ hơn tin) và potential_score ở vế (f) — điểm là đầu vào pipeline, không phải phép tính của vòng này.
//
// Cờ: --chi-dem (in năm số không lọc rồi thoát, cho E10) · --chi-e9 (chỉ vế E9, AC-9) · --chi-e14 (chỉ đo thời gian E14, AC-3) · --tran-ms <n> (trần trung vị mỗi câu, mặc định 1000) ·
// --doi-chung, --doi-chung-khu, --doi-chung-xep (chạy bản chép đột biến của bên đọc, phải thoát 1) · --goc-url <url> (DB máy thu,
// chỉ để in số dòng cạnh bản chép). Đầu ra chỉ là con số và mã khu, không tên, không số điện thoại.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import pg from "pg"
import React from "react"
import { prerender } from "react-dom/static"

const APP = join(import.meta.dirname, "..")
const ARGS = process.argv.slice(2)
const co = (f: string) => ARGS.includes(f)
const giaTri = (f: string) => {
  const i = ARGS.indexOf(f)
  return i >= 0 ? ARGS[i + 1] : undefined
}
const TRAN_MS = Number(giaTri("--tran-ms") ?? 1000)
const CANH_MS = 500
const MOC_GOC_XAC_MINH = 5 // Coverage của hợp đồng: mốc gốc ô «Sẵn sàng gọi · số xác minh»
const CHEP = join(APP, ".next", "cache", `dsm-that-${process.pid}`)

function dung(ma: number, thongDiep: string): never {
  rmSync(CHEP, { recursive: true, force: true })
  console.log(thongDiep)
  process.exit(ma)
}

// ---------- Chốt DB ----------
const URL_GOC = process.env.DATABASE_URL
if (!URL_GOC) dung(2, "DSM-AC-9 thiếu DATABASE_URL — chạy trên bản chép DB máy thu (DB thử oneinvest_*)")
const tenDb = new URL(URL_GOC).pathname.replace(/^\//, "")
if (!/^oneinvest_\w+$/.test(tenDb)) dung(2, `DSM-AC-9 DB chung (${tenDb}) — chỉ chạy trên bản chép DB máy thu (DB thử oneinvest_*)`)
const urlDoc = new URL(URL_GOC)
urlDoc.searchParams.set("options", "-c default_transaction_read_only=on")
process.env.DATABASE_URL = urlDoc.toString()

const db = new pg.Client({ connectionString: urlDoc.toString() })

type HangSo = { moiGioi: number; dangHoatDong: number; xacMinh: number; suyRa: number; chuaCoSo: number }
type LocMod = typeof import("../src/lib/ops/people-loc")

// ---------- Đếm độc lập ----------

/** Mỗi người cuối (đang dùng): tin sống, tin nghỉ, tin mới 30 ngày, có bí danh số gốc sống, có tin ghi số; tin của mọi khoá trong chuỗi gộp. */
type NguoiDem = { k: string; source: string; song: number; nghi: number; moi: number; coSdt: boolean; coSoTin: boolean }
type TinSong = { k: string; area: string | null; loai: string | null; cha: string | null; offer: string }

const CTE_LEN = `WITH RECURSIVE len (k, cuoi) AS (
   SELECT party_key, party_key FROM parties WHERE status = 'active'
   UNION ALL SELECT p.party_key, len.cuoi FROM parties p JOIN len ON p.merged_into = len.k WHERE p.status = 'merged'
 )`

async function demNguoi(asOf: string): Promise<Map<string, NguoiDem>> {
  const { rows } = await db.query<NguoiDem>(
    `${CTE_LEN},
     tin AS (
       SELECT DISTINCT len.cuoi, o.offer_id, o.retired_at, o.first_seen, o.seller_phone
         FROM len JOIN party_roles r ON r.party_key = len.k AND r.retracted_at IS NULL
         JOIN sale_offer_records o ON o.source || ':' || o.originating_system_key = r.subject_key
     ),
     sdt AS (
       SELECT DISTINCT len.cuoi FROM len JOIN registry_aliases a ON a.object_key = len.k AND a.kind = 'sdt' AND a.retired_at IS NULL
     )
     SELECT p.party_key AS k, p.source,
            count(t.offer_id) FILTER (WHERE t.retired_at IS NULL)::int AS song,
            count(t.offer_id) FILTER (WHERE t.retired_at IS NOT NULL)::int AS nghi,
            count(t.offer_id) FILTER (WHERE (t.first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > $1::date - 30
                                        AND (t.first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date <= $1::date)::int AS moi,
            EXISTS (SELECT 1 FROM sdt WHERE sdt.cuoi = p.party_key) AS "coSdt",
            coalesce(bool_or(nullif(t.seller_phone, '') IS NOT NULL), false) AS "coSoTin"
       FROM parties p LEFT JOIN tin t ON t.cuoi = p.party_key
      WHERE p.status = 'active'
      GROUP BY p.party_key, p.source`,
    [asOf],
  )
  return new Map(rows.map((r) => [r.k, r]))
}

async function demTinSong(): Promise<TinSong[]> {
  const { rows } = await db.query<TinSong>(
    `${CTE_LEN}
     SELECT DISTINCT len.cuoi AS k, o.offer_id::text AS offer, o.area_id AS area, a.region_type AS loai, a.parent_id AS cha
       FROM len JOIN party_roles r ON r.party_key = len.k AND r.retracted_at IS NULL
       JOIN sale_offer_records o ON o.source || ':' || o.originating_system_key = r.subject_key AND o.retired_at IS NULL
       LEFT JOIN areas a ON a.id = o.area_id`,
  )
  return rows
}

const NGUONG = 5
const muc = (n: NguoiDem) => (n.coSdt ? "xac_minh" : n.coSoTin ? "suy_ra" : "khong")
function namO(nguoi: Iterable<NguoiDem>): HangSo {
  const mg = [...nguoi].filter((n) => n.song >= NGUONG)
  return {
    moiGioi: mg.length,
    dangHoatDong: mg.filter((n) => n.moi >= 1).length,
    xacMinh: mg.filter((n) => muc(n) === "xac_minh").length,
    suyRa: mg.filter((n) => muc(n) === "suy_ra").length,
    chuaCoSo: mg.filter((n) => muc(n) === "khong").length,
  }
}
/** Tin sống ở phường `w` (vùng submarket). */
const oPhuong = (t: TinSong, w: string) => t.loai === "submarket" && t.area === w

// ---------- Bên đọc (thật hay bản chép đột biến) ----------

const DOT_BIEN: Record<string, [string, string]> = {
  "--doi-chung": ["const LA_MOI_GIOI = `${TIN_SONG_NG1} >= ${NGUONG_MOI_GIOI}`", "const LA_MOI_GIOI = `${TIN_SONG_NG1} >= ${NGUONG_MOI_GIOI - 1}`"],
  "--doi-chung-khu": [
    `c.join.push("JOIN pham_vi pv ON pv.party_key = p.party_key AND pv.trong > 0")`,
    `c.join.push("JOIN pham_vi pv ON pv.party_key = p.party_key AND pv.trong > 0"); if (loc.loaiKhu === "phuong") c.where.push(\`s.main_area_id = \${thamSo(c, loc.area)}\`)`,
  ],
  "--doi-chung-xep": [
    `export const XEP_DIEM_THEO_KHU = "s.potential_score * pv.trong::numeric / nullif(pv.tong, 0)"`,
    `export const XEP_DIEM_THEO_KHU = "s.potential_score"`,
  ],
}
async function napBenDoc(): Promise<LocMod> {
  const coDot = Object.keys(DOT_BIEN).filter(co)
  if (coDot.length > 1) dung(2, "DSM-AC-9 chỉ một cờ đột biến mỗi lần")
  if (!coDot.length) return import("../src/lib/ops/people-loc")
  const [tu, thanh] = DOT_BIEN[coDot[0]]
  let src = readFileSync(join(APP, "src/lib/ops/people-loc.ts"), "utf8")
  if (!src.includes(tu)) dung(2, `DSM-AC-9 đột biến không áp được: ${coDot[0]}`)
  src = src
    .replace(tu, () => thanh)
    .replace(`from "../db"`, `from "@/lib/db"`)
    .replace(`from "../vocab.generated"`, `from "@/lib/vocab.generated"`)
    .replace(/from "\.\/(people(?:-loc-url)?)"/g, (_m, f: string) => `from "@/lib/ops/${f}"`)
  mkdirSync(CHEP, { recursive: true })
  const f = join(CHEP, "people-loc.ts")
  writeFileSync(f, src)
  console.log(`bên đọc: bản chép đột biến ${coDot[0]}`)
  return import(pathToFileURL(f).href) as Promise<LocMod>
}

async function locChuan(m: LocMod, p: Partial<import("../src/lib/ops/people-loc-url").LocMoiGioi>) {
  const { LOC_TRONG } = await import("../src/lib/ops/people-loc-url")
  return m.chuanHoaLoc({ ...LOC_TRONG, ...p }, true)
}
async function toanTap(m: LocMod, p: Partial<import("../src/lib/ops/people-loc-url").LocMoiGioi>): Promise<string[]> {
  const loc = await locChuan(m, p)
  const dau = await m.danhSachMoiGioi(loc, true)
  const ra = dau.rows.map((r) => r.partyKey)
  for (let page = 2; page <= dau.pages; page++) ra.push(...(await m.danhSachMoiGioi({ ...loc, page }, true)).rows.map((r) => r.partyKey))
  return ra
}

const lechO = (a: HangSo, b: HangSo) => (Object.keys(a) as (keyof HangSo)[]).filter((k) => a[k] !== b[k])

async function main() {
  await db.connect()
  // ---------- Chốt NG1 ----------
  const { rows: bang } = await db.query<{ ok: boolean }>(`SELECT to_regclass('party_activity_stats') IS NOT NULL AS ok`)
  if (!bang[0]?.ok) dung(2, "DSM-AC-9 DB không có bảng NG1 (party_activity_stats) — chạy lượt tổng hợp NG1 trên bản chép trước")
  const { rows: moc } = await db.query<{ as_of: string | null; tin: string | null }>(
    `SELECT (SELECT max(as_of)::text FROM party_activity_stats) AS as_of,
            (SELECT max((last_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::text FROM sale_offer_records) AS tin`,
  )
  const asOf = moc[0]?.as_of
  if (!asOf) dung(2, "DSM-AC-9 bảng NG1 rỗng — chạy lượt tổng hợp NG1 trên bản chép trước")
  if (moc[0]?.tin && asOf < moc[0].tin) dung(2, `DSM-AC-9 NG1 cũ hơn tin (as_of ${asOf}, tin mới nhất ${moc[0].tin}) — chạy lại NG1 sau lượt nạp cuối`)
  console.log(`DB ${tenDb} · NG1 as_of ${asOf} · tin mới nhất ${moc[0]?.tin}`)

  const nguoi = await demNguoi(asOf)
  const tinSong = await demTinSong()
  const tongDoc = namO(nguoi.values())
  if (co("--chi-dem")) {
    console.log(`năm ô không lọc (đếm độc lập): ${JSON.stringify(tongDoc)}`)
    await db.end()
    process.exit(0)
  }

  const m = await napBenDoc()
  const { pool } = await import("../src/lib/db")

  // E9 (AC-9) và E14 (AC-3) là hai lệnh riêng (--chi-e9, --chi-e14) để mã thoát của câu chậm không gán sang AC-9; chạy trần làm cả hai.
  if (!co("--chi-e14")) {
    // (a) năm ô không lọc
    const tongTrang = await m.hangSo(await locChuan(m, {}))
    console.log(`(a) năm ô không lọc · trang ${JSON.stringify(tongTrang)} · độc lập ${JSON.stringify(tongDoc)}`)
    const ktO = (trang: HangSo, doc: HangSo, nhan: string) => {
      const lech = lechO(trang, doc)
      if (lech.includes("xacMinh") || lech.includes("suyRa")) dung(1, `DSM-AC-9 ô Sẵn sàng gọi lệch đếm độc lập (${nhan}: ${lech.join(", ")})`)
      if (lech.length) dung(1, `DSM-AC-9 hàng số lệch đếm độc lập (${nhan}: ${lech.join(", ")})`)
    }
    ktO(tongTrang, tongDoc, "không lọc")

    // (b) mốc gốc
    console.log(`(b) Sẵn sàng gọi · số xác minh ${tongDoc.xacMinh} · mốc gốc ${MOC_GOC_XAC_MINH} · số suy ra ${tongDoc.suyRa}`)

    // (c) trang 1 mặc định không có người 0 tin
    const trang1 = (await m.danhSachMoiGioi(await locChuan(m, {}), true)).rows
    const khongTin = trang1.filter((r) => {
      const n = nguoi.get(r.partyKey)
      return !n || n.song + n.nghi === 0
    }).length
    console.log(`(c) trang 1 mặc định ${trang1.length} người · người 0 tin ${khongTin}`)
    if (khongTin) dung(1, "DSM-AC-9 trang mặc định có người 0 tin")

    // (d) phường nhiều môi giới nhất: toàn tập lọc = người có ≥ 1 tin sống ở phường
    const mgTheoPhuong = new Map<string, Set<string>>()
    for (const t of tinSong)
      if (t.loai === "submarket" && t.area && (nguoi.get(t.k)?.song ?? 0) >= NGUONG)
        mgTheoPhuong.set(t.area, (mgTheoPhuong.get(t.area) ?? new Set()).add(t.k))
    const phuong = [...mgTheoPhuong.entries()].sort((a, b) => b[1].size - a[1].size || (a[0] < b[0] ? -1 : 1))[0]?.[0]
    if (!phuong) dung(2, "DSM-AC-9 bản chép không có phường nào có môi giới")
    const tapDoc = new Set(tinSong.filter((t) => oPhuong(t, phuong)).map((t) => t.k))
    const tapTrang = await toanTap(m, { area: phuong })
    const thieu = [...tapDoc].filter((k) => !tapTrang.includes(k)).length
    const thua = tapTrang.filter((k) => !tapDoc.has(k)).length
    console.log(`(d) phường ${phuong} · tập trang ${tapTrang.length} · độc lập ${tapDoc.size} · sót ${thieu} · thừa ${thua}`)
    if (thieu) dung(1, "DSM-AC-9 lọc phường sót người")
    if (thua || tapTrang.length !== tapDoc.size) dung(1, "DSM-AC-9 lọc phường có người không rao ở phường")
    const oPhuongDoc = namO([...tapDoc].map((k) => nguoi.get(k)).filter((n): n is NguoiDem => !!n))
    const oPhuongTrang = await m.hangSo(await locChuan(m, { area: phuong }))
    console.log(`(a) năm ô lọc phường ${phuong} · trang ${JSON.stringify(oPhuongTrang)} · độc lập ${JSON.stringify(oPhuongDoc)}`)
    ktO(oPhuongTrang, oPhuongDoc, `phường ${phuong}`)

    // (f) thứ tự 100 người đầu của lọc phường = điểm × tỉ lệ tin sống ở phường, hoà theo khoá, người chưa có NG1 cuối
    const { rows: diem } = await db.query<{ k: string; d: string }>(
      `SELECT party_key AS k, potential_score::text AS d FROM party_activity_stats WHERE party_key = ANY($1)`,
      [[...tapDoc]],
    )
    const diemOf = new Map(diem.map((r) => [r.k, Number(r.d)]))
    const tinCua = new Map<string, { trong: number; tong: number }>()
    for (const t of tinSong) {
      if (!tapDoc.has(t.k)) continue
      const x = tinCua.get(t.k) ?? { trong: 0, tong: 0 }
      x.tong++
      if (oPhuong(t, phuong)) x.trong++
      tinCua.set(t.k, x)
    }
    // So phân số đúng bằng nhân chéo số nguyên (điểm ba chữ số thập phân), để hai điểm bằng nhau không lệch vì làm tròn số thực.
    const kyVong = [...tapDoc]
      .map((k) => {
        const x = tinCua.get(k) ?? { trong: 0, tong: 1 }
        return { k, ng1: diemOf.has(k), tu: Math.round((diemOf.get(k) ?? 0) * 1000) * x.trong, mau: x.tong }
      })
      .sort((a, b) => Number(b.ng1) - Number(a.ng1) || b.tu * a.mau - a.tu * b.mau || (a.k < b.k ? -1 : 1))
      .slice(0, 100)
      .map((h) => h.k)
    const dau100 = tapTrang.slice(0, 100)
    const khop = dau100.filter((k, i) => kyVong[i] === k).length
    console.log(`(f) thứ tự 100 người đầu lọc phường ${phuong}: khớp ${khop}/${kyVong.length} vị trí`)
    if (khop !== kyVong.length || dau100.length !== kyVong.length) dung(1, "DSM-AC-9 thứ tự lọc khu lệch tính độc lập")

    // (e) sheet: hồ sơ người đầu danh sách «Sẵn sàng gọi · số xác minh»
    const xm = (await m.danhSachMoiGioi(await locChuan(m, { contact: "verified", brokers: true }), true)).rows[0]
    if (!xm) dung(1, "DSM-AC-9 không có môi giới số xác minh để dựng hồ sơ (vế e)")
    {
      const { PersonBody } = await import("../src/components/ops/people/person-body")
      const loi: unknown[] = []
      const { prelude } = await prerender(
        React.createElement(PersonBody, { partyKey: xm.partyKey, source: xm.source, xem: true, entries: [], loc: { tt: "tat-ca", trang: 1 } }),
        { onError: (e) => void loi.push(e), progressiveChunkSize: Infinity },
      )
      let h = ""
      for await (const c of prelude as unknown as AsyncIterable<Uint8Array>) h += new TextDecoder().decode(c)
      const vungLoi = (h.match(/data-ho-so-loi/g) ?? []).length
      console.log(`(e) hồ sơ người đầu mức xác minh: ${h.length} byte · lỗi dựng ${loi.length} · vùng lỗi ${vungLoi}`)
      if (loi.length || vungLoi || !h.includes(`data-ho-so-than="${xm.partyKey}"`)) dung(1, "DSM-AC-9 hồ sơ người mức xác minh dựng lỗi")
    }

    if (co("--chi-e9")) {
      await pool.end().catch(() => {})
      await db.end()
      rmSync(CHEP, { recursive: true, force: true })
      console.log("DSM-AC-9 đạt")
      process.exit(0)
    }
  }

  // ---------- E14: thời gian các câu thật ----------
  const { rows: dem } = await db.query<{ p: number; o: number }>(`SELECT (SELECT count(*) FROM parties)::int AS p, (SELECT count(*) FROM sale_offer_records)::int AS o`)
  let goc = "DB máy thu: không có --goc-url"
  const gocUrl = giaTri("--goc-url")
  if (gocUrl) {
    const g = new pg.Client({ connectionString: gocUrl })
    await g.connect()
    const { rows } = await g.query<{ p: number; o: number }>(`SELECT (SELECT count(*) FROM parties)::int AS p, (SELECT count(*) FROM sale_offer_records)::int AS o`)
    await g.end()
    goc = `DB máy thu: parties ${rows[0].p} · sale_offer_records ${rows[0].o}`
  }
  console.log(`(E14) bản chép: parties ${dem[0].p} · sale_offer_records ${dem[0].o} · ${goc}`)
  const tinTheo = (f: (t: TinSong) => string | null) => {
    const c = new Map<string, number>()
    for (const t of tinSong) {
      const k = f(t)
      if (k) c.set(k, (c.get(k) ?? 0) + 1)
    }
    return [...c.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? null
  }
  const pNhieuTin = tinTheo((t) => (t.loai === "submarket" ? t.area : null))
  const tNhieuTin = tinTheo((t) => (t.loai === "submarket" ? t.cha : null))
  const { rows: da } = await db.query<{ id: string }>(
    `SELECT op.project_node_id::text AS id FROM sale_offer_records o JOIN offer_project op ON op.offer_id = o.offer_id AND op.status = 'mot_du_an'
      WHERE o.retired_at IS NULL AND o.area_id = $1 GROUP BY op.project_node_id ORDER BY count(*) DESC, op.project_node_id LIMIT 1`,
    [pNhieuTin],
  )
  const duAn = da[0]?.id ?? null
  console.log(`(E14) phường nhiều tin sống ${pNhieuTin} · thị trường ${tNhieuTin} · dự án nhiều tin của phường ${duAn ?? "không có"}`)
  const cau: [string, () => Promise<unknown>][] = [
    ["(1) lọc phường", async () => m.danhSachMoiGioi(await locChuan(m, { area: pNhieuTin }), true)],
    ["(2) lọc thị trường", async () => m.danhSachMoiGioi(await locChuan(m, { area: tNhieuTin }), true)],
    ...(duAn ? [["(3) lọc phường cùng dự án", async () => m.danhSachMoiGioi(await locChuan(m, { area: pNhieuTin, project: duAn }), true)] as [string, () => Promise<unknown>]] : []),
    ["(4) hàng số không lọc", async () => m.hangSo(await locChuan(m, {}))],
    ["(4) hàng số lọc phường", async () => m.hangSo(await locChuan(m, { area: pNhieuTin }))],
    ["(5) mục lọc khu", () => m.mucLocKhu()],
    ["(5) mục lọc dự án", () => m.mucLocDuAn()],
    ["(6) xếp điểm × tỉ lệ lọc phường, trang 2", async () => m.danhSachMoiGioi({ ...(await locChuan(m, { area: pNhieuTin })), page: 2 }, true)],
    ["(6) xếp điểm × tỉ lệ lọc thị trường, trang 2", async () => m.danhSachMoiGioi({ ...(await locChuan(m, { area: tNhieuTin })), page: 2 }, true)],
  ]
  // Mạnh chốt 18/12 «Ghi giới hạn»: trần 1.000 ms giữ nguyên; mục lọc dự án là giới hạn đã biết (gốc: view offer_project đọc
  // payload thô S06 — chờ hàng tính sẵn dự án của tin). Chỉ nó chậm → thoát 4; câu nào khác chậm → thoát 1 như cũ.
  const MUC_DU_AN = "(5) mục lọc dự án"
  const cham: string[] = []
  for (const [nhan, fn] of cau) {
    const ms: number[] = []
    for (let i = 0; i < 3; i++) {
      const t0 = performance.now()
      await fn()
      ms.push(performance.now() - t0)
    }
    const tv = [...ms].sort((a, b) => a - b)[1]
    const co500 = tv > CANH_MS ? " · DSM-AC-3 vượt 500 ms — mở hàng tính sẵn người × khu (Known limits)" : ""
    console.log(`(E14) ${nhan}: trung vị ${tv.toFixed(0)} ms (${ms.map((x) => x.toFixed(0)).join(", ")})${co500}`)
    if (tv > TRAN_MS) cham.push(nhan)
  }
  await pool.end().catch(() => {})
  await db.end()
  if (cham.some((n) => n !== MUC_DU_AN)) dung(1, "DSM-AC-3 câu lọc chậm — báo GS")
  if (cham.length) {
    dung(4, "DSM-AC-3 chỉ mục lọc dự án vượt trần — giới hạn đã biết, chờ hàng tính sẵn dự án của tin")
  }
  rmSync(CHEP, { recursive: true, force: true })
  console.log(co("--chi-e14") ? "DSM-AC-3 đạt" : "DSM-AC-9 đạt")
}

main().catch((e) => {
  rmSync(CHEP, { recursive: true, force: true })
  console.error(e)
  process.exit(3)
})
