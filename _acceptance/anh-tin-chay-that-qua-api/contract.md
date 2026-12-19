---
schema_version: 1
feature: /v1/listings trên vnre.io trả ảnh thu nhỏ từ kho riêng cho tin S03 có ảnh đã qua cổng ảnh; tỉ lệ tin có ảnh đổi từ 0% lên con số đo thật (PB40, hàng vận hành sáu bước)
slug: anh-tin-chay-that-qua-api
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-16-anh-tin-chay-that-qua-api-design.md
approved_by: Mạnh
approved_at: 2026-12-16
---

# Acceptance Contract: anh-tin-chay-that-qua-api

## Context

Hàng PB40, mốc «MSA-sau — phần sau của MSA». Mạnh gõ «Duyệt cắt hai hàng» 15/12 và «Mở phiên PB40 trình bước 1» 16/12 ở
phiên giám sát. Mã đã gộp, đã ký: AC1 `anh-tin-cong-khai` (lệnh dựng ảnh công khai, bảng `media_public`, sync), PB4
`anh-tin-qua-api-kho-rieng` (data-api đọc `media_public`, dựng URL từ `MEDIA_PUBLIC_BASE_URL`), AC4 `cong-anh-khong-giu-du-lieu`
(cổng ảnh gửi model kèm cờ không giữ dữ liệu, không huấn luyện). Lượt chạy thật chưa từng có.

Số trên màn hôm nay (đo 15–16/12): `/v1/listings` trên vnre.io trả `media: null` cho 100% tin. Cloud chưa có bảng
`media_public` (đo chỉ đọc 16/12 03:18Z), chưa có thùng Storage nào, project vnre-data-api chưa có `MEDIA_PUBLIC_BASE_URL`;
máy thu có 0 dòng `media_public` trên 214.443 `sale_offers`.

Hàng này là hàng VẬN HÀNH: phần mã chỉ gồm lệnh áp, lệnh kiểm và lệnh đo của từng bước (dưới `ap-cloud/`); không đổi mã
sản phẩm trong `data-api/`, `pipeline/`, `app/`. Mỗi bước cloud, mỗi khoản tiền, deploy hay đổi biến môi trường cần **lời riêng
của Mạnh gõ ở phiên giữ việc PB40**, khi bước đó tới; lời chuyển từ phiên khác không tính. Mỗi bước có hồ sơ năm thứ: lệnh áp, số
chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Xong mỗi bước báo giám sát số thật cạnh số chạy thử.

## Criteria

- AC-1 (bước 1 — chạy thử): Given Postgres 17.11 tạm (cùng bản cloud) dựng lại đúng phần cloud mà bước 1 chạm — bốn vai
  `anon`, `authenticated`, `service_role`, `sync_swap` (BYPASSRLS) và quyền mặc định của owner `postgres` trên bảng `public`
  (chỉ `postgres`, `service_role`) — When chạy câu áp = BEGIN + `docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql` +
  `docs/ops/cloud-grant-2026-12-02-media-public-sync-swap.sql` + COMMIT (hai tệp đọc nguyên văn, đối chiếu sha256 bản đã
  ký), Then đủ 13 ca: chạy hết trong giao dịch ROLLBACK và không để lại gì; áp thật tạo đúng 8 cột, 8 ràng buộc, 0 dòng;
  `sync_swap` có SELECT, INSERT, DELETE và chèn, đọc, xoá được; `anon`, `authenticated` bị từ chối; CHECK mã nguồn chặn chuỗi
  không dạng `S0x`; áp lần hai không lỗi; lùi bằng `DROP TABLE IF EXISTS media_public` xoá sạch và áp lại được. Chiều đỏ:
  tệp đã ký lệch một byte thì câu áp từ chối với thông điệp «<tệp> lệch bản đã ký»; bộ so kiểm-sau gọi tên đúng một chỗ lệch
  cho mỗi chỗ trong ma trận 8 chỗ phá viết trước.
- AC-2 (bước 1 — áp thật): Given lời riêng của Mạnh ở phiên PB40 và ảnh chụp catalog trước khi áp ghi dưới
  `~/onehub-backups/cloud/`, When chạy `ap --da-co-loi-manh` rồi `kiem-sau`, Then cloud có `media_public` đúng 8 cột, 8 ràng
  buộc, `anon`/`authenticated` không quyền nào, `sync_swap` đúng SELECT, INSERT, DELETE, 0 dòng; và lượt sync cloud đầu tiên
  sau giờ áp kết thúc `xong`, leak gate PASS, nhật ký không còn dòng «bỏ qua media_public». Lệnh áp từ chối khi thiếu cờ
  lời, và dừng không áp khi cloud đã có bảng.
