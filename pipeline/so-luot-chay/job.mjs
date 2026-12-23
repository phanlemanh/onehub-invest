// job.mjs — khai các job có sổ lượt chạy (BT5 so-luot-chay-s06). `steps` phải bằng dãy `job_run <job> <bước>` của tệp bọc, cùng thứ tự;
// ca SLC-AC-7 đỏ khi lệch. Tệp bọc thêm bước thì sửa ở đây cùng PR. `log` tính từ gốc kho.
export const JOBS = [
  {
    job: "chotot-daily",
    source: "S06",
    log: "pipeline/logs/chotot.log",
    steps: ["transform-chotot", "transform-media", "refresh-bait-gap", "resolve-properties", "xep-hang-gia"],
  },
];
