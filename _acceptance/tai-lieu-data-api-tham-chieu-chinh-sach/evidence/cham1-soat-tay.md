# Soát tay M5 chấm-1 — PB30 vòng 1 tại 7873cb30

Đọc mã độc lập, không import probe. Đầu nhánh chứa main 049e228b (có PB28); merge-base với origin/main = 049e228b.

## Năm tệp của PB28 không đổi

`git diff --name-only 049e228b HEAD` trên `data-api/src/app.ts`, `src/contract/route-layers.ts`, `src/contract/openapi.ts`,
`test/bang-duong-lop.test.ts`, `test/khoa-khach.test.ts`: rỗng (0 tệp). Câu đếm trong openapi.ts thuộc PB35, không tính cho PB30.

## (a) Câu «Lời gọi nào được đếm» ở /docs/layers-and-quotas (tham-chieu.ts dòng 64–68)

Khớp quy tắc ở các ca chính: đếm khi có khoá, qua kiểm khoá, thoả thuận, lớp, còn dưới trần, bất kể kết quả; nêu rõ đường lạ
404 và đường đã gỡ 410 được đếm «dù không thuộc lớp nào» (đúng mã: routeLayer không gán lớp, layerGrant cho qua, quota đếm —
PB15-N3 ghim); không đếm 401, 403, `GET /v1/me`, đường không khoá (`/health`, `/openapi.json`, `/docs`).
Một chỗ chữ chưa chặt (thấp): câu xếp `429` và «`503` trả trước bước hạn mức» vào nhóm «bị từ chối TRƯỚC bước hạn mức».
`429 DAILY_QUOTA_EXCEEDED` và `503 USAGE_UNAVAILABLE` phát ra CHÍNH TẠI bước hạn mức (quota.ts), không phải trước nó; cả hai
đều không đếm (demLuot trả null / ném lỗi), nên kết luận «không đếm» đúng, nhưng vế «503 trả trước bước hạn mức» đọc theo chữ
loại `USAGE_UNAVAILABLE` ra khỏi danh sách không đếm. Bảng mã lỗi (dòng 111) bù lại: «máy chủ không phục vụ khi chưa đếm được».
Câu sửa đề xuất: «Không được đếm: lời gọi bị từ chối trước hoặc tại bước hạn mức (401, 403, 429, 503)…».

## (b) Không viết cứng tên miền

Đạt. Ba tệp docs chỉ có một địa chỉ tuyệt đối: `SCALAR_URL` (CDN jsdelivr của trang tra cứu, có từ PB29, khung.ts:81) — không
phải tên miền của API. Ví dụ curl dùng `gocLoiGoi(url)` = `new URL(url).origin` của chính lời gọi (pages.ts:170). Trang trạng
thái gọi `fetch("/health")` tương đối (E8 ghim).

## (c) data-api/scripts/kiem-vercel-build.mjs (lệnh dapi_vercel của hồ sơ đã ký data-api-co-ban-chay)

Chạy tay trên M5 tại 7873cb30, tách khỏi phiên, nhật ký ~/.local/share/onehub/cham/pb30-r1-dapi-vercel.log: thoát 0, dòng cuối
«kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)». Lệnh
nay tìm khai báo `export const API_VERSION` DUY NHẤT trong cả `data-api/src` (không còn trỏ cứng `src/app.ts`), đọc ra từ
`src/contract/openapi.ts`; không có hay có hai khai báo thì đỏ gọi tên tệp. Không gọi mạng tới Vercel, không triển khai.
Đây là đổi phép đo của hồ sơ đã ký: sổ có dòng revisit d-20261212T230013Z-21 (stage S3) — sẽ là một dòng Treo ở Cổng Bằng chứng.
Ghi chú: không eval nào của PB30 phủ tệp này (nó nằm trong vùng vật nhưng ngoài paths của mọi eval); bằng chứng chạy là lượt tay này.

## E11 đỏ — chạy lại tay bằng đúng lệnh executor, đọc mã (không probe)

Chạy `node scripts/data-api-docs-ten-nguon.mjs` tại 7873cb30 trên M5: mã 2, đúng một dòng
«data-api-docs-ten-nguon: đầu ra dựng trang không đọc được» (0 tên nguồn trong đầu ra). Trùng kết quả lượt chấm.

Giả thuyết (CHƯA chứng bằng probe, theo luật không import probe để thử): tiến trình con dựng trang ghi một dòng JSON gồm chín
trang + `/openapi.json` bằng `process.stdout.write(...)` rồi gọi NGAY `process.exit(0)` (scripts/data-api-docs-ten-nguon.mjs,
khối `DUNG`). Trên macOS, ghi ra pipe là bất đồng bộ trong Node; dòng lớn hơn bộ đệm pipe (≈64 KB) bị cắt khi tiến trình thoát,
nên `JSON.parse` của tiến trình cha hỏng. Bản PB29 (bốn trang) nhỏ hơn bộ đệm nên xanh trên M5 hôm 12/12; trên Linux (CI) ghi
pipe đồng bộ nên có thể xanh. Bên sửa kiểm bằng cách thay `process.exit(0)` bằng thoát sau khi `write` gọi lại, hoặc ghi ra tệp tạm.
Baseline của E11 ghi `red` vì bản ở base 049e228b chưa có `TRANG_DOCS` (eval mới), không phải bằng chứng môi trường.
