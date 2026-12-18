// prompt.ts — GT4 kiem-dinh-gop-trung: đề gom mù bản chữ S03 của MỘT người gửi (khung đề của audit 10/11). Model chỉ thấy
// mã giả, chữ, số lần đăng và ngày — không mã tin, không khoá luật, không tên nhóm, không mã người thật (AC-3).
import type { BanChu } from "./mau.js";

export const PROMPT_VERSION = "gm1-s03-v1";
export const LOAI = ["mot_can", "ro", "tim", "khac"] as const;
export type Loai = (typeof LOAI)[number];

export const HUONG_DAN = `Bạn đọc các bản chữ rao bất động sản do CÙNG MỘT người đăng trong một tuần (nhóm chat cộng đồng, Việt Nam).
Việc 1 — gom: xếp các bản chữ nói về CÙNG MỘT CĂN vào một nhóm. Hai bản là cùng căn khi cùng loại giao dịch (bán / thuê) và
không mâu thuẫn ở toà, phân khu, mã căn, diện tích, số phòng ngủ; giá đổi (giảm, tăng) hay chữ viết lại vẫn có thể là cùng căn.
Khác toà, khác phân khu, khác mã căn, khác diện tích rõ rệt thì khác căn. Không chắc thì TÁCH.
Việc 2 — loại mỗi bản: "mot_can" (rao một căn), "ro" (liệt kê nhiều căn / rổ hàng / bảng giá theo khoảng), "tim" (khách đang
tìm thuê, tìm mua), "khac" (không phải tin rao). Bản "ro" khác danh sách thì khác nhóm.
Trả ĐÚNG một khối JSON, không chữ nào khác:
{"nhom":[{"ma":["N01-01","N01-03"]},{"ma":["N01-02"]}],"loai":{"N01-01":"mot_can","N01-02":"ro","N01-03":"mot_can"}}
Mọi mã ở đầu vào phải có mặt đúng một lần trong "nhom" và có một loại.`;

const ngayVn = (d: Date) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 16).replace("T", " ");

/** Chữ người dùng của một lời gọi: danh sách bản chữ với mã giả. Không có sender_id, offer_ids, post_ids. */
export function yeuCauNguoi(ban: readonly BanChu[]): string {
  return ban.map((b) => `[${b.ma}] đăng ${b.so_lan} lần, ${ngayVn(b.dau)} → ${ngayVn(b.cuoi)}\n${b.chu}`).join("\n\n");
}
