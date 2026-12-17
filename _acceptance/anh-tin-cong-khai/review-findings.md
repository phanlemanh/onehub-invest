# Review findings — anh-tin-cong-khai (AC1, T3) — vòng 3 · sha aee5d1b484f44c7d5e177141765610fb24126c95 · mốc vòng 2 9fb54a4969151667f6d8570ffbb04432646dbc23

Phạm vi soát: 13 tệp của tính năng đổi giữa hai mốc (bỏ phần gộp main HT10 trong `sync-cloud.mjs`, chỉ soát chỗ chạm `media_public`).
Chỉ đọc mã; không chạy test chạm DB, không gọi model. Một phép thử thuần (không DB) chạy lại logic `soatKhoaCongKhai` ở thư mục tạm.

## Trạng thái mục vòng 2

- P1 «đẩy lỗi chuyển sang ảnh kế» — ĐÃ ĐÓNG. `pipeline/anh-cong-khai.mjs:117` `break` khi đẩy lỗi, `loi_model` cũng dừng tin (dòng 110); ca `anh-cong-khai.itest.mjs:334` và `:357`.
- P1 «ma trận khoá công khai không phân biệt được ca sai» — ĐÓNG PHẦN LỚN. `soatKhoaCongKhai` so ba cách viết, cả đoạn con; chiều đỏ gán `media.media_key` ở `:515` nêu tên cột. Còn một lỗ: khoá cắt theo byte (mục P2 dưới).
- P2 «thân gửi model không soát với dữ liệu cấy» — ĐÃ ĐÓNG (`lotVaoThan` trong lượt dựng thật; `agent/tests/cong-anh.test.ts`).
- P2 «đếm tin không tệp theo ảnh, không đếm tin nghỉ» — ĐÃ ĐÓNG (`khong_tep` theo tin, `anh_khong_tep`, `tin_nghi`; ô `act-g`).
- P2 «lệnh đo chia toàn bộ tin; ai_calls vào DB chung» — ĐÃ ĐÓNG (`mau-ids.json`, `urlMau()` cho tiến trình agent, băm thêm `ai_calls`).
- P2 «bộ quét host luôn 0; đối chiếu chỉ 3 số» — ĐÃ ĐÓNG (quét nhãn host ≥ 5 ký tự, thêm `resource_record_key`, đối chiếu đủ số theo ô). Giới hạn nhãn 4 ký tự: mục P3 dưới.
- P2 «lượt sau đẩy tệp thứ hai cho cùng nội dung» — ĐÃ ĐÓNG (`ORDER BY (p.object_key IS NOT NULL)`, ca `:491`).
- P2 «CLI supabase thiếu biến chưa đo mã thoát» — ĐÃ ĐÓNG (`spawnSync`, ca `:542`).
- Ngoài-1 (khoá ngoại sổ kiểm → media), Ngoài-2 (REVOKE + quyền `sync_swap`), Ngoài-3 (`CHILD_OF_LIVE`) — ĐÃ ĐÓNG theo phần nâng phạm vi của AC-1, AC-6.
- Ngoài-4 (cả lượt một giao dịch, tệp mồ côi) — MỚI ĐÓNG MỘT PHẦN (lỗi đọc tệp thành `loi_doc`); vẫn một giao dịch — mang sang, mục (r2) dưới.

## Trong hợp đồng

