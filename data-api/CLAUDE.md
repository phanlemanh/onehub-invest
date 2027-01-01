# data-api/ — API công khai (Hono)

Mảnh này được `tools/sync-public.sh` đẩy NGUYÊN NỘI DUNG (một commit ảnh chụp mỗi lần đồng bộ, PB36) sang repo
public `vnre-data-api` — sản phẩm mang tên «VNRE Data API». Mọi thứ trong thư mục này coi như công khai.

## Cấu trúc

```
src/app.ts            mount /v1/markets, /v1/listings, /v1/price-stats, /v1/coverage, /v1/properties, /v1/projects; /v1/deals, /v1/asset-stats trả 410
src/routes/me.ts      /v1/me (PB28): khoá đang gọi xem lớp, trần, lượt hôm nay của khách, hạn khoá — không trừ lượt (ACCOUNT_ROUTES)
src/contract/listing.ts  danh sách khoá DUY NHẤT của phần tử Listing (RESO DD 2.1) — route, openapi, test đọc từ đây
src/contract/property.ts danh sách khoá DUY NHẤT của phần tử Property (danh bạ nhà)
src/contract/project.ts  danh sách khoá DUY NHẤT của phần tử dự án (/v1/projects, DN4). Thêm khoá → xếp nó vào `NHOM_TRUONG` của
                      pipeline/lam-tuoi-so-du-an.mjs (đổi có đóng giờ mới hay không, PB41)
src/contract/ban-chieu.ts bảng danh bạ route đọc trên cloud (bản chiếu registry_*, DN4) — vắng một bảng thì 503 DIRECTORY_UNAVAILABLE; không import client
src/contract/route-layers.ts bảng đường → lớp dữ liệu DUY NHẤT (PB12): middleware route-layer, /openapi.json, test đọc từ đây
src/routes/*.ts       mỗi nhóm một file
src/middleware/       auth.ts (PB14: khoá khách tra từ api_keys — băm SHA-256, thu hồi, hạn, khách tắt, thoả thuận; đệm 30 s; DATA_API_AUTH vắng|db|off; DATA_API_KEYS đã bỏ — đặt là 503; kho khoá thiếu → 503, index.ts không khởi động), layer-grant.ts (403 LAYER_NOT_GRANTED theo thoả thuận), route-layer.ts, error-handler.ts
src/lib/khoa-khach.ts khuôn khoá vnre_live_/vnre_test_ DUY NHẤT (taoKhoa, bamKhoa, tienToKhoa, taoKhachVaKhoa) — lệnh npm run khoa:tao, test và trang Ops (PB16) cùng theo
src/db/client.ts      pg pool từ DATABASE_URL
db/schema.sql         lược đồ mẫu DUY NHẤT (PB2 AC-9): dựng mọi bảng/view route đọc trên DB rỗng; thêm bảng/cột route mới đọc thì thêm vào đây
seed.sql              dữ liệu mẫu cho người dùng repo public — không chèn dòng nào vào bảng S02
```

## Lệnh

```bash
npm install           # chưa cài sẵn trong monorepo
npm run typecheck
npm run dev           # :3001 (PORT)
# mọi test data-api (listings RESO, markets không S02, Property, coverage, các đường cấm đọc) — chạy từ gốc monorepo, trên
# DB thử có lược đồ thật:
#   bash db/db-thu.sh oneinvest_suite_dapi --chay sh -c 'cd data-api && node --import tsx --test --test-concurrency=1 test/*.test.ts'
# riêng Property (PB6): test/properties.test.ts; riêng markets (HT20, có rào tĩnh trên src/ và api/): test/markets-khong-s02.test.ts
```

## Luật

- **Không bao giờ** đưa vào đây: tên nguồn thật (SPL tầng A), SĐT, query đọc `sale_offers`
  thô, đường dẫn/hostname nội bộ, secret. Nguồn gọi bằng mã `S0x`.
- **Không đọc bảng `stg_*` thô** (bài, tin chưa qua transform) ở bất kỳ route nào — chỉ đọc lớp canonical và bảng tính sẵn.
- **Không đọc bảng S02** và không trả số, ảnh hay đường dẫn nào suy từ S02: S02 chỉ để hiệu chuẩn, chỉ hiện ở cổng Ops
  (AGENTS.md luật 5). Rào: `test/markets-khong-s02.test.ts` quét mọi chuỗi trong mã `src/`, `api/` và đỏ khi có tên bảng
  S02, bảng nối khu nguồn hay chuỗi mã S02.
- **Không trả chữ bài, ảnh, tên nhóm, tên người gửi của bài S03** — các thứ này chỉ hiện ở cổng Ops (AGENTS.md luật 6).
  Test `test/dong-ba-route.test.ts` cấy dòng canh vào các bảng cấm và đỏ khi một route đọc hay trả chúng; thêm route
  mới đọc tin, listing thì thêm ca vào tệp đó.
