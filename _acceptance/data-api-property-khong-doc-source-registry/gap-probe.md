---
slug: data-api-property-khong-doc-source-registry
at: 2026-11-29T12:40:00Z
verdict: findings
p0: 0
p1: 2
p2: 3
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, contract, evals | Dòng giữ đệm suốt đời nói giữ hành vi hôm nay, nhưng danh sách nay đổi theo dữ liệu nạp; middleware không đòi bảng có dòng nên đệm có thể giữ danh sách rỗng suốt đời tiến trình | Cloud tạo bảng danh bạ rỗng trước lượt nạp đầu; một lời gọi giữ [] trong đệm; sau khi nạp, mã nguồn được nhận làm đầu vào và /lookup luôn rỗng tới lần khởi động lại | Ca gọi khi registry_aliases chưa có bí danh ma_nguon, chép bí danh, gọi lại không xoá đệm: ô liet-ma-toa 400, tra-c1 200 C1 | fixed: dòng sổ mới thay dòng giữ đệm (không giữ rỗng, làm tươi 10 phút); thêm AC-2, E2 và ô giu-rong ở AC-4 |
| P1 | evals | Lối danh sách viết tay bị design loại nhưng không eval nào giết được; E2 cũ chỉ đo chuỗi source_registry vắng | Viết tay bốn mã S06, S08, S09, S16 thì 18 ô xanh vì dữ liệu cấy chỉ có S16, S08; nguồn mới lên cloud bị nhận làm đầu vào trong im lặng | Cấy nguồn S98 chỉ có trong test, ô liet-ma-s98 kỳ vọng 400; đối chứng dương trên câu lấy danh sách; ô viet-tay ở chiều đỏ | fixed: AC-1 thêm lời gọi 7 liet-ma-s98 (21 ô); AC-3 đối chứng dương đòi câu DISTINCT source của registry_aliases; AC-4 thêm ô viet-tay |
| P2 | contract, evals | AC-1 chưa buộc xoá đệm trước mỗi trạng thái và gom ô lệch rồi fail một lần | Assert dừng ở ô lệch đầu tiên nên chiều đỏ không bao giờ thấy đủ thông điệp; đệm nóng từ ca trước làm ô rỗng, vắng xanh giả | E1 ghi xoá đệm trước mỗi trạng thái, gom 18 ô, fail một lần in mọi dòng lệch | fixed: AC-1 và E1 ghi rõ xoá đệm trước mỗi trạng thái, gom mọi ô lệch rồi fail một lần; AC-3 xoá đệm trước lời gọi đối chứng |
| P2 | evals | E4 chạy mọi test data-api trên một DB thử trong khi ca AC-1 đổi tên source_registry; không khai chạy nối tiếp | Tệp test khác đọc source_registry đúng lúc bảng bị đổi tên, ra 500 hay xanh giả tuỳ thời điểm | Khai --test-concurrency=1 trong executor dapi_pkr_all | rejected: khoá dapi_pkr_all (và dapi_pkr) đã có --test-concurrency=1; route data-api không còn tệp nào khác đọc source_registry (grep src/) |
| P2 | design, evals | Câu kết quả trên máy thu không đổi chỉ dựa trên lập luận, danh sách từ 17 mã còn 4 | laMaNguon dùng danh sách khác source = ANY thì đầu vào mang mã của 13 nguồn rớt đổi hành vi | Đối chiếu danh sách cũ và mới trên DB máy thu với đầu vào mẫu | rejected: cả hai câu dùng danh sách đều lọc thêm kind = 'ma_nguon', nên mã không có dòng bí danh ma_nguon không khớp dòng nào ở bất kỳ danh sách nào; design §2 ghi rõ điều này; lời gọi 1–6 của AC-1 ở trạng thái co là đối chiếu với kết quả main |
