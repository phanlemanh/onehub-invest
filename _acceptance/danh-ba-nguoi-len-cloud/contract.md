---
schema_version: 1
feature: Danh bạ Người và bảng tổng hợp theo người có trên bản cloud, chỉ ở /ops, không ngày sinh, giới tính hay hồ sơ Zalo
slug: danh-ba-nguoi-len-cloud
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, db, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-19
design_doc: docs/superpowers/specs/2026-12-05-danh-ba-nguoi-len-cloud-design.md
---

# Acceptance Contract: danh-ba-nguoi-len-cloud

## Context

`/ops/people` và hồ sơ một người chỉ chạy ở máy thu; trên cloud trang trả «Chỉ ở máy thu» vì bốn bảng danh bạ Người không có trên
Supabase. Đội vận hành vào từ xa qua cloud, mốc MSB 15/12 (đã trễ) cần danh bạ trên cloud. Đếm lại máy thu 19/12 13:12Z sau NG0, NG1
(chỉ đọc): `parties` 68.533 (merged 18.059), bí danh Người 119.100 (1 giá trị `ten` chứa tên nguồn thật; `tai_khoan_nguon` S03 1.356),
`party_roles` 233.359, `party_contacts` 991 (toàn `sdt`), `party_activity_stats` 50.474, `party_activity_weeks` 89.415; ngày sinh, giới
tính, mã Zalo 0 cột. Hàng này đưa sáu bảng lên cloud qua `sync-cloud`, bí danh Người dưới tên riêng `party_aliases` để không nới leak
gate, siết bộ soát, và cho câu đọc của NG2, NG3 (đã vào main) chạy trên cloud: ở đó chúng còn đọc `sale_offer_records`, `offer_project`,
`registry_events` — ba thứ cloud không có (`offer_project` còn bị leak gate giữ 0 dòng), nên bản cloud đọc bảng thay thế đã có trên
cloud (Hỏi-7). DDL cloud và lượt ghi đầu chờ lời riêng của Mạnh.

## Criteria

- AC-1: Given DB máy thu sau migration mới, When đọc view `party_aliases`, Then số dòng bằng đếm thẳng `registry_aliases` với `object_key`
  dạng `pty_…` và `kind` thuộc `ten`, `tai_khoan_nguon`, `sdt` trên cùng snapshot (gồm cả `tai_khoan_nguon` của S03: theo Hỏi-8 lối c, dòng ấy bị giữ ở bước sync, không ở view); view không có
  dòng `sdt_bam` (theo Hỏi-1) và không có dòng của `bld_`, `stk_`, `unt_`, `prc_`; migration không ghi dòng nào vào bảng có sẵn; áp lại không lỗi; dòng đầu tệp ghi lệnh lùi.
- AC-2: Given `sync-cloud` với cloud giả có sáu bảng, When lượt chạy, Then `parties`, `party_aliases`, `party_roles`, `party_contacts`,
  `party_activity_stats`, `party_activity_weeks` nằm trong `FILL`; payload mỗi bảng chỉ gồm cột của `CLOUD_ALLOW` (không `run_id`); `party_contacts` chỉ gồm dòng `kind = 'sdt'`; `party_aliases` không có dòng `tai_khoan_nguon` của S03 (Hỏi-6, Hỏi-8 lối c); cột mới
  cấy vào bảng máy thu không lên; cloud chưa có bảng Người thì lượt bỏ qua đúng các bảng ấy với một dòng nêu tệp DDL và vẫn chép mọi
  bảng khác; máy thu chưa có view `party_aliases` thì lượt bỏ qua đúng bảng ấy với một dòng nêu migration và vẫn chép mọi bảng khác.
- AC-3: Given một tên nguồn thật cấy vào `value` của một bí danh `ten` (cả dạng tên miền đầy đủ và một biến thể viết khác) và vào
  `evidence` của một `party_roles` ở lược đồ cấy, When lượt sync đọc và che, Then `value` của bí danh ấy gửi đi là `NULL` (luật 6, lời
  02/11), ô json gửi đi mang mã `S0x`; tắt bước che ở lối thử thì lượt dừng ở pha soát, nêu bảng và cột, không dòng nào rời
  máy.
