# Soát tay của phiên chấm M5 — S4 vòng 1 tại 9726fab3

Ngoài các eval của hồ sơ. Chỉ đọc mã và chạy lại test; không sửa tệp nào của nhánh.

## (a) Đường `/docs/*` đứng trước lớp xác thực

- `data-api/src/app.ts`: `ganTrangDocs(app, API_VERSION)` gọi sau `logger` và `cors`, trước `auth`, `routeLayer`, `layerGrant`, `quota`.
- `data-api/src/docs/pages.ts` `ganTrangDocs`: đúng năm handler, đều `app.get`:
  `/docs`, `/docs/quickstart`, `/docs/authentication`, `/docs/reference` trả HTML dựng trong mã;
  `/docs/*` trả 404 `NOT_FOUND`. Không handler nào gọi `next()` hay chạm DB.
- Mọi đường `/v1/*`, `/health`, `/openapi.json` đăng ký sau `auth`.
- Kết luận: không đường dữ liệu nào lọt ra trước lớp xác thực. Trang Tra cứu chỉ nạp `/openapi.json`, vốn đã công khai.

## (b) Mã tải từ CDN ngoài

- `data-api/src/docs/khung.ts`: `SCALAR_URL` = `@scalar/api-reference@1.88.0/dist/browser/standalone.js` trên jsDelivr, ghim phiên bản và một tệp cụ thể.
- Thẻ script mang `integrity="sha384-…"` và `crossorigin="anonymous"`.
- Đo lại 12/12: tải đúng URL ấy (4 844 745 byte), tính `openssl dgst -sha384 -binary | base64`
  → khớp từng ký tự với `SCALAR_SRI` khai trong mã.
- Ghi chú: trang không đặt Content-Security-Policy. Không phải lỗi theo hợp đồng.

## E11: lỗi đếm truy vấn PB14 do nhánh gây ra

Lệnh: `bash db/db-thu.sh oneinvest_suite_kk --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/khoa-khach.test.ts'`

| Cây | Kết quả |
|---|---|
| gốc nhánh 7fd8fd3f (worktree tạm, cùng lock data-api) | 7/7 qua |
| đầu nhánh 9726fab3, chạy lại lần 2 | 5/7 qua, 2 trượt: PB14-AC-1 (bảng đường lệch: thêm năm dòng `GET /docs…`), PB14-AC-2 («bộ đếm truy vấn chết: GET /v1/properties … L0: 2, mở: 4») |

Lỗi tái lập được và không có ở gốc nhánh, nên cả hai ca đỏ đều do thay đổi của nhánh.

## Vòng 2 tại 453ed0f3 — E10 chạy tay trên M5

Lệnh `node scripts/data-api-docs-ten-nguon.mjs` (không đặt biến PB29_DB_*), rc 0. Đầu ra trọn vẹn, đúng 3 dòng:

    chiều đỏ: tên cài vào /openapi.json bị bắt
    chiều đỏ S03: 3/3 dạng bị bắt
    ĐẠT tên nguồn: 0/41 tên

Bộ dò `findSourceNames` của kho chạy trên đầu ra: 0 tên nguồn. Không dòng nào ngoài ba dòng trên.
Ghi chú (trùng mục hội đồng vòng 2): ba dạng cài đều chứa nguyên tên S03, nên «3/3» luôn đạt khi bộ quét bắt được tên trần —
dòng này không chứng thêm gì ngoài chiều đỏ tên trần.
