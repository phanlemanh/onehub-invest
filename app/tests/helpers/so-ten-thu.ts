// so-ten-thu.ts — sổ tên nguồn GIẢ cho ca thử có lược đồ riêng. HT95: trang có chữ bài không có sổ tên thì báo lỗi thay vì hiện chữ chưa che,
// nên lược đồ của ca phải mang bảng này như máy thu thật.
import type pg from "pg"

/** Bảng `source_registry` rút gọn trong lược đồ `s`, mỗi mục một mã và một tên bịa. */
export async function dungSoTenGia(c: pg.Client, s: string, ten: [code: string, realName: string][] = [["S99", "Zorvanegia"]]): Promise<void> {
  await c.query(`CREATE TABLE "${s}".source_registry (code text, real_name text, source_ids text[], label_vi text, match_whole boolean NOT NULL DEFAULT false)`)
  for (const [code, t] of ten) await c.query(`INSERT INTO "${s}".source_registry (code, real_name) VALUES ($1, $2)`, [code, t])
}