- AC-4: Given cloud giả, When `piiColumnLeaks` và `leakGate` chạy, Then mỗi ca sau ra đúng một vi phạm có tên: cột ngoài `CLOUD_ALLOW` ở
  một bảng Người; cột tên khớp mẫu cấm (ngày sinh, giới tính, mã tài khoản Zalo) ở bất kỳ bảng `public` nào; khoá json cùng mẫu trong
  `evidence` của một dòng `party_roles` hay `party_contacts`; dòng `party_contacts` có `kind <> 'sdt'`; dòng `party_aliases` có `kind = 'tai_khoan_nguon'` của S03; dòng ở `registry_aliases`; cột hồ
  sơ Zalo (`has_zalo`) và khoá `post_ids` không ra vi phạm; cloud sạch thì 0 vi phạm. Vi phạm ở pha gate thì lượt dừng trước khi gửi.
- AC-5: Given tệp DDL cloud của hàng, When soát, Then tệp chỉ tạo các bảng Người với cột đúng `CLOUD_ALLOW`, khoá chính như máy thu,
  không khoá ngoại, có chỉ mục cho câu đọc của `/ops/people`, có `REVOKE` cho `anon`, `authenticated`, nhãn `ref_lookup` mà trang đọc
  thêm bằng `ON CONFLICT DO NOTHING`, áp lại được; `ap.md` có đủ năm thứ (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau) cho cả DDL cloud và migration
  máy thu (áp ngay sau gộp, trước lượt sync kế), cộng cỡ bảng kể cả chỉ mục, chỗ trống gói Supabase và ngưỡng dừng.
- AC-6: Given DB dựng theo khuôn cloud (sáu bảng Người, `sale_offers` là bảng, `offer_registry_link`, KHÔNG có `sale_offer_records`,
  `offer_project`, `registry_events`) với dòng cấy và `VERCEL=1`, When mở `/ops/people` (cả bộ lọc dự án, khu, «Sẵn sàng gọi») và
  `/ops/people/<party_key>` (hàng số, tin, vùng hoạt động, dự án, bằng chứng, lịch sử), Then trang hiện danh sách và hồ sơ từ DB (không
  còn «Chỉ ở máy thu» ở cấp trang), không câu nào lỗi vì thiếu quan hệ; tin đọc từ `sale_offers`, dự án từ `offer_registry_link` theo
  Hỏi-7; vùng cần `registry_events` hiện «Chỉ ở máy thu» ở cấp vùng; vai `ops`, `admin`, `owner` thấy giá trị bí danh; vai Người xem theo
  Hỏi-2; DB không có bảng `parties` thì vẫn hiện «Chỉ ở máy thu»; trên máy thu (không `VERCEL`) mọi câu đọc giữ nguyên kết quả như
  trước (ca NG2, NG3 có sẵn xanh); `people.ts`, `people-ho-so.ts`, `people-loc.ts` dùng `party_aliases` ở mọi nơi.
- AC-7: Given bản chép trọn DB máy thu (sau NG0, NG1), When chạy `sync-cloud --kho` (không mạng cloud), Then số dòng mỗi bảng Người trong
  payload bằng đếm thẳng độc lập trên cùng snapshot, bộ soát tên nguồn 0 vi phạm, 0 cột cấm, pha đọc thêm của các bảng Người ≤ 60 giây;
  lượt tăng dần ngay sau không đổi gì gửi 0 dòng Người; sau khi đổi `status` một người sang `merged`, đặt `retracted_at` một liên hệ
  và xoá một vai, lượt tăng dần kế gửi đúng hai dòng đổi và một khoá xoá; in số theo nguồn cho `tai_khoan_nguon` và cỡ bảng kể cả
  chỉ mục.
- AC-8: Given lời riêng của Mạnh và DDL đã áp trên cloud, When lượt sync kế xong, Then lệnh đo hai phía cho số người theo nguồn và trạng
  thái, số bí danh theo loại, số vai, số liên hệ trên cloud bằng máy thu cùng giờ (lệch ≤ số dòng mới giữa hai lần đọc), `leakGate` 0 vi
  phạm; ô số người trên `/ops/people` của bản cloud đổi từ «Chỉ ở máy thu» lên N, N bằng đếm máy thu cùng giờ; một người thật của đội
  đăng nhập mở được hồ sơ một người (ghi tên người quan sát, không tạo tài khoản thử trên cloud).
