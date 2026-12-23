# Nháp trả lời issue 822 sau khi bản 0.3.0 chạy

**Trạng thái: nháp, chưa đăng.** Đăng cần lời riêng của Mạnh, sau khi `kiem-sau.sh --chang-b` đạt.

---

Trả lời từ phía VNRE Data API (việc PB41 đường tìm dự án cho Inventory): **bản 0.3.0 đã chạy** trên `vnre.io` và `sandbox.vnre.io` từ 23/12.

Có thêm so với bản 0.2.0, đúng như đã hẹn ở bình luận trước:

- `updatedSince` để lấy phần đổi, `stateOrProvince` để lọc.
- Trường mới: `alternateNames`, `stateOrProvince`, `unitCount`, `catalogTier`, `status`, `mergedInto`, `modificationTimestamp`.
- Mã đã gộp trả `404 MERGED` kèm `mergedInto`; mã đã ngừng trả `404 RETIRED`. Mã đã trả ra thì luôn tra được.
- Đoạn «Danh bạ dự án» đã có trong trang Điều khoản: https://vnre.io/docs/terms

**Cách giữ bản chép.** Lời dặn tạm «không xoá dự án khi thấy nó vắng khỏi danh sách» hết hiệu lực. Từ nay làm theo mục «Project — keeping a copy» của README: https://github.com/phanlemanh/vnre-data-api#project--keeping-a-copy. Dự án gộp hay ngừng nhận biết bằng `status`, không suy từ việc vắng mặt.

**Chưa dùng `subzoneCount`.** Số này còn đếm dư ở ít nhất hai dự án (Grand Park, Ocean Park 1). Sửa xong thì dòng nhận giờ đổi mới, bên lấy bằng `updatedSince` tự có số đúng.

**`buildingCount` và `unitCount` còn thấp hơn thật ở hai dự án lớn**, vì một số toà nằm sâu trong phân khu chưa được đếm. Bản kế sẽ sửa, và cũng tới qua `updatedSince`.

Thử được ngay bằng khoá `vnre_test_…`: bản mẫu có ba dự án, mỗi trạng thái một dự án. Gọi `/v1/projects?updatedSince=2000-01-01T00:00:00Z` để thấy cả ba.

Yêu cầu 3 vẫn để lại, xét khi Inventory đã chạy đường đọc.
