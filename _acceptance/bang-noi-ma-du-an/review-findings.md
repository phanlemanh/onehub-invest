# Review findings: bang-noi-ma-du-an (round 4)

## Trong hợp đồng

- **daoLuat cho nghỉ cả bí danh đã có trước lượt áp, nên lùi không trả về đúng trạng thái cũ**
  AC: AC-5
  file: `pipeline/noi-du-an-nguon.mjs:224`
  severity: medium
  source: bugs
  detail: Trong apThe, khi đã có sẵn một bí danh sống `du_an/<mã>` trỏ đúng `node:<id>` (biến a, có a.object_key === key), lệnh không chèn bí danh mới mà chỉ cập nhật project_links sang rule DA3. daoLuat sau đó cho nghỉ MỌI bí danh sống khớp (mã, nút) của các dòng noi thuộc rule ấy (UPDATE registry_aliases ... FROM project_links pl WHERE pl.rule_id = $2 ... AND a.object_key = 'node:' || pl.asset_node_id). Bí danh này không do DA3 ghi, vậy mà vẫn bị cho nghỉ, nên đảo luật không trả lại trạng thái trước áp: bí danh sống ít hơn lúc trước. Ca dễ gặp là S16 nối chép cứng (ngả giu, không có dòng project_links của hàng khác) mà một bên khác đã ghi bí danh `du_an/<slug>`. Hôm nay DB máy thu chưa có bí danh du_an/ nào của S07, S10, S16 nên chay-thu-lui.sh vẫn xanh. Lỗi nằm ở logic: apThe không ghi lại bí danh nào do chính nó tạo, còn daoLuat không phân biệt bí danh do DA3 tạo với bí danh có sẵn. Cách sửa: chỉ cho nghỉ bí danh tạo trong lượt áp (ghi rule_id hay thời điểm lên bí danh), hoặc gặp bí danh có sẵn thì coi dòng đó là nối sẵn của hàng khác.
  rationale: AC-5 đòi đảo đủ luật thì băm bí danh còn hiệu lực bằng trước áp, và AC-4 đòi bí danh có sẵn không đổi; đảo cho nghỉ bí danh có sẵn là vi phạm trực tiếp.

- **Đo chỉ dẫn thay vì đầu ra (hình 1): chiều đỏ E7 băm lại chính bí danh vừa cấy, không băm đầu ra bên đọc**
  AC: AC-7
  file: `pipeline/scripts/noi-du-an-nguon-that.mjs:175`
  severity: high
  source: measurement
  detail: Phần 2 (`benDocThat --cay-do`): dòng GIA_TRI gồm `biDanh` (md5 của `value || '>' || object_key` FROM registry_aliases do probe tự viết SQL) và `dauRa` (phần chênh của dung()). ben-doc.sh dòng `[ "$(gt "$RD")" != "$(gt "$R0")" ]` chỉ đòi GIA_TRI khác. Đột biến UPDATE object_key của một bí danh toà S09 nên `biDanh.S09` chắc chắn đổi vì probe băm đúng bảng nó vừa sửa, nên chiều đỏ qua dù dung()/buocS09DanhBa có đọc bí danh ấy hay không. Phần 1 cũng vậy: `--cay-do` INSERT bí danh 'da3-cay-do/toa-x' rồi grep 'LỆCH bên đọc bi-danh-toa-S09 (SQL)', tức phép băm SQL của probe trên registry_aliases (chính comment trong code ghi «SQL của probe, không phải bên đọc»). evals.yaml E7 hứa «phép so của s09-dung đỏ, gọi tên bên đọc», nhưng không ca đỏ nào chứng được rằng đầu ra của s09-dung hay danh-ba-vat-the nhạy với đột biến. Muốn chứng thì phải assert trên `dauRa` hoặc `TOM_TAT`, mà probe in ra «tóm tắt số đếm KHÔNG đổi» mà vẫn xanh.
  rationale: AC-7 đòi chiều đỏ chứng được phép so của bộ dùng S09 nhạy với bí danh cấy; phép đo hiện băm chính bảng bí danh nên chưa chứng được.

