# Review findings — anh-tin-cong-khai (AC1, T3) — vòng 2 · sha 9fb54a4969151667f6d8570ffbb04432646dbc23

## Trong hợp đồng

- **Đẩy lỗi thì lệnh dựng chuyển sang ảnh kế của cùng tin, nên ảnh đẩy lỗi không bao giờ được đẩy lại**
  file: `pipeline/anh-cong-khai.mjs:95`
  severity: P1
  AC: AC-5 (kéo theo AC-2)
  source: bugs
  detail: Ca sai: tin X có ảnh 0 và ảnh 1 đều có tệp, đều qua cổng. Đích lỗi khi đẩy ảnh 0. Lỗi bị bắt rồi `continue` vòng ảnh (dòng 95, `catch { dem.day_loi++; continue; }`), nên lệnh gọi model cho ảnh 1, đẩy ảnh 1 và ghi `media_public` với `media_order = 1`. Kết quả sai ba chỗ. (1) Tin lấy ảnh 1, trong khi AC-2 đòi ảnh `media_order` nhỏ nhất qua cổng. (2) Từ lượt hai, `NOT EXISTS (… media_public …)` ở dòng 52 loại tin X, nên ảnh 0 không bao giờ được đẩy lại. AC-5 đòi «ảnh đẩy lỗi ở lượt một được đẩy ở lượt hai». (3) Khi thùng sập cả lượt, mỗi tin tiêu đủ ba lần gọi model, rồi bị đếm `het_ba_luot` (dòng 114) thay vì đếm đẩy lỗi. Test AC-5 (`anh-cong-khai.itest.mjs:168-175`) cho mỗi tin đúng một ảnh, nên không chạm ca này. Hướng sửa: đẩy lỗi thì `break` khỏi vòng ảnh của tin (không xét ảnh kế, không tính lượt). Thêm vào ma trận AC-5 một ô «tin hai ảnh, ảnh đầu đẩy lỗi».

