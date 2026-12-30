# Review findings: chuan-dau-ra-moi-dem (round 3)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **moi-dem.mjs --ghi-lai ghi dòng thật vào DB máy thu theo tệp mức chuẩn hay kho bản thu tuỳ ý (--muc-chuan, --goc, --goc-so), không chặn như --now và không để dấu trong dòng**
  Người dùng thấy gì: Người vận hành gõ tay lệnh ghi lại kèm một bộ mức chuẩn chưa duyệt thì kết quả hôm nay bị thay bằng số đo theo mức lạ. Bảng kiểm chất lượng và số ngày đạt liền không cho biết điều đó.
  Căn cứ: Chỉ xảy ra khi người vận hành cố ý gõ tuỳ chọn hiếm dùng, lượt tự chạy hằng ngày không đi đường này, đo lại đúng cách là sửa được dòng của hôm nay, và hạn chế này đã được ghi nhận từ lượt trước.
  file: `scripts/chuan-dau-ra/moi-dem.mjs`
  severity: low
  Đề xuất: known-limits

- **E11 tự đỏ sau khi C2 chạy thật: phép đo đòi DB chép chưa có dòng scorecard nào**
  Người dùng thấy gì: Người dùng không thấy gì khác. Sau khi tính năng chạy thật, lượt kiểm lại hồ sơ này sẽ báo hỏng dù sản phẩm vẫn đúng.
  Căn cứ: Không mất hay lộ dữ liệu và không đụng tới số trên màn; phiền toái chỉ ở lần kiểm lại sau triển khai, sửa phép kiểm khá rẻ nên người ký có thể cân nhắc sửa sớm.
  file: `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert giá trị có mặt, lời hứa là quan hệ): E2 hứa «số lượt» của volume khác «số bản», nhưng mọi dữ liệu thử đều có runs = snapshots**
  Người dùng thấy gì: Hiện số lượt thu được ghi đúng. Nếu sau này ai sửa làm số lượt bị đếm thành số bản thu thì bộ kiểm không phát hiện, và biểu đồ số thu sẽ hiện sai.
  Căn cứ: Người dùng chưa gặp sai lệch nào, không mất hay lộ dữ liệu, và bổ sung một ca thử về sau rất rẻ.
  file: `scripts/chuan-dau-ra-moi-dem.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E2 nói bảng phần đo «của từng nguồn (thước đủ, kênh nhịp…)», nhưng hai kênh của S06, hai thước và một loại trần không có assert số nào**
  Người dùng thấy gì: Chưa thấy số nào sai. Một vài số đo chi tiết của vài nguồn chưa được bộ kiểm canh, nên nếu sau này bị gán nhầm mà kết luận đạt hay không đạt giữ nguyên thì không ai được báo.
  Căn cứ: Kết luận từng nguồn vẫn được kiểm và số thật đã được đối chiếu một lần, không mất hay lộ dữ liệu, bổ sung sau rẻ.
  file: `scripts/chuan-dau-ra-moi-dem.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): E11 chỉ chứng «dòng kho-luot-thu và do3-* không đổi» ở điểm nghỉ, nên bản mới thôi gọi bước NK2 vẫn xanh**
  Người dùng thấy gì: Hiện các bước đo cũ vẫn chạy. Nếu một lần sửa sau làm mất một bước đo cũ thì phép kiểm của hồ sơ này vẫn báo đạt, và số của bước đó ngừng cập nhật mà không ai được báo từ phép kiểm này.
  Căn cứ: Chưa có hỏng thật, đã được soát tay một lần và đã ghi nhận từ lượt trước; không mất hay lộ dữ liệu, bổ sung phép đối chứng sau này không tốn nhiều.
  file: `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