- **Bộ soát khoá công khai bỏ lọt khoá suy theo byte: base64url của 16 byte đầu một băm**
  file: `pipeline/lib/anh-cong-khai.mjs:46`
  severity: P2
  AC: AC-5
  source: measurement
  detail: `suy` chỉ bắt khi khoá trùng, là đoạn con, hay chứa trọn một chuỗi nguồn đã MÃ HOÁ ĐỦ (hex/base64/base64url của cả băm). Cách suy tự nhiên nhất cho «16 byte → 22 ký tự» — đúng khuôn của chính `khoaCongKhai` — là `createHash("sha256").update(media_url).digest().subarray(0, 16).toString("base64url")`. Chuỗi này chung 21 ký tự đầu với base64url của cả băm, nhưng ký tự thứ 22 khác (bit đệm của byte 16) với xác suất 15/16, nên không là đoạn con. Phép thử thuần lặp lại logic `suy` trên 1.000 URL: lọt 945/1.000. Cùng lỗ với sha1 và với `noi_dung_sha256` (`Buffer.from(sha,"hex").subarray(0,16)`). Ma trận lib (`anh-cong-khai.test.mjs`, mảng `CA`) và chiều đỏ itest (`:520-526`) chỉ cắt CHUỖI đã mã hoá (`.slice(0,22)`), không cắt byte, nên xanh. Bản chạy hiện dùng khoá ngẫu nhiên nên không lộ gì hôm nay; lỗ nằm ở bộ canh và lời khai AC-5 «khác sha256/md5 của media_url, khác noi_dung_sha256». Hướng sửa: so theo chuỗi con chung dài (ví dụ ≥ 12 ký tự) giữa khoá và mọi cách viết, hoặc giải khoá về 16 byte rồi so với mọi cửa sổ byte của băm; thêm ô `subarray(0,16)` cho sha256, sha1, `noi_dung_sha256`.

