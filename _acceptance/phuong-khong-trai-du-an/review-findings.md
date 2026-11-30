## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **test-hang.sh: setpgrp takes the test tree out of the caller's process group, and the 30-second grace is longer than the repo's 10-second TERM-to-KILL**
  Người dùng thấy gì: Khi công cụ chạy thử bị dừng cưỡng bức trong điều kiện hiếm, một phiên chạy thử và cơ sở dữ liệu thử của nó có thể còn sót lại cho tới lần chạy sau. Việc này không ảnh hưởng dữ liệu thật hay con số người dùng thấy trên cổng.
  Căn cứ: Hậu quả nhẹ: chỉ để sót một cơ sở dữ liệu thử trên máy kiểm, tự được dọn ở lần chạy kế tiếp, không mất hay lộ dữ liệu của người dùng, và chỉ xảy ra khi bị dừng theo một cách hiếm.
  file: `_acceptance/phuong-khong-trai-du-an/probes/test-hang.sh`
  severity: low
  Đề xuất: known-limits

- **Kiểm s03-phuong-trai-du-an ghi detail dạng JSON nhưng dq-labels.ts không có bộ đọc, nên /ops/quality hiện «(chưa diễn giải)» (r1)**
  Người dùng thấy gì: Trên trang Chất lượng của Ops, dòng kiểm mới có tên đúng nhưng phần chi tiết hiện «(chưa diễn giải)» hoặc dữ liệu thô. Người vận hành vẫn thấy kiểm đạt hay không, nhưng khó đọc số tin còn sai và số tin đã sửa theo từng cách.
  Căn cứ: Chỉ ảnh hưởng chữ hiển thị cho người vận hành nội bộ, không làm sai hay mất dữ liệu, và sửa sau rất rẻ nên có thể ghi lại rồi ship.
  file: `app/src/lib/dq-labels.ts`
  severity: medium
  Đề xuất: known-limits

- **A deleted area stored in the label's goc makes resolve_offer_fields (and the transform) fail on the FK (r1)**
  Người dùng thấy gì: Nếu một khu vực gốc đã bị dọn khỏi danh mục sau khi tin được sửa, lần xử lý khu vực kế tiếp có thể dừng giữa chừng và kéo theo bước chuyển đổi dữ liệu dừng theo. Cả cách lùi cũng có thể hỏng vì cùng nguyên nhân.
  Căn cứ: Hậu quả nặng vì làm đứng cả đường nạp dữ liệu, nhưng chỉ xảy ra khi có thao tác dọn khu vực xen vào và dữ liệu không bị mất; nên mở việc riêng để vá.
  file: `db/migrations/143_phuong_khong_trai_du_an.sql`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 1 — Đo chỉ dẫn thay vì đầu ra: thứ tự «hàm mới chạy trước 102» được đo bằng vị trí chuỗi trong pg_get_functiondef, không đo tác động (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm kiểm thứ tự xử lý bằng cách đọc chữ trong hàm chứ không bằng kết quả trên dữ liệu. Nếu ai đổi cách viết mà kết quả vẫn đúng thì bài kiểm báo đỏ oan, còn đổi thứ tự theo cách khác thì có thể lọt.
  Căn cứ: Chỉ làm bài kiểm kém chắc chắn hơn, người dùng cuối không bị ảnh hưởng, và các ca khác của hàng vẫn đo kết quả thật.
  file: `pipeline/scripts/phuong-khong-trai-du-an.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: phát biểu kế thừa chèn tay khớp đúng bộ lọc CTE `k` của 143, writer không sinh được dạng này (r1 · tệp đã đổi)**
  Người dùng thấy gì: Các ca thử tin có hai phường kế thừa dùng dữ liệu dựng tay, chưa chứng minh được bằng dữ liệu do công cụ thật sinh ra. Nếu công cụ thật ghi khác đi thì bài kiểm vẫn xanh dù tin thật có thể xử lý sai.
  Căn cứ: Rủi ro chỉ khi công cụ ghi đổi dạng trong tương lai và công cụ hiện chưa tạo được ca này; không mất dữ liệu và chỉ ảnh hưởng độ tin cậy của bài kiểm.
  file: `pipeline/scripts/phuong-khong-trai-du-an.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

## Chấm 2 — kiểm độc lập (ngoài workflow)

- Phát hiện của chấm 2 (kiểm độc lập ngoài workflow ở 301ebf059, GS xếp NGOÀI hợp đồng → hàng riêng, không chặn vòng): **chiều tiến của 143 vỡ khoá ngoại khi goc của nhãn đã bị dọn khỏi `areas`**; bản vá chỉ phủ đường lùi (`143-lui.sql`). Tái hiện trên DB thử dựng đủ migration: P, Q (market), W1 ∈ P, G ∈ Q; tin S03 `T1` cột W1 mang nhãn `{method registry_inherit, tier inferred, nguon du-an-trai-tinh, goc G, v W1, ly_do trai-tinh-du-an}`; `DELETE FROM areas WHERE id = G`; `SELECT resolve_offer_fields(NULL)` (trong giao dịch, ROLLBACK) → `insert or update on table "sale_offer_records" violates foreign key constraint "sale_offers_area_id_fkey"`. Nguyên nhân: trong `resolve_offer_area_trai_tinh`, G không còn trong `areas` thì `trai` = false nhưng dòng vẫn vào `muc` vì `la_nhan`, `cot_moi` = goc đã xoá. Bên viết đã chứng minh trong kho không có đường tự xoá khu vực có admin_code (reassign-areas bước 4/5); vá thuộc hàng riêng (migration mới, 143 đã commit).