- **Đo chỉ dẫn thay vì đầu ra (hình 1): E4 «áp lần hai đếm và băm không đổi» chỉ kiểm cờ tự khai khongDoi**
  AC: AC-4
  file: `pipeline/tests/noi-du-an-nguon.itest.mjs:101`
  severity: medium
  source: measurement
  detail: evals.yaml E4 hứa «áp lần hai thoát 0, đếm và băm không đổi». Ca BN-AC-4 chỉ có `assert.equal(lan2.khongDoi, true, "áp lần hai không đổi")`. Cờ này do chính apThe trả về (nhánh `the.ds.every(dungRoi)`), không đo trạng thái DB. Sau lần áp thứ hai không có `demBon()` hay `banChup()` nào so với sau lần một, nên một bản apThe vẫn ghi (ví dụ chèn dòng project_link_rules trước khi trả khongDoi, hay đổi rule_id) mà vẫn trả cờ true thì ca vẫn xanh.
  rationale: AC-4 đòi áp lần hai không đổi gì, nhưng phép kiểm chỉ đọc cờ tự khai chứ không so trạng thái dữ liệu.

- **Assert chuỗi có mặt thay cho quan hệ (hình 3): «danh sách chưa nối mang lý do của project_links» không phân biệt được với hằng mặc định của doc.ts**
  AC: AC-8
  file: `app/tests/registry-nguon-chua-noi.test.tsx:121`
  severity: medium
  source: measurement
  detail: `assert.deepEqual([...lyDo], ["khong-vi-tri"], "danh sách chưa nối mang lý do của project_links")`. Trong doc.ts, nhánh S10 của sqlChuaNoi là `coalesce(max(pl.ly_do), max(l.ly_do), 'khong-vi-tri')`, tức bên đọc tự rơi về đúng chuỗi ấy khi project_links không có lý do. Assert chỉ kiểm chuỗi có mặt, nên vẫn xanh dù bên đọc không đọc cột ly_do của project_links. Lời hứa ở E8 là một quan hệ (lý do trên màn bằng ly_do của dòng project_links tương ứng), cần so theo từng mã với `SELECT ly_do FROM project_links WHERE source='S10'`, hoặc cấy một ly_do khác 'khong-vi-tri'.
  rationale: AC-8 nêu rõ danh sách chưa nối mang lý do của project_links; phép kiểm không phân biệt được với giá trị mặc định.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **docNoiSan bỏ qua bảng nối tay s10_project_links: apThe S10 ghi project_links 'chua_noi' cho dự án đã 'noi' ở s10_project_links**
  Người dùng thấy gì: Khi có dự án S10 đã được nối tay, kho có thể ghi nó là chưa nối ở một bảng khác. Số trên màn Ops vẫn đúng, nhưng thẻ duyệt và bên chỉ đọc bảng chung sẽ coi dự án đó là chưa nối.
  Căn cứ: Hiện chưa có dòng nối tay S10 nào nên chưa ai bị ảnh hưởng, màn Ops vẫn đếm đúng, và sửa sau không mất dữ liệu.
  file: `pipeline/lib/khop-du-an.mjs`
  severity: medium
  Đề xuất: known-limits

- **docNoiSan bỏ qua bảng nối tay s10_project_links: S10 đã nối tay vẫn bị ghi chua_noi/khong-vi-tri**
  Người dùng thấy gì: Dự án S10 đã nối tay có thể bị thẻ báo là chưa nối. Hiện bảng nối tay S10 còn trống nên chưa ai thấy sai.
  Căn cứ: Chưa có dữ liệu bị ảnh hưởng, số trên màn không sai, và sửa sau không làm mất gì.
  file: `pipeline/lib/khop-du-an.mjs`
  severity: low
  Đề xuất: known-limits

- **Assert chuỗi có mặt thay cho quan hệ (hình 3): chân ô dòng S10 và dòng S09 tập cũ chỉ kiểm theo khuôn regex, không kiểm số**
  Người dùng thấy gì: Dòng ghi chú dưới ô trên màn Ops có thể in nhầm số mà bài kiểm vẫn không báo. Con số chính của ô không bị ảnh hưởng.
  Căn cứ: Chỉ là dòng chú thích phụ, người dùng nhìn là thấy, và sửa sau rẻ, không mất dữ liệu.
  file: `app/tests/registry-nguon-chua-noi.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Assertion âm tính đứng một mình (hình 4): thông điệp ghim «300» và «cung-tinh» là nhãn ô do test tự viết**
  Người dùng thấy gì: Bài kiểm vẫn chứng được đúng ô bị đỏ, chỉ phần ghim chữ trong thông báo lỗi là yếu. Người dùng cuối không thấy gì khác.
  Căn cứ: Ảnh hưởng nhỏ nhất, chỉ chất lượng thông báo của bài kiểm, và sửa tốn công hơn lợi ích.
  file: `pipeline/scripts/khop-du-an.test.mjs`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 2/8 lỗi rơi vào file không bộ đo nào phủ (pipeline/scripts/noi-du-an-nguon-that.mjs, pipeline/scripts/khop-du-an.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
