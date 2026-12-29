// job.mjs — khai các job có sổ lượt chạy (BT5 so-luot-chay-s06). `steps` phải bằng dãy `job_run <job> <bước>` của tệp bọc, cùng thứ tự;
// ca SLC-AC-7 đỏ khi lệch. Tệp bọc thêm bước thì sửa ở đây cùng PR và ghi chuỗi trước đó vào `oldSteps` (xem job-theo-lich.mjs). `log` tính từ gốc kho, dùng khi không thấy lịch đang cài.
// Mười bốn mục của mười ba lịch khác ở job-theo-lich.mjs.
export const JOBS = [
  {
    schedule: "s06-ngay",
    label: "sha256:168bce1742a4adb5b5f6fcbb043de02bee85be8c77d94145b41cc25a6d1e27a6",
    job: "chotot-daily",
    source: "S06",
    log: "pipeline/logs/chotot.log",
    steps: ["transform-chotot", "transform-media", "refresh-bait-gap", "resolve-properties", "xep-hang-gia"],
  },
];
