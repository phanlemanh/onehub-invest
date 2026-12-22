# Review findings: chan-tin-anh-len-cloud (vòng 2)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Sổ giới hạn vẫn ghi may-1, may-2 là giới hạn còn sống dù vòng 2 đã nâng chúng thành AC-10 và đã sửa**
  Người dùng thấy gì: Thẻ ký ở Cổng Bằng chứng có thể vẫn báo hai giới hạn là còn tồn tại, dù chúng đã được sửa trong vòng này. Người ký có thể hiểu nhầm là còn hai chỗ yếu chưa xử lý, hoặc về sau hai dòng này bị tính là quá hạn.
  Căn cứ: Chỉ làm sai chữ trên thẻ ký chứ không làm mất hay lộ dữ liệu của ai, người ký đọc ghi chú là hiểu, và việc đóng hai dòng sổ là việc nhỏ, rẻ, làm sau lúc nào cũng được.
  file: `_acceptance/so-gioi-han.tsv`
  severity: medium
  Đề xuất: known-limits

- **Lệnh xoá không lùi được không chặn `--dich supabase` khi DATABASE_URL trỏ DB không phải máy thu (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu người chạy lệnh dọn ảnh trỏ nhầm vào một bản chép cũ của dữ liệu trong khi vẫn nối thùng ảnh công khai thật, ảnh có thể bị xoá trên thùng mà dữ liệu thật vẫn còn trỏ tới chúng. Ảnh của tin thường khi đó sẽ hiện hỏng.
  Căn cứ: Chỉ xảy ra khi người chạy cấu hình sai và có cờ lời Mạnh, nhưng ảnh đã xoá khỏi thùng thì không lấy lại được.
  file: `pipeline/scripts/don-anh-tin-anh.mjs`
  severity: medium
  Đề xuất: known-limits

- **`xoa()` của đích supabase nuốt lỗi đọc thân và coi mọi HTTP 404 là «tệp không có»; lượt `--tiep` sai đích vẫn thoát 0 (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu địa chỉ thùng ảnh cấu hình sai, lệnh dọn có thể báo đã xong dù chưa xoá tệp nào, nên ảnh của tin ảnh vẫn mở được công khai trong khi các phép kiểm đều báo đạt.
  Căn cứ: Chỉ xảy ra khi cấu hình sai và người chạy kiểm bằng mắt vẫn phát hiện được, nhưng bị báo xong nhầm thì ảnh lộ ra ngoài mà không ai hay.
  file: `pipeline/lib/day-anh.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: sổ băm đồng bộ của cửa (c) lệnh dọn không đi qua bộ ghi thật (r1)**
  Người dùng thấy gì: Nếu sau này cách ghi sổ đồng bộ đổi khuôn, lệnh dọn có thể không nhận ra dòng tin ảnh còn trên cloud và vẫn xoá ảnh, mà bộ test hiện tại không báo.
  Căn cứ: Chưa gây hại hôm nay, chỉ là lưới an toàn có thể thủng khi code đổi; thêm ca vòng kín sau này không đắt.
  file: `pipeline/tests/tin-anh-len-cloud.itest.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Không có.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
