# NB2 ghi ai lưu nhãn, model, nấc — thiết kế

Slug `xuat-xu-nhan-lop-cho`, hạng T3. Căn cứ: ROADMAP §3 mục 61, `docs/research/nguoi-o-bien-khung-2111.md` §4.2 và §4.5, hàng NB2 trong
`docs/plan/lo-trinh.json`. Nhánh này đứng trên nhánh HT95 che tên nguồn trong chữ bài, vì hai hàng cùng sửa `app/src/lib/labels-queries.ts`.

## 1. Hiện trạng

- `eval_labels` có một dòng cho mỗi (thẻ × người gắn × ô). Cột duy nhất nói về người là `labeler_id`. Trợ lý gắn nhãn bấm Lưu qua phiên Ops
  của Mạnh, nên nhãn trợ lý lưu và nhãn Mạnh lưu giống hệt nhau trong DB.
- Đường ghi thật duy nhất là `ghiNhan` ở `app/src/lib/labels-queries.ts`, gọi từ `POST /api/v1/ops/labels`.
- Sổ tạm của các phiên gắn nhãn (bốn tệp ở máy thu, ngoài git) cho biết ai bấm Lưu ở 698 thẻ. Đếm lại 26/12, khớp bản nháp phạm vi:

| Sổ | Máy lưu, người duyệt lô | Người lưu trên nháp trợ lý | Sổ không ghi kết quả |
|---|---|---|---|
| hai-khu-ghep-b | 105 | 115 | 0 |
| hai-khu-ghep-c | 110 | 0 | 0 |
| hai-khu-truc | 110 | 0 | 0 |
| s03-cuon-chieu | 239 | 19 | 2 |
| Cộng | 564 | 134 | 2 |

  Thêm 50 thẻ của lượt gắn đầu 06/11 không có sổ từng thẻ, nên nhóm «không rõ» là 52.
- Giờ duyệt: chỉ 105 thẻ của `hai-khu-ghep-b` có giờ Mạnh duyệt chính xác. 459 thẻ máy lưu còn lại chỉ ghi «Duyệt lô N».

## 2. Cách làm

### 2.1 Bảng nhãn thêm cột (migration 188)

| Cột của `eval_labels` | Nghĩa |
|---|---|
| `saved_by` | `human` · `machine` · `unknown`, mặc định `unknown` |
| `draft_source` | khoá của nháp đang hiện khi lưu; rỗng = lưu không có nháp |
| `model`, `prompt_version` | model và phiên bản lời nhắc đã sinh nháp hay nhãn; không biết thì rỗng, không đoán |
| `autonomy_level` | nấc lúc lưu, 0 tới 4; nhãn cũ để rỗng |
| `reviewed_at`, `reviewed_by` | giờ và người duyệt nhãn; nhãn cũ mà sổ không có giờ duyệt thì ô giờ để rỗng |
| `batch_id` | lô ở lớp chờ đã sinh nhãn; rỗng khi người tự lưu và ở mọi nhãn cũ |
| `provenance_basis` | bốn điều trên biết từ đâu: `at_save` ghi lúc lưu · `ledger` ghi lại theo sổ |

Ràng buộc ở DB: `human` và `machine` phải có `reviewed_by` và `reviewed_at`, trừ nhãn `machine` ghi lại theo sổ được thiếu `reviewed_at`; nấc 0 thì
`draft_source` và `model` rỗng.
RESO: bảng nhãn là bảng vận hành đo chất lượng phân loại, đã khai ngoài RESO ở migration 054; các cột trên cùng loại, không thêm trường nào cho tin hay căn.

Mặc định `unknown` để lệnh ghi thẳng nào quên khai thì ra «không rõ», không ra «người».

**Vì sao cần `draft_source`.** Nhãn cũ để rỗng nấc, nên nấc không phân biệt được «người gắn mù» với «người lưu sau nháp» ở 134 thẻ. Nguồn nháp
phân biệt được, và giữ được cả nháp không do model sinh (`bo-doc-luat`, `gan-can`). 134 thẻ ấy mang nguồn nháp `labeling-assistant`, lấy từ sổ.

