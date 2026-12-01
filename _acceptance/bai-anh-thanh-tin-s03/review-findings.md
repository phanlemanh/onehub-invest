# Review findings: bai-anh-thanh-tin-s03 (round 4)

## Trong hợp đồng

- **AC-11 coi nháp model-đối-model là đáp án đúng: 92/100 dòng là 'nhap-may' và do-dung.mjs không kiểm cột ghi_chu**
  AC: AC-11
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs:28`
  severity: medium
  source: bugs
  detail: Trong mau-do-dung.csv, ghi_chu có 92 dòng 'nhap-may' và chỉ 8 dòng 'manh-cham'. Các dòng 'nhap-may' do nhap-nhan.mts điền tự động bằng soTruong(tin, doc_*): so tin với lần đọc lại của một model khác (glm-5.3-flash). Không có ai so với ảnh gốc. cham() chỉ kiểm mỗi ô chấm thuộc {dung, sai, khong-co}, không nhìn ghi_chu, nên nháp máy được tính như người đã chấm. Vì vậy cận trên Wilson 10% (tiêu chí cho ngưỡng luật 7, GT9) thực ra đo mức hai model khớp nhau, không đo tỉ lệ tin sai so với ảnh. Hai model cùng đọc sai một ảnh vẫn ra 'dung'. Một ví dụ cho thấy nháp không phải đáp án: dòng 1 có diện tích tin 70.4, lần đọc lại 63.8, người chấm ghi 'dung'. Nếu để soTruong tự chấm với lệch nhỏ thì dòng này đã ra 'sai'. Tức là nháp và người chấm cho kết quả khác nhau, mà bộ chấm vẫn coi chúng ngang hàng. Cách sửa: dòng có ghi_chu = 'nhap-may' (chưa có người xác nhận) phải làm bộ chấm đỏ, hoặc tách số đo chỉ trên các dòng người đã chấm.
  rationale: AC-11 đòi đối chiếu 100 tin với ảnh gốc; 92 dòng chỉ là nháp model so model nên con số cận trên Wilson không đo điều AC hứa.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phòng ngủ do model đọc từ ảnh được ghi phát biểu với method «parser», evidence_tier «observed»**
  Người dùng thấy gì: Số phòng ngủ do model đọc từ ảnh được ghi trong hồ sơ như thể máy đọc chữ rút ra. Người dùng không thấy khác biệt trên màn, nhưng người soát nguồn gốc dữ liệu sẽ không phân biệt được hai loại.
  Căn cứ: Không làm sai số hiển thị cho người dùng, sổ dấu vết riêng vẫn ghi model đã đọc, sửa sau vẫn rẻ vì chỉ đổi nhãn xuất xứ.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **db.sh: set -euo pipefail làm thoát ngay khi node test đỏ, nên KQ=${PIPESTATUS[0]} và thông điệp ĐỎ không bao giờ chạy**
  Người dùng thấy gì: Khi bộ kiểm tra đỏ, người vận hành vẫn thấy đỏ nhưng mất dòng giải thích ca nào hỏng. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng người chạy kiểm tra, kết quả đỏ vẫn hiện đúng nên không lọt lỗi, chi phí sửa nhỏ nhưng lợi ích cũng nhỏ.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/db.sh`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): dot-bien.mjs coi mọi lần ca đỏ là đột biến bị bắt**
  Người dùng thấy gì: Bước thử đột biến có thể báo đã bắt lỗi dù ca đỏ vì lý do khác, nên độ tin cậy của bộ kiểm tra thấp hơn lời hứa. Tính năng cho người dùng không đổi.
  Căn cứ: Không làm sai dữ liệu của người dùng, chỉ làm bằng chứng kiểm thử yếu hơn, và hợp đồng đã ghi nhận phần yếu này.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/dot-bien.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 3 (assert «có mặt» thay cho QUAN HỆ): do-dung.mjs không kiểm được «100 tin do hạt cố định chọn»**
  Người dùng thấy gì: Bộ kiểm không chứng minh được 100 tin mẫu đúng là 100 tin chọn theo hạt cố định, nên mẫu có thể bị chọn tay mà không bị phát hiện. Người ký vẫn phải tự tin vào cách lấy mẫu.
  Căn cứ: Đã được Mạnh duyệt như giới hạn đã biết khi thu phạm vi, không làm lộ hay mất dữ liệu, và mẫu sinh bằng mã cố định nên rủi ro thấp.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/bai-anh-thanh-tin-s03/probes/db.sh, _acceptance/bai-anh-thanh-tin-s03/probes/dot-bien.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
