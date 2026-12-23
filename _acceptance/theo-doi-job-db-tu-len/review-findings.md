# Review findings: theo-doi-job-db-tu-len (round 2)

## Trong hợp đồng

- **Bỏ sót phiên launchd mới (và job hỏng) khi các lượt đầu của phiên không tới được xetJob mà phiên trước ngắn** — `scripts/lib/canh-bao/xet-job.mjs:58` · low · AC: AC-2
  nhanPhienMoi chỉ coi là phiên mới khi số lượt của bộ đẩy <= tt.luotDay (hoặc < khi người gõ tay). Giả định ngầm là lượt đầu của phiên mới luôn so được mốc. Thực tế số lượt launchd vẫn tăng ở những lượt không ghi mốc: canh-bao-day.mjs trả về sớm mã 4 khi gh lỗi (mạng chưa lên lúc vừa đăng nhập), nhường lượt vì tệp khoá dưới 15 phút còn sót sau khi máy sập, soát tầng A chặn (mã 3), hoặc nhánh moPhien khi launchctl print lỗi.  Nếu số lượt của phiên mới đã vượt luotDay trước lần đọc được đầu tiên thì phienMoi = false. Lúc đó st.xong của colima-tu-len vẫn là 1, d.xong cũng là 1, nên ketCuc trả null. Lượt hỏng bị im lặng suốt phiên, không có dòng WARN nào.  Đã chạy lại bằng xetJob thật. Phiên trước có luotDay=2 và colima 1 lượt mã 0. Phiên mới colima 1 lượt mã 1: - lượt bộ đẩy đầu tiên xét được là số 2: mở job-fail:colima-tu-len; - lượt đầu tiên xét được là số 3 (hai lượt trước lỗi gh): không mở, và sau 20 lượt vẫn không mở.  Điều kiện để gặp: phiên trước có số lượt bộ đẩy ít hơn số thứ tự của lượt đầu tiên xét được, tức là máy khởi động lại hai lần liền trong vài lượt 5 phút. Hiếm, nhưng đó là lúc DB dễ không lên nhất. Ca này trái với AC-2 và không nằm trong mục giới hạn của design. Bộ test «lượt đầu không so được mốc» không bắt được vì phiên trước luôn chạy 4 lượt và chỉ mù tối đa 2 lượt.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Chạy lại `cai.mjs cai` theo runbook bị hiểu là phiên launchd mới: lượt đỏ cũ bị đếm lần hai và mở issue nhầm**
  Người dùng thấy gì: Sau khi người vận hành cài lại bộ cảnh báo theo tài liệu hướng dẫn, một lần hỏng cũ có thể bị tính thêm lần nữa và mở một cảnh báo mới dù không có gì vừa hỏng.
  Căn cứ: Hậu quả là báo nhầm, không mất hay lộ dữ liệu, chỉ xảy ra khi có người chủ động cài lại, và hợp đồng đã để việc nạp lại riêng một tác vụ ngoài phạm vi; nên ghi rõ để người trực biết.
  file: `scripts/lib/canh-bao/xet-job.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, thiếu ma trận toàn phần): fixture HT82 bỏ nhatKy của mọi job, nên nhánh !phienMoi của soXong không có ca nào đo**
  Người dùng thấy gì: Hiện người dùng chưa gặp gì; nhưng nếu sau này phần này bị sửa hỏng, bộ kiểm tra không phát hiện và người trực có thể nhận cảnh báo nhầm sau khi máy khởi động lại.
  Căn cứ: Hành vi đang chạy là đúng, không đụng dữ liệu, rủi ro chỉ nằm ở lần sửa sau và bổ sung phép kiểm khi đó tốn ít công.
  file: `scripts/canh-bao-bang-job.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion đỏ không ghim thông điệp): các ô «đỏ» của E9 nhận bất kỳ ERR_ASSERTION nào**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng trực tiếp; bằng chứng rằng bài kiểm vẫn báo đỏ đúng lý do yếu hơn mức nó tự nhận, vì một lỗi khác cũng được tính là đạt.
  Căn cứ: Chỉ ảnh hưởng độ tin của bằng chứng nghiệm thu, không đụng sản phẩm đang chạy hay dữ liệu, và các ô đối chứng xanh làm rủi ro thấp.
  file: `_acceptance/theo-doi-job-db-tu-len/rang/ca-so-luot-chay.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
