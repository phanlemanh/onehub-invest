# Luật phân vùng địa lý: chủ kho ĐÃ CHỐT ngày 23/12/2026

> Bản chép ngày 23/12/2026 từ ghi chú của phiên hỏi đáp bên onehub-inventory, gửi kèm [README](README.md) của thư mục này.
> Phần «đã chốt» là lời Mạnh; phần còn lại là căn cứ và đề xuất. Đường dẫn dạng `ontology/…`, `src/…`, `wiki/…` là của kho
> onehub-inventory; mã hàng như 3i, NT-D, DT-9, DT-11, DT-12, DTH4–DTH7, BHH2 cũng của kho ấy. Đã bỏ liên kết và tên của trang rao tin thương mại.

Ghi ngày 23/12/2026, từ phiên hỏi đáp về định danh căn, tin và dự án. Phiên ấy chỉ đọc: chưa đổi ontology, mã hay lộ trình.

Trang 0097 đã nhận luật này ở mục «Trục song song: hành chính và đường», nhưng còn ghi là tạm chốt (đọc ở đầu nhánh `2337dc121`, chưa vào bản chính).

## 1. Trạng thái và lời chủ kho

**Đã chốt lúc 09:24, cùng luật xếp cấp dự án.** Trước đó cả hai là tạm chốt. Bốn lời dưới đây chép đúng chữ trong bản ghi phiên, giờ Việt Nam:

- 07:06: «Tạm chốt luật, nhưng tôi muốn còn một phân vùng theo ranh giới địa lý hành chính và đường. Đây là cách phân loại song song ví dụ như Tỉnh -> Phường/Xã để mapping vào nhà, dự án. Một công ty môi giới họ không chỉ hoạt động theo dự án mà còn bên ngoài dự án.»
- 07:35, kèm một tệp danh sách phường, xã: «Đây là danh sách địa chỉ hành chính mới nhất.»
- 07:52: «Tạm chốt.» Đây là câu đầu của tin, phần sau của tin nói sang loại hình nhà ở. Câu được trả lời là: «Chốt hai luật phân vùng, lấy danh sách ngày 06/11/2026 làm gốc?»
- 09:24: «Chốt luôn hai luật dự án và phân vùng địa lý»

Lời 09:24 chốt đúng hai luật đã tạm chốt trước đó:

- **Luật dự án:** sáu câu hỏi, bốn ý đi kèm, cách sang RESO và bốn chỗ sửa, như trong tệp [README](README.md) mục 1.
- **Luật địa lý:** sáu ý ở mục 2. Phiên hỏi đáp hiểu rằng danh sách ngày 06/11/2026 (mục 4) được chốt cùng, vì câu tạm chốt lúc 07:52 gồm cả nó. Tin trả lời chủ kho ngay sau lời chốt có nói rõ cách hiểu này.

**Cách tách hàng (mục 6) và điều xin VNRE (mục 7) là đề xuất cho phiên điều phối**, chủ kho chưa nói gì về hai việc ấy.

## 2. Luật: sáu ý

Cột «Luật» là đúng chữ chủ kho đã đọc và đã chốt. Cột «Nghĩa là» là phần giải nghĩa của phiên hỏi đáp.

| | Luật | Nghĩa là |
| --- | --- | --- |
| 1 | Chỉ có hai cấp là tỉnh và phường, xã, theo danh sách nhà nước. | Lưu bằng mã nhà nước. Quận, huyện và phường cũ chỉ là tên để tìm và để đọc tệp cũ. |
| 2 | Đường ghi riêng, không nằm dưới phường. | Một đường chạy qua nhiều phường. Trên màn vẫn mở được Tỉnh → Phường → Đường. |
| 3 | Mỗi nhà thuộc đúng một phường. | Toà hoặc dãy có phường thì nhà theo đó. Chưa biết thì ghi «Chưa rõ phường», máy không đoán. |
| 4 | Nhà không bắt buộc có dự án. | Có ba câu trả lời: tên dự án, «Ngoài dự án», «Chưa rõ». Nhà ngoài dự án là dữ liệu riêng của từng sàn. |
| 5 | Địa chỉ là tên gọi, không phải mã. | Đường đổi tên hay phường sáp nhập thì mã căn giữ nguyên. Hai nhà trùng địa chỉ thì hỏi người. |
| 6 | Số nhà chỉ dùng trong sàn. | Khách thấy tới đường và phường. |

- Phân vùng này chạy **song song** với luật dự án. Một nhà có thể có cả dự án lẫn phường, và hai nhánh không nằm trong nhau.
- Ý 5 và 6 khớp hai luật đang có trên bản chính: `address-is-a-name` và `street-number-internal` (`ontology/entities/Unit.yaml:158-167`). Luật thứ hai mới cho khách thấy tên đường, chưa nói tới phường.

