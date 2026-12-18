# BT22 thước vòng phút — «bài S03 vào máy → tin đã làm giàu có trên API», bốn chặng

Hồ sơ `_acceptance/thuoc-vong-phut/`, hàng BT22 của đợt `nen-ba-tang-1512`, mốc MSD2 vòng phút pha 1
(`docs/plan/muc-tieu-tu-dong-hoa-1512.md` §4). Đứng trên TT1 (`_acceptance/thuoc-dang-den-invest-theo-nguon`, mã ở main) và
HT10 (`_acceptance/cloud-sync-tang-dan-va-tran`, đã ký).

Mạnh nêu 15/12: bài thu được thì «sau 5-10 phút đã có một tin hoàn chỉnh được phân loại làm giàu cung cấp đến người dùng».
Thước TT1 đo tới Invest và không tính bước model đọc (lời Mạnh 05/12), nên chưa có số cho đích mới. BT22 làm thước đó.

## 1. Việc

Một lệnh chỉ đọc chạy trên DB máy thu:

```bash
node scripts/thuoc-vong-phut/thuoc-vong-phut.mjs [--ngay YYYY-MM-DD] [--so-ngay N] [--json]
```

- Mỗi dòng là một ngày vào máy (giờ VN) của S03. Mỗi dòng có:
  - `n`: số tin trong mẫu của ngày;
  - p50, p90 của bốn chặng và của đầu cuối (phút);
  - bốn số đếm riêng: `chưa thành tin`, `chưa đọc`, `chờ lên cloud`, `xong`; tổng bốn số bằng `n`;
  - dòng kiểm tổng: trung bình đầu cuối và tổng trung bình bốn chặng trên tin đã xong, số tin lệch tổng (phải 0);
  - phán `xanh` / `đỏ` / `không có số` / `dở ngày` theo đích (Hỏi-1).
- Mặc định 7 ngày trọn gần nhất cộng hôm nay (`dở ngày`, không tính vào mã thoát), như TT1.
- Thoát 0 khi mọi ngày trọn xanh; 1 khi có ô đỏ hoặc không có số; 2 khi không đo được (DB, nhật ký sync, bảng nhãn thiếu, cờ sai).
- `--json` in mảng cùng trường, cùng mã thoát.
- Đầu ra chỉ mang mã `S03` (luật 6): không mã tin, mã bài, tên người bán, chữ bài, tên nhóm.
- Câu SQL nằm ở `pipeline/sql/461_thuoc-vong-phut.sql`, không thuộc lượt 4xx nào; chạy trong giao dịch `READ ONLY` với
  `statement_timeout`, như 460.

## 2. Năm mốc, bốn chặng

Mẫu: tin S03 sống trong `sale_offers`, loại `sale` hoặc `rent_lt`, và qua đúng vị từ lọc dòng của `pipeline/sync-cloud.mjs`
(`IMAGE_ONLY_ROWS.sale_offers` — tin chỉ đọc từ ảnh ở lại máy thu, không bao giờ lên API). Lệnh nhập vị từ ấy từ `sync-cloud.mjs`,
không chép tay; phép kiểm ngang hàng đỏ khi hai bên lệch. Tin chỉ-ảnh in riêng một số `không lên API`, ngoài mẫu.
Điều kiện của `data-api/src/routes/listings.ts` với S03 chỉ là `kind` và danh sách nguồn ẩn (S03 không bị ẩn), nên mẫu này là tập
tin API trả được.

