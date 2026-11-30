# Review findings: phuong-khong-trai-du-an (round 2)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Trần 1200 giây của test-hang.sh không dừng được tiến trình node test. SIGALRM chỉ tới vỏ bash db-thu.sh, còn db-thu.sh chỉ chuyển tín hiệu kết thúc cho con khi gặp TERM hoặc INT**
  Người dùng thấy gì: Khi bộ kiểm chạy quá lâu, lệnh hẹn giờ chỉ tắt phần vỏ, còn tiến trình kiểm vẫn chạy ngầm và để lại các DB thử thừa. Chỉ ảnh hưởng máy chấm, không ảnh hưởng dữ liệu hay người dùng cuối.
  Căn cứ: Nhẹ vì chỉ xảy ra khi lượt chấm bị treo quá hạn, không mất hay lộ dữ liệu thật, và có thể dọn tay các DB thử thừa hay chạy lại.
  file: `_acceptance/phuong-khong-trai-du-an/probes/test-hang.sh`
  severity: low
  Đề xuất: known-limits

- **Khi hết 1200s, test-hang.sh chỉ giết vỏ bash db-thu.sh, còn tiến trình node test chạy tiếp mồ côi**
  Người dùng thấy gì: Khi lượt chấm quá hạn, tiến trình kiểm vẫn chạy tiếp sau khi báo hết giờ, chiếm máy chấm và có thể dựng thêm DB thử. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Nhẹ vì chỉ gây rác và tốn tài nguyên trên máy chấm khi lượt chấm treo, không đụng dữ liệu thật và tự dọn được bằng cách tắt tiến trình thừa.
  file: `_acceptance/phuong-khong-trai-du-an/probes/test-hang.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 — Đo chỉ dẫn thay vì đầu ra: bộ đọc detail JSON mới của dq-labels.ts không có phép đo nào, E5 chỉ grep khoá trong tệp nguồn**
  Người dùng thấy gì: Trang chất lượng của Ops có thể hiện «chưa diễn giải» thay vì số tin còn trái tỉnh nếu tên khoá bị đổi, mà bộ kiểm vẫn xanh. Chỉ lệch chữ hiển thị cho đội vận hành.
  Căn cứ: Nhẹ vì chỉ ảnh hưởng chữ hiển thị trên trang nội bộ, không sai dữ liệu, và đội vận hành nhìn thấy ngay khi mở trang.
  file: `pipeline/scripts/phuong-khong-trai-du-an.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — Assertion âm tính một mình: ca «goc bị dọn khỏi areas» chỉ có notEqual, không ghim cột phải ra giá trị nào**
  Người dùng thấy gì: Trong một tình huống hiếm là phường gốc đã bị xoá khỏi danh mục, bộ kiểm chưa phân biệt được việc để trống khu vực với việc giữ lại phường sai tỉnh. Lỗi như vậy có thể lọt qua mà không bị bắt.
  Căn cứ: Nhẹ vì tình huống rất hiếm, các ca chính vẫn kiểm được lỗi này, và có thể bổ sung ca kiểm sau mà không đụng dữ liệu đã ra.
  file: `pipeline/scripts/phuong-khong-trai-du-an.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Kiểm s03-phuong-trai-du-an ghi detail dạng JSON nhưng dq-labels.ts không có bộ đọc, nên /ops/quality hiện «(chưa diễn giải)» (r1 · tệp đã đổi)**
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

⚠ Cụm ngoài vùng phủ: 2/4 lỗi rơi vào file không bộ đo nào phủ (_acceptance/phuong-khong-trai-du-an/probes/test-hang.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

## Chấm 2 — kiểm độc lập (ngoài workflow)

- Phát hiện của chấm 2 (kiểm độc lập ngoài workflow, GS xếp NGOÀI hợp đồng → hàng riêng, không chặn vòng): **chiều tiến của 143 vẫn vỡ khoá ngoại khi goc của nhãn đã bị dọn khỏi `areas`**. Bản vá vòng 2 chỉ phủ đường lùi (`143-lui.sql`). Tái hiện trên DB thử dựng đủ migration (`oneinvest_dbv_c2dv5_g1`): khu vực P, Q (market), W1 ∈ P, G ∈ Q; tin S03 `T1` cột W1 mang nhãn `{method registry_inherit, tier inferred, nguon du-an-trai-tinh, goc G, v W1, ly_do trai-tinh-du-an}`; `DELETE FROM areas WHERE id = G`; `SELECT resolve_offer_fields(NULL)` (trong giao dịch, ROLLBACK) → `insert or update on table "sale_offer_records" violates foreign key constraint "sale_offers_area_id_fkey"`. Nguyên nhân: trong `resolve_offer_area_trai_tinh`, G không còn trong `areas` thì `trai` = false nhưng dòng vẫn vào `muc` vì `la_nhan`, `cot_moi` = goc đã xoá. Bên viết đã chứng minh trong kho không có đường tự xoá khu vực có admin_code (reassign-areas bước 4/5); việc vá thuộc hàng riêng (migration mới, 143 đã commit).
