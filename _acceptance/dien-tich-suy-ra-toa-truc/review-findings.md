# Review findings — dien-tich-suy-ra-toa-truc, vòng 5 (7a5cb6e96)

Soát bằng tác tử context sạch (cham-lenh), 05/12. Tầng A: không lộ.

## Ngoài hợp đồng — người quyết ở Gate 2

- **Lỗ paths của evals.yaml**
  Người dùng thấy gì: không thấy gì trên màn; nhưng khi các tệp eval chạy tới mà paths chưa khai bị sửa, vòng ghim lại không biết phải chạy lại eval nào, nên số cũ có thể đi tiếp mà không ai đo lại.
  Căn cứ: E1/E2/E4/E5/E7/E8 thiếu db-thu.sh, ci-db-init.mjs, lib/ghep-tin-*-ghi.mjs, migration 113/114/117/131/138, 154 và lui-154, transform-zalo.mjs; E2/E5/E6 thiếu lib/dien-tich-suy-ra.mjs; E3 thiếu scripts/dien-tich-suy-ra.mjs, 154, xep-hang-gia.mjs và sql 420–425, deal-plausibility, vocab.generated; E9 thiếu vocab.mjs, vocab-core, CONTEXT.md, vocab.generated.ts; E10 thiếu suite-neu-doi.mjs, ci-bo-qua.json, pipeline/package.json, chay-that.mjs; E1 khai thừa scripts/dien-tich-suy-ra.mjs.
  file: `_acceptance/dien-tich-suy-ra-toa-truc/evals.yaml`
  severity: medium
  Đề xuất: nâng phạm vi, sửa ngay — chỉ sửa paths, không đổi lệnh, ngưỡng, expected

- **Kiểm thử ngược nuốt mã thoát 1**
  Người dùng thấy gì: nếu một ô (ví dụ thuê · toà) rơi dưới 80 % trên dữ liệu thật, E6 vẫn báo xanh, nên dải kém chính xác có thể lên GC3 mà không ai biết.
  Căn cứ: dien-tich-suy-ra-db.sh:57 bỏ qua thoát 1 của --thu-nguoc; theo phán lối A ở d-20261202T112043Z-26, chưa có lời Mạnh (AC-6).
  file: `pipeline/scripts/dien-tich-suy-ra-db.sh:57`
  severity: medium
  Đề xuất: new-contract — quyết cùng d-26; để nguyên thì E6 không đỏ khi một ô thật dưới ngưỡng

- **Thử ngược không đo tin lùi lên phân khu**
  Người dùng thấy gì: khoảng 496 tin thuê lùi từ toà lên phân khu nhận dải mà không có số độ chính xác nào chống lưng.
  Căn cứ: lib/dien-tich-suy-ra.mjs:31-49 và :178-186 chỉ thử ngược trên tin ở đúng mức của nó (AC-6).
  file: `pipeline/lib/dien-tich-suy-ra.mjs:31`
  severity: medium
  Đề xuất: new-contract — để nguyên thì độ chính xác dải của tin lùi chưa ai đo