| Mốc | Định nghĩa | Nguồn giờ | Ghi chú |
|---|---|---|---|
| **M0 vào máy** | `min(stg_zalo_posts.posted_at)` trên `post_ids` | `posted_at` = `fetchedAt` lúc API bộ thu nhận tin (`collector/src/api/server.ts`, `pipeline/import-airbnb.mjs`) | đúng cột TT1 gọi là «đăng»; giờ nhắn gốc chỉ nằm trong raw, không có ở stg |
| **M1 ranh chặng 1/2** | xem Hỏi-2 | khuyến nghị: `stg_zalo_posts.captured_at` của bài sớm nhất (= giờ đóng snapshot, `manifest.finishedAt`) | máy thu không ghi giờ nạp vào stg |
| **M2 thành tin** | `min(field_assertions.created_at)` trên `S03:<post_id>` | trùng mốc `san_sang` của TT1 (460) | dùng lại định nghĩa TT1, không định nghĩa lần hai |
| **M3 model đọc xong trên tin** | L = `min(silver_labels.labeled_at)` của đọc gộp trên `post_ids`; A = `min(field_assertions.created_at)` của phát biểu do model sinh (`method = 'e2_llm'` hoặc `rule_id` trong `du-an-ten-bai`, `ghep-toa-chu-model`, `ghep-toa-model`) có `created_at ≥ L`; M3 = A nếu có; không có A thì M3 = T, giờ phát biểu đầu tiên của lượt transform kế sau L (`min(field_assertions.created_at)` trên mọi chủ thể `S03:` có giờ ≥ L — dấu một lượt transform đã chạy sau nhãn); chưa có lượt nào sau L thì tin ở nhóm `chưa đọc` | bộ lọc đọc gộp: `source_code='S03'`, `prompt_version` = `PROMPT_VERSION` nhập từ `agent/src/enrich/doc-gop-s03/prompt.ts`, `json_ok`, `probabilities->>'nguon'='doc-gop'` | nhãn chỉ nằm trên tin sau lượt transform kế; đọc mà không đổi trường nào thì tin xong ở lượt ấy |
| **M4 có trên API** | giờ `sync xong` của lượt đầu tiên có giờ bắt đầu ≥ M3 | `pipeline/logs/cloud-sync.log`, bộ đọc `docLuotSync` + `chonLuotHien` nhập từ `scripts/thuoc-dang-den-invest.mjs` | HT10 giữ khuôn dòng (AC-8 của HT10); `SYNC FAIL` không tính |

Bốn chặng là hiệu của các mốc đã kẹp tăng dần: `M*_k = max(M*_{k-1}, M_k)`, chặng k = `M*_k − M*_{k-1}`.

| Chặng | Từ → tới | Ai giữ |
|---|---|---|
| 1 thu (và nạp, theo Hỏi-2) | M0 → M1 | làn thu |
| 2 (nạp và) thành tin | M1 → M2 | làn thu (nạp) + đường ống (transform) |
| 3 model đọc | M2 → M3 | đọc gộp ở lượt 00:00 + lượt transform kế |
| 4 lên cloud | M3 → M4 | `cloud-sync` |

- Tổng bốn chặng của một tin bằng đúng `M4 − M0` vì kẹp làm các hiệu cộng dồn. Lệnh vẫn tính đầu cuối độc lập (`M4 − M0` từ mốc
  thô) và đếm tin lệch, để một lỗi kẹp hiện ra thành số chứ không im.
- Kẹp có thật xảy ra khi một mốc sớm hơn mốc trước (vd nhãn đọc gộp có trước khi bài thành tin do dựng lại tin). Lệnh in số tin bị
  kẹp ở từng chặng (`đảo thứ tự`), không giấu.
- p50 của bốn chặng KHÔNG cộng ra p50 đầu cuối; dòng kiểm tổng dùng trung bình trên tin đã xong, vì trung bình cộng được.

## 3. Tin chưa xong ở lại trong mẫu

Bước model đọc chạy ở lượt 00:00 trên bài của hôm qua và hôm kia (`agent/src/enrich/doc-gop-s03/hang-ngay.ts`), lượt nhanh 15′ bỏ
qua nó (`scripts/zalo-import-daily.sh`). Tin của hôm nay vì thế gần như chưa ai đọc. Câu giao đòi «tin chưa qua bước model đọc
được đếm riêng, không rơi khỏi mẫu»:

- Mỗi tin trong mẫu thuộc đúng một trong bốn nhóm: `chưa thành tin` (thiếu M2), `chưa đọc` (thiếu M3), `chờ lên cloud` (có M3,
  chưa có lượt sync bắt đầu sau M3), `xong`.
