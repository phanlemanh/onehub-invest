---
schema_version: 1
feature: Tài nguyên Property của data-api chạy được ở bản cloud, nơi bảng nguồn nội bộ source_registry vắng hoặc rỗng — danh sách mã nguồn đọc từ registry_aliases của danh bạ (PB17)
slug: data-api-property-khong-doc-source-registry
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-29-data-api-property-khong-doc-source-registry-design.md
approved_by: Mạnh
approved_at: 2026-11-29
---

# Acceptance Contract: data-api-property-khong-doc-source-registry

## Context

Hàng PB17 của lộ trình (đợt quản lý khách API), hợp đồng mới từ Cổng Bằng chứng PB6 (Ngoài-1, Ngoài-2 của
`data-api-property-danh-ba-nha`). `cacNguonMa()` của `data-api/src/routes/properties.ts` đọc `source_registry` — bảng
tầng A mà leak gate của `pipeline/sync-cloud.mjs` buộc vắng hoặc 0 dòng ở cloud. Khi danh bạ lên cloud: bảng vắng →
`GET /v1/properties?project=` và `/lookup` ra 500; bảng rỗng → mã nguồn được nhận làm đầu vào và `/lookup` luôn rỗng.
Phương án: design §2 (lấy danh sách mã từ `registry_aliases`, bảng mà middleware danh bạ đã đòi có mặt; đệm không giữ
kết quả rỗng, làm tươi 10 phút). Hàng nền API:
không ô nào trên màn Invest đổi.

## Criteria

- AC-1: Given DB thử có dữ liệu cấy của `data-api/test/properties.test.ts` (thêm bí danh `ma_nguon` của nguồn S19 chỉ có
  trong test, gắn toà T2) và ba trạng thái `source_registry` — có đủ dòng · có mà 0 dòng (đổi tên bảng gốc, `CREATE TABLE …
  (LIKE … INCLUDING ALL)`) · vắng (đổi tên) — When xoá đệm (`xoaBoNhoProperty()`) rồi gọi bảy lời gọi viết trước ở mỗi trạng
  thái (design §3: liet-id · tra-c1 · tra-c3-s08 · tra-ma-can · tra-ma-toa · liet-ma-toa · liet-ma-s19), Then cả 21 ô trả đúng
  status, mã lỗi và `buildingKey`/`unitKey` viết trước (200 [T1, T2, T3] · 200 C1 · 200 C3 · 400 `SOURCE_CODE_NOT_ACCEPTED`
  ×4), không ô nào 500; ca gom mọi ô lệch rồi fail một lần; số ô assert = 21; bảng gốc trả lại trong `finally`.
- AC-2: Given cùng DB, `registry_aliases` đổi tên và thay bằng bảng rỗng cùng hình, When xoá đệm, gọi liet-ma-toa, rồi chép
  lại các bí danh của dữ liệu cấy và gọi lại liet-ma-toa, tra-c1 KHÔNG xoá đệm, Then lần đầu 200 `{data: [], meta.total: 0}`,
  sau khi chép liet-ma-toa 400 `SOURCE_CODE_NOT_ACCEPTED` và tra-c1 200 C1 (đệm không giữ danh sách rỗng); bảng gốc trả lại
  trong `finally`.
- AC-3: Given cùng DB, When ghi mọi câu SQL route gửi trong lượt test (bộ ghi `cauSql` của tệp), Then không câu nào chứa
  `source_registry`; đối chứng dương: sau `xoaBoNhoProperty()`, lời gọi liet-ma-toa phát đúng một câu đọc `registry_aliases`
  mang `DISTINCT source` và `kind = 'ma_nguon'` (danh sách lấy từ bảng bí danh, không viết tay).
