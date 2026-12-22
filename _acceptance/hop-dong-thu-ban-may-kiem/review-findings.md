# Review findings: hop-dong-thu-ban-may-kiem (round 2)

## Trong hợp đồng

- **Ca (1b) không dùng mocCua nên bản của nguồn mới có hai mốc giờ null bị bỏ qua lặng lẽ** — `collector/contract/contract-kho.test.mjs:180` · low · AC: AC-6
  Commit 085744814 thêm `mocCua()` (finishedAt, startedAt, rồi ngày trong tên thư mục) và quyết định d-…-18 ghi là phục vụ cả AC-6. kiem.mjs đã dùng hàm này, nhưng ca (1b), phép canh của AC-6, vẫn tự tính `m.finishedAt ?? m.startedAt ?? ""` rồi `if (!moc …) continue`. Một thư mục nguồn chưa khai khuôn, hoặc nguồn đã ngừng thu lại, mà lượt đứt ghi null cả hai mốc thì không bị đếm và test vẫn xanh. Cùng bản ấy của nguồn đã ngừng, lệnh kiem.mjs lại báo HỎNG. Hai nơi quyết mốc khác nhau cho cùng một luật; nên gọi mocCua ở đây.
- **Đầu ra qua ống bị cắt ở 64 KB: mất dòng «KẾT QUẢ» khi bản thu có nhiều lệch** — `collector/contract/kiem.mjs:321` · medium · AC: AC-1
  CLI gọi `process.stdout.write(kq.stdout)` rồi `process.exit(kq.thoat)` ngay. Trên macOS, ghi stdout ra ống là bất đồng bộ, nên `process.exit` bỏ phần chưa xả. Đã chạy thử trên máy này (Node 24.21): bản giả S10 có 20.000 bản ghi thiếu `meta.rows`. Ghi ra tệp thì được 1.709.006 byte, dòng cuối là «KẾT QUẢ: HỎNG — 20000 lệch». Qua ống (`| cat`, `| grep`) chỉ còn đúng 65.536 byte, đứt giữa một dòng LỆCH; `grep -c "KẾT QUẢ"` ra 0 ở cả ba lần chạy. Dòng kết luận nằm cuối nên luôn mất trước. Trái AC-1 («in đúng một kết luận»): người dùng `| tail`, `| grep`, hay tiến trình gọi lệnh qua ống, không thấy kết luận. Khoảng 800 dòng lệch là đủ gây lỗi; các bản S08 thật có hơn 21.000 bản ghi. Sửa: đặt `process.exitCode = kq.thoat` thay cho `process.exit`, hoặc thoát trong callback của `write`.
- **Gọi `kiem.mjs .` trong thư mục bản thu: bản HỎNG được báo BỎ QUA, thoát 0** — `collector/contract/kiem.mjs:72` · medium · AC: AC-4
  Tên nguồn lấy từ `basename(duongNguon)` mà không chuẩn hoá đường dẫn. Với đối số `.`, `basename` trả «.», `tenThuMucNguon` thành null, nên bộ kiểm coi là nguồn lạ và bỏ hết phần kiểm. Đã chạy thử: `cd` vào bản giả S10 có 20.000 lệch rồi chạy `node kiem.mjs .` thì in «KẾT QUẢ: BỎ QUA (không nối được sổ nguồn)» và thoát 0. Cùng bản ấy đưa bằng đường đầy đủ thì HỎNG, thoát 1. Lý do in ra cũng sai, vì S10 là khoá sNN, không cần sổ. Mọi thư mục có tên không theo khuôn `<city>__<nguồn>__<giờ>` cũng rơi vào nhánh này. Sửa: dùng `basename(resolve(duongNguon))`, và báo HỎNG khi tên thư mục không tách được nguồn.
- **Ca (1b) lặng lẽ bỏ qua nguồn chưa khai khi manifest ghi null cả hai mốc giờ** — `collector/contract/contract-kho.test.mjs:179` · low · AC: AC-6
  Ca (1b) tính `moc = m.finishedAt ?? m.startedAt ?? ""` rồi `if (!moc || ...) continue`. Bản không có mốc giờ được coi như bản cũ: không đỏ, không in dòng nào. Vòng này đã thêm `mocCua()` ở hop-dong.mjs, lấy ngày từ tên thư mục cho đúng trường hợp ấy, và kiem.mjs đã dùng, nhưng ca (1b) thì không. Kho thật có một bản như vậy (thư mục S16 đời trước), nên hình dạng này có xảy ra. Nguồn mới, hoặc nguồn đã ngừng mà thu lại, chỉ có lượt đứt với hai mốc null sẽ không làm (1b) đỏ, trái AC-6. Sửa: dùng `mocCua(m, t)`, và đỏ khi không có mốc nào.