- **Ca AC-1 «xoá dòng media đã có dòng kiểm» không assert dòng kiểm có trước khi xoá và còn nguyên sau khi xoá**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:153-168`
  severity: P3
  AC: AC-1
  source: measurement
  detail: AC-1 (nâng phạm vi Ngoài-1) đòi «xoá … thành công và dòng kiểm còn nguyên». Ca chỉ assert câu DELETE không lỗi rồi lùi savepoint. Không đếm dòng kiểm của `k` trước xoá (nếu lượt dựng không ghi sổ, ca vẫn xanh vì không còn gì để chặn) và không đếm sau xoá (một bản 163 đổi khoá ngoại sang `ON DELETE CASCADE` xoá được mà mất sổ). Ca `:171` bắt riêng biến thể CASCADE qua danh sách khoá ngoại, nên rủi ro thật thấp. Hướng sửa: assert `count(*) = 1` trên `media_anh_kiem WHERE media_key = k` trước và sau câu DELETE (trước khi lùi savepoint).

- **Bộ quét host bỏ mọi nhãn host ≤ 4 ký tự**
  file: `pipeline/scripts/do-anh-cong-khai.mjs:25`
  severity: P3
  AC: AC-7
  source: measurement
  detail: `NHAN_MIN = 5` có lý do ghi rõ (báo nhầm trên chuỗi ngẫu nhiên). Hệ quả: host nguồn có nhãn chính dài 4 ký tự cấy vào `object_key` dạng `<nhãn>_abc12345.webp` qua CHECK và bộ quét đếm 0. Dòng in «chuỗi mang host nguồn 0» vì thế không phủ lớp nhãn này, trong khi AC-7 nói «số chuỗi mang host nguồn = 0». Hướng xử: ghi giới hạn này cạnh dòng in, hoặc quét nhãn 4 ký tự có ranh `-`/`_`/đầu/cuối chuỗi.

- **Dấu «DB chung không đổi» băm trọn bảng `media` của DB chung qua một lượt mẫu dài — dễ đỏ oan**
  file: `pipeline/lib/anh-cong-khai-mau.mjs:56`
  severity: P3
  AC: AC-8
  source: measurement
  detail: Giả thuyết. Lượt mẫu gọi model qua một tiến trình `npx tsx` cho mỗi ảnh (`goiModelQuaAgent`, `execFileSync`), 200 tin cỡ vài chục phút. Nếu lượt nạp S03 của máy thu (transform-media) chạy trong khung ấy, băm `media` đổi và dòng cuối in «DB chung ĐỔI», thoát 1, dù lượt mẫu không ghi gì vào DB chung. Đây là đỏ oan, không phải xanh oan. Hướng xử: băm phần `media` của tập tin mẫu (hay chỉ `media_anh_kiem` + `ai_calls` của việc cổng ảnh), hoặc ghi rõ trong hồ sơ áp rằng lượt chạy khi bộ nạp đứng.

## Ngoài hợp đồng — người quyết ở Gate 2

- **Bước che tên nguồn của sync-cloud sửa khoá và tên tệp ngẫu nhiên của `media_public` khi chúng tình cờ chứa biến thể tên nguồn**
  file: `pipeline/lib/anh-cong-khai.mjs:26-28`
  severity: P1
  source: bugs
  detail: `media_key` và `object_key` là 22 ký tự base64url ngẫu nhiên, có cả chữ thường và hoa. HT26 che MỌI ô giá trị của MỌI bảng FILL (`cheDuLieu`, `pipeline/sync-cloud.mjs:1227`). Lõi khớp `findSourceNames` gập về chữ thường và khớp biến thể ≥ 4 ký tự ở mọi chỗ; biến thể 3 ký tự khớp khi đứng giữa `-`/`_` (không phải ký tự chữ). Ca sai: `media_key` chứa một biến thể 4 chữ của tên nguồn. Ô bị thay bằng mã `S0x`, còn 21 ký tự, nên CHECK `media_public_key_mo` (`{22}`) trên cloud đỏ. Lượt tráo là một giao dịch, nên mọi bảng cùng lùi, và lượt sau lặp lại y hệt vì khoá ở máy thu không đổi. Nếu trúng ở `object_key`, CHECK `{8,128}\.webp` vẫn qua, dòng cloud trỏ một tệp không có trong thùng (ảnh hỏng, im lặng). Ước lượng với MỘT biến thể 4 chữ: mỗi chuỗi ≈ 19 × (1/32)^4 ≈ 1,8·10⁻⁵, hai chuỗi mỗi dòng. Với S03 cỡ 6 nghìn dòng, xác suất có ít nhất một ca khoảng 20%; với S06 sau Hỏi-2 (cỡ 100 nghìn tin) gần chắc chắn. Mỗi biến thể 4–5 chữ của từ điển cộng thêm vào. Số biến thể thật là tầng A, không đọc ở đây. Không test nào cho `media_public` đi qua `cheDuLieu`. Hướng sửa: lệnh dựng sinh lại khoá hay tên tệp đến khi `findSourceNames(…, entries)` rỗng (từ điển đã có ở máy thu); thêm ca sync cấy một khoá chứa biến thể và assert giá trị gửi đi không đổi.
  Đề xuất: new-contract — sửa và có ca sync trước lượt sync đầu có bảng `media_public` trên cloud (Hỏi-1)
  Căn cứ: Cơ chế chắc chắn (che chạm mọi ô giá trị, khoá ngẫu nhiên có chữ), hậu quả là cả lượt sync đứng hay ảnh hỏng trên cloud; hôm nay chưa xảy ra vì cloud chưa có bảng (BANG_TUY_CHON bỏ qua).
  Người dùng thấy gì: Hôm nay chưa ai thấy gì; khi bảng ảnh lên cloud, có lúc cả lượt đồng bộ đứng, hoặc một tin hiện ảnh hỏng.

- **Ảnh đã công khai không bao giờ được xét lại khi ảnh rời tin: tin giữ ảnh của bài đã gom sang tin khác hay ảnh đã gỡ**
  file: `pipeline/anh-cong-khai.mjs:65`
  severity: P1
  source: bugs
  detail: Câu chọn loại mọi tin đã có dòng `media_public` (`NOT EXISTS … media_public`). `media_public` không có khoá ngoại tới `media`, và 163 bỏ cả khoá sổ kiểm → `media`. Chính đầu tệp 163 ghi rằng `transform-media` xoá dòng ảnh của «ảnh bị gỡ, bài gom sang tin khác». Ca sai: tin X (đang chào) gồm bài p1, p2; ảnh đầu công khai của X là ảnh của p2. Lượt gom sau chuyển p2 sang tin Y. Dòng `media` của ảnh ấy dưới X bị xoá, nhưng dòng `media_public` của X còn nguyên và lên cloud (X vẫn sống nên `CHILD_OF_LIVE` cho qua). Kết quả: X hiện ảnh của tin Y, hay ảnh người bán đã gỡ. Lệnh dựng không bao giờ sửa vì X bị loại khỏi câu chọn. Tần suất chưa đo (phụ thuộc số lần gom, tách trên S03). Hướng sửa: thêm vào câu chọn và câu sync điều kiện dòng `media_public` còn ứng với một dòng `media` sống của đúng tin (qua sổ kiểm `public_media_key` → `media_key` → `media.resource_record_key`), dòng mồ côi thì gỡ và xét lại tin.
  Đề xuất: new-contract — cần luật làm mới ảnh công khai khi tập ảnh của tin đổi, trước vòng 2 hiện ảnh
  Căn cứ: Dữ liệu `media_public` sai so với tin là chắc chắn theo cơ chế xoá của transform-media; chưa hại người dùng vì vòng 1 chưa hiện ảnh, nhưng dòng đã lên cloud ngay khi áp Hỏi-1.
  Người dùng thấy gì: Khi ảnh hiện trên Invest, một tin có thể mang ảnh của tin khác, hoặc ảnh người bán đã gỡ.

- **Cổng ảnh gửi ảnh qua Gateway không kèm cờ không giữ dữ liệu, không huấn luyện; DeepSeek không bị giới hạn Baseten**
  file: `agent/src/agents/cong-anh.ts:41-48`
  severity: P2
  source: security
  detail: Hai đường gửi ảnh tin rao khác trong kho đều kèm `providerOptions.gateway = { zeroDataRetention: true, disallowPromptTraining: true }`, thêm `only: ["baseten"]` cho DeepSeek. Đó là `vlm-anh-s03.ts:41-44` («Hỏi-3 đã chốt») và `enrich/doc-gop-s03/cau-hinh.ts:137-139` («bảng chọn không tắt được»). `hoiCong` không có cờ nào và không đặt `reasoning: "none"` cho DeepSeek. Ảnh gửi qua cổng này chính là lớp ảnh dễ là giấy tờ tuỳ thân, sổ, hợp đồng, vì cổng có mặt để lọc chúng. Ca sai: `--model deepseek` thì Gateway được tự chọn nhà cung cấp, kể cả nhà cung cấp mà Hỏi-3 đã loại; với Haiku mặc định thì lời gọi không mang cờ không-giữ-dữ-liệu. Luật 6 cho gửi tới ba model này, nên đây không vi phạm AGENTS.md. Nó lệch với điều kiện gửi đã chốt của hai đường anh em. Hướng sửa: dùng lại `tuyChonGateway`/`tuyChonGui` theo mã model, thêm assert `providerOptions` vào `agent/tests/cong-anh.test.ts`.
  Đề xuất: new-contract — hai dòng mã và một assert, nhưng là điều kiện gửi dữ liệu nên cần ghi vào hợp đồng (AC-4) trước lượt chạy thật
  Căn cứ: Lệch quy ước đã chốt cho việc gửi ảnh tin rao; rủi ro cao nhất ở đường DeepSeek, không phải đường Haiku mặc định.
  Người dùng thấy gì: Không thấy gì trên màn; ảnh gửi đi lọc không kèm điều kiện «không giữ, không huấn luyện» như hai đường gửi ảnh khác.

- **Câu hỏi và bộ đọc khuôn của cổng lệch nhau: ảnh sạch dễ ra quote rỗng, bị tính «sai khuôn» → `loi_model` (giải thích 158/200 của lượt E8)**
  file: `pipeline/lib/anh-cong-khai.mjs:93-97`
  severity: P2
  source: bugs
  detail: Giả thuyết có căn cứ trong mã, xem mục cuối. Từ commit 362103841 (vòng 3), `dungKhuon` đòi `quote` là chuỗi KHÁC RỖNG; vòng 2 nhận `quote` vắng hay rỗng. Câu hỏi (`CAU_HOI_CONG`, dòng 20-23) định nghĩa quote là «chữ hay vật nhìn thấy làm căn cứ» cho hai cờ, nhưng không nói phải ghi gì khi cả hai cờ đều false. Câu hỏi anh em `vlm-anh-s03.ts:38` lại dạy model rõ «ảnh không có chữ thì ""». Ca sai: ảnh phòng khách, model trả `{"giay_to":false,"lo_nguon":false,"quote":""}` (hay `null`). Lời này đúng ý nhưng bị tính sai khuôn, ra `loi_model`, và tin dừng ở lượt này (dòng 110). Kết quả theo hợp đồng vẫn đúng (AC-4 đóng khi lỗi, không ảnh sai lên công khai), nhưng tỉ lệ công khai của mẫu bị ép xuống ≤ 21% và mỗi lượt sau gọi lại model cho cùng các ảnh ấy. Test không bắt vì mọi model giả (lib, itest, agent) đều trả quote không rỗng («phòng», «ok»); không có mẫu lời trả thật nào. Hợp đồng không có ngưỡng tỉ lệ chấm được. Hướng sửa: nhận quote rỗng khi hai cờ false và ghi căn cứ cố định (ví dụ «không thấy giấy tờ, dấu nguồn»), chỉ đòi quote khác rỗng khi có cờ true; thêm «không giải thích» và luật quote cho ca sạch vào câu hỏi; thêm bộ mẫu lời trả thật (rào, đuôi chữ, quote rỗng) vào ma trận AC-4.
  Đề xuất: new-contract — thêm ngưỡng `loi_model` trên mẫu E8 (ví dụ ≤ 5%) và bộ mẫu lời trả thật vào AC-4/AC-8
  Căn cứ: Không sai dữ liệu, không lộ gì (đóng khi lỗi đúng hợp đồng), nhưng chặn đích «≥ 80% tin có ảnh đầu» và hợp đồng hiện không có thước nào bắt được.
  Người dùng thấy gì: Ít tin có ảnh hơn: mẫu 200 tin chỉ 42 tin có ảnh công khai, phần lớn ảnh tốt bị loại vì model trả lời sai khuôn.

- **Cả lượt dựng chạy trong một giao dịch: tệp mồ côi khi lỗi giữa chừng, và giữ khoá dòng `sale_offer_records` hàng giờ** (r2)
  file: `pipeline/anh-cong-khai.mjs:173`
  severity: P2
  source: bugs
  detail: Mang sang từ vòng 2. Đã sửa: lỗi đọc tệp thành `loi_doc`. Còn lại: `main()` vẫn `BEGIN` một lần cho cả lượt. (1) Tệp đã đẩy lên đích `supabase` trước `COMMIT` mồ côi khi lượt lùi (ném ở `soatKhoaCongKhai`, lỗi chèn, tiến trình bị giết), và `157-lui.sql` không lần ra chúng. (2) Mới thấy ở vòng này: mỗi `INSERT media_public` lấy khoá `FOR KEY SHARE` trên dòng `sale_offer_records` của tin (khoá ngoại `media_public_offer_fk`) và giữ tới `COMMIT`. Lượt dài vì mỗi ảnh là một tiến trình `npx tsx` cộng độ trễ model, cỡ giờ trên toàn S03. Ca sai, giả thuyết về tần suất: trong khung đó một tin vừa có dòng công khai trở thành tin cũ; `reconcile_stale_offers` (migration 101) chạy `SELECT … FOR UPDATE` trên dòng ấy, mà `FOR UPDATE` xung đột với `FOR KEY SHARE`. Lượt nạp S03 vì thế đứng chờ tới khi lượt dựng xong (hay hết `lock_timeout`, rồi lượt nạp đổ).
  Đề xuất: known-limits — trước lượt thật trên DB máy thu thì đổi sang giao dịch theo tin, hoặc ghi vào hồ sơ áp là chạy khi bộ nạp S03 đứng
  Căn cứ: Không sai dữ liệu hay lộ ảnh; lượt thật đầu chỉ S03 và chạy dưới s4; sửa triệt để (giao dịch theo tin) hợp với lượt S06.
  Người dùng thấy gì: Không thấy gì trên màn; lượt dựng dài có thể làm lượt nạp tin S03 chờ, và lỗi giữa chừng để lại tệp thừa trong thùng.

- **Kết quả cổng và `object_key` không gắn với đích: chạy mặc định trên DB chung với đích `thu-muc` để lại dòng `media_public` trỏ tệp chỉ có ở máy**
  file: `pipeline/anh-cong-khai.mjs:168-170`
  severity: P2
  source: bugs
  detail: `main()` mặc định là `--dich thu-muc` (`~/onehub-anh-cong-khai`) và `DATABASE_URL` mặc định là DB chung. Bảng `media_public` không ghi đích, và `theoSha` (dòng 71-75) dùng lại `object_key` của mọi lượt trước, bất kể đích. Ca sai: trước Hỏi-1 có người chạy lệnh mặc định trên Mac mini. Các tin S03 nhận dòng `media_public` trỏ tệp ở thư mục máy. Sau khi áp DDL cloud, sync chép các dòng ấy lên. Lượt `--dich supabase` sau đó bỏ qua các tin này (`NOT EXISTS`) và dùng lại `object_key` cũ cho ảnh trùng nội dung, nên thùng thiếu tệp mà cloud vẫn trỏ tới. Hướng sửa: lệnh không mặc định DB chung khi đích là `thu-muc` (đòi `--ban-chep` hoặc DB lượt); hoặc ghi đích vào sổ kiểm và chỉ dùng lại `object_key` cùng đích.
  Đề xuất: known-limits — ghi vào hồ sơ áp rằng đích `thu-muc` chỉ chạy trên DB lượt, tới khi có cột đích
  Căn cứ: Chỉ xảy ra khi chạy sai lệnh ngoài quy trình AC-8; hậu quả là ảnh hỏng trên cloud, không lộ ảnh giấy tờ.
  Người dùng thấy gì: Chỉ khi có người chạy sai lệnh: tin trỏ tới ảnh không có trên cloud, hiện ảnh hỏng.

- **`loi_model` được xét lại mọi lượt không trần, và không giữ dấu vết lời trả sai khuôn**
  file: `pipeline/lib/anh-cong-khai.mjs:110`
  severity: P3
  source: bugs
  detail: Dòng `loi_model` mang căn cứ cố định («model trả sai khuôn»). Văn bản model trả về không được ghi ở đâu: không ở sổ kiểm, không ở `ai_calls`, và `cong-anh-run.ts` chỉ in `{id, tra}` đã giải. Vì vậy lượt E8 không chẩn được nguyên nhân từ dữ liệu. `loi_model` không phải kết luận (dòng 18) nên mỗi lượt sau gọi lại model cho cùng ảnh, không đếm số lần, không trần. Nếu lỗi là tất định (mục quote rỗng ở trên), chi phí lặp theo số lượt và tin không bao giờ có ảnh. Hướng sửa: ghi loại sai khuôn (`json_hong`, `khoa_la`, `co_khong_bool`, `quote_rong`) vào `quote` thay cho câu chung, kèm một trần số lần xét lại theo nội dung.
  Đề xuất: known-limits — làm cùng mục sửa khuôn ở trên
  Căn cứ: Không sai dữ liệu; chi phí nhỏ ở cỡ S03 (vài nghìn ảnh mỗi lượt), đáng sửa trước lượt S06.
  Người dùng thấy gì: Không thấy gì trên màn; ảnh bị loại vì sai khuôn bị hỏi lại model mỗi lượt, tốn tiền gọi model.

## Ghi chú: vì sao khuôn hay lệch ở lượt E8 (158/200 «model trả sai khuôn», 0 «lỗi gọi model»)

Đường đi: `hoiCong` → `docJson(r.text)` (`cong-anh.ts:26-30`: regex THAM `\{[\s\S]*\}`, từ `{` đầu tới `}` CUỐI, `JSON.parse`, hỏng thì `null`) → runner in `{id, tra}` → `kiemCong` → `dungKhuon` (`lib/anh-cong-khai.mjs:93-97`: chỉ ba khoá, hai cờ `boolean`, `quote` chuỗi khác rỗng sau `trim`). «0 lỗi gọi model» nghĩa là mọi lời gọi về có văn bản, nên lỗi nằm ở bước giải hoặc bước kiểm khuôn. Xếp theo khả năng:

1. **Quote rỗng hay `null` ở ảnh sạch (khả năng cao nhất).** Bộ kiểm đòi quote khác rỗng từ commit 362103841, nhưng câu hỏi chỉ định nghĩa quote là căn cứ cho cờ. Ảnh không có gì đáng cờ thì «không có căn cứ» là trả lời tự nhiên. Câu hỏi anh em của cùng kho (`vlm-anh-s03.ts:38`) còn dạy đúng thói ấy («ảnh không có chữ thì ""»). Dấu hiệu kiểm được mà không gọi model: trong 42 ảnh không lỗi của E8, tỉ lệ `giay_to` + `lo_nguon` sẽ cao bất thường so với `cong_khai`, vì ảnh có cờ luôn có căn cứ để ghi.
2. **Chữ thêm quanh JSON làm regex tham hỏng.** Câu hỏi không có «không giải thích» (câu anh em có). `temperature: 0` bị AI SDK bỏ với Haiku 5.5 (200 cảnh báo), nên lấy mẫu ở nhiệt mặc định và đầu ra dao động hơn. Lời mở rào ```json vẫn qua được. Hai object (ví dụ model chép lại mẫu khuôn rồi mới trả lời), hay đoạn giải thích sau JSON có dấu `}`, làm regex ôm từ `{` đầu tới `}` cuối và `JSON.parse` hỏng. Chú thích «Object JSON đầu tiên» ở `cong-anh.ts:25` không đúng với regex tham. Có thể là một phần nhỏ.
3. **Khoá lạ hay cờ dạng chuỗi.** Ví dụ model thêm `"ly_do"` hay trả `"false"`; `dungKhuon` loại mọi khoá ngoài ba khoá. Ít gặp ở Claude khi khuôn cho sẵn, nhưng nhiệt cao làm tăng.
4. **Cắt ở `maxOutputTokens: 200`.** Chỉ đáng kể nếu Haiku 5.5 qua Gateway có suy luận mặc định, hoặc có câu mở dài: JSON bị cắt thì regex trượt. Kiểm được không cần gọi model: `ai_calls.output_tokens` của việc `cong-anh-cong-khai` trong DB lượt mẫu `oneinvest_suite_act_mau`, nếu còn; nhiều dòng bằng 200 là cắt. Ở đường DeepSeek, thiếu `reasoning: "none"` (khác `vlm-anh-s03.ts:139`) làm giả thuyết này mạnh hơn.

Mức độ: P2, ngoài hợp đồng. AC-4 chỉ đòi «sai khuôn → `loi_model`, không công khai», và mã làm đúng. Hợp đồng không có ngưỡng tỉ lệ chấm được, nên không AC nào đỏ. Hệ quả thật là tỉ lệ công khai của mẫu ≤ 21% và chi phí gọi lại mỗi lượt. Không có ảnh sai lên công khai, không lộ gì. Muốn phân định giữa các giả thuyết thì cần ghi loại sai khuôn (mục P3 ở trên) hoặc chạy lại vài ảnh có lưu văn bản thô; vòng soát này không gọi model.
