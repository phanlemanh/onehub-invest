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

---

# Soát tay M5 chấm-1 — PB30 vòng 2 tại 65497412

Đọc mã độc lập, không import probe. Đầu 654974124f88543298971f98b39899eb40c561e3 chứa d0b88aa5 (hồ sơ vòng 1); merge-base với
origin/main vẫn 049e228b. Bảy tệp đổi so vòng 1: tham-chieu.ts, docs-tham-chieu.test.ts, data-api-docs-ten-nguon.mjs, evals.yaml,
decisions.jsonl, bản thiết kế, LO-TRINH.html. Khoá gói năm module không đổi.

## (1) E11 chạy lại bằng đúng lệnh executor, trên DB M5

`node scripts/data-api-docs-ten-nguon.mjs`: thoát 0. Đầu ra (0 tên nguồn trong đầu ra, đếm bằng findSourceNames):
«tự kiểm đầu ra lớn: 614408 byte đọc trọn» · «chiều đỏ: tệp cụt bị bắt» · «quét 9 trang + /openapi.json» · «chiều đỏ: tên cài vào
/openapi.json bị bắt» · «chiều đỏ S03: 3/3 dạng bị bắt» · «ĐẠT tên nguồn: 0/41 tên». Chỉ cờ và số đếm.
Tệp tạm: thư mục `docs-ten-nguon-*` nằm dưới `os.tmpdir()` (/var/folders/…), NGOÀI kho; `git status` sạch sau lượt.
**Lỗ dọn (thấp):** mỗi lượt để lại ĐÚNG MỘT thư mục tạm — của chiều đỏ tệp cụt. `chayConGhiTep` dọn trong `finally`, nhưng nhánh
lỗi gọi `hong()` → `process.exit(2)`, và `process.exit` không chạy `finally`. Đo: trước lượt tay 1 thư mục (của lượt Workflow),
sau lượt 2; cả hai chứa `ra.json` 1488 byte chữ đệm «ạ…» (không phải chữ trang). Nhánh thật cũng vậy: nếu đọc trang hỏng, tệp
chín trang (có thể mang tên nguồn nếu trang lộ) nằm lại ở thư mục tạm của máy. Đã xoá hai thư mục của lượt mình.
Sửa gợi ý: `hong` ném lỗi thay vì exit trong hàm, hoặc `rmSync` trước `hong`.

## (2) Trang Mã lỗi: tập mã = tập mã trong mã nguồn

Đếm độc lập bằng grep trên data-api/src (trừ src/docs/), chuỗi IN HOA trong nháy: 16 mã có gạch dưới (AMBIGUOUS_BUILDING,
AMBIGUOUS_PROJECT, AMBIGUOUS_UNIT, AUTH_NOT_CONFIGURED, AUTH_UNAVAILABLE, BAD_REQUEST, DAILY_QUOTA_EXCEEDED, DIRECTORY_UNAVAILABLE,
HIDDEN_SOURCES_NOT_CONFIGURED, INTERNAL_ERROR, LAYER_NOT_GRANTED, LISTING_KEY_NOT_CONFIGURED, NOT_FOUND, ROUTE_LAYER_NOT_DECLARED,
SOURCE_CODE_NOT_ACCEPTED, USAGE_UNAVAILABLE) + 3 mã một chữ (GONE, MERGED, UNAUTHORIZED) = **19**; loại tay các chuỗi không phải mã
lỗi (ACCOUNT_ROUTES, DATA_API_AUTH, DATA_API_KEYS, MEDIA_PUBLIC_BASE_URL, NODE_ENV, PUBLIC_URL, ROUTE_LAYERS, SOURCE_HIDDEN, BEGIN,
COMMIT, ROLLBACK). `MA_LOI_DAY_DU` có 19 dòng, đúng tập ấy; HTTP từng mã khớp chỗ phát (MERGED 404 ở properties.ts:340, :359).
Chiều đỏ gỡ MERGED (test dòng 283–284) tự kiểm được: nếu `replace` không gỡ được dòng thì trang giữ MERGED, hàm soát không báo
thiếu, và ca đỏ «PB30 chiều đỏ MERGED không đỏ» — không thể xanh lặng.

## (3) Bốn dòng «việc nên làm» viết lại

- AMBIGUOUS_UNIT «API chưa có cách gỡ: báo OneHub…»: đúng — lookup trả 400 không kèm khoá (properties.ts:329), API không liệt kê
  căn (CLAUDE.md data-api: «không liệt kê căn»); đường `/:upi/units/:unitKey` cần unitKey mà khách không có.
- AMBIGUOUS_BUILDING «lấy buildingKey ở GET /v1/properties?project=… rồi building=<buildingKey>»: đúng — phần tử toà mang
  `buildingKey` (properties.ts:174), lookup nhận `building` khuôn `bld_` là khoá (dòng 308).
