---
schema_version: 1
feature: Ba trang Nguồn, Thu thập, Chất lượng của Ops trên cloud chỉ gọi nguồn bằng mã, kể cả ở phần mã trang không hiện trên màn
slug: ops-cloud-nhan-nguon-bang-ma
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: implemented
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2027-01-01-ops-cloud-nhan-nguon-bang-ma-design.md
lo_trinh_ma: TV19
---

# Acceptance Contract: ops-cloud-nhan-nguon-bang-ma

## Context

Luật 6 chỉ cho tên nguồn thật hiện ở trang Nguồn của máy thu. Chữ trên màn đã dùng mã từ ON7 (24/10), nhưng mã trang gửi tới trình duyệt còn
tên thật ở id cột, tên trường dữ liệu và tên thành phần. Vòng này đổi hết các chỗ ấy sang mã và đặt một phép đo thường trực.

Ba lớp được đo:

- **HTML**: thẻ, chữ, thuộc tính, biến CSS.
- **Dữ liệu kèm trang**: phần Next nhúng trong `<script>` để trình duyệt dựng tiếp, gồm tên trường của từng hàng và tên thành phần.
- **Tệp JS**: các tệp JavaScript trang nạp khi mở.

Số đo ngày 01/01/2027 trên mã `1150e1a86`, dữ liệu giả, không đọc cloud, không chạm DB. Cột tệp JS đo trên bản dựng production ngày 30/12:

| Trang ở chế độ cloud | HTML | Dữ liệu kèm trang | Tệp JS trang nạp | Sau vòng này |
|---|---|---|---|---|
| Nguồn | 1 | 1 | 29 | 0 ở cả ba lớp |
| Thu thập | 8 | 23 | 35 | 0 ở cả ba lớp |
| Chất lượng | 4 | 12 | 15 | 0 ở cả ba lớp |

Chỗ duy nhất nhìn thấy trên màn là câu mô tả đầu trang Nguồn. Số trên cloud thật có thể cao hơn vì bảng có nhiều hàng hơn.

Một ngoại lệ theo luật 6: tên nhóm cộng đồng S03 là tầng C, được hiện nguyên văn trên Ops. Tên nhóm có chữ trùng tên một nguồn thì giữ, và được đếm riêng.

Source input: hàng TV19 của `docs/plan/lo-trinh.json`; lời giao của giám sát 01/01/2027.

## Criteria

- AC-1: Given chế độ cloud với bản tin máy thu còn mới, đã cũ, hoặc chưa có, When dựng ba trang Nguồn, Thu thập, Chất lượng, Then toàn bộ HTML
  của mỗi trang, gồm chữ, thuộc tính, id cột và biến CSS, có 0 chỗ mang tên nguồn thật.
- AC-2: Given cùng các ca của AC-1, When lấy dữ liệu kèm trang đúng như bản chạy thật gửi xuống trình duyệt, Then có 0 chỗ mang tên nguồn thật,
  kể cả tên trường và tên thành phần; mọi khối nhận dữ liệu của ba trang đều có ít nhất một hàng lúc đo, hàng giả mang đủ cột mà câu đọc trả về.
- AC-3: Given máy thu, When dựng Thu thập và Chất lượng, Then cả hai lớp có 0 chỗ mang tên nguồn thật; When dựng trang Nguồn, Then bảng sổ nguồn
  vẫn hiện tên thật đọc từ sổ và câu mô tả giữ nguyên.
- AC-4: Given mọi thành phần giao diện mà Thu thập và Chất lượng đưa xuống trình duyệt, tính theo chuỗi import, When quét mã ngoài chú thích và dòng import, Then có 0
  chỗ mang tên nguồn thật, gồm cả khoá chuỗi của biểu đồ bảy ngày; tệp mới nối vào chuỗi tự được quét, kể cả tệp không khai «use client».
- AC-5: Given bản đã sửa, When cấy lại từng kiểu lọt cũ (câu mô tả, id cột, khoá biểu đồ, tên trường, tên thành phần), Then phép đo đỏ ở đúng kiểu ấy,
  nêu mã nguồn, trang và lớp, không in tên.
- AC-6: Given cùng dữ liệu giả và cùng giờ, When so chữ nhìn thấy của ba trang trước và sau, Then giống hệt nhau trừ câu mô tả trang Nguồn trên cloud;
  thứ tự cột và cách sắp xếp giữ nguyên; toàn bộ tên trường trong JSON của `/api/v1/ops/collections` không đổi;
  ba script đang đọc bảng theo id cột vẫn đọc được ô.
- AC-7: Given app đang chạy trên bản chép DB máy thu, When mở ba trang bằng trình duyệt ở chế độ cloud, và mở Thu thập của máy thu rồi bấm cả hai tab biểu
  đồ, Then mã trang lúc ấy, kể cả phần `<script>`, tính cả thanh bên và đầu trang Ops, có 0 chỗ mang tên trong sổ nguồn
  đầy đủ của bản chép; chỉ giá trị tên nhóm S03 được miễn và số chỗ miễn được ghi ra.
