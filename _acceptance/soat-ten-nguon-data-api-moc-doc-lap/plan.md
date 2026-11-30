# PB21 — kế hoạch thi công (soat-ten-nguon-data-api-moc-doc-lap)

Hợp đồng đã duyệt 29/11 (Hỏi-1: mốc theo tên). Design §2–§4.

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| T1 — hằng `MOC_DOI_TUONG` 41 phần tử (đã che), hàm `lechMoc`; ca cây thật so mốc, khẳng định độ dài 41; `mongTuTep` chỉ còn trả `bangPb2`; ca bỏ khúc 018 đổi sang `lechMoc`; thêm ca phá bảng lạ, view lạ | `scripts/data-api-ten-nguon.test.mjs` | `bash scripts/data-api-ten-nguon-db.sh` (skipped 0); `node --test scripts/data-api-ten-nguon.test.mjs` (PB5-AC-1..3 không DB); lượt phá-thử: bản chép cấy bảng lạ → ca cây thật đỏ «PB21 ngoài mốc» | E1, E2 | false |
| T2 — probe `pha.mjs` (5 ô trên bản chép ở `.acceptance-runs/`), `pham-vi.mjs` (ranh giới, khoá, PB5-AC-1..3, tên nguồn mọi tệp đổi, CI, 3 ô đỏ) | `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/*` | `node …/pha.mjs` → «pha: đủ 5 ô»; `node …/pham-vi.mjs` | E3, E4 | false |
| T3 — soát M5 `scripts/ci-test-local.mjs` | — | thoát 0 (app QV-AC-5 là ca đã biết) | — | false |
