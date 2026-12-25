# Review findings: thuoc-tinh-can-theo-tung-ma (round 2)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lệnh bù vẫn xét «mã ở hai toà» trên MỌI lần thu S16, trái luật «xét trong lần thu mới nhất của mã ấy» mà DA80 đã áp cho lệnh S16 và trang Danh bạ**
  Người dùng thấy gì: Một mã căn từng bị ghi ở hai toà trong lần thu cũ, nay đã rõ một toà, vẫn bị phần bù số coi là chưa rõ. Căn đó không được bù, và số bù đang có của nó có thể bị rút.
  Căn cứ: Hậu quả có thể làm mất số của căn và người dùng không tự gỡ được, nhưng chưa đo được có bao nhiêu căn rơi vào ca này, nên đáng mở một việc riêng để đo và sửa cho khớp với trang Danh bạ.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: medium
  Đề xuất: new-contract

- **Lệnh bù coi mã chỉ có ở lần thu S16 không giờ là «S16 đã có số», trong khi lệnh S16 bản mới từ chối ghi mã đó**
  Người dùng thấy gì: Nếu có mã căn chỉ xuất hiện ở lần thu không rõ giờ, thuộc tính của căn đó có thể để trống ở cả hai đường ghi, và số bù đang có bị rút với lý do trông bình thường.
  Căn cứ: Hôm nay số đo cho thấy không mã nào rơi vào ca này nên người dùng chưa bị ảnh hưởng, ghi lại thành hạn chế đã biết là đủ.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: low
  Đề xuất: known-limits

- **Lệnh bù coi mã S16 chỉ có ở lần thu không giờ là «S16 đã có số», trong khi lệnh S16 bản mới từ chối ghi các mã đó: ô trống cả hai phía**
  Người dùng thấy gì: Mã căn chỉ có ở lần thu không rõ giờ có thể không bao giờ có số trên màn, và lượt xem trước không cảnh báo là mất số.
  Căn cứ: Đây là lỗi tiềm ẩn, hôm nay không mã nào rơi vào ca này, nên ghi hạn chế đã biết và xem lại khi ca này xuất hiện.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: low
  Đề xuất: known-limits

- **Lệnh bù xét «mã hai toà» trên mọi lần thu S16, trái luật lần thu mới nhất mà lệnh S16 và trang Danh bạ vừa đổi sang**
  Người dùng thấy gì: Căn từng bị ghi ở hai toà trong một lần thu cũ có thể không bao giờ được bù số, và số bù đang có của nó bị rút dù mã đã rõ.
  Căn cứ: Cùng một vấn đề với phát hiện đầu: có nguy cơ mất số mà chưa đo được quy mô, nên gộp chung vào một việc riêng.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: low
  Đề xuất: new-contract

- **Hình dạng 3 (có mặt thay vì quan hệ): bảng «dự án × trường» ở mục 2 của ap.md chỉ được cộng rồi so với cờ trong chính ap.md, không được so với số đo thật**
  Người dùng thấy gì: Bảng số chia theo dự án trong tờ hướng dẫn áp không được máy đối chiếu từng dòng, nên người áp phải tự so bằng mắt và dừng nếu lệch.
  Căn cứ: Tổng số vẫn được kiểm và tờ áp đã yêu cầu người áp so từng dòng, nên rủi ro cho người dùng nhỏ và không lộ dữ liệu.
  file: `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «nhóm lệch tăng không quá 30» không có đối chứng dương, 0 → 0 vẫn xanh**
  Người dùng thấy gì: Phép kiểm việc số bù có làm lệch thêm diện tích danh mục vẫn báo đạt ngay cả khi phần soát không trả ra gì, nên có thể không phát hiện được sự lệch.
  Căn cứ: Mức trước khi ghi vẫn được in cạnh mốc để người đọc nhận ra bất thường, không ảnh hưởng trực tiếp người dùng và bổ sung sau rất rẻ.
  file: `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật

Mục 1 và 4 nói cùng một lỗi; mục 2 và 3 nói cùng một lỗi.

