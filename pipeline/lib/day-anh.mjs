// day-anh.mjs — AC1: bộ đẩy ảnh thu nhỏ công khai, hai đích sau một giao diện `day(objectKey, webp)`; `xoa(objectKey)` (HT69) chỉ
// lệnh dọn pipeline/scripts/don-anh-tin-anh.mjs gọi, trả "xoa" hay "khong_co" (tệp đã không còn), lỗi khác thì ném.
//   thu-muc  — thư mục cục bộ (test, chạy thử, mẫu soát ở máy thu).
//   supabase — Supabase Storage, thùng công khai (Hỏi-1 Mạnh 02/12: «có, … lượt đầu chỉ S03, sau Cổng Bằng chứng»). Chỉ chạy khi đủ
//              biến môi trường; thiếu thì ném lỗi NÊU TÊN biến, không in giá trị. Đặt thùng, khoá là việc ngoài kho.
import { mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Khoá tư vấn chung của bộ dựng ảnh (giữ kiểu dùng chung, tới hết giao dịch) và lệnh dọn ảnh (giữ kiểu độc quyền, tới hết vòng xoá
 * tệp). Bộ dựng nhớ sẵn «nội dung ảnh → tệp» từ đầu lượt, nên lệnh dọn chen vào giữa thì tin mới sẽ trỏ vào tệp vừa mất.
 */
export const KHOA_ANH_CONG_KHAI = "anh-cong-khai";
export const BIEN_SUPABASE = Object.freeze(["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_BUCKET_ANH"]);
const KHUON_KHOA = /^[A-Za-z0-9_-]{8,128}\.webp$/;

/**
 * @param {{loai: "thu-muc", thuMuc: string} | {loai: "supabase", env?: Record<string, string|undefined>, fetchImpl?: typeof fetch}} o
 * @returns {{loai: string, day: (objectKey: string, webp: Buffer) => Promise<void>, xoa: (objectKey: string) => Promise<"xoa"|"khong_co">}}
 */
export function taoDich(o) {
  const kiemKhoa = (k) => { if (!KHUON_KHOA.test(k)) throw new Error(`day-anh: object_key sai khuôn «${k}»`); };
  if (o.loai === "thu-muc") {
    mkdirSync(o.thuMuc, { recursive: true });
    return {
      loai: "thu-muc",
      day: async (k, webp) => { kiemKhoa(k); writeFileSync(join(o.thuMuc, k), webp); },
      xoa: async (k) => {
        kiemKhoa(k);
        try { unlinkSync(join(o.thuMuc, k)); return "xoa"; } catch (e) { if (e.code === "ENOENT") return "khong_co"; throw e; }
      },
    };
  }
  if (o.loai === "supabase") {
    const env = o.env ?? process.env;
    const thieu = BIEN_SUPABASE.filter((b) => !env[b]);
    if (thieu.length) throw new Error(`day-anh: đích supabase thiếu biến môi trường ${thieu.join(", ")}`);
    const goi = o.fetchImpl ?? fetch;
    return {
      loai: "supabase",
      day: async (k, webp) => {
        kiemKhoa(k);
        const r = await goi(`${env.SUPABASE_URL}/storage/v1/object/${env.SUPABASE_BUCKET_ANH}/${k}`, {
          method: "POST", body: webp,
          headers: { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "image/webp", "x-upsert": "true", "Cache-Control": "max-age=31536000" },
        });
        if (!r.ok) throw new Error(`day-anh: supabase trả ${r.status}`);
      },
      xoa: async (k) => {
        kiemKhoa(k);
        const r = await goi(`${env.SUPABASE_URL}/storage/v1/object/${env.SUPABASE_BUCKET_ANH}/${k}`, {
          method: "DELETE", headers: { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
        });
        if (r.ok) return "xoa";
        // Storage trả «không thấy tệp» bằng 404, hoặc 400 với thân {"statusCode":"404","error":"not_found"} (bản mới thêm "code":"NoSuchKey").
        // Chỉ nhận đúng khuôn ấy (AC-10): thân không đọc được, không phải JSON hay khác khuôn là sai đích (trang 404 của máy chủ khác),
        // «Bucket not found» là đặt sai thùng — đều ném, để lượt dọn không báo xong khi chưa xoá gì.
        const than = await r.json().catch(() => null);
        if (than && typeof than === "object" && (r.status === 404 || String(than.statusCode) === "404")) {
          const loiTep = than.error === "not_found" || than.code === "NoSuchKey";
          if (loiTep && !/bucket/i.test(`${than.error ?? ""} ${than.code ?? ""} ${than.message ?? ""}`)) return "khong_co";
        }
        throw new Error(`day-anh: supabase xoá trả ${r.status}`);
      },
    };
  }
  throw new Error(`day-anh: đích lạ «${o.loai}» (thu-muc | supabase)`);
}