- SOURCE_CODE_NOT_ACCEPTED: đúng — chặn cả project, building, unitNumber ở lookup (dòng 299–300), project ở danh sách (dòng 281).
- LISTING_KEY_NOT_CONFIGURED: đúng — danh sách chỉ 503 khi có loại thuê ngắn hạn (listings.ts:287–289), đường một tin luôn 503
  khi thiếu secret (dòng 362).

## (4) X-Contact-Remaining

Khớp lien-he.ts:73–103: `X-Contact-Limit` khi khoá có L3 và thoả thuận có trần (dòng 75, 102); `X-Contact-Remaining` chỉ khi
`can.length > 0` (tin không phải rent_st có khối liên hệ) và `giaLienHe` không lỗi. Chi tiết nhỏ không đổi kết luận: «mang tên
hoặc số» — số phải đúng khuôn E.164 mới tính (khoiLienHe dòng 63).

## (5) Câu đếm

Nay: «bị từ chối trước hoặc tại bước hạn mức (401, 403, 429 DAILY_QUOTA_EXCEEDED, 503 kể cả USAGE_UNAVAILABLE)». Sửa đúng ý vòng 1.
Một chỗ chữ còn lỏng (thấp): vế `503` không còn tự giới hạn; 503 do route phát SAU bước hạn mức (DIRECTORY_UNAVAILABLE,
HIDDEN_SOURCES_NOT_CONFIGURED, LISTING_KEY_NOT_CONFIGURED) VẪN được đếm theo vế «bất kể kết quả». Đọc nhanh có thể hiểu «mọi 503
không đếm». Câu chặt: «503 phát trước hoặc tại bước hạn mức (gồm USAGE_UNAVAILABLE)».

## (6) Phép đo mới so phép đo đã duyệt — CHẶT hơn, không lỏng chỗ nào

So word-diff evals.yaml d0b88aa5 → 65497412:
- E3: thôi loại MERGED (tập rút lớn hơn), lấy HTTP theo lời phát thay cửa sổ bốn dòng, đối chứng dương thêm MERGED, hai chiều đỏ
  mới (gỡ MERGED; PB30_GAN 418 với 404 ở câu sau). Chặt hơn; không vế cũ nào bị bỏ.
- E4: quan hệ đường ↔ dòng của lớp thay cho «có trên trang»; bắt số trần mọi độ dài trước «lượt/tin/lời gọi» (cũ: ≥ 3 chữ số trước
  «lượt/tin») cộng số ≥ 2 chữ số sau «trần/hạn mức»; hai chiều đỏ mới. Chặt hơn (tập bắt cũ ⊂ tập bắt mới).
- E6: thêm điều kiện commit ĐẶT phiên bản, thêm chiều đỏ commit cùng ngày. Chặt hơn.
- E11: thêm tự kiểm 200 K ký tự và chiều đỏ tệp cụt. Chặt hơn.
Sổ có đủ ba dòng revisit để thành ba dòng Treo: d-20261212T230013Z-21 (kiem-vercel-build, hồ sơ data-api-co-ban-chay),
d-20261213T000341Z-22 (công cụ đo E10 của PB29), d-20261213T000341Z-23 (đổi chữ E3, E4, E6).

## E14 — đối chiếu tay câu X-Contact-Limit (hội đồng vòng 2)

Đúng như hội đồng: `X-Contact-Limit` chỉ đặt trong `ganLienHe` (lien-he.ts:102). Các lối trả trước bước ấy không có đầu này:
listings.ts:309, :311, :324 (trả `data: []` sớm ở chế độ giá tốt), :369 (404 một tin). Câu trang «có ở mọi lời gọi tin rao của
khoá» (tham-chieu.ts:75) nói rộng hơn mã.

## Suite agent BLOCKED

Tác tử chấm chạy `node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'`, quá trần 30′ (ps etime 30:52), tự dừng tác vụ
nền; tệp nền chỉ còn «[killed]», không có log. Suite agent KHÔNG mới vào vòng 2: suite-neu-doi kéo nó vì
`scripts/data-api-docs-ten-nguon.mjs` (vùng `scripts/**`), tệp này đổi từ vòng 1, và vòng 1 suite agent thoát 0. Tải M5 thấp suốt
lượt (1-phút 1,9–2,1 lúc khởi, 1,1–1,4 lúc kết). Lượt chạy lại tách phiên (log ~/.local/share/onehub/cham/pb30-r2-agent.log) chỉ để
đo thời gian thật cho trần vòng 3 — KHÔNG nâng verdict vòng 2.

## Vòng 3 — tại 584f11ba1767c9c3bed38bdd5a3f8c18bdfe4b2a (M5 chấm-1, 13/12)

Soát tay phần U1 sửa sau vòng 2 (d0b88aa5…48bfdf48 → 584f11ba), không thay phán quyết máy:

