// luot.mjs: 19 lượt mở của HT94 và khoá của dữ liệu thử mà chúng trỏ tới (nap.mjs chèn đúng các khoá này).
// `tep` nối lượt với app/tests/giau-ten-tho-dev.trang.json. `dau` là chữ của riêng lượt, nằm cùng hàng với tên giả ở nap.mjs; trang Invest xoá cả giá trị mang tên nguồn
// nên dấu của chúng là tên phường của chính tin ấy. Lượt có `bam` chỉ tính lọt và tính dấu ở phần nhận được SAU cú bấm; `vung` là chỗ phải hiện dấu.
export const K = (n) => `pty_${String(n).padStart(26, "0")}`;
export const ID = { nguoi: K(1), daGop: K(2), duAn: 9401, danhBa: 9402, ban: "offer_ht94_ban", thue: "offer_ht94_thue", re1: "offer_ht94_re1", re2: "offer_ht94_re2", dong: "offer_ht94_dong", nhom: "nhom-thu" };

const T = "/vn/thu94";
export const LUOT = [
  { ten: "ban", tep: "(app)/[country]/[market]/listings/sale/page.tsx", duong: `${T}/listings/sale`, dau: "Phường Dấu Bán" },
  { ten: "cho-thue", tep: "(app)/[country]/[market]/listings/rent/page.tsx", duong: `${T}/listings/rent`, dau: "Phường Dấu Thuê" },
  { ten: "du-an", tep: "(app)/[country]/[market]/projects/[projectSlug]/page.tsx", duong: `${T}/projects/ht94-du-an`, dau: "Toà Dấu Dự Án" },
  { ten: "mot-tin", tep: "(app)/listing/[id]/page.tsx", duong: `/listing/${ID.ban}`, dau: "Phường Dấu Bán" },
  { ten: "thu-thap", tep: "ops/collections/page.tsx", duong: "/ops/collections", dau: "Dấu nhật ký" },
  { ten: "dong-chay", tep: "ops/data-flow/page.tsx", duong: "/ops/data-flow", dau: "Phường Dấu Dòng",
    mien: "trang chỉ đọc mã và vai trò của nguồn, không gọi hàm nạp bảng tên; chữ bài và tên nhóm nằm ngoài phạm vi vòng này" },
  { ten: "can-gia-tot", tep: "ops/deals/page.tsx", duong: "/ops/deals", dau: "Dấu người bán" },
  { ten: "mot-can", tep: "ops/deals/[offerId]/page.tsx", duong: `/ops/deals/${ID.re1}`, dau: "Dấu chữ bài" },
  { ten: "gan-nhan", tep: "ops/labels/page.tsx", duong: `/ops/labels?nhom=${ID.nhom}`, dau: "Dấu người đăng" },
  { ten: "danh-ba-nguoi", tep: "ops/people/page.tsx", duong: "/ops/people", dau: "Dấu môi giới" },
  { ten: "mot-nguoi", tep: "ops/people/[partyKey]/page.tsx", duong: `/ops/people/${ID.nguoi}`, dau: "Dấu môi giới" },
  { ten: "chat-luong", tep: "ops/quality/page.tsx", duong: "/ops/quality", dau: "Dấu kiểm dữ liệu" },
  { ten: "danh-ba", tep: "ops/registry/page.tsx", duong: "/ops/registry", dau: "Dự án Dấu Danh Bạ" },
  { ten: "danh-ba-du-an", tep: "ops/registry/[nodeId]/page.tsx", duong: `/ops/registry/${ID.danhBa}`, dau: "Toà Dấu Danh Bạ" },
  { ten: "tong-quan", tep: "ops/page.tsx", duong: "/ops", dau: "Dấu Thử" },
  { ten: "ngan-keo-nguoi", tep: "ops/people/page.tsx", duong: `/ops/people?person=${ID.nguoi}`, dau: "Dấu môi giới" },
  { ten: "nguoi-da-gop", tep: "ops/people/[partyKey]/page.tsx", duong: `/ops/people/${ID.daGop}`, dau: "Dấu đã gộp" },
  // Chuyển trang bằng liên kết: dữ liệu về bằng lời đáp RSC chứ không bằng HTML.
  { ten: "chuyen-trang", tep: "ops/registry/[nodeId]/page.tsx", duong: "/ops/registry", bam: `a[href="/ops/registry/${ID.danhBa}"]`, doiUrl: `/ops/registry/${ID.danhBa}`, dau: "Toà Dấu Danh Bạ" },
  // Lệnh máy chủ layCanCungTieuChi: mở căn rồi bấm tab. Danh sách sau tấm trượt cũng có căn ấy, nên câu đếm phải hiện trong chính
  // tấm trượt, và mã căn ấy phải có trong lời đáp của lệnh.
  { ten: "lenh-may-chu", tep: "ops/deals/page.tsx", duong: `/ops/deals?can=${ID.re1}`, bam: '[role="tab"]:has-text("Căn cùng tiêu chí")', post: true, vung: '[role="dialog"]', dau: "1 căn cùng tiêu chí", dauDap: ID.re2,
    mien: "Next chạy xong lệnh máy chủ rồi mới giao riêng kết quả cuối cho React (action-handler.js, executeActionAndPrepareForRender), nên React không thấy các câu đọc bên trong lệnh" },
];