- AC-9: Given người, bí danh, vai và liên hệ mà mọi nguồn trên máy thu đều là tin S03 đọc từ ảnh (ADR-0018 mục 6), hoặc không truy được nguồn
  nào, When lượt sync đọc, Then các dòng ấy ở lại máy thu, kèm dòng tổng hợp của người ấy; người chứng được nguồn ngoài tin ảnh (tính cả chuỗi
  gộp) thì lên cloud và chỉ mang bí danh, vai, liên hệ có nguồn ngoài tin ảnh, không ô nào mang mã tin hay mã bài ảnh; tin ảnh đã nghỉ tính
  như tin ảnh đang sống. Cấy một dòng như vậy, một mã tin ảnh vào bất kỳ cột nào, hoặc một cột chưa khai vào payload thì bộ soát trước khi gửi
  dừng lượt, nêu bảng và số dòng, không dòng nào rời máy. Máy thu chưa áp 119 thì lượt chạy như cũ.
- AC-10: Given công tắc nhóm bảng Người, When chưa ai bật (mặc định) hoặc đã tắt, Then lượt sync không gửi dòng nào của sáu bảng Người, không
  thêm lời gọi cloud nào so với lượt không có sáu bảng, không đỏ khi cloud chưa có bảng, in đúng một dòng nêu công tắc; các bảng khác chép
  như cũ; bộ soát cột cấm vẫn chạy. Bật thì chép như AC-2. Mỗi lần bật hay tắt ghi một dòng `ops_audit` có lý do; `ap.md` ghi bước bật là
  bước cần lời riêng của Mạnh.
- AC-11: Given bước soát rò rỉ sau tráo, When cloud có đủ sáu bảng Người, Then số lời gọi không tăng theo số bảng được soát (câu hỏi gộp),
  không vi phạm nào bị mất so với soát từng bảng, bảng nào câu gộp không trả lời thì hỏi riêng bảng ấy; trần `LEAK_GATE_TRAN_S` giữ 45 giây;
  đo trên cloud thật (chỉ đọc) in số lời gọi và số giây, hồ sơ ghi cạnh số trước đó.

## Coverage

Trục (vật «một dòng danh bạ Người × một đường lên cloud»):
- Bảng: `parties` · `party_aliases` · `party_roles` · `party_contacts` · `party_activity_stats` · `party_activity_weeks` → AC-2, AC-7, AC-8.
- Câu đọc NG2, NG3 chạm bảng chỉ ở máy thu: `sale_offer_records` (tin) · `offer_project` (dự án) · `registry_events` (lịch sử, bằng
  chứng) → AC-6 (Hỏi-7).
- Loại bí danh: `ten` · `tai_khoan_nguon` · `sdt` · `sdt_bam` · bí danh vật khác → AC-1, AC-2.
- Loại liên hệ: `sdt` · `chat_profile` → AC-2, AC-4.
- Nguồn của người: chỉ tin ảnh · tin ảnh và tin khác · chỉ tin khác · không truy được nguồn; tin sống · tin nghỉ · tin đổi số; đứng riêng ·
  trong chuỗi gộp · chung chủ thể với người khác → AC-9.
- Cột mang dấu tin: mọi cột của sáu bảng, mọi khoá JSON đã khai; cột và khoá chưa khai → AC-9.
- Công tắc: chưa có dòng · tắt · bật; cloud có bảng · chưa có bảng → AC-10.
- Trạng thái người: `active` · `merged` · `split` · `retired` → AC-7, AC-8 (đếm theo trạng thái).
- Lớp: view máy thu → payload → che → soát → cloud bảng → leak gate → trang → đo sau áp → AC-1 … AC-11.
- Tầng A: tên nguồn trong giá trị · ngày sinh, giới tính · Zalo · hồ sơ người dùng app → AC-3, AC-4.
- Vai trên cloud: owner · admin · ops · Người xem · chưa đăng nhập → AC-6.
- Đếm lại sau NG0 và NG1: đã đếm 19/12 (bảng phủ ca, mục «Đếm lại 19/12»); lượt khô in lại số trên bản chép cùng snapshot → AC-7.
- Catalog cloud (đọc ở S2, chỉ đọc): cột nào đã khớp mẫu cấm thì AC-4 đỏ ngay lượt đầu; đếm trước khi gộp, khớp thì dừng và hỏi GS.