`labeler_id` giữ nghĩa hôm nay: người chịu trách nhiệm nhãn. Nhãn máy được chấp thuận mang tên người chấp thuận, nên số khớp hai người không
có thêm một «người» là máy.

### 2.2 Lớp chờ là bảng riêng

- `eval_label_batches`: một dòng một lô — mã lô, lát, model, phiên bản lời nhắc, nấc, trạng thái (`pending` · `approved` · `returned` ·
  `withdrawn`), giờ nộp, ai quyết, giờ quyết, ai rút, giờ rút.
- `eval_label_pending`: giá trị từng ô của từng thẻ trong lô, kèm căn cứ và «không nêu».
- `eval_label_pending_reasons`: lý do của từng thẻ, như `eval_label_reasons`.

Nhãn còn chờ nằm ngoài `eval_labels`, nên 23 tệp đang đọc bảng ấy giữ nguyên và không chỗ nào đếm nhầm (danh sách ở §3). Cách kia, thêm cột trạng thái
vào chính bảng nhãn, buộc sửa mọi chỗ đọc; sót một chỗ thì số ấy sai mà không báo gì.

### 2.3 Đường đi của một lô

1. **Nộp.** Lệnh `app/scripts/nop-lo-nhan.ts` chạy ở máy thu, đọc một tệp JSON, dùng đúng hàm chuẩn hoá và kiểm danh mục của màn gắn nhãn.
   Thiếu mã lô, model, phiên bản lời nhắc hay nấc, hoặc một thẻ sai, thì cả lô bị từ chối và nêu mã thẻ. Lô chỉ nhận nấc 2: ở nấc 1
   người mới là người bấm Lưu, còn nấc 3 và 4 là máy tự áp. Mọi ô trong lô phải có tên trong danh sách ô đã được Mạnh ký lên nấc 2
   (`app/src/lib/autonomy-levels.ts`). Danh sách ấy rỗng khi hàng này xong, nên mọi lô thật bị từ chối cho tới chữ ký đầu tiên. Nộp lại cùng mã, cùng nội dung thì không thêm dòng; cùng mã khác nội dung thì từ chối. Một thẻ chỉ
   nằm trong một lô chờ.
2. **Chấp thuận.** `POST /api/v1/ops/labels/batches/<mã lô>` với `{"action":"approve"}`, quyền `label.write` (vai Vận hành, không nhận mã máy).
   Khoá dòng lô rồi khoá từng thẻ theo thứ tự mã, chép sang `eval_labels` trong một giao dịch. Thẻ đã đủ người gắn, hay chính người chấp thuận đã gắn, thì giữ nhãn đang có và trả mã thẻ.
   Thẻ đã thành nhãn từ lô thì màn gắn nhãn từ chối lưu đè, như mọi thẻ đã gắn hôm nay.
3. **Trả.** `{"action":"return"}` cho lô đang chờ. Lô không bao giờ thành nhãn.
4. **Rút.** `{"action":"withdraw"}` cho lô đã chấp thuận. Các dòng nhãn và lý do mang mã lô ấy rời bảng nhãn; bản chờ của lô còn đủ giá trị,
   căn cứ, lý do nên dựng lại được từng dòng. Tệp đóng băng đã sinh giữ nguyên. Đây là câu hỏi 1 ở Cổng Phạm vi.

Cả ba việc cùng một quyền và cùng các ca từ chối: chưa đăng nhập, vai chỉ xem, mã máy, và cloud.

Vì sao nộp bằng lệnh chứ không qua API: mã máy dùng chung hôm nay không có quyền ghi nhãn. Mở quyền ấy là đổi bảng quyền để giải bài toán của
NB6 danh tính riêng cho trợ lý. Ai chạy được lệnh ở máy thu thì vốn đã ghi được DB.

### 2.4 Người lưu ở màn gắn nhãn

`ghiNhan` đọc nháp trong cùng giao dịch, qua đúng hàm chọn nháp gửi ra màn (`nhapChoLat` rồi `boONhapCoTen`). Có nháp thì nấc 1 cùng
`draft_source`; khoá `doc-gop:gateway:<model>:<phiên bản>` tách ra model và phiên bản, khoá khác để rỗng hai ô ấy. Không có nháp thì nấc 0.
Biểu mẫu
gửi kèm khoá nháp nó đang hiện; khoá ấy khác nháp trong DB lúc lưu thì trả 409 và tải lại thẻ. Bố cục và chữ trên màn không đổi. Lời gọi không kèm
khoá thì lấy nháp trong DB.