- **`items.push(...mang)` ném RangeError với tệp items trên khoảng 120.000 bản ghi** — `collector/contract/kiem.mjs:179` · low · AC: AC-1
  Trải cả mảng thành đối số vượt giới hạn ngăn xếp. Đo trên Node 24.21: 120.000 phần tử chạy được, 125.000 thì lỗi. Đã chạy lệnh trên bản giả lành có 200.000 bản ghi trong một tệp: in vết «RangeError: Maximum call stack size exceeded at kiemSnapshot (kiem.mjs:179)», không có dòng KẾT QUẢ nào. `SnapshotWriter` chia lô 1.000 nên kho hôm nay chưa chạm ngưỡng; lỗi chỉ lộ với bản thu do script khác ghi một tệp lớn. Sửa: `for (const x of mang) items.push(x)`.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **S16: bộ thu trong kho ghi item.source = "s16-mngt", bộ kiểm đòi item.source bằng tên thư mục nên mọi bản có dữ liệu sẽ HỎNG**
  Người dùng thấy gì: Lần thu S16 đầu tiên có dữ liệu sẽ bị lệnh kiểm báo hỏng toàn bộ, dù dữ liệu vẫn nạp được.
  Căn cứ: Hậu quả hiện tại nhẹ vì chưa lượt thu hay nạp nào gọi lệnh kiểm và không mất dữ liệu, nhưng phải xử lý trước khi gắn lệnh vào lượt chạy.
  file: `collector/contract/kiem.mjs`
  severity: high
  Đề xuất: known-limits

- **S01 listing: bảng cấm payload.deferredState null, trong khi bộ thu cố ý ghi null cho căn đã rời hoặc trống**
  Người dùng thấy gì: Một lượt thu S01 hợp lệ có căn đã gỡ hoặc trang trống sẽ bị báo hỏng cả bản.
  Căn cứ: Báo hỏng nhầm nhưng chưa chặn gì vì lệnh chỉ chạy bằng tay, không mất hay lộ dữ liệu; cần xử lý trước khi gắn vào lượt thu.
  file: `collector/contract/hop-dong.mjs`
  severity: high
  Đề xuất: known-limits

- **S09 quy-can: bảng đòi meta.duong và meta.status mà bộ thu trong kho không ghi**
  Người dùng thấy gì: Lượt thu quỹ căn S09 kế tiếp bằng bộ thu hiện có sẽ bị báo hỏng ở mọi bản ghi.
  Căn cứ: Chưa lượt chạy nào gọi lệnh kiểm nên không mất dữ liệu; cần thống nhất giữa bộ thu và hợp đồng trước khi gắn lệnh vào lượt chạy.
  file: `collector/contract/hop-dong.mjs`
  severity: medium
  Đề xuất: known-limits

- **Bảng nhận schemaVersion 17 cho S01 nhưng DATA-CONTRACT không khai số này và đang dành số kế tiếp sau 16 cho S17**
  Người dùng thấy gì: Người cấp số phiên bản cho nguồn S17 đọc tài liệu có thể cấp trùng một số đã dùng cho S01.
  Căn cứ: Chỉ là tài liệu lệch, người dùng cuối không thấy gì, và thêm một dòng khai là gỡ được.
  file: `collector/contract/hop-dong.mjs`
  severity: medium
  Đề xuất: known-limits

- **Bộ kiểm in nguyên `kind` của S02, tức in tên nguồn thật (tầng A); lớp che trong phép đo cũng không bắt được**
  Người dùng thấy gì: Khi một bản S02 thiếu trường, thông báo lỗi hiện tên thật của nguồn, và nếu dán vào hồ sơ hay kênh tin thì tên ấy lộ ra ngoài.
  Căn cứ: Có nguy cơ lộ tên nguồn thật lên kho công khai, đã lộ thì khó thu hồi, nên đáng làm riêng sớm.
  file: `collector/contract/kiem.mjs`
  severity: medium
  Đề xuất: new-contract

- **`npm run kiem-kho` in thẳng tên thư mục nguồn thật ra console và vào thông điệp lỗi**
  Người dùng thấy gì: Lệnh kiểm kho dùng hằng ngày in tên thật của các nguồn, nên nhật ký dán vào yêu cầu gộp hay kênh tin sẽ lộ tên.
  Căn cứ: Có nguy cơ lộ tên nguồn thật ra nơi công khai và khó thu hồi, nên đáng xử lý riêng sớm.
  file: `collector/contract/contract-kho.test.mjs`
  severity: medium
  Đề xuất: new-contract

- **DATA-CONTRACT tự mâu thuẫn về `RawItem.meta`: đoạn mới coi là bắt buộc, khuôn RawItem vẫn ghi «tùy chọn»**
  Người dùng thấy gì: Người viết bộ thu mới đọc tài liệu có thể bỏ phần thông tin kèm theo rồi bị lệnh kiểm từ chối.
  Căn cứ: Chỉ là một chú thích tài liệu cũ, không mất hay lộ dữ liệu, sửa sau rất rẻ.
  file: `collector/docs/DATA-CONTRACT.md`
  severity: low
  Đề xuất: known-limits

