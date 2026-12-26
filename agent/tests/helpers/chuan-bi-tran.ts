// chuan-bi-tran.ts — HT87: chạy MỘT lần trước cả bộ test agent (npm test): áp 183 khi bản chép DB chưa có, xoá tiền thật chép theo. Nhờ vậy các
// tệp test cổng ảnh đã ghim (hồ sơ doc-json-khoa-khong-nhay E7) không phải sửa.
import { chuanBiTran } from "./tran-chung-db.js";

await chuanBiTran();