- AC-3 (bước 2 — thùng ảnh): Given lời riêng của Mạnh, When tạo thùng ảnh công khai trên Supabase Storage của project cloud
  theo hồ sơ bước 2, Then thùng tồn tại, `public = true`, chỉ nhận `image/webp`, có trần cỡ tệp; đọc ẩn danh một tệp thử trả
  200 `image/webp`; ghi ẩn danh bị từ chối; khoá ghi chỉ nằm ở máy thu (`SUPABASE_SERVICE_ROLE_KEY` trong môi trường lượt dựng,
  không trong kho, không in).
- AC-4 (bước 3a — lô thử đo giá, không ghi cloud): Given lời riêng của Mạnh cho lô thử và khoá s4 của đợt trên Mac mini,
  When chạy `pipeline/anh-cong-khai.mjs --nguon S03 --ban-chep --dich thu-muc --model haiku` trên một lô nhỏ tin S03 có ảnh
  (cỡ lô ghi trong hồ sơ bước 3, mặc định 200 như lượt E8 của AC1) — DB lượt bản chép, không DB chung, không thùng, không
  cloud — Then hồ sơ ghi: số tin, số lần gọi model, chi phí thật (USD) và chi phí mỗi tin đọc từ nguồn sự thật (sổ lời gọi của
  lượt hoặc báo cáo Gateway theo lượt, không chép tay), tỉ lệ công khai từng ô S03 (bán, thuê ngắn hạn), phân bố lý do loại; và
  đề xuất trần chi phí cho lượt đủ = chi phí mỗi tin × số tin S03 có ảnh chưa xét × 1,25. Trần chỉ có hiệu lực khi Mạnh duyệt
  bằng lời riêng.
- AC-5 (bước 3b — lượt đủ, kéo theo bước 4): Given trần đã duyệt, thùng của bước 2, và lời riêng của Mạnh nói rõ phủ cả việc
  sync tự chép `media_public` lên cloud trong ≤ 15 phút sau lượt (từ bước 1 trở đi sync không còn bỏ qua bảng — Hỏi-2), When chạy
  `--nguon S03 --dich supabase --model haiku` trên DB chung máy thu, Then `pipeline/scripts/do-anh-cong-khai.mjs` thoát 0,
  «chuỗi mang host nguồn» = 0, `object_key` đúng khuôn bằng số dòng; chi phí thật (cùng nguồn sự thật với AC-4) ≤ trần — vượt
  thì lệnh đo đỏ in hai số; tỉ lệ công khai từng ô S03 không thấp hơn tỉ lệ lô thử trừ 2 điểm phần trăm — lệch thì dừng, báo,
  không tự sửa; và một tờ ghép 30 ảnh thu nhỏ lấy ngẫu nhiên (hạt ghi trong hồ sơ) trong số ảnh đã công khai có 0 ảnh giấy tờ,
  hợp đồng hay ảnh lộ tên nguồn (logo, chữ in của nguồn).
- AC-6 (bước 4 — sync, kiểm sau của bước 3b): Given lượt sync đầu tiên sau lượt đủ, When đọc cloud chỉ đọc, Then số dòng
  `media_public` trên cloud bằng số dòng máy thu thuộc tin sống được sync (luật CHILD_OF_LIVE), leak gate PASS, mọi `object_key`
  khớp `^[A-Za-z0-9_-]{22}\.webp$`, 0 ô chứa host nguồn hay tên nguồn thật. Bộ dò host có cặp hai chiều: cấy vào bản sao ảnh
  chụp một ô mang host nguồn thật (đọc lúc chạy từ cột `media.media_url` máy thu) thì đỏ, gọi tên ô.
- AC-7 (bước 5 — biến môi trường): Given lời riêng của Mạnh, When đặt `MEDIA_PUBLIC_BASE_URL` cho project vnre-data-api (gốc
  https của thùng công khai, kết thúc `/`, không query) và triển khai lại, Then `goc()` của `data-api/src/lib/anh-kho-rieng.ts`
  nhận giá trị (https, cùng host thùng), và trước khi đặt có ảnh chụp danh sách biến (tên, không giá trị) để lùi.
- AC-8 (bước 6 — số trên màn): Given năm bước trên xong, When lệnh đo gọi `/v1/listings` trên vnre.io bằng khoá thật qua các
  trang `kind=sale` và `kind=rent_lt` (cỡ mẫu ghi trong lệnh), Then tỉ lệ tin có `media` khác null > 0% và ghi cạnh tỉ lệ kỳ
  vọng tính từ cloud (tin S03 sống có dòng `media_public` / tin trong mẫu); mọi `mediaUrl` cùng host với gốc thùng; mỗi URL lấy
  mẫu trả 200 `image/webp`; 0 URL trỏ host nguồn (bộ dò có cặp hai chiều như AC-6). Số đo thật ghi vào evidence và báo giám sát.

## Coverage