1. Câu đếm «Lời gọi nào được đếm» (tham-chieu.ts) đối chiếu câu chuẩn PB35 ở mô tả `usage.calls` của `/v1/me`
   (openapi.ts:167): hai vế khớp ý từng mốc — được đếm sau mọi bước kiểm (khoá, thoả thuận, lớp, còn dưới trần), kể cả
   404, 410, đường lạ hay đã gỡ; không đếm: bị từ chối trước hoặc tại bước hạn mức (không thoả thuận, 429
   DAILY_QUOTA_EXCEEDED, 503 USAGE_UNAVAILABLE), chính `/v1/me`, đường không đọc khoá. Lỗi vòng 2 (503 sau bước hạn mức bị
   ghi là không đếm) đã sửa: trang nay nói DIRECTORY_UNAVAILABLE, INTERNAL_ERROR đã tính lượt.
2. Đoạn 5xx trang Mã lỗi: bốn mã ghi «không tính lượt» (AUTH_NOT_CONFIGURED, AUTH_UNAVAILABLE, ROUTE_LAYER_NOT_DECLARED,
   USAGE_UNAVAILABLE) đều phát ở middleware đứng trước hoặc tại `quota` theo thứ tự app.ts:37–43
   (auth → routeLayer → layerGrant → quota); HIDDEN_SOURCES_NOT_CONFIGURED, LISTING_KEY_NOT_CONFIGURED, DIRECTORY_UNAVAILABLE
   phát trong route, sau quota — trang ghi «đã tính lượt»: khớp.
3. X-Contact-Limit nay ghi có điều kiện (lời gọi qua bước gắn liên hệ, lời gọi lỗi và lối trả rỗng sớm không mang đầu):
   khớp điều tay vòng 2 thấy ở listings.ts (trả sớm, 404, 400 không qua ganLienHe). Lỗi E14 vòng 2 đã sửa.
4. GONE: hai ví dụ đường thay thế khớp nguyên chuỗi deals.ts:7 và asset-stats.ts:6.
5. Bộ quét tên nguồn: thư mục tạm nay dọn TRƯỚC khi báo lỗi (mục ngoài hợp đồng vòng 2 đã sửa). Sau lượt chấm, 0 thư mục
   `docs-ten-nguon-*` còn trong thư mục tạm của máy; không tệp lạ trong cây.
6. Sổ: thêm dòng revisit d-20261213T010643Z-24 cho hai phép đo đổi chữ (E4 thêm ca so câu chuẩn PB35) — chặt hơn, không
   lỏng hơn: thêm chiều đỏ, không bớt mốc cũ.

Bàn đo (nguyên nhân có tên, theo GS): suite agent BLOCKED vì «bàn đo: ba lô ghi tạm quá hạn trong dữ liệu chép, mỗi lời
gọi xet_han_ghi_tam ~606 s». Số đo vòng 2 (chạy riêng, trần 90′): 5535 s chưa xong, 171 ca xanh, 0 đỏ do mã, mỗi ca
tests/enrich-db.test.ts đi đường làm giàu ≈ 606–608 s. Vòng 3 chạy đúng trần 30′ (02:35:39Z → 03:05:41Z), không chạy lại;
sau lượt không còn tiến trình mồ côi, không còn DB `oneinvest_suite_agent_*`.

Môi trường: Colima trên M5 nhận SIGINT và dừng lúc 03:14:20Z (log host agent: «Received SIGINT, shutting down the host
agent»; container dừng từ 03:14:09Z). Lượt chấm này không gõ lệnh dừng nào (soát mọi lệnh Bash của 24 tác tử chấm).
Hệ quả: pipeline_a, pipeline_b, DC-AC-1 không dựng được DB (BLOCKED, chưa chạy ca nào); app_ui đỏ 2 ca DTD-2, DTD-3 với
«Connection terminated unexpectedly» — mất kết nối DB giữa chừng, trùng lúc Colima dừng, chưa phải kết luận về mã. Em không
bật lại Colima (đổi dịch vụ nền cần báo GS trước).

## Vòng 4 — tại 888cc5005b9713af3512fa207865b1eae56f5162 (cây mã bằng 584f11ba; M5 chấm-1, 13/12)

- Bàn đo gỡ: GS lùi hạn ba lô (lời Mạnh «Giữ lại, lùi hạn»), chép lại DB máy thu sang M5 07:27Z. Trước lượt: bản chép
  0/3 lô dang-ghi quá hạn. DB lượt suite agent (dựng từ mẫu mới) đếm lúc 07:34:52Z: 0 lô quá hạn.
- Đường kit: lượt chấm vòng 4 có mốc mang sang 584f11ba — E1–E13 và hội đồng E14 mang từ vòng 3 (vật không đổi, chỉ
  ảnh E9 trong evidence/ đổi), chín suite chạy lại trọn.
- Suite agent: exit 0, chạy 391 s (07:33:32Z → 07:40:03Z, đo bằng bộ canh ngoài theo tiến trình) — trần thật khi bàn đo
  sạch, so với 5535 s chưa xong ở vòng 2.
- Chín suite đều exit 0: agent, app, app_ui, pipeline_a, pipeline_b, pipeline_that, ui_lint_rules, portal_static, DC-AC-1.
  Colima chạy suốt lượt (bộ canh không thấy socket mất).
