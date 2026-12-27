// che-chu-bai.ts — HT95 `che-ten-nguon-trong-chu-bai`: đổi tên nguồn thật thành mã S0x trong chữ người đăng viết (bài gốc, tên nhóm, địa chỉ
// theo tin) ở máy chủ, trước khi chữ xuống trình duyệt. Chỉ gọi ở máy thu: cloud không có sổ tên nên gọi ở đó là xoá sạch chữ.
import { pool } from "./db"
import { docSourceNameEntriesVoi, maskSourceNames, type SourceNameEntry } from "./mask-source-names"

/** Hàm che duy nhất của vòng: mọi chỗ dưới đây và mọi trang đi qua nó. Sổ rỗng → null, không bao giờ trả chữ gốc. */
export function cheChu(chu: string | null | undefined, so: SourceNameEntry[]): string | null {
  return maskSourceNames(chu, so)
}

/** Sổ tên cho trang mà người đọc dựa vào chữ bài: sổ rỗng, vắng bảng hay đọc lỗi thì ném cho khối lỗi, vì ô trống bị hiểu là bài không có chữ.
 * Hàm nào nhận client thì truyền client ấy vào đây: đọc qua pool chung là lấy sổ của một DB khác với DB vừa đọc bài. */
export async function docSoTenBatBuoc(q: Parameters<typeof docSourceNameEntriesVoi>[0] = pool): Promise<SourceNameEntry[]> {
  const so = await docSourceNameEntriesVoi(q)
  if (so.length === 0) throw new Error("Chưa có sổ tên nguồn để che chữ bài")
  return so
}

// Đọc dư 200 ký tự sau mốc cắt. Che làm chữ ngắn đi, và một tên có thể bị cắt ngang ở cuối phần đọc dư: phần đã che còn thừa ít nhất 100 ký tự
// thì chỗ cắt ngang ấy nằm ngoài đoạn hiện ra; không đủ thì che cả bài.
const DU = 200

/** `toiDa` ký tự đầu của bài ĐÃ che, đếm theo điểm mã như `left()` của Postgres. Cắt trước rồi mới che thì tên nằm vắt qua mốc chỉ còn nửa đầu. */
export function cheRoiCat(chu: string | null, toiDa: number, so: SourceNameEntry[]): string | null {
  if (chu === null) return null
  const goc = [...chu]
  if (goc.length > toiDa + DU) {
    const c = [...(cheChu(goc.slice(0, toiDa + DU).join(""), so) ?? "")]
    if (c.length >= toiDa + DU / 2) return c.slice(0, toiDa).join("")
  }
  const c = cheChu(chu, so)
  return c === null ? null : [...c].slice(0, toiDa).join("")
}

/** Bỏ khỏi nháp máy các ô mang tên nguồn: điền sẵn chữ đã che thì bấm Lưu sẽ ghi mã S0x vào nhãn. Không còn ô nào thì không có nháp. */
export function boONhapCoTen<T extends { o: Record<string, string | null> }>(nhap: T | null, so: SourceNameEntry[]): T | null {
  if (!nhap) return null
  const o = Object.fromEntries(Object.entries(nhap.o).filter(([, v]) => v === null || cheChu(v, so) === v))
  return Object.keys(o).length ? { ...nhap, o } : null
}