- Chỉ đọc bảng/view đã precompute; không tính metrics nặng lúc request.
- **Property (danh bạ nhà)**: khoá phần tử chỉ thêm qua `src/contract/property.ts`, tra RESO DD 2.1 trước; extension phải
  có mục `api_extensions.property` trong `pipeline/mappings.yaml`. Không trả mã căn, mã toà, mã dự án của nguồn
  (`unitNumber` chỉ nhắc lại chuỗi khách nhập ở `/lookup`), không trả `UniversalPropertySubId` hay khoá trục, không liệt
  kê căn. Không đọc `v_unit_thuoc_tinh` hay `offer_building` lúc request (đo 27/11: 864 ms/căn, 501 ms/toà).
- Đổi shape response → cập nhật `/openapi.json` (`src/contract/openapi.ts`) cùng lúc. `docs/api/openapi.yaml` của monorepo là đặc tả
  API Ops của app, không thuộc data-api.
- **Khoá phần tử Listing chỉ thêm qua `src/contract/listing.ts`** (PB2): tra RESO Data Dictionary 2.1 trước
  (`research-local/reso/dd-2.1.json` của checkout chính); có field tương đương thì dùng đúng tên DD viết camelCase và giá
  trị `StandardName` của lookup; không có mới là extension, và extension phải khai mục `api_extensions.listing` trong
  `pipeline/mappings.yaml` đủ sáu điều kiện ADR-0011. Không đặt tên extension trùng một field DD khác nghĩa
  (`roomType` → `spaceType`). Listing = resource `Property` của RESO; danh bạ nhà là `/v1/properties`.
- **Quyền dùng của nguồn** (BT11, thay danh sách ẩn của PB7): `/v1/listings` ở mọi nhánh, kể cả thuê ngắn hạn, chỉ trả tin của
  nguồn có quyền `listings` · `api`, và ảnh của nguồn có quyền `media` · `api`, theo `SOURCE_RIGHTS` của
  `src/contract/vocab.generated.ts` — tệp MÁY SINH từ `source_rights` của `pipeline/mappings.yaml` (cùng sổ với cổng Invest).
  Nguồn chưa khai thì không hiện. Không viết tay danh sách nguồn; đổi quyền = sửa sổ (cần lời Mạnh) rồi `node pipeline/vocab.mjs --write`. Route mới đọc
  `sale_offers` phải đi qua cùng điều kiện; test `test/tin-hien-thi.test.ts`.
- **Sổ quyền hỏng thì ĐÓNG** (PB10): `/v1/listings` dựng bằng `taoListingsRoute(so)`, kiểm sổ bằng `kiemQuyenNguon`
  (`src/lib/nguon-an.ts`); sổ rỗng, sai khuôn mã, trùng, thiếu loại dữ liệu, giá trị lạ hay không phải mảng → mọi đường của route trả 503
  `HIDDEN_SOURCES_NOT_CONFIGURED` trước khi chạm DB. App dựng bằng `taoApp(so)` (không giá trị mặc định cho `so`); test
  `test/nguon-an-dong.test.ts`.
- Khoá `listingKey` của tin thuê ngắn hạn là HMAC có khoá bí mật `LISTING_KEY_SECRET` — không bao giờ trả id gốc của nguồn.
- **Bảng đường → lớp** (PB12): mỗi route xử lý có đúng một lớp (`L0` danh mục · `L1` thị trường tổng hợp · `L2` tin rao ·
  `none` không dữ liệu; `L3` liên hệ người bán ở mức trường, không phải đường) trong `src/contract/route-layers.ts`. Thêm route
  mới = thêm dòng ở đó; quên thì route trả 503 `ROUTE_LAYER_NOT_DECLARED` (middleware `src/middleware/route-layer.ts`, sau
  `auth`). Không gán lớp ở tệp nào khác. Test: `test/bang-duong-lop.test.ts`.
- **Liên hệ người bán chỉ trong khối `listAgent`** (PB18, ROADMAP §3 mục 65 câu 6–9): chỉ khoá có lớp L3, trong hạn mức tin có
  liên hệ mỗi ngày theo khách (`src/lib/lien-he.ts`, khoá tư vấn theo khách); vượt hay đếm lỗi thì tin vẫn trả, không khối. Đọc
  người bán bằng câu cột tường minh qua điều kiện nguồn hiển thị — không `to_jsonb`, không `SELECT *`. Không bao giờ trả ngày
  sinh, giới tính, mã tài khoản nhắn tin. Test `test/lien-he-nguoi-ban.test.ts`.
