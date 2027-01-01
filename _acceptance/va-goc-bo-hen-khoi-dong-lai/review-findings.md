# Review findings — va-goc-bo-hen-khoi-dong-lai (vòng 4)

## Trong hợp đồng

- **ap.md mục 2 ghi con số 221 ô vào lượt đo 17:35–17:38 ngày 30/12, trong khi lượt đó đo bảng 246 ô** — `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md:83` · medium · AC: AC-6
  Đầu mục 2 khai sáu chế độ chạy «trên đúng tệp vá cuối, tệp ra ghi 17:35–17:38 ngày 30/12», ở commit 4907d347c. Dòng 83 lại dẫn câu máy in «bảng mốc × việc xen vào đạt: 221 ô, ô nào việc xen vào cũng xảy ra thật, ô nào cũng đỏ được».  Bảng 221 ô và câu in ấy (bang.ts, dem.mjs) chỉ có từ commit 47cfc8190, lúc 04:36 ngày 31/12. Bản ap.md ở 4907d347c và cb4e5515b (17:45 ngày 30/12) ghi «246 ô, ô nào cũng đỏ được». Commit 47cfc8190 thay con số và câu trích, nhưng giữ nguyên giờ đo và sha. Cùng commit ấy còn sửa dien-tap.sh, nhat-ky.test.ts, khung.ts, mang-gia.ts, cai.sh và lui.sh, nên số của `mat-phien`, `nhat-ky` và `dien-tap` trong mục này không còn là số của bộ đo hiện tại chạy lúc 17:35.  AGENTS.md đòi hồ sơ áp có «số chạy thử» thật, vì chữ ký Cổng Bằng chứng dựa vào năm thứ trong hồ sơ. Ở đây một câu đầu ra được gán cho lượt chạy không thể in ra nó. Cần ghi giờ và sha của lượt đo đã thật sự in «221 ô», hoặc tách số cũ và số mới.
- **ap.md mục 2 gán kết quả «221 ô» cho lượt đo 17:35–17:38 ngày 30/12, lúc bảng thử còn 246 ô** — `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md:83` · low · AC: AC-6
  Mục 2 «Số chạy thử» mở bằng câu «Sáu chế độ trên đúng tệp vá cuối, tệp ra ghi 17:35–17:38 ngày 30/12, mọi chế độ thoát 0» (dòng 71, commit cb4e5515b, 30/12 17:45). Dòng 83 lại trích đầu ra «bảng mốc × việc xen vào đạt: 221 ô, ô nào việc xen vào cũng xảy ra thật». git blame cho thấy dòng 83 do commit 47cfc8190 sửa lúc 04:36 ngày 31/12, tức khoảng 11 giờ sau lượt đo đã ghi. Theo sổ quyết định dòng 40 và 41, bảng chỉ giảm từ 246 xuống 221 ô vào thời điểm đó (30/12 21:28Z). Lượt 17:35–17:38 vì vậy không thể in ra câu này.  Phép đo và script cũng đổi trong cùng commit 47cfc8190 (bang.ts, nhat-ky.test.ts, cai.sh, lui.sh, dien-tap.sh), nên kết quả mat-phien, nhat-ky và dien-tap ghi ở mục 2 không phải của bộ đo hiện tại. Lượt chấm gần nhất có trong run-log.jsonl là vòng 3 trên sha 2c3c0e332 (30/12 15:29Z), cũng trước lần sửa này.  Hậu quả: «số chạy thử» là một trong năm thứ bắt buộc của hồ sơ áp và là mốc để so sau khi cài, nhưng giờ đo và số đo ghi ở đây không cùng một lượt. Cách sửa: chạy lại các chế độ bị ảnh hưởng rồi ghi giờ của lượt mới, hoặc ghi rõ dòng nào đo ở lượt nào. Tệp vá không đổi (sha256 9a5d84b3… vẫn khớp), nên đây là lỗi nguồn gốc số liệu, không phải lỗi hành vi của bản vá.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 (không ghim thông điệp): chốt «ô nào cũng đỏ được» nhận nhầm câu đỏ, nên ở 60/221 ô phép đòi về kết luận của chính ô chưa từng được chứng là đỏ được**
  Người dùng thấy gì: Bộ thử nói mọi tình huống đều đã được chứng minh là bắt được lỗi, nhưng với một phần tình huống phiên đã chết thì chưa chứng minh được là sẽ bắt được việc kênh báo nhầm còn đăng nhập. Chưa thấy người dùng bị ảnh hưởng ngay.
  Căn cứ: Đây là khoảng trống của bộ thử chứ chưa phải lỗi đã thấy ở kênh, không mất hay lộ dữ liệu, nên ghi lại thành hạn chế đã biết là đủ.
  file: `collector/openclaw/tests/hoi-phien/dem.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng ô rỗng): 40 ô «quét QR xong» trả phép kiểm dấu vết rỗng; 3 ô «phiên mới rớt mạng ngay» lúc kết nối đang sống không hề có việc ghi trên nhãn**
  Người dùng thấy gì: Một số tình huống quét lại mã đăng nhập được đếm là đã thử đủ, nhưng có vài tình huống thực ra không diễn ra đúng như tên gọi. Người dùng có thể tin kênh đã được thử kỹ hơn thực tế.
  Căn cứ: Chỉ ảnh hưởng độ tin của bộ thử ở vài tình huống hiếm, không mất hay lộ dữ liệu, và nếu kênh báo mất phiên thì quét lại mã là gỡ được.
  file: `collector/openclaw/tests/hoi-phien/bang.ts`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
