# AC7 ảnh cho tin mới: kế hoạch thi công

> **Cho tác tử thi công:** dùng superpowers:executing-plans, làm tuần tự trong phiên P4, một người soát mới ở cuối nhánh.

**Goal:** tin S03 mới có ảnh sạch thì ảnh tự lên API trong 10 phút (p50) và 30 phút (p90) kể từ lúc bài vào máy; ảnh rời tin thì rời API.

**Architecture:** lượt nạp nhanh dựng xong tin thì gọi một tiến trình ảnh riêng, có khoá riêng, không chờ nó. Tiến trình ấy dựng dòng ảnh của tin vừa đổi, dọn dòng rời tin, xét ảnh tin mới, đẩy riêng bảng ảnh lên
cloud bằng đường của PL22, rồi bù tin cũ. Mọi thứ đứng sau một công tắc tắt sẵn; xoá tệp có công tắc thứ hai.

**Tech Stack:** Node `.mjs` + `pg`, TypeScript ở `agent/`, bash, PostgreSQL, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-29-anh-cho-tin-moi-design.md` · hợp đồng, phép đo ở `_acceptance/anh-cho-tin-moi/`.

## Global Constraints

- PL22 đường theo từng tin đã vào `main` (PR 908, `c63664b5d`) và đã lấy vào nhánh. Không viết mã trước khi Mạnh duyệt kế hoạch này.
- Mọi ca chạm DB chạy trên M5, qua khe phụ, dưới `db/db-thu.sh`. Riêng `mau-that` chạy ở Mac mini khi giữ khoá `s4`.
- Không ghi cloud, không đẩy vào thùng thật, không đổi tệp lịch trong cả vòng. Tệp lịch là làn ZCode.
- Công tắc tắt thì lượt nạp, lượt đồng bộ và tập dòng gửi cloud y như trước khi gộp.
- Trần: 8 ảnh có tệp mỗi tin; hỏi tối đa 3 lần khi trả sai khuôn; 4 lời gọi cùng lúc; không nhận ảnh mới sau 240 giây, cả lượt xong trong 300 giây; chờ xoá 7 ngày, 200 tệp mỗi ngày giờ VN; tiền theo trần chung 20 USD mỗi ngày.
- Chỉ ba model đã duyệt; mỗi lời gọi một dòng `ai_spend`.
- Số migration xin giám sát lúc bắt tay. Không đổi lược đồ cloud.
- Tên bảng, cột mới bằng tiếng Anh. Không tên nguồn thật ở tệp nào.

## Review Focus

1. Lượt ảnh xong trước khi chữ của tin lên cloud: phải chờ ngắn rồi đẩy trong cùng lượt, không đẩy dòng ảnh mồ côi, không giữ khoá cloud làm chữ chậm (Việc 4).
2. Chết sau khi đẩy tệp mà trước khi ghi dòng: tệp ấy phải có trong sổ để lượt sau dùng lại hoặc dọn được (Việc 3).
3. Bảng `media` chưa có băm nội dung ngay sau khi áp migration: điều kiện đồng bộ không được coi mọi ảnh là sai tin (Việc 1, Việc 4).
4. Lượt ảnh chạy trong nhóm tiến trình của lượt nạp: lượt nạp hết giờ không được giết lượt ảnh (Việc 7).
5. Tin có ảnh trùng nội dung với chính nó, hoặc ảnh đổi chỗ từ vị trí 8 sang 9 (Việc 3).

## Bốn điều kế hoạch chốt thêm so với thiết kế

| Chốt | Vì sao | Giá nếu sai |
|---|---|---|
| Bảng `media` ở máy thu thêm cột `content_sha256` | bước dựng ảnh đã có sẵn băm trong bộ nhớ; có cột thì mọi chỗ so nội dung dùng chung một câu, không bóc lại JSON | bỏ một cột ở máy thu |
| Lượt ảnh chờ lượt nạp nhanh đẩy chữ xong rồi mới đẩy, tối đa 90 giây (sửa 30/12, xem mục dưới) | đẩy trước thì tin chưa có trên cloud, lại giữ mất khoá của lượt đẩy chữ; bỏ sang lượt sau là chậm thêm 5 phút | lượt ảnh dài hơn, không chặn ai |
| Tên tệp ghi vào sổ chờ gỡ trước khi đẩy, ghi dòng xong thì rút khỏi sổ | lượt chết giữa hai bước không để lại tệp không ai biết | sổ có dòng thừa, tự hết sau 7 ngày |
| Hai ảnh cùng nội dung trong một tin thì chỉ hiện một, tính một suất trong 8 | người xem không thấy ảnh lặp | thêm vài suất ảnh |

## Sửa ngày 30/12, sau khi đối chiếu với mã PL22 đã vào `main`

### Khoá chung của hai đường lên cloud: đường đẩy ảnh có dùng

Mọi lượt ghi cloud giữ cùng một khoá ở máy thu (`KHOA_CLOUD_MAY_THU`), từ trước lúc đọc sổ tới sau khi ghi sổ. Đẩy ảnh cũng phải giữ khoá ấy, vì nó đọc và ghi cùng cuốn sổ băm. Con số 180 giây chỉ là trần chờ của **lượt đồng bộ thường**; đường riêng không xếp hàng chờ khoá.

| Gặp nhau | Chuyện gì xảy ra | Ảnh hưởng đích 10 phút |
|---|---|---|
| Ảnh tới, lượt thường đang giữ khoá | ảnh thử lại mỗi 10 giây, tối đa 90 giây; hết thì lượt kế, chậm thêm một nhịp nạp | khoảng 1 trên 15 lần đẩy, phần lớn chờ dưới 90 giây: p50 gần như không đổi, p90 thêm chừng một phút |
| Ảnh tới đúng lượt chép trọn trong ngày | lượt ấy giữ khoá khoảng 15 phút | tin lúc ấy quá 10 phút, thường vẫn dưới 30 |
| Lượt thường tới, ảnh đang giữ khoá | lượt thường chờ. Lượt đẩy ảnh tự dừng cứng ở giây 150, trước trần 180 | không |
| Lượt đẩy chữ tới, ảnh đang giữ khoá | mã PL22 thử một lần, bận là nhường: **chữ chậm thêm 5 phút vì ảnh** | phải tránh, xem dòng 1 và 2 bảng dưới |

Số đo từ nhật ký đồng bộ máy thu, 72 giờ tới 01:37 ngày 30/12: 100 lượt tăng dần, trung vị 74 giây, p90 95, lâu nhất 144, cách nhau khoảng 20 phút; ngày 29/12 có hai lượt chép trọn 878 và 898 giây. Trong 24 giờ cuối khoá bị giữ 7% thời gian. Lấy thời gian cả lượt làm thời gian giữ khoá nên số này hơi cao.
Các tỉ lệ ảnh hưởng ở bảng trên là số tính từ đó, chưa đo với đường ảnh thật.

### Sáu chỗ đổi

| Đổi | Vì mã PL22 | Việc |
|---|---|---|
| Trước khi đẩy, lượt ảnh nhìn khoá nạp như `s03-nhip-15.sh`: còn lượt nạp nhanh đang chạy thì chờ, 2 giây nhìn một lần, tối đa 90 giây | lượt đẩy chữ là bước cuối của lượt nạp nhanh và không thử lại | 4 |
| Mỗi lượt đẩy ảnh **một** lần, bỏ lần đẩy thứ hai sau khi bù. Ảnh bù đi cùng lần đẩy của lượt kế | lần đẩy thứ hai rơi đúng lúc lượt nạp kế đẩy chữ | 3, 4 |
| Lần đẩy ảnh có trần cứng 150 giây như lượt đẩy chữ; in dòng riêng `ĐẨY RIÊNG ẢNH`, không ghi vào `day-rieng.jsonl` | trần chờ 180 giây của lượt thường; thước giờ hiện của PL22 đọc tệp ấy | 4 |
| Tiến trình ảnh khởi mà không mang `PGOPTIONS` | tệp bọc đặt trần chờ khoá 45 giây cho mọi tiến trình con, và trần ấy theo sang cả kết nối cloud | 7 |
| Hai bảng mới của máy thu vào danh sách cấm lên cloud ở `pipeline/lib/bang-cam-cloud.mjs` | PL22 lấy main có thêm danh sách này, tách khỏi danh sách đã ký ghim | 1 |
| Lịch mới khai ở sổ lượt chạy với dấu «chờ cài»; phép đo HT93-AC-1 ghim lại từ 19 lên 20 dòng, là **phép đo đã ký thứ chín** phải sửa | khai lịch chưa cài thì bộ nạp sổ báo «lịch vắng» 15 phút một lần; bảng job bị ghim đúng 19 dòng | 7, 9 |

Không đổi: 12 tiêu chí, 15 phép đo, công tắc tắt sẵn, các trần, đích 10 và 30 phút. Tên và chữ ký các hàm PL22 mà kế hoạch dựa vào giống bản đã đọc.

Còn là số ước: đích 10 phút của ảnh dựa trên đích 10 phút của chữ, mà chữ chỉ đo được trên máy thu sau khi Mạnh cho bật nạp 5 phút và đẩy riêng. Trên máy thu, bước dựng ảnh trọn mất trung vị 68 giây, p90 86, lâu nhất 193 (200 lượt gần nhất); lượt ảnh gặp nó thì chờ tới 90 giây.

---

### Việc 0: mở việc trên nền PL22

**Files:** `docs/plan/lo-trinh.json` (hàng AC7), `PRODUCT-MAP.md`, `LO-TRINH.html`, bảng §9 của thiết kế.

- [x] Merge `origin/main` vào nhánh (`a95a271d9`).
- [ ] Thêm `PL22` vào `dung_tren`; thêm vào `vung`: `agent/scripts/cong-anh-run.ts`, `agent/src/agents/cong-anh.ts`, `pipeline/lib/so-bam-cloud.mjs`, `scripts/zalo-import-daily.sh`, `scripts/lib/canh-bao/**`, `pipeline/goi-luot-anh.mjs`.
- [x] Đọc lại các chỗ PL22 đổi mà kế hoạch này dựa vào. Kết quả ở mục «Sửa ngày 30/12».
- [ ] Chạy trên M5 chín phép đo của §9 ở mã chưa đổi: phải xanh hết. Đỏ sẵn thì ghi tên và báo giám sát, không sửa ở hàng này.
- [ ] Xin số migration. Commit.

### Việc 1: migration và dựng ảnh chỉ cho tin vừa đổi

**Files:** tạo `db/migrations/NNN_anh_cong_khai_thuong_ky.sql`, `pipeline/tests/transform-media-phan-doi.itest.mjs`; sửa `pipeline/transform-media.mjs`, `pipeline/test-nua.json`. **Phục vụ:** E3, E5, E15

**Produces:**
- `media_anh_kiem` thêm `ask_count int NOT NULL DEFAULT 0`, `prompt_version smallint NOT NULL DEFAULT 1`, `cloud_first_seen_at timestamptz`.
- `media` thêm `content_sha256 text`. `runTransformMedia` ghi cột này; dòng cũ có giá trị sau lượt dựng đầu.
- `public_media_removals(object_key PK, content_sha256, byte_size, state 'uploading'|'released', released_at, deleted_at, reason)`.
- `banned_media_contents(content_sha256 PK, banned_by, banned_at, reason)`.
- `lib/bang-cam-cloud.mjs` thêm `BANG_ANH_MAY_THU = ["public_media_removals", "banned_media_contents"]`; `bangCamTrongFill` xét cả danh sách này. `BANG_CAM_FILL` giữ nguyên vì đã ký ghim.
- `runTransformMediaPhanDoi(c, { tu }) → { tin, inserted, updated, deleted, moc }`: chỉ S03, không ghi `dq_check_results`.

**Cách chọn tin vừa đổi:** cặp (nhóm, người gửi) có bài với `captured_at` từ mốc trừ 2 giờ → tin có bài thuộc các cặp ấy → nạp trọn bài của mọi cặp mà các tin ấy chạm tới → dựng bằng đúng `dungDong` trên tập bài đó.
Luật ghép ảnh chỉ nối bài cùng cặp, nên nạp trọn cặp cho kết quả bằng lối trọn. Tin đổi mà không có bài mới thì chờ lượt trọn 15 phút.

- [ ] Ca đỏ: «lối phần đổi bằng lối trọn» trên sáu biến đổi (bài mới có ảnh, bài chỉ-ảnh đến sau, album, bài sang tin khác, ảnh bị gỡ, tin nghỉ): so trọn tập dòng `media` của các tin bị chạm; dòng của tin khác không đổi.
- [ ] Ca đỏ: áp migration hai lần không đổi gì; tệp lùi trả về đúng lược đồ trước; `content_sha256` có giá trị ở mọi dòng S03 mà bài có băm.
- [ ] Viết. Dùng chung khoá `KHOA` 53053 với lượt trọn, `lock_timeout` 90 giây; đang có lượt trọn thì chờ nó xong rồi dựng phần còn lại.
- [ ] Chạy trên bản chép M5: in giây của lối phần đổi, đích dưới 5 giây. Commit.

### Việc 2: một tiến trình hỏi model, bốn lời cùng lúc

**Files:** sửa `agent/scripts/cong-anh-run.ts`, `agent/src/agents/cong-anh.ts`; tạo `pipeline/lib/anh-cong-khai-hoi.mjs`, `agent/tests/cong-anh-song-song.test.ts`. **Phục vụ:** E4, E15

**Produces:**
- Bộ chạy nhận tối đa `CONG_ANH_SONG_SONG` dòng cùng lúc (mặc định 4), in kết quả theo `id`, không theo thứ tự. Mỗi lời hết giờ sau 45 giây.
- `moBoHoi({ dbUrl, songSong = 4 }) → { hoi(than) → Promise<tra>, dong(), giet() }`. Lỗi mang `loai`: `sai-khuon`, `goi-loi`, hoặc `dung` (hết trần, hỏng cấu hình).

- [ ] Ca đỏ: 8 dòng với model giả 300 ms: có lúc 2 tới 4 lời, không bao giờ 5; kết quả về đúng `id`; model treo thì lời ấy ra `goi-loi` sau 45 giây, bảy lời kia xong; `giet()` không để lại tiến trình con; hết trần ở lời thứ tư thì ba lời đầu còn kết quả.
- [ ] Viết. Trần chung, ba model và dòng `ai_spend` giữ nguyên lối đang có. Ca cũ của `cong-anh` xanh. Commit.

### Việc 3: lõi lượt ảnh

**Files:** viết lại `pipeline/anh-cong-khai.mjs`; tạo `pipeline/lib/anh-cong-khai-luot.mjs` (hàm thuần), `pipeline/tests/anh-cong-khai-luot.test.mjs`, `pipeline/tests/anh-cong-khai-thuong-ky.itest.mjs`. **Phục vụ:** E1, E2, E3, E4, E5, E6

**Produces:**
- `chonAnh(anhCuaTin, { kiem, cam, banCauHoi, bayGio }) → { xet: [], giu: [], bo: [] }`: tối đa 8 nội dung khác nhau đầu tiên có tệp.
- `canHoi(kiem, { banCauHoi }) → boolean`: chưa có kết luận; `loi_model` với `ask_count` dưới 3; `lo_nguon` với `prompt_version` nhỏ hơn bản đang dùng. `giay_to`, `qua_nho`, `cong_khai` không bao giờ hỏi lại.
- `chayLuotAnh({ client, dich, boHoi, dayRieng, dongHo, che }) → { tin, len, bo, don, ma }`.
- Mã thoát: 0 xong hay nhường, 4 hết trần chung, 7 không xét được trần, 8 đường gọi hỏng năm lời liền, 1 lỗi khác.

**Thứ tự một lượt:** khoá phiên độc quyền `anh-cong-khai`, không lấy được thì in một dòng, thoát 0 → dựng ảnh tin vừa đổi → dọn dòng rời tin, tin nghỉ → tin mới nhất trước → chờ lượt nạp nhanh xong → đẩy riêng một lần → bù tin cũ.
Dòng bù và dòng dọn của lượt này đi cùng lần đẩy của lượt kế. Lượt không có ảnh mới vẫn đẩy khi sổ còn phần khác.
Trước mỗi tin cũ thì hỏi có bài mới hơn mốc không; có thì quay lại bước dựng ảnh.

**Mỗi tin:** đọc tệp, hỏi, đẩy tệp ngoài giao dịch. Rồi một giao dịch: khoá các dòng `media` của tin (`FOR SHARE`), kiểm mỗi ảnh còn thuộc tin và không bị cấm, xoá dòng công khai của tin không còn trong tập đích, chèn dòng mới. Dòng đổi thứ tự thì xoá rồi chèn
lại với cùng `media_key`, `object_key` để không vướng khoá duy nhất. Ảnh đổi khoá mà cùng nội dung thì chỉ chuyển dòng ở sổ kiểm sang khoá mới, dòng công khai giữ nguyên. Kết luận của từng ảnh ghi ngay khi có, để lượt chết không hỏi lại.

- [ ] Ca thuần đỏ: ma trận 5 cỡ tin × 5 loại ảnh × 3 vị trí của E2; ảnh trùng trong tin; ảnh đổi chỗ 8 sang 9; mọi nhánh của `canHoi`.
- [ ] Ca DB đỏ theo E3, E4, E5: chết ở bốn điểm; đẩy lỗi 500; ảnh rời tin giữa lúc hỏi; 0 phiên mở giao dịch khi chờ; ba lần sai khuôn; bốn lượt mất đường gọi rồi lành; tệp cụt rồi đủ; năm lối đổi bằng `transform-media` thật; tin nghỉ rồi sống lại dùng lại tệp cũ, 0 lần đẩy.
- [ ] Viết. `loi_doc` thử lại mỗi lượt trong 24 giờ đầu của bài, sau đó mỗi ngày một lần; không gọi model nên không trừ lần. Dùng lại tệp cũ theo nội dung: từ `media_public`, rồi từ sổ chờ gỡ chưa xoá.
- [ ] Lệnh tay cũ (`--dich`, `--thu-muc`, `--ban-chep`) giữ cờ, đi cùng lõi mới. `dungAnhCongKhai(client, o)` giữ tên, tham số và khoá `dem`, vì `buoc-3` của PB40 và hai phép đo của BT11 (`mat-dung-anh.mjs`, `mat-that.mts`) gọi nó trong giao dịch của chúng: ở lối ấy mỗi tin ghi bằng SAVEPOINT thay cho giao dịch riêng.
- [ ] Commit.

### Việc 4: đồng bộ chỉ gửi ảnh đúng tin, và đường đẩy riêng cho bảng ảnh

**Files:** sửa `pipeline/sync-cloud.mjs`, `pipeline/lib/so-bam-cloud.mjs`; tạo `pipeline/tests/anh-dong-bo.itest.mjs`. **Phục vụ:** E1, E7, E15

**Produces:**
- `dieuKienAnhDungTin(client) → string | null`: null khi công tắc tắt. Bật thì thêm vào câu đọc `media_public`: nguồn có quyền `media`/`api`, và tin còn một dòng `media` cùng khoá ảnh hoặc cùng `content_sha256` với sổ kiểm. Tin nghỉ và tin chỉ có ảnh giữ điều kiện đang có.
- `BO_RIENG = { tin: {…ba bảng của PL22, nguyên văn}, anh: { bang: ["media_public"], pk: ["media_key"], cha: "resource_record_key", moc: "anh_cot_rieng" } }`; `runRieng({ bo = "tin", … })`.
- `kieuRieng "anh"` chỉ xét dòng S03, tin cha phải có trong sổ `sale_offers`; chưa có thì kể vào `cho_chu`, không lấy khoá cloud.

- [ ] Ca đỏ theo E7, trên cả ba lối gửi: chép trọn, tăng dần, đẩy riêng. Bỏ từng điều kiện một thì đỏ nêu đúng tên.
- [ ] Ca đỏ: công tắc tắt thì tập dòng gửi bằng mã `80a754b1d` từng dòng; `content_sha256` trống thì so theo khoá ảnh, không rút hàng loạt.
- [ ] Ca đỏ: bộ `tin` của PL22 cho cùng câu gọi, cùng kết quả như trước khi tổng quát hoá. Chạy trọn bộ test của PL22.
- [ ] Ca đỏ về khoá chung, hai tiến trình thật trên cụm dùng một lần: (a) lượt nạp nhanh đang chạy thì lượt ảnh không lấy khoá, lượt đẩy chữ gửi được ngay, bỏ bước nhìn thì đỏ «AC7 đẩy ảnh chặn đẩy chữ»; (b) lượt thường đang chờ khoá thì lượt ảnh không chen trước;
  (c) lời gọi cloud treo thì tiến trình ảnh tự dừng ở trần cứng (rút ngắn trong ca), lượt thường lấy được khoá, không ra `SYNC FAIL [khoa]`; (d) khoá bận 40 giây thì ảnh vẫn tới cloud trong cùng lượt; (e) `day-rieng.jsonl` không thêm dòng nào.
- [ ] Viết. Hai lần chờ, đều trong hạn 300 giây của cả lượt: chờ lượt nạp nhanh xong tối đa 90 giây, 2 giây nhìn một lần; rồi khoá cloud bận hay `cho_chu` lớn hơn 0 thì thử lại mỗi 10 giây, tối đa 90 giây. Hết thì để lượt kế. Trần cứng 150 giây tính từ lúc lấy được khoá: hết thì đóng bộ hỏi model rồi thoát mã 1; kết luận từng ảnh đã ghi nên không hỏi lại. Quá 100 dòng phải rút thì nhường lượt đồng bộ thường, như PL22.
- [ ] Đẩy xong thì ghi `cloud_first_seen_at` cho dòng có trong sổ mà chưa có giờ. Dòng do lượt thường gửi thì lượt ảnh kế ghi: muộn hơn thật tối đa một nhịp, không bao giờ sớm hơn. Commit.

### Việc 5: câu hỏi mới, hỏi lại, và cấm một ảnh

**Files:** sửa `pipeline/lib/anh-cong-khai.mjs` (`CAU_HOI_CONG`, thêm `BAN_CAU_HOI = 2`); tạo `pipeline/cam-anh.mjs`, `pipeline/tests/cam-anh.itest.mjs`. **Phục vụ:** E9, E14

- [ ] Câu hỏi: dấu nguồn là tên hay logo của ứng dụng chat, mạng xã hội, trang rao, và đường dẫn web. Thêm nguyên câu: «Tên, logo của chủ đầu tư, dự án, sàn môi giới không tính là dấu nguồn». Phần giấy tờ giữ nguyên chữ.
- [ ] Ca đỏ E14, vế hỏi lại: 6 ảnh, hai ảnh trùng nội dung → 5 lời gọi rồi 0; `giay_to`, `cong_khai`, `qua_nho` bản cũ → 0 lời.
- [ ] `node pipeline/cam-anh.mjs --anh <tên tệp> --nguoi <ai> --ly-do "<vì sao>" [--dich supabase]`: ghi sổ cấm, xoá dòng ở mọi tin trong một giao dịch, đẩy riêng lần rút lên cloud, xoá tệp ngay. Đẩy riêng không được thì vẫn xoá tệp, in rõ cloud còn chờ, thoát 3. Giữ khoá
  `anh-cong-khai`, chờ tối đa 300 giây.
- [ ] Ca đỏ E14, vế cấm: ba tin, ba lượt sau và một bài mới cùng nội dung đều không đăng lại. Commit.

### Việc 6: xoá tệp không còn tin dùng

**Files:** tạo `pipeline/don-tep-anh-mo-coi.mjs`, `pipeline/tests/don-tep-anh-mo-coi.itest.mjs`. **Phục vụ:** E8

- [ ] Ca đỏ theo từng ô của E8, đồng hồ giả, thùng giả.
- [ ] Viết. Không cờ là chỉ đếm. `--ghi` xoá tệp quá 7 ngày, trừ số đã xoá trong ngày giờ VN khỏi 200. `--dot-dau <n>` chỉ chạy khi `n` bằng đúng số đếm. Trước mỗi tệp: không dòng `media_public` nào trỏ tới, không dòng nào trong sổ băm cloud trỏ tới, tên có trong sổ chờ.
  Đích thùng thật chỉ đi với DB `oneinvest`. Công tắc xoá tắt thì `--ghi` không xoá. Bốn cửa của `don-anh-tin-anh.mjs` giữ nguyên.
- [ ] Commit.

### Việc 7: công tắc, lời gọi, lịch, cảnh báo

**Files:** tạo `pipeline/lib/anh-cong-khai-cong-tac.mjs`, `pipeline/goi-luot-anh.mjs`, `scripts/anh-cong-khai-thuong-ky.sh`, `scripts/anh-cong-khai-thuong-ky.test.mjs`; sửa `scripts/zalo-import-daily.sh` (một dòng, dưới mốc làn Claude), `pipeline/so-luot-chay/job-theo-lich.mjs`,
`scripts/lib/canh-bao/{job,xet-job,soan,nhat-ky-luot}.mjs`. **Phục vụ:** E1, E11

**Produces:**
- `ops_audit` action `anh-cong-khai:thuong-ky` và `anh-cong-khai:xoa-tep`, dòng `id` lớn nhất thắng; vắng, lạ hay đọc hỏng là tắt.
- `node pipeline/anh-cong-khai.mjs cong-tac bat|tat|xem [--xoa-tep] [--ly-do "<vì sao>"]`. `bat` từ chối khi: chưa áp migration, dòng S03 có băm ở bài mà `content_sha256` trống, hồ sơ chưa ký, hay không đứng ở checkout chính. `tat` luôn được.
- `scripts/anh-cong-khai-thuong-ky.sh`: chạy lượt ảnh với `--nguon S03` ghi cứng, rồi `don-tep-anh-mo-coi.mjs --ghi`; in hai dòng `JOB STEP` `luot-anh`, `xoa-tep`. Mã 4 của lượt ảnh in «hết trần, mai tiếp», thoát 0; mã 1, 7, 8 là hỏng.
- `goi-luot-anh.mjs`: đọc công tắc; bật thì khởi tệp bọc bằng `spawn` với `detached`, log riêng, môi trường bỏ `PGOPTIONS`, `unref`, thoát ngay; luôn thoát 0. Kết nối cloud của lượt ảnh mở trong `khongPgOptions` của PL22.

- [ ] Ca đỏ theo E11. Lời gọi đặt ngay sau dòng `transform-media`, trước `refresh-bait-gap`: ba dòng `transform-zalo`, `phuong-tu-du-an`, `transform-media` phải liền nhau (NH-AC-10), và ở lượt nhanh đã bật thì `transform-media` được bỏ qua nên không chậm thêm. Dòng gọi có `[ -f … ]` như PL22 và không đi qua `buoc`: chuỗi bước
  và các bộ thử chuỗi nạp giữ nguyên. Lượt nạp bị dừng cả nhóm tiến trình thì lượt ảnh vẫn chạy.
- [ ] Sổ lượt chạy: lịch `anh-cong-khai`, nhãn `com.oneinvest.anh-cong-khai`, bước `["luot-anh", "xoa-tep"]`, dấu `choCai: true`. `phu.mjs` và `nap.mjs`: lịch mang dấu mà chưa cài thì in «chờ cài: anh-cong-khai», không tính là «lịch vắng», không đổi mã thoát; đã cài thì đếm như mọi lịch. Ca đỏ: lịch không mang dấu mà vắng vẫn là «lịch vắng».
- [ ] Lịch vớt đề nghị làn thu đặt ở phút 12, 27, 42, 57, lệch với `s03-nhip-15` (7, 22, 37, 52) vì hai bên chung khoá dựng ảnh.
- [ ] Cảnh báo: ba lượt hỏng liền; và dòng `ẢNH CHỜ QUÁ MỘT GIỜ: <n> tin` mà lượt ảnh in, khi `n` trên 20. Chỉ đếm tin vào sau giờ bật. Commit.

### Việc 8: thước

**Files:** sửa `pipeline/scripts/do-anh-cong-khai.mjs`; tạo `pipeline/tests/do-anh-tin-moi.itest.mjs`. **Phục vụ:** E12, E15

- [ ] Ca đỏ theo E12: 14 tin, năm ô (`du_anh`, `khong_anh_goc`, `moi_anh_bi_loai`, `dang_cho`, `loi`), mỗi tin một ô.
- [ ] Viết `--tin-moi <số ngày>`: đồng hồ từ `captured_at` của bài đầu tiên của tin tới `cloud_first_seen_at` lớn nhất trong các ảnh sạch thuộc 8 ảnh đầu. In p50, p90 tới lúc đủ ảnh, tới ảnh đầu tiên, số tin quá 30 phút chưa đủ, số tin mang ảnh của tin khác.
  PL22 chưa bật đẩy riêng thì in «chưa tính đích». Commit.

### Việc 9: phép đo đã ký và chữ luật

**Files:** chín phép đo ở §9 của thiết kế; `AGENTS.md`, `docs/adr/0007-*.md`, `.claude/rules/pii-spl.md`, `data-api/README.md`, `docs/ROADMAP.md`, `pipeline/CLAUDE.md`, `docs/ops/runtime-map.md`.

- [ ] Sửa từng phép đo theo cột «Sửa thế nào»; giữ đủ chiều đỏ, mỗi bản phá cũ còn một bản phá tương ứng trên mã mới. Ca đỏ ngoài chín dòng ấy: dừng, thêm vào bảng, báo giám sát trước khi sửa.
- [ ] `quet-quyen-nguon.test.mjs`: chỉ ghim lại số dòng, không thêm miễn trừ mới.
- [ ] Chữ luật: chép nguyên văn lời Mạnh 29/12, giữ câu cũ và ghi «sửa đổi». DATA-CONTRACT: soạn đoạn sửa, gửi ZCode qua điều phối liên làn. Commit.

### Việc 10: cửa đo, hồ sơ áp, chạy trọn

**Files:** tạo `_acceptance/anh-cho-tin-moi/rang/**`, `_acceptance/anh-cho-tin-moi/ap.md`. **Phục vụ:** E1–E15

- [ ] `rang/chay.sh` đủ 13 ô như `evals.yaml`, mỗi ô có chiều đỏ với thông điệp ghim. Thêm vào `paths`, không bớt: E11 `scripts/zalo-import-daily.sh`, `pipeline/goi-luot-anh.mjs`, `pipeline/so-luot-chay/{phu,nap}.mjs`; E7, E15 `pipeline/lib/so-bam-cloud.mjs`, `pipeline/sync-cloud.mjs`; E5, E6 `pipeline/transform-media.mjs`. Ô nặng không phụ thuộc nhau thì chia hai lượt trên hai khe M5.
- [ ] `api`: thùng giả HTTPS chứng chỉ tự ký, cloud giả, data-api thật. `toc-do`: ba lượt liền trên bản chép, mỗi lượt không quá 120 giây.
- [ ] `ap.md` theo khuôn PL22, ba bậc: (1) chữ ký phủ: migration và lượt dựng trọn ở máy thu; (2) lời riêng: lịch mới và ghi thường kỳ, gỡ 372 dòng sai tin; (3) lời riêng: xoá đợt đầu trên thùng. Mỗi bậc đủ lệnh áp, số chạy thử, sao lưu, cách lùi, lệnh kiểm sau, số đo 24 giờ đầu
  và mức dừng.
- [ ] `mau-that` ở Mac mini khi giữ `s4`, trần 0,2 USD: trang 300 ảnh cho Mạnh xem, `evidence/soat-mau.md` chờ Mạnh điền. Có một ảnh không đạt thì sửa câu hỏi, tăng `BAN_CAU_HOI`, rút mẫu mới.
- [ ] `/verify`, người soát mới đọc cả nhánh, sửa một lượt, `status: implemented`, xin lượt chấm.

## Phủ tiêu chí

| Tiêu chí | Việc | Phép đo |
|---|---|---|
| AC-1 | 3, 4, 7 | E1 |
| AC-2 | 3 | E2 |
| AC-3 | 1, 3 | E3 |
| AC-4 | 2, 3 | E4 |
| AC-5 | 3 | E5, E6 |
| AC-6 | 4 | E7 |
| AC-7 | 6 | E8 |
| AC-8 | 5, 10 | E9, E10 |
| AC-9 | 7 | E11 |
| AC-10 | 1, 2, 4, 8 | E12, E15 |
| AC-11 | 10 | E13 |
| AC-12 | 5 | E14 |