### 1. Mã hai toà ở lệnh bù — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs:80` (medium, nguồn: conventions)

Thiết kế DA80 §2 ghi: mã ở hai toà vẫn loại như DA40, xét trong lần thu mới nhất của mã ấy. `SQL_THEO_MA` + `gopKhoa` (thuoc-tinh-can-s16.mjs) và CTE `khoa` (app/src/lib/ops/thuoc-tinh-can.ts) đã đổi đúng. Ở `tinh()` của lệnh bù, câu dòng 78-80 vẫn là `count(DISTINCT toa) > 1 ... GROUP BY snapshot_id, 1, 2` rồi `bool_or(mo_ho)` trên mọi snapshot. Với ca ZG-1 của DA80-AC-3 (lần 1 hai toà, lần 3 một toà), lệnh S16 ghi số còn lệnh bù đưa căn vào `mo_ho`: căn không được bù, số bù đang sống bị rút với `khong-con-can-cu (mo-ho)`. Đã chạy `doiChieu` với dữ liệu giả: `mo_ho=true` ra 0 ô, `mo_ho=false` ra ô `dat`. `probes/dem-bu.sql` chép nguyên câu cũ nên E8 lệch cùng chiều; ca `mo-ho` của AC-5 chỉ cấy hai toà ở lần thu mới nhất. Chưa đo trên DB máy thu có bao nhiêu mã rơi vào ca này.

### 2. Mã chỉ có ở lần thu không giờ — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs:119` (low, nguồn: conventions)

Lệnh S16 bỏ và đếm mã chỉ có ở lần thu không giờ (`khongGio`), còn câu đọc S16 của lệnh bù (dòng 83-84) xếp `collected_at DESC NULLS LAST` mà không loại lần đó, rồi dòng 119 đưa mọi ô vào `daCo`. Hệ quả: nguồn bù bị chặn, số bù đang sống bị rút với `s16-da-co-so`, và `duTinh` xếp các ô này vào `tra_s16` thay vì ô mất. Trái bảng §7 của quy-uoc-thuoc-tinh-can.md. do-bo-sung-2412.txt đo 0 mã như vậy.

### 3. Mã không giờ, góc nhìn thứ hai — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs:84` (low, nguồn: bugs)

Cùng lỗi với mục 2. Bộ ca DA80-AC-3 chỉ thử lần thu không giờ với lệnh S16, chưa thử với lệnh bù. Cách sửa: thêm `WHERE s.collected_at IS NOT NULL` vào câu đọc, hoặc chỉ thêm vào `daCo` khi mã có giờ thu.

### 4. Mã hai toà, góc nhìn thứ hai — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs:80` (low, nguồn: bugs)

Cùng lỗi với mục 1. ap.md mục 6 dặn người chạy báo giám sát khi thấy lý do `khong-con-can-cu (mo-ho)`. Cách sửa: chỉ xét số toà ở snapshot mới nhất của từng mã, vẫn giữ `mo_ho` của `v_s16_can`.

### 5. Bảng dự án × trường của ap.md — `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.mjs:22` (low, nguồn: measurement)

Dòng 22-23 cộng cột «Ô mới» rồi so với `--du-kien-moi` ở mục 1, cả hai vế đều viết tay trong ap.md. may-thu.mjs chỉ import `cauLui` và `coAp`, không đọc bảng, dù đã có `moiDl` và `bangO` theo dự án × trường. Bảng chia sai dòng mà tổng vẫn 67 sẽ qua cả E8 lẫn E9. Cờ chỉ được kiểm gián tiếp trong biên 5 ô (62 tới 72 đều ghi được).

### 6. Nhóm lệch thiếu đối chứng dương — `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.mjs:194` (low, nguồn: measurement)

Assert duy nhất là `nhomSau - nhomTruoc <= TRAN_NHOM`. `nhomTruoc` (dòng 136) chỉ được in cạnh mốc 32, không bị đòi khác 0; `doiChieuDanhMuc` trả rỗng ở cả hai lần thì vẫn đạt. Không có chiều đỏ chứng minh phép đo nhích lên khi số bù làm lệch nhóm.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