- **Ma trận «khoá công khai không suy được» không phân biệt được ca sai, và thiếu chiều đỏ mà E5 đòi**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:193-201`
  severity: P1
  AC: AC-5
  source: measurement
  detail: Phép so `!bam(r.media_url,"sha256").includes(r.k)` và `!String(r.sha).includes(r.k)` lấy khoá base64url 22 ký tự đi tìm trong chuỗi hex. Hai chuỗi khác bảng chữ nên phép so gần như luôn đúng. Ca sai: đặt `khoa = createHash("sha256").update(media_url).digest("base64url").slice(0,22)`. Khoá này suy thẳng từ URL nguồn, mà ô vẫn xanh. Ngoài ra không có ca chiều đỏ nào «gán bằng `media.media_key` thì nêu tên cột». Grep «chiều đỏ / đối chứng» trong tệp chỉ ra ca đối chứng host của AC-7. Vì thế E5 thiếu một mục `expected`. Hướng sửa: so khoá với băm URL và sha nội dung ở cả hai dạng mã hoá (hex và base64url, kể cả bản cắt đầu). Thêm ca đỏ: tiêm hàm khoá trả `media.media_key` và assert thông điệp nêu `media.media_key`.

- **Thân gửi model không được soát với dữ liệu cấy thật; đường agent không có test**
  file: `pipeline/lib/anh-cong-khai.test.mjs:112-121`
  severity: P2
  AC: AC-4
  source: measurement
  detail: Ca này gọi thẳng `kiemCong(webp, …)`, mà hàm này không nhận chữ bài, khoá tin hay URL. Như vậy không có gì «cấy sẵn» để lọt. Các chuỗi soát `offer_`, `http`, `S03:` là chuỗi chung, không phải giá trị đã cấy, nên ca luôn xanh dù lệnh dựng có ghép thêm ngữ cảnh. `agent/src/agents/cong-anh.ts` (`hoiCong`, phần dựng `messages` ở dòng 41-48) không có test nào: grep `cong-anh|hoiCong` trong `agent/` chỉ ra hai tệp nguồn. Hướng sửa: bắt thân ở `goiModel` trong một lượt `dungAnhCongKhai` có tin mang `offer_id`, `media_url`, chữ bài đã biết, rồi assert không chứa các giá trị đó. Thêm một test `hoiCong` với `languageModel` giả, assert `messages` chỉ gồm câu cố định và ảnh.

- **Đếm «tin không tệp» theo ảnh, không theo tin; tin nghỉ không được đếm; ma trận thiếu ô tin không tệp thật**
  file: `pipeline/anh-cong-khai.mjs:75`
  severity: P2
  AC: AC-2
  source: measurement
  detail: `dem.khong_tep++` tăng theo mỗi ảnh không tệp, và vòng không dừng ở các ảnh này. Ca sai: một tin S06 có 6 dòng `media` không tệp làm `khong_tep` tăng 6. Trên dữ liệu thật (980 nghìn dòng S06, 0 tệp) con số sẽ ở cỡ dòng ảnh, không phải số tin. Tin nghỉ bị lọc ngay ở câu chọn (dòng 46-53) nên không có ô đếm, trong khi AC-2 ghi «bỏ tin nghỉ, tin không tệp (đếm theo lý do)». Ô `khong_tep === 1` của test (`anh-cong-khai.itest.mjs:152`) đang đếm ảnh 0 thiếu tệp của `act-b`, là tin vẫn có ảnh công khai. Ma trận không có tin nào thật sự không có tệp. Hướng sửa: đếm theo tin (tin không còn ảnh có tệp nào), thêm bộ đếm tin nghỉ, thêm ô «tin chỉ có ảnh không tệp».

- **Lệnh đo ở lượt mẫu chia cho toàn bộ tin S03, không chia cho 200 tin mẫu; «DB chung không đổi» không thấy agent ghi `ai_calls` vào DB chung**
  file: `pipeline/scripts/do-anh-cong-khai.mjs:33-37`
  severity: P2
  AC: AC-8
  source: measurement
  detail: Thứ nhất, với `--ban-chep`, `doAnh` đếm mọi `sale_offers` S03 của bản chép (vài nghìn tin), không riêng 200 tin mẫu. Tỉ lệ in ra vì thế chỉ vài phần trăm, lệch với dòng tỉ lệ của `chayMau` (`anh-cong-khai-mau.mjs:79`). AC-8 lại nói «lệnh đo in tỉ lệ công khai». Thứ hai, `goiModelQuaAgent` chạy `agent/scripts/cong-anh-run.ts` mà không đặt `DATABASE_URL`. `recordCallDb` khi đó rơi về `postgres://…:5433/oneinvest` (`agent/src/runtime/ai-call-log.ts:44`), nên lượt mẫu ghi `ai_calls` vào DB chung. Băm trước và sau (`anh-cong-khai-mau.mjs:24-27`) chỉ phủ `media` và `media_anh_kiem`, nên vẫn in «DB chung không đổi». Hướng sửa: lọc lệnh đo theo tập mẫu, hoặc ghi rõ phạm vi của dòng tỉ lệ. Đặt `DATABASE_URL` của DB lượt cho tiến trình agent. Băm thêm `ai_calls`, hoặc khai đây là ngoại lệ.