Trục (quét bằng preset risk-premortem trên sáu bước): bước (1–6) × loại rủi ro {hỏng chạy nền (sync, data-api), lộ dữ liệu
(tầng A, ảnh giấy tờ, URL nguồn), tiền, không lùi được, số đo sai}. Mỗi bước có AC riêng; lộ dữ liệu phủ ở AC-1/2 (quyền
anon), AC-3 (ghi ẩn danh), AC-5 (tờ ghép 30 ảnh: giấy tờ, lộ nguồn), AC-5/6/8 (host nguồn, bộ dò hai chiều); tiền phủ ở AC-4/5
(lô thử trên bản chép + trần + chi phí đọc từ nguồn sự thật); hỏng chạy nền phủ ở AC-2 (lượt sync sau áp), AC-7 (data-api);
rào giữa các bước: bước 4 không có rào máy riêng — sau bước 1, sync tự chép mọi dòng bước 3b ghi, nên lời bước 3b phủ bước 4
(Hỏi-2) và lô thử 3a chạy trên bản chép để không dòng nào lên cloud trước lời ấy. [CE chưa kiểm chứng]: ô «số đo sai» của AC-8 dựa trên giả định mẫu trang API đại diện cho toàn tập.

## Đường đo

- Tỉ lệ tin có ảnh qua API (ngưỡng ô cơ hội: «khác 0% và ghi số thật cạnh số máy thu»): số từ lệnh đo bước 6
  (`ap-cloud/buoc-6.mjs do`) gọi vnre.io; AC-8 bảo đảm. Số máy thu đối chiếu từ `do-anh-cong-khai.mjs` (AC-5) và cloud (AC-6).

## Out of scope

- AC5 `khuon-tra-loi-cong-anh` (sửa khuôn trả lời cổng ảnh làm 158/200 tin bị loại ở lượt E8 của AC1): hàng riêng, chưa mở.
  Không có nó, bước 3 công khai được khoảng 21% tin đã xét (số E8) và trả tiền model cho cả phần bị loại.
- AC3 `xet-lai-anh-roi-tin` (ảnh rời tin vẫn lên cloud): hàng riêng T3, chưa mở.
- Hiện ảnh trên cổng Invest (AC1 phần giao diện), ảnh S06 và nguồn khác ngoài S03.
- Bật RLS cho `media_public`: tệp DDL đã ký để RLS tắt (giống bốn bảng đồng bộ khác); data-api và sync đọc bằng vai có
  BYPASSRLS nên không đổi gì; đổi là hàng khác.
- Xoá ảnh trên thùng khi lùi: việc ngoài kho, cần lời riêng.

## Notes

- Sau bước 1, `media_public` thôi nằm trong nhánh «bỏ qua» của sync: mọi dòng ghi vào DB chung máy thu lên cloud trong lượt
  sync kế tiếp (≤ 15 phút). Vì vậy không lệnh nào ghi `media_public` vào DB chung trước lời bước 3b.
- Bước 1 áp DDL và quyền `sync_swap` trong CÙNG một giao dịch: sync cloud chạy mỗi 15 phút bằng vai `sync_swap`; có bảng mà
  thiếu quyền thì lượt tráo kế tiếp hỏng «permission denied» (ghi chú đầu tệp quyền). Hai tệp đều là bản AC1 đã ký.
- data-api trên vnre.io không đổi hành vi sau bước 1: `soAnh()` trả rỗng khi chưa có `MEDIA_PUBLIC_BASE_URL`, trước cả khi
  hỏi bảng.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-19:
  - Ngoài-1: Chiều đỏ với tên miền nguồn thật mới chạy một lần trên máy thu (cấy 574, bắt 574); số chỉ ghi trong hồ sơ áp, chưa có eval chạy lại được.
  - Ngoài-2: Test cấy tên miền chưa ghim số chỗ cấy, nên ai làm hỏng vòng cấy nhãn thì test vẫn xanh.
  - Ngoài-3: Lệnh kiểm thùng ảnh của E4 chạy lại khi thùng đã có ảnh sẽ báo đỏ giả, và ghi chú «chỉ đọc» của nó sai vì lệnh có ghi thử.
  - Ngoài-4: Phép kiểm khoá model không lọt nhật ký chỉ chạy trên các đường dừng sớm, chưa chạy trên đường thật có dùng khoá.
  - Ngoài-5: Một ảnh chứng trên kho công khai còn số điện thoại người bán đọc được rõ (tầng C, chưa che).
  - Ngoài-7: Lệnh kiểm lại thùng ảnh vẫn đòi đúng 0 tệp ở ca cuối, nên báo đỏ giả khi thùng đã có ảnh.
  - Ngoài-8: Phép thử khoá ghi ảnh không lọt nhật ký chỉ có chiều âm, có thể không bắt được khi khoá bị in ra.
