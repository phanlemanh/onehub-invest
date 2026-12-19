# s06-duoi-test-chap-chon — thiết kế

Hồ sơ: `_acceptance/s06-duoi-test-chap-chon/`. PR 678 (nhánh `test/s06-duoi-chap-chon`).

## Vấn đề

Ca «lỗi mạng → thử lại» của `pipeline/scripts/collect-s06-duoi.test.mjs` đỏ một lần trên CI (PR 669). Bộ thu nghỉ trước mỗi lời
gọi `2000 + floor(random × 2000)` ms và lùi `1500 × lần thử` sau mỗi lời hỏng. Hàm `luiThuLai` của test lọc các lần ngủ có giá trị
1500 hoặc 3000, nên lần nghỉ trước lời rơi đúng 3000 ms bị đếm là lần lùi (xác suất 1 − 0,9995³ ≈ 0,15% mỗi lượt).

## Cách sửa (commit 9beb95fca của phiên ZT, chỉ tệp test)

- Nguồn giả ghi mỗi lần ngủ kèm dấu «ngay sau một lời gọi»; `luiThuLai` lấy theo vị trí, không theo giá trị.
- Nguồn giả tiêm `ngauNhien` cố định (mặc định 0), nhận giá trị truyền vào; tệp test thôi phụ thuộc `Math.random` thật.
- Thêm ca tái tạo CI: ép 0,5 → mọi lần nghỉ trước lời đúng 3000 ms, vẫn đúng hai lần lùi; 429 không thử lại.

## Phép đo

Một tệp `probes/do.mjs`, chép `pipeline/` ở HEAD ra thư mục tạm (không ghi vào cây kho, không DB, không mạng):

- `--lap 30`: hồi quy tổng ca — chạy tệp test 30 lần, mỗi lần đòi 56 qua · 0 đỏ · 5 bỏ qua. Tự kiểm trước: bản cũ dưới ép 0,5 phải bị đếm là đỏ.
- `--ca`: ba ca có tên ✔ ở HEAD; cấy hàm lọc theo giá trị vào bản chép thì đúng ca tái tạo ✖ với thông điệp ghim.
- `--ep-cu`: preload `Math.random = () => 0,5`. Bản cũ (blob 4cf355a0d) đỏ đúng hai ca cùng cơ chế lỗi CI, dãy lùi ghim; HEAD dưới cùng phép ép xanh (đối chứng — tệp mới không đọc `Math.random`).

Lặp với số ngẫu nhiên thật không bắt được bản cũ (0,15% mỗi lượt), nên chiều đỏ dùng phép ép tất định.

## Vì sao hồ sơ riêng

Tệp test là `paths` của hồ sơ đã ký `s06-thu-duoi-do`, nhưng ghim lại hồ sơ đó đỏ ở E8 (phép đo phạm vi nhánh gốc). Sửa evals của hồ
sơ đã ký cần lời Mạnh. GS phán 04/12: dựng hồ sơ T2 riêng, hồ sơ cũ không đổi.