- AC-4: Given bản chép `data-api/` ở thư mục tạm (không ghi cây nguồn), When chạy `test/properties.test.ts` ở năm ô — (goc)
  không đổi; (doc-lai) `cacNguonMa()` đọc lại `source_registry`; (nguon-rong) trả mảng rỗng; (viet-tay) trả
  `["S06","S08","S09","S16"]`; (giu-rong) đệm giữ cả kết quả rỗng, không hạn — Then goc xanh; doc-lai: PB17-AC-1 đỏ «PB17 ô
  vang: <lời gọi> 500» ở đủ bảy lời gọi, «PB17 ô rong: <lời gọi>» ở lời gọi 2–7, «PB17 ô co: liet-ma-s19», PB17-AC-3 đỏ «PB17
  route đọc source_registry»; nguon-rong: PB17-AC-1 đỏ «PB17 ô co: <lời gọi>» ở lời gọi 2–7 và PB17-AC-2 đỏ; viet-tay:
  PB17-AC-1 đỏ «PB17 ô <trạng thái>: liet-ma-s19» ở cả ba trạng thái và PB17-AC-3 đỏ «PB17 bộ ghi không thấy câu lấy danh
  sách»; giu-rong: PB17-AC-2 đỏ «PB17 đệm giữ danh sách rỗng: liet-ma-toa».
- AC-5: Given cây sau hàng, When soát, Then (a) mọi tệp đổi nằm trong `data-api/src/routes/properties.ts`,
  `data-api/test/properties.test.ts`, `_acceptance/data-api-property-khong-doc-source-registry/**`, khoá
  `executors.*.dapi_pkr*` của `_acceptance/config.yaml`, `PRODUCT-MAP.md`, `LO-TRINH.html`, design doc; (b) `npm run
  typecheck` của data-api thoát 0; (c) mọi test data-api xanh (gồm các ca PB6 đã ký); (d) probe PB8 (mọi đường khai trong
  `/openapi.json` trên DB dựng từ lược đồ mẫu) vẫn 0 đường trả 500.

## Coverage

- Bỏ quét hình thái: không gian là ba trạng thái bảng × bảy lời gọi dùng danh sách mã nguồn, cộng ca đệm, đếm từ mã — liệt
  trọn ở bảng phủ ca design §3 (sổ: `bỏ coverage-scan`).
- Trục A — trạng thái `source_registry`: có · rỗng · vắng [AC-1]
- Trục B — đường dùng danh sách: `GET /v1/properties` · `/lookup` (chặn mã nguồn, tra căn) [AC-1]
- Trục C — nguồn bí danh `ma_nguon`: S16 · S08 · S19 chỉ trong test [AC-1]
- Trục D — đệm theo dữ liệu: rỗng rồi có, không xoá đệm [AC-2]
- Trục E — không đọc bảng tầng A, danh sách từ bảng bí danh: bộ ghi SQL + đối chứng dương [AC-3]
- Trục F — chiều đỏ: đọc lại bảng · danh sách rỗng · viết tay · giữ rỗng [AC-4]
- Trục G — không lan: test PB6, PB8, typecheck, ranh giới [AC-5]

## Out of scope

- Đưa danh bạ lên cloud (thêm bảng danh bạ vào `FILL` của `sync-cloud`) — hàng riêng, cần lời áp cloud.
- Đo cửa sổ làm tươi 10 phút của đệm bằng đồng hồ (AC-2 đo phần «không giữ danh sách rỗng»).
- Hai đường `/:upi` và `/:upi/units/:unitKey` — không gọi danh sách mã nguồn, đã có ca PB6.
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- Nhánh `fix/data-api-property-khong-doc-source-registry` do GS đẩy trên origin ＠48ec70352 (29/11).
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: bài chấm E6 hứa một dòng thông báo mà probe ranh giới không bao giờ in, nên hồ sơ chấm không cho thấy đúng dòng đã hứa.
  - Ngoài-3: E6 hứa thử cấy tệp đồng bộ cloud, còn probe cấy tệp khởi tạo app của data-api — cùng kết luận, khác chữ.
  - Ngoài-4: cùng chuyện Ngoài-3, nhìn từ phía bài chấm.
