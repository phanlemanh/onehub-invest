# Review findings: chuan-dau-ra-moi-dem (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **moi-dem.mjs cho ghi dòng thật vào DB máy thu bằng tệp mức chuẩn tuỳ ý (--muc-chuan), không chặn như --now**
  Người dùng thấy gì: Người vận hành gõ tay với một bộ mức chưa duyệt vẫn ghi đè được kết quả đạt hay không đạt của hôm nay trên máy thật, và nhìn dòng kết quả không biết nó được đo bằng mức khác. Số ngày liền đạt chuẩn khi đó có thể sai.
  Căn cứ: Chỉ xảy ra khi người vận hành cố ý gõ tay, lượt tự động hằng ngày không bị ảnh hưởng và không lộ dữ liệu; đo lại bằng mức đúng trong cùng ngày là gỡ được, nên ghi thành hạn chế đã biết.
  file: `scripts/chuan-dau-ra/moi-dem.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): E11 chỉ so «dòng kho-luot-thu không đổi» tại điểm nghỉ, nên bản mới thôi gọi hay thôi ghi bước NK2 vẫn xanh**
  Người dùng thấy gì: Phép kiểm hiện không phát hiện được nếu một lần sửa làm bước đo cũ về kho lượt thu ngừng ghi số mỗi ngày. Người vận hành có thể thấy số cũ đứng yên mà bộ nghiệm thu vẫn báo đạt.
  Căn cứ: Đây là lỗ hổng của phép kiểm chứ chưa phải lỗi người dùng đang gặp, không mất hay lộ dữ liệu; nêu rõ cho người ký biết rằng lời hứa bước cũ giữ nguyên chưa được chứng đủ.
  file: `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