## Đường đo

- Ngưỡng «Bản cloud mở được hồ sơ một người» (opportunity.md) → AC-8 (sau áp) và AC-6 (trước áp, trên DB thử với `VERCEL=1`).
- «không có ngày sinh, giới tính» → AC-4 vế cột cấm, chạy mỗi lượt.
- «bộ soát đường cloud xanh, cấy một trường cấm thì đỏ» → AC-4 (cấy) + AC-8 (`leakGate` thật sau áp).

## Out of scope

- Hồ sơ Zalo, ảnh đại diện (NG4); ngày sinh, giới tính.
- Bảng tiếp cận NG7; API (NG6, NG8).
- Danh bạ vật thể lên cloud; `registry_events`.
- Tự áp DDL hay tự ghi lên cloud: chỉ theo `ap.md` sau lời riêng của Mạnh.

## Notes

- Hỏi-4 (Mạnh, khó đảo): cho áp DDL các bảng Người lên Supabase và cho lượt sync ghi chúng lên cloud. Hợp đồng dừng ở `ap.md`; AC-8
  chạy sau lời. S1 không soạn lệnh áp cloud (GS 05/12); `ap.md` viết ở S3.
- Hỏi-5 (Mạnh, luật an toàn): bí danh Người lên dưới `party_aliases` và bộ soát siết thêm trong hàng này.
- Hỏi-6 (Mạnh, luật an toàn): mã tài khoản S03 (mã tài khoản Zalo, 1.119 dòng) có lên cloud không.
- Hỏi-7 (Mạnh, phạm vi): trên cloud, phần hồ sơ và bộ lọc cần dữ liệu chỉ ở máy thu đọc bảng thay thế đã lên cloud (`sale_offers`,
  `offer_registry_link`), vùng lịch sử gộp ghi «Chỉ ở máy thu»; không đưa `offer_project`, `registry_events`, `sale_offer_records` lên.
- Hỏi-8 (Mạnh chọn ở Cổng 1.5 ngày 19/12, nguyên văn «duyệt kế hoạch, Hỏi-8 lối c»): mã tài khoản S03 không lên cloud vẫn giữ (Hỏi-6), nhưng
  view `party_aliases` không lọc nó; bước sync giữ các dòng ấy ở máy thu và leak gate đỏ khi một dòng như vậy có trên cloud. Để máy thu
  đọc `party_aliases` mà kết quả giữ nguyên (AC-6). Chữ AC-1, AC-2, AC-4 sửa theo lời này.
- AC-9, AC-10, AC-11 thêm ngày 21/12 sau vòng 3, Mạnh chọn «Duyệt cả hai» (cho chấm vòng 4 và đưa ba chỗ này vào hợp đồng). AC-9: số đếm ở
  hai bảng tổng hợp của người còn tin khác vẫn tính cả tin ảnh, theo vế «vẫn tính vào số giá» của ADR-0018 mục 6; chỗ này nêu ở thẻ ký.