- **Khuôn số điện thoại người bán lỏng hơn DATA-CONTRACT: nhận 8 tới 10 chữ số thay vì đúng 9**
  Người dùng thấy gì: Số điện thoại người bán bị cụt hoặc thừa một chữ số vẫn được coi là đạt.
  Căn cứ: Bên ghi hiện chỉ sinh đúng độ dài nên khó xảy ra, và siết lại sau rất rẻ.
  file: `collector/contract/hop-dong.mjs`
  severity: low
  Đề xuất: known-limits

- **S10: bảng thiếu schemaVersion 11 mà DATA-CONTRACT đã khai cho chính nguồn này**
  Người dùng thấy gì: Một bản S10 ghi theo số phiên bản đã công bố trong tài liệu sẽ bị từ chối.
  Căn cứ: Kho chưa có bản nào mang số ấy, không mất dữ liệu, và thêm một số vào bảng là gỡ được.
  file: `collector/contract/hop-dong.mjs`
  severity: low
  Đề xuất: known-limits

- **Sổ giới hạn ghi may-5 còn «song» dù manifest.error đã được kiểm ở commit 085744814**
  Người dùng thấy gì: Người ký đọc sổ sẽ tưởng còn một giới hạn mà thực ra đã được sửa.
  Căn cứ: Chỉ sai thông tin trong sổ, không ảnh hưởng dữ liệu hay người dùng, đóng một dòng là xong.
  file: `_acceptance/so-gioi-han.tsv`
  severity: low
  Đề xuất: known-limits

- **S16: mọi bản ghi do bộ thu đang đăng ký ghi ra sẽ bị báo HỎNG vì `source` khác tên thư mục**
  Người dùng thấy gì: Lần thu S16 đầu tiên có dữ liệu sẽ bị báo hỏng toàn bộ và làm lệnh kiểm kho đỏ theo.
  Căn cứ: Chưa lượt thu hay nạp nào gọi lệnh kiểm nên không mất dữ liệu, nhưng phải xử lý trước lượt S16 có dữ liệu.
  file: `collector/contract/kiem.mjs`
  severity: high
  Đề xuất: known-limits

- **S09 `quy-can`: bảng đòi `meta.duong` và `meta.status` mà bộ thu đang đăng ký không ghi**
  Người dùng thấy gì: Lượt thu quỹ căn S09 kế tiếp bằng bộ thu hiện có sẽ bị báo hỏng ở mọi bản ghi.
  Căn cứ: Báo hỏng nhầm nhưng lệnh chưa gắn vào lượt chạy nào nên không mất dữ liệu; cần thống nhất trước khi gắn.
  file: `collector/contract/hop-dong.mjs`
  severity: medium
  Đề xuất: known-limits

- **S01 `listing`: `deferredState` không được null, trong khi bộ thu cố ý ghi null cho căn đã rời hoặc trang trống**
  Người dùng thấy gì: Lượt thu S01 có căn đã gỡ hoặc trang trống sẽ bị báo hỏng dù hợp lệ.
  Căn cứ: Đã ghi trong sổ giới hạn, không mất hay lộ dữ liệu vì lệnh chỉ chạy bằng tay.
  file: `collector/contract/hop-dong.mjs`
  severity: medium
  Đề xuất: known-limits

- **Sổ giới hạn vẫn ghi «manifest.error không bao giờ được kiểm» là còn sống, dù mã đã sửa**
  Người dùng thấy gì: Người ký đọc sổ sẽ hiểu sai tình trạng vì một giới hạn đã sửa vẫn ghi là còn.
  Căn cứ: Không ảnh hưởng dữ liệu hay người dùng, chỉ cần đóng một dòng.
  file: `_acceptance/so-gioi-han.tsv`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt thay vì đúng quan hệ): 44 ô «city ngoài bảng» của ma trận AC-4 không phân biệt được hai phép so city**
  Người dùng thấy gì: Nếu sau này một phép kiểm thành phố bị hỏng, bộ đo có thể vẫn báo đạt mà không ai biết.
  Căn cứ: Lệnh hiện vẫn kiểm đúng, không ảnh hưởng dữ liệu, và siết phép đo sau là rẻ.
  file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): không ô nào, không ca nào cấy `manifest.source` lệch tên thư mục**
  Người dùng thấy gì: Nếu phép kiểm tên nguồn bị mất sau này, bản thu ghi sai tên nguồn có thể lọt mà không phép đo nào báo.
  Căn cứ: Hiện lệnh vẫn từ chối đúng, rủi ro chỉ là về sau, và thêm ca đo rất rẻ.
  file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt, không ghim đúng thông điệp): ca (6d) nói thử «files có dòng null» nhưng xanh nhờ một lệch khác**
  Người dùng thấy gì: Nếu phép kiểm danh sách tệp có dòng trống bị hỏng sau này, không phép đo nào phát hiện.
  Căn cứ: Lệnh hiện vẫn kiểm đúng, không ảnh hưởng dữ liệu, sửa ca test sau là rẻ.
  file: `collector/contract/contract.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/22 lỗi rơi vào file không bộ đo nào phủ (_acceptance/so-gioi-han.tsv) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