## 3. Sang RESO Data Dictionary 2.1

| Cấp | Trường RESO | Ghi chú |
| --- | --- | --- |
| Tỉnh, thành phố | [`StateOrProvince`](https://dd.reso.org/DD2.1/Property/StateOrProvince/) | Danh sách của RESO cho thêm giá trị |
| Phường, xã, đặc khu | Không có cấp này. Gần nhất là [`City`](https://dd.reso.org/DD2.1/Property/City/) | Xem lưu ý dưới bảng |
| Đường | [`StreetName`](https://dd.reso.org/DD2.1/Property/StreetName/) | Đã có trên bản chính |
| Số nhà | [`StreetNumber`](https://dd.reso.org/DD2.1/Property/StreetNumber/) | Đã có trên bản chính |
| Thửa đất | [`ParcelNumber`](https://dd.reso.org/DD2.1/Property/ParcelNumber/) | Thuộc DT-12 |
| Khu thị trường | [`MLSAreaMajor`](https://dd.reso.org/DD2.1/Property/MLSAreaMajor/) | Để sau, xem mục 8 |

**Lưu ý về `City`.** RESO định nghĩa nó là thành phố trong địa chỉ của tin. VNRE đang trả tên phường ở ô `city`, còn DT-11 đã đổi sang tên riêng `ward`. Lúc 07:31 phiên hỏi đáp khuyên đặt tên theo VNRE. **Nay sửa lời khuyên ấy:** giữ tên riêng `ward`, và chỉ quy đổi sang `City` khi trao đổi ra ngoài. Lý do là luật của kho cấm dùng tên RESO cho nghĩa khác, và chính VNRE cũng ghi RESO không có cấp xã (`db/migrations/084_danh_ba_dvhc.sql:4`, kho onehub-invest). Tên cuối cùng do Cổng 1 của hàng mới quyết.

## 4. Nguồn danh sách

- **Gốc:** danh sách của Cục Thống kê, bản ngày 06/11/2026. Có 34 tỉnh, thành phố và 3.321 đơn vị dưới tỉnh, gồm 709 phường, 2.599 xã, 13 đặc khu.
- **Đang nằm ở** kho Quỹ hàng, `packages/core/src/address/`: tệp gốc trong `nguon/`, dữ liệu trong `du-lieu/`. Hồ sơ `danh-muc-xa-day-du`, chủ kho ký ngày 06/11/2026. VNRE chép đúng danh sách ấy (`pipeline/data/dvhc/NGUON.json`), nên mã hai bên khớp.
- **Tệp chủ kho gửi lúc 07:35** là bản ngày 01/07/2025. Mã khớp hết, nhưng cũ ở hai chỗ:
  - Đồng Nai, Quảng Ninh, Bắc Ninh nay đã là thành phố.
  - 22 xã nay đã là phường: 10 ở Đồng Nai, 12 ở Bắc Ninh.
- **Khi mở hàng phải lấy lại danh sách một lần**, vì Vĩnh Long đang trình lập 16 phường. Nối theo mã, không nối theo tên.
- **Một lỗi cần sửa khi chép:** xã mã `06325` (Lạng Sơn) đang có tên «xã Bắc Sơn», dính cả chữ «xã» (`packages/core/src/address/du-lieu/xa.json:673`).

Quỹ hàng còn có bảng nối 10.033 phường, xã trước sáp nhập sang tên mới, kèm phép đọc địa chỉ:

- **Địa chỉ có quận, huyện:** đọc là tên cũ. 95,6% ra đúng một nơi; 441 tên bị tách thì hỏi người.
- **Địa chỉ không có quận, huyện:** đọc tên mới trước. Cách này ra nhầm nơi ở 278 tên cũ (2,8%), nên bản xem trước phải hiện phường mà máy đã đọc.
- **Chỉ gõ tên quận cũ:** ra mọi phường nay có đất của quận ấy. Phần này chưa có mã.

## 5. Dự án nằm trên nhiều phường

Làm như VNRE, theo hồ sơ chủ kho duyệt ngày 19/11/2026: dưới mỗi tỉnh có hai nhánh song song là Phường và Dự án.

- Chọn dự án thì ra mọi căn của nó. Chọn phường thì chỉ ra căn ở phường ấy.
- Dự án có đúng một phường thì máy điền cho mọi toà, dãy và căn của nó.
- Dự án nhiều phường mà chưa biết toà nằm ở đâu thì để «Chưa rõ phường», thành một mục riêng, không giấu.
- **Thiếu phường mới là ca hay gặp:** 147 trên 706 dự án của VNRE chưa có phường. Dự án nằm trên hai xã chỉ có 1, theo số đo ngày 02/12.

## 6. Cách tách hàng (đề xuất)

| Việc | Hàng |
| --- | --- |
| Danh sách tỉnh, phường kèm mã và tên cũ | hàng mới |
| Gắn phường cho dự án, toà, dãy, căn | hàng mới |
| Lọc Bảng hàng theo tỉnh, phường | hàng mới |
| Nhà ngoài dự án: đường, số nhà, thửa, câu trả lời «Ngoài dự án», báo trùng | DT-12 |
| Cột Đường cho căn trong dự án | BHH1 |

- **Vì sao tách:** DT-12 cần phường mà chưa hàng nào làm ra phường. Gộp vào thì DT-12 từ 12 lên khoảng 16 tiêu chí. Căn trong dự án cũng cần lọc theo phường, không nên phải chờ nhà ngoài dự án.
- **Thứ tự:** sau nửa đầu của DT-11, xong trước DT-12.
- **Cỡ:** ước khoảng 8 tiêu chí, hạng T3 vì có migration và đổi ontology:
  1. Nạp danh sách kèm mã và ngày; nạp lại không sinh trùng; đổi tên thì mã giữ nguyên.
  2. Ô chọn phường hiểu tên cũ; tên bị tách thì hỏi.
  3. Dự án lấy từ VNRE được gắn mã phường; tên trùng ở nhiều tỉnh thì không đoán.
  4. Toà, dãy, căn nhận phường khi dự án có đúng một phường; còn lại là «Chưa rõ phường».
  5. Dự án sàn tự tạo chọn được phường.
  6. Bảng hàng lọc và nhóm theo tỉnh, phường, có mục «Chưa rõ phường».
  7. Sàn sửa được phường trên tin của mình; danh mục chung không đổi.
  8. Cách ly giữa các sàn, quyền, và trang khách.
- **Không cần chen vào mốc 25/12.** Mã căn không chứa phường (`src/modules/catalog/catalog-file.ts:243-246`), và mỗi lần nạp dự án đều ghi lại phường (`db/scripts/nap-du-an-vnre.ts:233-241`, nhánh DT-11, chưa vào bản chính).
- **Giá của việc chờ** nằm ở nhà ngoài dự án: tới khi DT-12 xong, mỗi nhà nhập vào chỉ là một mã chờ khớp, sau này phải đọc lại địa chỉ.
- **Một điều kiện cho hàng mới:** bộ lọc và góc nhìn đã lưu phải giữ mã phường, không giữ tên. Tên và loại đổi được, mã thì không. Hôm nay Bảng hàng lọc nơi theo tên (`src/modules/listings/ui/geo-tree.ts:155`).

DT-9, DT-11 và NT-D **không phải đổi** vì luật này.

## 7. Điều cần xin VNRE

1. Mã tỉnh của mỗi dự án.
2. Danh sách mã phường của mỗi dự án, đủ cả khi dự án nằm trên nhiều phường.

- **VNRE có sẵn cả hai.** Mã nhà nước ở `areas.admin_code`: 5 số cho xã, 2 số cho tỉnh (`db/migrations/084_danh_ba_dvhc.sql:8-10`). Mỗi dự án có danh sách khu của nó (`data-api/src/routes/projects.ts:61`).
- **Hiện cửa `/v1/projects` chỉ trả một tên phường.** Dự án nhiều phường mà không có phường chính thì trả trống (`data-api/src/routes/projects.ts:68-72`).
- **Tên thôi không đủ:** 52 trên 168 phường, xã của TP.HCM và 35 trên 126 của Hà Nội trùng tên với một nơi ở tỉnh khác.

Nên xin cùng lần với ba thứ `DTH4` đang chờ: tên gọi khác, dự án mẹ, toà thuộc phân khu nào.

## 8. Để sau: khu thị trường

Tệp chủ kho gửi lúc 07:35 còn chia 194 phường, xã của Hà Nội và TP.HCM thành 10 khu, như Nội thành, Đông, Tây. Đây là nhóm để lọc, không phải cấp hành chính.

**Để sau, vì chưa rõ quyền dùng:** tệp không ghi ai đặt các khu này. Không chép tệp vào kho. Khu gắn vào mã phường nên thêm lúc nào cũng được.

## 9. Đã xét và bỏ

- **Đặt dự án dưới phường.** VNRE đo ngày 18/11: 174 trên 189 căn của Ocean Park 1 chỉ gắn tới tỉnh, nên xếp vậy sẽ mất gần hết căn khỏi cây.
- **Giữ cấp quận, huyện.** Nhà nước đã bỏ cấp này từ 01/07/2025. Chỉ giữ làm tên để tìm.
- **Đặt đường dưới phường.** Một đường chạy qua nhiều phường sẽ bị xé thành nhiều đường.
- **Gộp phường vào DT-12.** Quá cỡ, và bắt căn trong dự án phải chờ.

## 10. Chắc tới đâu

- **Đọc thấy trong mã hoặc tài liệu:** mọi điều có kèm đường dẫn ở trên.
- **Tự tính ngày 23/12 từ danh sách của Quỹ hàng:** 95,6%, 441, 278, 52 trên 168, 35 trên 126.
- **Ước lượng:** 8 tiêu chí của hàng mới, 16 tiêu chí nếu gộp vào DT-12.
- **Chưa kiểm:** VNRE có nhận trả thêm hai mã ở mục 7 không; ai có quyền với cách chia khu ở mục 8.
- **Vĩnh Long:** mới là bước trình, chưa có nghị quyết cuối.

## 11. Căn cứ

- **Dòng `sources` gợi ý cho trang 0097:** `user, 2026-12-23 07:52 (phiên hỏi đáp: «Tạm chốt.», trả lời câu chốt hai luật phân vùng và lấy danh sách ngày 06/11/2026 làm gốc)`, thêm dòng `user, 2026-12-23 09:24 (cùng phiên: «Chốt luôn hai luật dự án và phân vùng địa lý»)`
- **Kiểm thêm cho luật dự án, đọc từ nguồn chính thức ngày 23/12:** bên nhận chuyển nhượng một phần dự án là chủ đầu tư của phần ấy. [Luật Kinh doanh bất động sản 2023](https://vbpl.vn/van-ban/chi-tiet/luat-kinh-doanh-bat-dong-san-so-29-2023-qh15--169027), Điều 39 khoản 3; [luật mới từ 01/7/2027](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-kinh-doanh-bat-dong-san-119261217170822265.htm), Điều 30 khoản 3. Vậy câu «mới đọc luật qua trang tổng hợp» của luật dự án không còn treo.
- **Inventory, bản chính `baa0d969c`:** `ontology/entities/Unit.yaml:158-167`, `src/modules/catalog/catalog-file.ts:243-246`, `src/modules/listings/ui/geo-tree.ts:155`.
- **Inventory, chưa vào bản chính:**
  - DT-11, nhánh `claude/danh-muc-du-an-vnre-phan-dau` ở `6b98c0266`: `_acceptance/danh-muc-du-an-vnre/design.md:17-19`, `db/scripts/nap-du-an-vnre.ts:233-241`.
  - DT-12, nhánh `docs/cat-luot-nap-tep-2112` ở `066989872`: `docs/plan/lo-trinh.json:3617-3628`.
- **Quỹ hàng (onehub-quy-hang) `f7218b5f2`:** `packages/core/src/address/`; phép đọc tên cũ, tên mới ở `doc-dia-chi-loi.ts:337-344`.
- **VNRE (onehub-invest) `8b6fc7a26`:**
  - `pipeline/data/dvhc/NGUON.json`, `db/migrations/084_danh_ba_dvhc.sql:4-10`, `data-api/src/routes/projects.ts:61-77`
  - `_acceptance/can-gia-tot-loc-xep-hang/contract.md:37-39` và `_acceptance/can-gia-tot-loc-xep-hang/decisions.jsonl:11` (hai nhánh song song)
  - `docs/research/audit-cap-du-an-phan-khu-0212.md:550` (số dự án nằm trên hai xã)
- **Nơi lên cấp sau 01/07/2025:** [Đồng Nai](https://nhandan.vn/thanh-lap-thanh-pho-dong-nai-tu-3042026-post958064.html), [10 phường ở Đồng Nai](https://luatvietnam.vn/tin-van-ban-moi/thanh-lap-10-phuong-moi-tai-dong-nai-tu-30-4-2026-186-108569-article.html), [Quảng Ninh và Bắc Ninh](https://moj.gov.vn/portal/tin-tuc/chi-tiet/quoc-hoi-thong-qua-nghi-quyet-ve-viec-thanh-lap-tp-quang-ninh-tp-bac-ninh-tkb05899c4.html), [12 phường ở Bắc Ninh](https://vtcnews.vn/danh-sach-12-phuong-moi-cua-tinh-bac-ninh-ar1034834.html).
- **Vĩnh Long:** [Công Luận, 01/12/2026](https://congluan.vn/chinh-phu-thong-qua-ho-so-de-an-thanh-lap-16-phuong-thuoc-tinh-vinh-long-post369495.html).
