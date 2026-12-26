# Review findings: do-xa-cu-nhanh (round 1)

## Trong hợp đồng

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): px1-do.sh chỉ đòi hai cây in giống nhau, không có cây cấy hỏng** — `_acceptance/do-xa-cu-nhanh/probes/px1-do.sh:20` · medium · AC: AC-6
  Phép quyết định duy nhất của E10 là `diff cu.txt moi.txt` cộng `cmp cu.ma moi.ma`, tức «không thấy khác». Script chỉ kiểm thêm rằng bảng có dòng `tổng |` (dòng 18) và hai tệp dvhc.mjs khác nhau (dòng 13). Không có lượt nào chạy hàm dò hỏng để chứng bảng này đổi khi hàm sai, dù AC-6 ghi «cây cấy hàm dò hỏng phải cho kết quả khác» và px1-cu.sh có một cây như vậy.  Số đã lưu cho thấy thước có thể mù. Dòng tổng ở discovery/px1-cu-hai-cay-2512.txt là `234679 | 230056 | 226172 | 3884 | 9 | 0 | 0 | 0`, cột cuối «mới qua bí danh» bằng 0. Lượt dựng tin thật cũng có 0 lần ra xã qua hàm này (chay-thu-2512.txt). Với dữ liệu ấy, một hàm luôn trả null nhiều khả năng cũng in đúng bảng này, và E10 vẫn báo ĐẠT.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Cây «cấy hỏng» của px1-cu.sh dựng từ mã cũ f173b6062, trong khi E9 và chú thích đầu tệp ghi là cây của vòng**
  Người dùng thấy gì: Bản đối chứng cố ý làm hỏng được dựng trên mã trước vòng, không phải mã mới như hồ sơ ghi. Người dùng không thấy gì khác, chỉ bằng chứng khó tin hơn khi đọc lại.
  Căn cứ: Hậu quả nhẹ, không ảnh hưởng dữ liệu hay màn hình người dùng, chỉ cần ghi rõ để người đọc hồ sơ không hiểu nhầm.
  file: `_acceptance/do-xa-cu-nhanh/probes/px1-cu.sh`
  severity: low
  Đề xuất: known-limits

- **E3 không khai `pipeline/data/dvhc/**` trong paths dù test ghim cứng số đếm của dữ liệu ấy**
  Người dùng thấy gì: Khi danh bạ phường xã được cập nhật, bằng chứng về việc dò tên xã cũ không tự được đánh dấu là đã cũ, nên có thể không ai chạy lại phép kiểm.
  Căn cứ: Chỉ tác động khi danh bạ đổi sau này, không làm sai dữ liệu hôm nay và bổ sung sau thì rẻ.
  file: `_acceptance/do-xa-cu-nhanh/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **E1, E2, E4, E5, E10 và E8 không khai chính script đo hay đầu ra gốc trong paths**
  Người dùng thấy gì: Nếu ai đó nới thước đo sau khi đã chấm, hồ sơ vẫn coi kết quả cũ là còn mới.
  Căn cứ: Không chạm tới người dùng hay dữ liệu, chỉ là kỷ luật hồ sơ và sửa sau rẻ.
  file: `_acceptance/do-xa-cu-nhanh/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Lệnh kiểm sau gộp báo đạt (thoát 0) khi chưa lượt dựng tin nào chạy bằng mã mới**
  Người dùng thấy gì: Người áp có thể được báo «đạt» trong khi bảng tin chưa được dựng lại lần nào bằng cách dò mới, nên một lỗi gắn sai khu vực chưa lộ ra đã bị coi là kiểm xong.
  Căn cứ: Rủi ro vừa: chỉ xảy ra khi lượt nạp đầu bị bỏ, người áp tránh được bằng cách xác nhận lượt dựng tin đã chạy rồi kiểm lại, nhưng nên được người ký biết rõ.
  file: `_acceptance/do-xa-cu-nhanh/probes/sau-gop.mjs`
  severity: medium
  Đề xuất: known-limits

- **Script đo ở discovery nay so hàm mới với hàm mới mà vẫn in «LỆCH 0»**
  Người dùng thấy gì: Ai chạy lại công cụ khảo sát cũ sẽ thấy báo «không lệch» dù thực ra nó không còn so gì. Người dùng sản phẩm không bị ảnh hưởng.
  Căn cứ: Số đã ghi vẫn đúng và phép chấm chính thức không dựa vào công cụ này.
  file: `_acceptance/do-xa-cu-nhanh/discovery/moi-ten.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): --tu-kiem của px1-cu-doc.mjs tự dựng TAP, không lấy từ bộ in TAP của node**
  Người dùng thấy gì: Công cụ đọc kết quả kiểm có thể báo trượt oan khi danh sách kết quả quá dài, khiến người chấm phải xem lại bằng tay. Người dùng sản phẩm không bị ảnh hưởng.
  Căn cứ: Sai về phía báo trượt nên không để lọt lỗi vì độ dài, không mất hay lộ dữ liệu.
  file: `_acceptance/do-xa-cu-nhanh/probes/px1-cu-doc.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «không sửa câu kiểm nào» của PX1 chỉ được so ở một tệp**
  Người dùng thấy gì: Hồ sơ hứa không sửa câu kiểm nào của đợt trước nhưng chỉ tự đối chiếu một phần. Hiện không câu kiểm nào bị sửa nên người dùng không bị ảnh hưởng.
  Căn cứ: Lời hứa đang đúng trên thực tế, chỗ thiếu chỉ là phần tự chứng và bổ sung sau rẻ.
  file: `_acceptance/do-xa-cu-nhanh/evals.yaml`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/do-xa-cu-nhanh/evals.yaml, _acceptance/do-xa-cu-nhanh/discovery/moi-ten.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
