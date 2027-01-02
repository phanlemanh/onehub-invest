# Review findings: xoa-db-thu-cho-dong-ket-noi (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **that.mjs treo không hạn và không in lỗi khi xoaDbThu (hay bất kỳ await cấp tệp nào) ném lỗi**
    Người dùng thấy gì: Khi việc xoá DB thử hỏng trở lại, bài đo có thể đứng im mãi mà không báo gì. Người chạy phải tự nhận ra và tắt tay, trong lúc đó một chỗ chạy thử bị giữ.
    Căn cứ: Không đụng sản phẩm và không lộ dữ liệu, nhưng đúng lúc cần báo hỏng thì bài đo lại im lặng, nên đáng mở một việc nhỏ riêng, làm chung với mục bài đo có thể báo đạt giả.
    file: `_acceptance/xoa-db-thu-cho-dong-ket-noi/probes/that.mjs`
    severity: medium
    Đề xuất: new-contract

- **luot-thu.sh ghi đè mốc đã commit moc-ca.txt trước khi kiểm vai máy, không xem mã thoát của bước đo mốc**
    Người dùng thấy gì: Nếu chạy lại bước lấy số mốc trên sai máy hoặc lúc máy thử đang hỏng, số mốc đã lưu bị xoá trắng và lần kiểm sau báo hỏng dù mã vẫn đúng.
    Căn cứ: Hậu quả nhẹ vì chỉ báo hỏng nhầm chứ không cho qua nhầm, không mất dữ liệu người dùng, và lấy lại bản mốc đã lưu là xong.
    file: `_acceptance/xoa-db-thu-cho-dong-ket-noi/discovery/luot-thu.sh`
    severity: low
    Đề xuất: known-limits

- **that.mjs nuốt mọi lỗi của chính phép đo: thoát 0 mà không chạy phép nào, hoặc treo vô hạn**
    Người dùng thấy gì: Bài đo có thể báo đạt dù chưa đo gì, ví dụ khi không nối được cơ sở dữ liệu, hoặc đứng im không báo lỗi. Người duyệt có thể tin vào một kết quả đạt không có thật.
    Căn cứ: Không đụng sản phẩm hay dữ liệu, nhưng mức nặng vì làm yếu bằng chứng dùng để ký, nên cần xem số đo thật đã in ra trước khi tin kết quả đạt và nên sửa bằng một việc riêng sớm.
    file: `_acceptance/xoa-db-thu-cho-dong-ket-noi/probes/that.mjs`
    severity: high
    Đề xuất: new-contract

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