### 2.5 Tệp đóng băng và số đo

- `label-dong-bang` thêm ở mỗi dòng `provenance` (`human_blind` · `human_after_draft` · `machine_batch` · `unknown`) và `model`. Hai người trùng
  nhãn mà khác xuất xứ thì ghi xuất xứ yếu hơn, thứ tự yếu tới mạnh: `unknown`, `machine_batch`, `human_after_draft`, `human_blind`. Tệp đời cũ
  vẫn đọc và kiểm băm như trước; bên đọc trả `unknown` cho dòng thiếu ô ấy.
- Bộ chấm độ đúng cách đọc (`eval-classify`) và phép đo giữ nháp (`do-hang-ngay`) in thêm số theo từng xuất xứ. Số chung giữ nguyên.

### 2.6 Ghi xuất xứ cho nhãn cũ

Hai bước, tách khỏi migration:

1. `pipeline/label-xuat-xu-rut-so.mjs` đọc bốn sổ ở máy thu, kiểm băm, viết tệp rút gọn chỉ có lát, mã thẻ, ai lưu, nguồn nháp, model, lô, giờ
   duyệt. Không chữ bài, không tên người, không giá trị nhãn.
2. `pipeline/label-xuat-xu-ghi.mjs` cập nhật các cột mới của nhãn cũ theo tệp ấy. Thẻ không có trong tệp giữ `unknown`. Giờ duyệt: 105 thẻ
   máy lưu lấy giờ trong sổ; 459 thẻ máy lưu để rỗng vì sổ chỉ ghi «Duyệt lô N»; 134 thẻ người lưu lấy chính giờ lưu, vì người ấy tự
   bấm. Người duyệt là `labeler_id` của dòng. Mã lô trong sổ chỉ ở tệp rút gọn, không ghi vào `batch_id`, nên lệnh lùi không bị chặn.
   Mã thẻ không khớp, hay thẻ đã có xuất xứ ghi lúc lưu, thì dừng và không ghi gì.

Bốn sổ có chữ bài nên không vào kho. Tệp rút gọn cũng ở ngoài kho; hồ sơ áp ghi băm và số dòng.

## 3. Bảng phủ ca

| Chiều | Giá trị | Số | Tiêu chí | Ai đọc phía sau |
|---|---|---|---|---|
| Nhãn cũ theo người lưu | máy lưu, người duyệt lô | 564 thẻ | AC-8 | bộ chấm, giữ nháp, đóng băng |
| | người lưu trên nháp trợ lý | 134 thẻ | AC-8 | như trên |
| | không rõ | 52 thẻ | AC-8 | như trên |
| Giờ duyệt của nhãn máy cũ | sổ có giờ | 105 thẻ, gồm 11 thẻ duyệt bù | AC-8 | đóng băng |
| | sổ chỉ có số lô, giờ để rỗng | 459 thẻ | AC-8 | đóng băng |
| Nháp lúc người lưu | đọc gộp có model · nháp không mang model · không nháp | 149 · 221 · 380 thẻ, theo nháp hiện có | AC-1 | giữ nháp |
| Trạng thái lô | chờ, chấp thuận, trả, rút | 0, chưa có lô nào | AC-2, AC-3, AC-4 | mọi chỗ đọc nhãn |
| Va chạm | người gắn thẻ đang chờ; người chấp thuận đã gắn một thẻ của lô; hai lần chấp thuận cùng lúc; một thẻ ở hai lô; nháp đổi khi thẻ đang mở | 0 | AC-1, AC-2, AC-3 | màn gắn nhãn |
| Đường ghi | màn Ops · nộp lô · ghi nhãn cũ · ghi thẳng DB | một đường hôm nay | AC-1, AC-2, AC-5, AC-8 | |
| Lát hai người gắn | thẻ có hai người | 0 trên 750 thẻ | AC-6 | đóng băng |
| Tệp đóng băng | đời trước, đời mới | 5 tệp trong `pipeline/eval-sets`, chưa tệp nào mang xuất xứ | AC-6 | bộ chấm ghép tin |
| Nơi chạy | máy thu; cloud | cloud trả 503 | AC-9 | |