- Hỏi-1 … Hỏi-7: ở thiết kế, mục «Hỏi».
- 19/12: NG0, NG1, NG2 (#794), NG3 (#798), DN8 (#792) đã vào main — điều kiện lối a đủ; Mạnh mở lại NG5 để khép MSB.
- Thứ tự (GS phán 05/12, lối a): S3 đứng sau NG0, NG1, NG2, NG3 vào main (AC-6 sửa tệp NG2, NG3 viết lại; AC-7 đếm trên bản có NG0,
  NG1); đẩy cloud một lần, một lời DDL. Hết ngày 09/12 mà NG0–NG3 chưa đủ trong main thì báo GS để chuyển lối b (pipeline trước,
  trang sau, hai lời DDL). Cổng Phạm vi trình sau khi NG0 vào main, cùng lượt NG2, NG3, NG7.
- Vùng của hàng (GS phán 19/12): `pipeline/sync-cloud.mjs`, `db/migrations`, `docs/ops`, `app/src/lib/ops/people*.ts`, `pipeline/scripts`,
  `pipeline/tests`, `app/tests`. `app/src/components/ops/people` và `app/src/app/ops/people` là vùng NG7 (dãy P3): NG5 không sửa; cờ
  «Chỉ ở máy thu» theo vùng đi trong dữ liệu trả về của `people*.ts`. Nếu cần sửa tệp component nào để hiện nhãn ấy thì ghi đích
  danh từng tệp vào vùng và nhắn GS trước S3; GS chia theo tệp với kế hoạch NG7. Đã biết chắc hai tệp: vế `VERCEL === "1"` chặn cloud
  nằm ở `app/src/components/ops/people/people-content.tsx` và `person-content.tsx` — AC-6 buộc sửa đúng hai tệp ấy (đã báo GS 19/12).
- Số migration: hỏi LL ở S2, đúng lúc viết tệp; trước đó `NNN`.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-22:
  - Ngoài-1: Sửa vài tệp phụ trợ của danh bạ Người (luật AC-9, câu đọc /ops/people) không làm hồ sơ báo cũ, nên có thể không ai chấm lại; nhắc lại ở việc đẩy cloud lần đầu.
  - Ngoài-2: Lùi bước 4 rồi bật lại khi đồng bộ đang chạy kiểu tăng dần thì cloud có thể thiếu gần hết danh bạ mà vẫn báo đồng bộ xong, tới lượt đồng bộ trọn kế tiếp.
  - Ngoài-4: Nhánh quyết số liên hệ đọc từ chữ bài có lên cloud hay không chưa có bài thử tự động; nhánh hỏng thì số có thể lên hoặc ở lại sai mà không ai biết; nhắc lại ở việc đẩy cloud lần đầu.
  - Ngoài-7: Bài thử chặn dữ liệu cấm chưa so với danh sách luật của mã, nên thêm luật mà quên cấy ca thì bài thử vẫn xanh.
  - Ngoài-8: Lệnh bật, tắt chia sẻ danh bạ Người lên cloud chưa được chạy thật trong bài thử; nếu bị đảo nghĩa thì người áp có thể bật khi định tắt.
  - Ngoài-14: Lệnh so số người hai phía có thể in khớp dù cloud thiếu một lô người cuối.
  - Ngoài-15: Người hiếm có tên mới nhất bị che hiện như không tên trên cloud dù còn tên cũ hợp lệ.
  - Ngoài-16: Tìm người theo tên trên cloud có thể chậm khi bảng lớn mà bài thử không thấy, vì bài thử không chạy đúng câu của trang.
  - Ngoài-17: Lọc theo dự án trên cloud được thử trên dữ liệu đơn giản hơn dữ liệu thật, có thể sót ca lạ.
  - Ngoài-18: Dòng chọn lược đồ tạm của lệnh đo bị sửa sai thì lệnh có thể tạo bảng vào lược đồ thật mà bài thử vẫn xanh.
  - Ngoài-19: Một số kiểu tên cột cấm chưa có bài thử riêng; mẫu bị sửa hỏng thì có thể không ai biết ngay.
  - Ngoài-20: Bài thử migration chỉ băm bốn bảng, không thấy nếu migration lỡ sửa dữ liệu ở bảng danh bạ ít dùng.
  - Ngoài-21: Thêm bảng Người vào đồng bộ sau này thì lệnh đo có thể bỏ sót bảng mới mà vẫn báo xanh.
  - Ngoài-22: Trang Người trên cloud có thể lỗi thiếu bảng mà bài thử vẫn báo không lỗi, vì bộ đếm lỗi trên đường pool chưa được chứng minh.
  - Ngoài-23: Bài thử trang hồ sơ có thể xanh dù trang vẫn truy vấn khi thiếu bảng, nên trang có thể chậm hoặc lỗi trong ca hiếm.