- Phân vị đầu cuối và phân vị của chặng chưa tới tính trên CẢ mẫu: tin chưa tới đứng sau mọi tin đã tới (độ trễ coi là «chưa
  tới», lớn hơn mọi số đo được). Phân vị rơi vào phần chưa tới thì in `> <tuổi nhỏ nhất của tin chưa tới>′ (chưa tới)` thay cho
  số. Vậy ngày mà quá nửa tin chưa đọc in p50 «chưa tới», không in một p50 đẹp tính trên phần đã đọc.
- Tuổi của một tin chưa tới ở một chặng = giờ chạy trừ mốc đã kẹp liền trước của chặng ấy (đầu cuối: trừ M0); tin thiếu cả mốc
  liền trước thì trừ mốc gần nhất đã có. Giờ chạy đọc từ đồng hồ; test cố định bằng biến `THUOC_VONG_PHUT_LUC` (ISO).
- Vì thế bước đọc ở lượt đêm hiện ra đúng như nó là: chặng 3 hàng giờ tới hàng ngày, ngày gần nhất in «chưa tới».

Bài đi đường `apify-facebook` bị đọc gộp loại khỏi phạm vi (`hang-ngay.ts`), nên tin của chúng ở mãi nhóm `chưa đọc`. Lệnh không
tách chúng ra khỏi mẫu (chúng vẫn lên API); bảng phủ ca đếm chúng riêng (§5).

## 4. Đích và phán (đề nghị, chốt ở Cổng Phạm vi — Hỏi-1)

Đích đề nghị của `muc-tieu-tu-dong-hoa-1512.md` §4: đầu cuối p50 ≤ 10′, p90 ≤ 30′ theo ngày. Ngân sách từng chặng (3′ · 3′ · 2′
· 2′) chỉ in để đối chiếu, không phán. Biên bằng đích là xanh. Hôm nay số thật sẽ đỏ mọi ngày vì chặng 3 (1–3 ngày): lệnh là thước,
không phải báo động; vòng này không gắn nó vào lịch hay kênh báo nào.

## 5. Bảng phủ ca (S1)

Máy soạn bản này không có DB máy thu; ô số đo trên Mac mini ngày 2026-12-16 khoảng 10:45 giờ VN, bằng câu đếm chỉ đọc
`_acceptance/thuoc-vong-phut/bang-phu-ca.sql` (giao dịch READ ONLY, chỉ in số đếm, không in mã; chạy 1,3 s). Cửa sổ: 7 ngày trọn
09–15/12 giờ VN, tin S03 có bài sớm nhất vào máy trong cửa sổ: 2 810 tin, trong đó 720 tin chỉ-ảnh. Các chiều từ «số bài» tới
«thứ tự mốc» đếm trên 2 090 tin không chỉ-ảnh; «phát biểu do model sau L» đếm trên 2 058 tin có nhãn.

| Chiều | Giá trị | Số tin 7 ngày (DB máy thu) | Ai đọc đầu ra này phía sau | AC |
|---|---|---|---|---|
| số bài của tin | 1 · ≥ 2 | 611 · 1 479 | người đọc thước; chặng 1 lấy bài sớm nhất | AC-1, AC-2 |
| mốc M2 | có · vắng | 2 090 · 0 | nhóm `chưa thành tin` | AC-4 |
| nhãn đọc gộp | có · vắng (bài đường apify · bài trong ngày chưa tới lượt · bỏ sót) | 2 058 · vắng 32 = 0 · 17 · 15 (theo thứ tự ba giá trị vắng ở cột trước) | nhóm `chưa đọc`; chặng 3 | AC-2, AC-4 |
| phát biểu do model sau L | có · không | 146 · 1 912 | M3 = A hay L | AC-2 |
| lượt sync sau M3 | có · chưa · chỉ `SYNC FAIL` | 2 058 · 0 · không tách (lệnh đo bỏ dòng `SYNC FAIL`); đếm từ nhóm `xong` và `chờ lên cloud` của lệnh đo trên máy thu sau khi sửa 461 (16/12) | nhóm `chờ lên cloud` | AC-2, AC-4 |
| thứ tự mốc | đúng · đảo ở chặng k | 2 090 · đảo chặng 2: 0 · đảo chặng 3: 0 | dòng `đảo thứ tự` | AC-3 |
| tin chỉ-ảnh | có · không | 720 · 2 090 | số `không lên API`, ngoài mẫu | AC-5 |
| loại tin | sale · rent_lt · khác | 1 324 · 1 486 · 0 | mẫu | AC-5 |
| ngày | trọn · hôm nay · rỗng | — (lịch) | phán, mã thoát | AC-6 |
| đầu ra | bảng · JSON · lỗi | — | máy đọc ở hàng sau (BT7, BT8, TT2) | AC-6, AC-7 |