Tệp đọc bảng nhãn, quét mã 26/12, quét lại 27/12, 23 tệp:

| Nhóm | Tệp | Đo ở AC-2 |
|---|---|---|
| Màn gắn nhãn | `labels-queries.ts`, `labels-luot-hai.ts` | có |
| Đóng băng, chấm | `label-dong-bang`, `lib/eval-classify`, `lib/label-cases`, `so-sanh-cach-doc`, `label-agreement` | có |
| Đo hằng ngày, báo cáo | `do-hang-ngay`, `do-lan-dang`, `do-mot-can-nha`, `lib/do-lam-giau-db`, `scripts/bao-cao-ngay` | có |
| Sinh nháp, ghép | `label-nhap-ghep`, `label-ghep` | có |
| Đọc gộp của tác tử | `the.ts`, `cham-lenh.ts` | có |
| Script của hồ sơ đã đóng, trong `agent/scripts/` và `pipeline/scripts/` | `doc-gop-3-model-s03.ts`, `do-quy-uoc-nhom`, `tap-nhan-hai-khu-do`, `tap-nhan-hai-khu-ghi-thu`, `ghep-tin-danh-muc-cham`, `ghep-tin-truc-can-cham`, `ghep-tin-truc-can-soat-nhan` | không chạy lại; soát chữ: không tệp nào đọc bảng chờ |

Số ở hai dòng «Nháp lúc người lưu» và «Lát hai người gắn» đếm ngày 26/12 trên bản chép DB ở M5, dữ liệu tới 16:59Z ngày 25/12; số ở các ô khác
đếm từ bốn sổ tạm và từ mã ngày 26/12. 221 nháp không mang model gồm 110 nháp `gn` và 111 nháp `bo-doc-luat`. Chưa thẻ nào có hai người gắn, nên ca
hai người chỉ kiểm được bằng dữ liệu thử.

### Hai câu hỏi ở Cổng Phạm vi

1. **Rút lô** làm nhãn rời bảng nhãn, tức là xoá dòng. Khuyên cho rút, vì bản chờ còn đủ để dựng lại. Lối khác: bỏ việc rút khỏi hàng này; lô
   duyệt nhầm thì phải sửa tay trong DB.
2. **Nhãn cũ không có giờ duyệt** (459 thẻ máy lưu và 52 thẻ «không rõ»). Câu giao trong lộ trình nói tập đóng băng chỉ nhận nhãn có giờ người duyệt.
   Khuyên giữ các thẻ ấy trong tập và ghi rõ xuất xứ, nên số chung không đổi và ai cần thì lọc. Lối khác: loại ra; tập còn 239 trên 750 thẻ và mọi
   số đo cũ phải tính lại. Nhãn mới thì luật ấy luôn đúng, do ràng buộc ở DB.

## 4. Ngoài hàng này

- Màn bảng lô, thẻ cài lỗi, hệ số bắt lỗi: NB7. Trước NB7 không có màn nào để bấm chấp thuận, nên chưa có lô thật nào.
- Danh tính riêng cho trợ lý: NB6. Trước NB6, trợ lý cầm phiên Ops của Mạnh mà bấm Lưu thì DB vẫn ghi «người», và gọi chấp thuận thì DB vẫn
  ghi Mạnh duyệt. Danh sách ô nấc 2 còn rỗng nên chưa có lô nào để chấp thuận.
- Bốn điều ấy trên bảng thẻ `review_queue`: NB5. Bảng việc và nhật ký quyết định của model: BT10.
- Chấp thuận một phần lô. Nâng nấc cho bất kỳ ô nào. Đưa nhãn lên cloud.

## 5. Hồ sơ khác bị chạm

25 hồ sơ đã ký có phép đo khai các tệp sẽ sửa (14 hồ sơ khai `labels-queries.ts`). Test cũ chèn `eval_labels` không khai người lưu vẫn chạy, nhờ
mặc định `unknown`. Kế hoạch ở S2 liệt từng hồ sơ và lượt chấm lại.
