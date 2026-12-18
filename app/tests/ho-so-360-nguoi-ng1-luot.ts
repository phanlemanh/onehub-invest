// ho-so-360-nguoi-ng1-luot.ts — bước chuẩn bị của E9/E14 (hồ sơ _acceptance/ho-so-360-nguoi): chạy bước tổng hợp theo người
// (NG1) trên DB của riêng lượt, để NG1 mới hơn lượt nạp cuối của bản chép. Chỉ ghi vào DB lượt `oneinvest_suite_*` (do
// db/db-thu.sh --chay dựng và xoá); từ chối DB chung, bản chép gốc `oneinvest_may_thu*` và mọi tên khác (thoát 2).
// Chạy: cd app && bash ../db/db-thu.sh oneinvest_suite_ng2that --chay sh -c 'node --import tsx tests/ho-so-360-nguoi-ng1-luot.ts && …'
// In: mốc lượt nạp cuối của bản chép, ngày as_of đã dùng, giờ chạy NG1, số dòng. Không in tên, không in số điện thoại.
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const CAN = ["parties", "party_roles", "registry_aliases", "registry_events", "party_contacts", "sale_offer_records", "areas", "asset_nodes", "offer_project"]

function dung(msg: string, ma: 1 | 2): never {
  console.error(msg)
  process.exit(ma)
}

// Thư mục tests/ dịch theo CommonJS (không có await ở cấp ngoài): thân script nằm trong main().
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL
  if (!url) dung("NG1 lượt: thiếu DATABASE_URL", 2)
  const ten = decodeURIComponent(new URL(url).pathname.replace(/^\//, ""))
  if (!/^oneinvest_suite_[a-z0-9_]+$/.test(ten)) dung(`NG1 lượt: chỉ chạy trên DB lượt oneinvest_suite_* (đang trỏ ${ten})`, 2)

  // Nạp bộ tổng hợp sau rào: bộ ấy cần pg của pipeline/ (M5 có), rào DB phải chạy được cả khi thiếu.
  const { buocTongHopNguoi } = await import("../../pipeline/lib/tong-hop-nguoi.mjs")
  const c = new pg.Client({ connectionString: url })
  await c.connect()
  const q = async <T extends Record<string, unknown>>(sql: string, p: unknown[] = []) => (await c.query<T>(sql, p)).rows

  const thieu = (await q<{ t: string }>(`SELECT t FROM unnest($1::text[]) t WHERE to_regclass(t) IS NULL`, [CAN])).map((r) => r.t)
  if (thieu.length) dung(`NG1 lượt: bản chép thiếu bảng ${thieu.join(", ")} — báo GS (bản chép cũ hơn migration của NG0/NG2)`, 2)
  const co151 = (await q<{ co: boolean }>(`SELECT to_regclass('party_activity_stats') IS NOT NULL AS co`))[0].co
  if (!co151) {
    // Bản chép trước 151: áp migration đã commit lên DB lượt (không phải DB chung, không phải bản chép gốc).
    await c.query(readFileSync(join(ROOT, "db/migrations/151_party_activity_stats.sql"), "utf8"))
    console.log("NG1 lượt: bản chép chưa có 151 — đã áp 151 lên DB lượt")
  }
  const [moc] = await q<{ cuoi: string | null; dau_moi: string | null; ngay: string | null }>(
    `SELECT to_char(max(last_seen) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') AS cuoi,
            to_char(max(first_seen) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') AS dau_moi,
            to_char(max(last_seen) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay
       FROM sale_offer_records`,
  )
  if (!moc.ngay) dung("NG1 lượt: bản chép không có tin nào", 2)
  const t0 = new Date()
  const kq = await buocTongHopNguoi(c, { asOf: moc.ngay, runId: `ng2-luot-${process.pid}`, log: () => {} })
  const t1 = new Date()
  const [dem] = await q<{ s: number; w: number }>(
    `SELECT (SELECT count(*) FROM party_activity_stats)::int s, (SELECT count(*) FROM party_activity_weeks)::int w`,
  )
  await c.end()
  console.log(`NG1 lượt: DB ${ten} · lượt nạp cuối (last_seen lớn nhất, giờ VN) ${moc.cuoi} · tin mới nhất (first_seen) ${moc.dau_moi}`)
  console.log(`NG1 lượt: as_of ${moc.ngay} · chạy ${t0.toISOString()} → ${t1.toISOString()} (${((t1.getTime() - t0.getTime()) / 1000).toFixed(1)} s)`)
  console.log(`NG1 lượt: ${dem.s} dòng party_activity_stats · ${dem.w} dòng party_activity_weeks · ${JSON.stringify(kq).slice(0, 200)}`)
}

main().catch((e: unknown) => dung(`NG1 lượt: lỗi ${e instanceof Error ? e.message : String(e)}`, 1))