- **Phép đo «0 host nguồn trong `media_public`» luôn ra 0 dù dữ liệu thế nào; số đo đối chiếu chỉ phủ 3 trên các số in**
  file: `pipeline/scripts/do-anh-cong-khai.mjs:62`
  severity: P2
  AC: AC-7
  source: measurement
  detail: Bộ quét chỉ tìm hostname đầy đủ (luôn có dấu «.»). CHECK `object_key` lại cấm «.» trước đuôi `.webp`. Vì vậy `co_host` bằng 0 theo cấu trúc, không bắt được nhãn tên miền không kèm đuôi. Ca sai: `object_key = 'nguon_abc123.webp'`, trong đó `nguon` là nhãn của host nguồn. CHECK cho qua và bộ quét đếm 0. Bộ quét cũng bỏ qua `resource_record_key`. Ngoài ra test chỉ đối chiếu `tin`, `cong_khai`, `ly_do.giay_to` (`anh-cong-khai.itest.mjs:227-229`). Các số `co_tep`, `da_xet`, `ti_le`, `co_trung_binh_kb` không có câu đếm độc lập, trong khi AC-7 đòi «số in bằng câu đếm độc lập (lệch 0)». Hướng sửa: quét thêm theo nhãn host (phần trước đuôi miền, từ 4 ký tự trở lên). Đối chiếu đủ các số in.

- **Lượt sau có thể đẩy tệp thứ hai cho cùng một nội dung**
  file: `pipeline/anh-cong-khai.mjs:57-60`
  severity: P2
  AC: AC-5
  source: bugs
  detail: `theoSha` nạp từ `media_anh_kiem` mà không có ORDER BY, và `Map` giữ dòng gặp sau cùng. Ca sai: ở lượt một, tin A đẩy lỗi (dòng kiểm `cong_khai`, `public_media_key` NULL); tin B cùng nội dung đẩy được, có tệp K. Sang lượt hai, nếu Map giữ dòng của A thì `object_key` NULL, lệnh đẩy thêm tệp K2 cho A. Hai tin chung một ảnh khi đó trỏ hai tệp, ngược với «hai dòng trỏ cùng một tệp». Hướng sửa: ưu tiên dòng có `object_key`, ví dụ `ORDER BY (p.object_key IS NULL)` rồi lấy dòng đầu.

