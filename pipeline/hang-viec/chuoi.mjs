// chuoi.mjs — BT7 hang-viec-chay-bong-s06: khai một chuỗi của hàng việc. Thiết kế: docs/superpowers/specs/2026-12-24-hang-viec-chay-bong-s06-design.md.
// Loại snapshot mang tên nguồn (tầng A) nên ghi băm, so bằng khopTen của so-luot-chay/lich.mjs. Các bước chế biến lấy từ sổ lượt chạy, không chép lại.
import { JOBS } from "../so-luot-chay/job.mjs";

const SO = JOBS.find((j) => j.schedule === "s06-ngay");

export const CHUOI = Object.freeze({
  chain: SO.schedule,
  source: SO.source,
  job: SO.job,
  label: SO.label,
  log: SO.log,
  kind: "sha256:cc116ab87e8d8f223b812c1619e8d2d28ebbf7d0b94f0e5d123e20c8192c3047",
  steps: Object.freeze([...SO.steps]),
  ruleVersion: 1, // tăng khi luật ở quyet.mjs đổi nghĩa; mỗi quyết định ghi kèm số này
});