Bộ đồ thử của test KHÔNG viết tay số đếm: mỗi ô trên có một tin cấy trên DB thử từ migration, đoạn log sync là đoạn cắt từ log thật
đã ghim của TT1 (`scripts/thuoc-dang-den-invest.*` đã ghim, dời giờ), đáp án phân vị tính tay ghi trong test.

## 6. Dùng lại TT1, không thước thứ hai

- Bộ đọc nhật ký sync, hàm chọn lượt, cửa sổ ngày, chạy chỉ đọc, mở client: nhập từ `scripts/thuoc-dang-den-invest.mjs`.
- Mốc M0, M2: cùng biểu thức với 460. Phép kiểm ngang hàng: trên cùng DB thử, với tin đạt cả mẫu BT22 lẫn VISIBLE của TT1, M0 và M2
  của 461 bằng `dang` và `san_sang` của 460 từng tin, và p50 «vào máy → thành tin» của BT22 bằng `p50_san_sang` của TT1.
- TT1 không đổi một byte (hồ sơ đang chờ Cổng Bằng chứng).

## 7. Ngoài phạm vi

- Lịch chạy hằng ngày, đẩy số lên `ops_heartbeat` hay `/ops` — job nền mới cần lời Mạnh (mục 78).
- Thêm cột giờ nạp vào `stg_zalo_posts` (migration + bộ nạp làn ZCode) — lối khác của Hỏi-2, việc riêng nếu chọn.
- S06 và nguồn khác: câu giao chỉ S03; mốc model đọc của S06 khác hẳn.
- Làm nhanh bất kỳ chặng nào (BT7, BT8, BT15, TT2, BT9).
- Lớp «ô chờ người duyệt tới sau» (§3 điều 2 của bản mục tiêu): tin đổi sau khi người duyệt không phải mốc M3.

## 8. Giới hạn khai sẵn

- `field_assertions.created_at` là `clock_timestamp()` lúc chèn, trước lúc giao dịch transform commit. Lượt sync bắt đầu giữa lúc chèn và
  lúc commit vẫn được tính là lượt mang tin: chặng 4 có thể báo THẤP hơn thật tối đa một lượt transform (~3′). Máy thu không có giờ
  commit (`track_commit_timestamp = off`).
- T (lượt transform kế sau L) là dấu gián tiếp: lượt transform không có phát biểu mới nào thì không để lại giờ; khi đó M3 dời tới
  lượt kế có phát biểu (báo CAO hơn thật). Ban ngày lượt nhanh 15′ gần như luôn có bài mới.
- Giờ phân xử áp vào cột tin nằm trong cùng lượt transform với phát biểu, không tách được.
- Lệnh nhập vị từ từ `pipeline/sync-cloud.mjs`; tệp ấy chỉ chạy thân lệnh khi được gọi trực tiếp (rào ở cuối tệp). AC-7 kiểm
  nạp lệnh không mở kết nối cloud và không ghi nhật ký sync.
- M4 lấy giờ bắt đầu lượt sync (như TT1): tin sẵn vài giây sau lúc lượt bắt đầu chờ thêm một nhịp.
- `cloud_sync_ledger` (HT10) có `run_id` của lần ghi CUỐI, không phải lần đầu (lượt trọn 03:00 ghi lại mọi dòng), nên không dùng.
- Chặng 1 theo khuyến nghị Hỏi-2 gồm cả nhịp gom 60 giây và tải ảnh của bộ thu; nhịp chờ lượt nạp 15′ rơi vào chặng 2.
