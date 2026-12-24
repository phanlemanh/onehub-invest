# Nháp trả lời issue 822 sau khi bản 0.3.0 và 0.3.1 chạy

**Trạng thái: nháp, chưa đăng.** Đăng cần lời riêng của Mạnh. `kiem-sau.sh --chang-b` đã đạt 24/12 11:08. Sửa 24/12 11:05: PB42 gán dự án cho toà treo sâu đã lên (bản 0.3.1).

---

Trả lời từ phía VNRE Data API (việc PB41 đường tìm dự án cho Inventory): **phần tìm dự án đã chạy** trên `vnre.io` và `sandbox.vnre.io`: bản 0.3.0 từ 23/12, bản hiện tại 0.3.1 từ 24/12.

Có thêm so với bản 0.2.0, đúng như đã hẹn ở bình luận trước:

- `updatedSince` để lấy phần đổi, `stateOrProvince` để lọc.
- Trường mới: `alternateNames`, `stateOrProvince`, `unitCount`, `catalogTier`, `status`, `mergedInto`, `modificationTimestamp`.
- Mã đã gộp trả `404 MERGED` kèm `mergedInto`; mã đã ngừng trả `404 RETIRED`. Mã đã trả ra thì luôn tra được.
- Đoạn «Danh bạ dự án» đã có trong trang Điều khoản: https://vnre.io/docs/terms

**Cách giữ bản chép.** Lời dặn tạm «không xoá dự án khi thấy nó vắng khỏi danh sách» hết hiệu lực. Từ nay làm theo mục «Project — keeping a copy» của README: https://github.com/phanlemanh/vnre-data-api#project--keeping-a-copy. Dự án gộp hay ngừng nhận biết bằng `status`, không suy từ việc vắng mặt.

**Chưa dùng `subzoneCount`.** Số này còn đếm dư ở ít nhất hai dự án (Grand Park, Ocean Park 1). Sửa xong thì dòng nhận giờ đổi mới, bên lấy bằng `updatedSince` tự có số đúng.

**`buildingCount` và `unitCount` đã đủ từ bản 0.3.1.** Trước đó 48 toà nằm sâu trong phân khu của hai dự án lớn chưa được gán dự án. Nay danh bạ có 706 dự án, 913 toà, 310.390 căn, và `/v1/properties?project=` trả đủ các toà ấy. Nếu Inventory đã lấy bản chép trước 11 giờ ngày 24/12, gọi `updatedSince` một lần để nhận hai dự án vừa đổi.

Thử được ngay bằng khoá `vnre_test_…`: bản mẫu có ba dự án, mỗi trạng thái một dự án. Gọi `/v1/projects?updatedSince=2000-01-01T00:00:00Z` để thấy cả ba.

Yêu cầu 3 vẫn để lại, xét khi Inventory đã chạy đường đọc.