- AC-8: Given bản dựng production chạy ở chế độ cloud, When mở từng trang trong ba trang, Then các tệp JS của trang ấy và của khung Ops mà trình duyệt tải về có 0
  chỗ mang tên nguồn thật. Given cùng bản dựng ở
  máy thu, When mở trang Nguồn, Then phần tài khoản thu và nhóm thu vẫn hiện và dùng được như trước.

## Coverage

- Trục A, trang: Nguồn | Thu thập | Chất lượng. [CE: `bat_khi` của hàng TV19]
- Trục B, lớp tới trình duyệt: chữ | thuộc tính, id cột | khoá biểu đồ | tên trường | tên thành phần | tệp JS. [CE: đo 01/01 trên ba lớp; đối chiếu định dạng
  dữ liệu kèm trang của Next trong bản dựng có sẵn]
- Trục C, nơi chạy và bản tin: cloud mới | cloud cũ | cloud chưa có | máy thu. [CE: ba trạng thái của ADR-0014]
- Core: ba trang × mọi lớp × cloud (AC-1, AC-2) · máy thu (AC-3) · mã thành phần (AC-4) · chiều đỏ (AC-5) · màn không đổi (AC-6) ·
  dữ liệu thật trên trình duyệt (AC-7) · tệp JS trang nạp (AC-8).
- Later: bỏ hẳn phần quản trị máy thu khỏi bản dựng cloud; các trang Ops khác.
- Never: bỏ tên thật khỏi trang Nguồn của máy thu, vì luật 6 cho phép đúng chỗ ấy.

## Đường đo

- Ngưỡng «0 chỗ có tên nguồn thật, kể cả id cột và khoá chuỗi biểu đồ» ← AC-1, AC-2, AC-4, AC-7, AC-8.
- Ngưỡng «cấy lại một nhãn cũ thì test đỏ» ← AC-5.
- Ngưỡng «trang Nguồn của máy thu vẫn hiện tên thật» ← AC-3.

## Out of scope

- Bỏ hẳn phần quản trị của máy thu khỏi bản dựng cloud. Sau vòng này không trang nào trên cloud nạp tệp ấy, nhưng tệp vẫn nằm trên máy chủ và địa chỉ của nó có trong mã trang Nguồn,
  nên người cố tìm vẫn tải được mà không cần đăng nhập.
- Các trang Ops ngoài ba trang này: chữ trên màn đã có phép quét của ON7; id cột và dữ liệu kèm trang chưa đo.
- Tên trường trong JSON của API nội bộ, tên bảng SQL, tên biến ở tầng đọc DB: giữ nguyên.

## Notes

- Hỏi-1 (Mạnh trả lời 02/01/2027): «để vậy, gom vào đợt dọn tên nguồn». Phần quản trị của máy thu còn nằm trong bản dựng cloud, không trang nào nạp.
- Phép đo tự động lấy tên từ migration đã commit nên chạy được ở CI, và in số mã được phủ trên tổng số mã. Sổ đầy đủ chỉ có ở DB máy thu, dùng ở AC-7 và AC-8.
- Đường nền: xanh cả bốn phần (công cụ, bộ kiểm, lưới như CI, bộ máy) trên M5 ngày 02/01/2027, ở commit 6d3374826, trước khi viết mã. Lượt mất 90 phút.
- Cổng Đáng (Mạnh trả lời 02/01/2027, cùng lần trình): build, ngưỡng như đề xuất trong `opportunity.md`.
- Không migration, không ghi DB, không đổi gì trên Supabase. Màn cloud đổi ở lần Vercel dựng bản mới sau khi gộp.
- Vùng của hàng trong sổ đợt cần thêm `app/src/app/ops/quality/page.tsx`, `app/src/components/ops/ma-nguon-hang.ts` và ba script đọc id cột cũ; đã khai 01/01.
- Tệp JS của mọi trang mang danh sách tên bot có sẵn trong thư viện Next.js, trong đó có chữ trùng tên một nguồn; main cũng có. Chữ ấy không nói gì về nguồn của ta, nên AC-8 không tính và ghi số riêng.
- Hai ngoại lệ của phép đo trình duyệt (Mạnh trả lời 02/01/2027, gõ ở phiên giám sát lúc 14:37:24Z): «đồng ý cả hai ngoại lệ». Một: hai lời gọi lấy tài khoản thu, nhóm thu hỏng vì M5 không có bộ thu và cổng nhận tin, main cũng hỏng như vậy. Hai: danh sách tên bot có sẵn trong thư viện Next.js.
- Known limits:
  - AC-7 và AC-8 đo bằng trình duyệt nên lượt ghim lại sau này không tự chứng lại hai tiêu chí ấy. Muốn biết chắc sau khi ba trang đổi thì phải chạy lại E7 và E9.
  - M5 không có bộ thu và cổng nhận tin, nên ở trang Nguồn của máy thu danh sách tài khoản thu không tải được ở cả bản mới lẫn main. AC-8 chứng phần ấy vẫn hiện, không chứng việc thêm tài khoản bằng QR.