- **CLI đích `supabase` thiếu biến: chưa có ca chạy lệnh để đo mã thoát**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:207-213`
  severity: P2
  AC: AC-5
  source: measurement
  detail: Ca này chỉ gọi `taoDich` và assert thông điệp lỗi. AC-5 và E5 đòi «thoát khác 0». Mã thoát do `main().catch` quyết (`pipeline/anh-cong-khai.mjs:160`) và không được chạy. Hướng sửa: `spawnSync node pipeline/anh-cong-khai.mjs --dich supabase` với env rỗng, assert `status !== 0`, stderr nêu tên biến và không chứa giá trị.

## Ngoài hợp đồng — người quyết ở Gate 2

- **Khoá ngoại `media_anh_kiem → media` làm gãy `transform-media` hằng đêm sau lượt dựng thật đầu tiên**
  file: `db/migrations/157_media_public.sql:29`
  severity: P1
  source: bugs
  detail: `media_anh_kiem.media_key REFERENCES media (media_key)` dùng mặc định NO ACTION. `transform-media.mjs:149` xoá mọi dòng `media` không còn trong tập tin sống (`DELETE FROM media x WHERE … NOT EXISTS (… media_moi …)`). Ca sai: tin đã được cổng xét, rồi nghỉ hoặc đổi khoá ảnh. Lượt `transform-media` kế tiếp gặp lỗi vi phạm khoá ngoại `media_anh_kiem_media_fk` và lùi trọn giao dịch, nên bảng `media` của mọi tin sống ngừng cập nhật. Test của vòng không chạy `transform-media` sau khi có dòng kiểm.
  Đề xuất: nâng phạm vi sửa ngay
  Căn cứ: Đây là lỗi tích hợp chắc chắn xảy ra trên DB máy thu ngay sau lượt thật, và sửa được trong 157 trước khi gộp (bỏ khoá ngoại vì là sổ kiểm, hoặc dùng `ON DELETE CASCADE`), kèm một ca itest chạy `runTransformMedia` sau `dungAnhCongKhai`.

- **Tệp DDL cloud của `media_public` thiếu `REVOKE … FROM anon, authenticated` và quyền cho `sync_swap`**
  file: `docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql:7-17`
  severity: P1
  source: security
  detail: Hai tệp catch-up trước đều thu quyền anon: `cloud-schema-catchup-2026-12-01-gan-tin.sql:36` và `…-043.sql:131-133`. VT1 còn có tệp cấp quyền `sync_swap` riêng, với ghi chú «Thiếu dòng này thì lượt tráo đầu sau khi áp hỏng permission denied». Tệp của AC1 chỉ có `CREATE TABLE`. Ca sai: áp đúng tệp này. Bảng ở schema public, đặc quyền mặc định của Supabase cấp cho anon và authenticated, lại không bật RLS, nên ai có anon key cũng ghi hoặc xoá được `media_public` qua PostgREST. Lượt sync đầu sau khi áp cũng hỏng vì `sync_swap` không có quyền. Test AC-6 (`sync-cloud.test.mjs:2025-2027`, `cau.length === 1`) hiện cấm thêm câu thứ hai vào tệp.
  Đề xuất: nâng phạm vi sửa ngay
  Căn cứ: Tệp này chính là thứ được áp ở Hỏi-1 sau Cổng Bằng chứng, và hai catch-up liền trước đã có sẵn khuôn REVOKE cùng tệp grant `sync_swap`. Việc cấp quyền role vẫn cần lời riêng của Mạnh như VT1.

- **`media_public` không có trong `CHILD_OF_LIVE`: dòng của tin đã nghỉ vẫn lên cloud, và lọt khỏi bộ soát bảng con của GT9**
  file: `pipeline/sync-cloud.mjs:264-272`
  severity: P2
  source: security
  detail: `childFilterSql("media_public")` trả rỗng, nên mọi dòng `media_public` đều sync, kể cả của tin đã nghỉ (bị rút, gộp, hay tin rác bị loại sau). Bộ soát `conThieuLocTinAnh` (`sync-cloud-gan-tin.test.mjs:127-129`) chỉ duyệt bảng trong `CHILD_OF_LIVE` có cha là `sale_offers`. Vì vậy khi GT9 thêm `IMAGE_ONLY_ROWS`, ảnh của tin đọc từ ảnh vẫn lên cloud mà không test nào đỏ.
  Đề xuất: nâng phạm vi sửa ngay
  Căn cứ: Chỉ cần thêm một dòng `media_public: ["resource_record_key", "sale_offers", "offer_id"]` cùng khuôn với `offer_registry_link`, và việc này nằm trong `sync-cloud.mjs` mà vòng đã sửa.

- **Cả lượt dựng chạy trong một giao dịch; lỗi giữa chừng để lại tệp mồ côi trong thùng công khai**
  file: `pipeline/anh-cong-khai.mjs:144-153`
  severity: P2
  source: bugs
  detail: `main()` mở `BEGIN` một lần cho toàn lượt, và tệp được đẩy trước `COMMIT`. Ca sai: `readFileSync` ném EISDIR hoặc EACCES (dòng 78; `duongTep` chỉ kiểm `realpath`, không kiểm tệp đọc được). Toàn lượt lùi, mọi dòng `media_public` và mọi kết quả model mất, còn tệp đã đẩy ở đích `supabase` thì ở lại. Tệp lùi (`157-lui.sql`) dựa vào `object_key` trong DB để xoá thùng, nên không lần ra những tệp này. Các tệp đã qua cổng nên không có ảnh giấy tờ lọt. AC-2 nói «tệp đọc được», mà tệp không đọc được ở đây làm đổ cả lượt thay vì được bỏ qua.
  Đề xuất: ghi Known limits
  Căn cứ: Không lộ tầng A hay ảnh giấy tờ, lượt đầu chỉ S03 khoảng 6 nghìn ảnh, và sửa triệt để (giao dịch theo tin, bắt lỗi đọc thành `loi_doc`) đáng làm cùng lượt S06.
