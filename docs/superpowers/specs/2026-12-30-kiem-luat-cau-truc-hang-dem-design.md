# LC3 tám kiểm luật danh bạ: thiết kế (nháp 30/12)

Hàng LC3 của `docs/plan/lo-trinh.json`, mốc MSD5, cần xong 11/01/2027. Hợp đồng: `_acceptance/kiem-luat-cau-truc-hang-dem/contract.md`.
Luật L1–L8 ghi ở một chỗ: `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2. Tệp này không chép lại luật.

Viết từ mã và tài liệu trên main `b77b045bf`. Chưa chạy câu nào trên DB: mọi số dưới đây là số cũ có ghi ngày.

## 1. Hiện trạng

- **Phần đã có:** bảng `dq_check_results` (đã đi cloud), trang `/ops/quality`, mẫu bước đo mỗi ngày một lần (C2 `moi-dem.mjs`), bộ soát tên nguồn
  `chanLo`, view phân khu hiệu lực `v_toa_nut_vung`, view dự án của tin `offer_project`, hàm nhận ra tên cụm và loại hàng (DA83).
- **Phần chưa có:** không phép kiểm nào đếm vi phạm L1–L8. View `v_toa_l4` chỉ thấy một phần của L4 (mục 3).
- **Ba chỗ lệch với hàng trong lộ trình:**
  1. Hàng ghi vùng `pipeline/sql/450_dq_checks.sql`. Tệp ấy chỉ chạy trong `finalize-hanoi.sh`, một lệnh gõ tay, nên đặt kiểm ở đó thì không có số mỗi đêm.
  2. Hàng ghi «số đêm đầu khớp cột Mốc 02/12». Từ 02/12 danh bạ đã đổi (L4: 25 toà ngày 02/12, 41 ngày 23/12). Số đêm đầu phải khớp một lần đếm độc
     lập trên cùng DB; mốc 02/12 đặt cạnh, chỗ lệch nêu lý do.
  3. Câu của L2 đã đổi ngày 23/12 (mục 81). «0/660 dự án có cha» không còn là vi phạm tự thân, vì nhiều dự án đứng một mình là đúng.

## 2. Bảng phủ ca

Chiều một là luật. Chiều hai là vật mà câu đếm gặp. Số trong ô là số 02/12 trừ khi ghi khác; cột «đếm lại» trỏ khối trong `dem/dem-so.sql`.

| Luật | Đơn vị vi phạm | Có vi phạm (số cũ) | Giống vi phạm mà không phải | Đếm lại | AC |
|---|---|---|---|---|---|
| L1 nút loại toà trong cây vùng | nút | 3 nút Grand Park | nút đã nghỉ | L1 | 1, 2, 3 |
| L2 gốc lồng tên, gồm cả trùng tên y hệt | cặp gốc | ít nhất 12 cặp | tên ngắn một từ; hai tên chỉ chung vài chữ; dự án con đã có cha (0) | L2 | 1, 2, 3 |
| L3 tên mang loại hình: gốc | nút | 4 | chữ loại hình đứng giữa tên (3 gốc «cần xét», hiện kèm) | L3 | 1, 2, 3 |
| L3 tên mang loại hình: phân khu | nút | chưa đếm | phân khu tên TMDV, Parking zone, Technopark (7 nút, DA83, hiện kèm); cụm S1 | L3 | 1, 2, 3 |
| L4 toà cỡ khu thấp tầng | toà | 25 toà, 15.187 căn; 41 toà ngày 23/12 | toà cao tầng có shophouse chân đế (529 căn); căn nguồn chưa khai cao hay thấp | L4 | 1, 2, 3 |
| L4 toà cỡ dãy S09, chưa có căn | toà | 64 toà, 0 căn | — | L4 kèm | hiện kèm, không tính vi phạm |
| L5 phân khu trùng tên | cặp nút | 5 ca | cùng tên ở hai dự án; nút đã nghỉ (7) | L5 | 1, 2, 3 |
| L6 toà treo thẳng dưới dự án có phân khu | toà | 17 toà, 14 có căn | toà của dự án không có phân khu (630 toà S09); toà đã gộp hay nghỉ | L6 | 1, 2, 3 |
| L7 phát biểu trỏ sai loại nút | nút | 3 nút, 364 tin | phát biểu đã rút; tin không còn trong `sale_offers` | L7 | 1, 2, 3 |
| L7 trỏ nút nghỉ | nút | 0 | như trên | L7 | 2, 3 |
| L7 phân khu khác dự án của tin | cặp phân khu – dự án | 7 tin (số cặp chưa đếm) | tin xung đột dự án, không có một dự án để so | L7 | 1, 2, 3 |
| L8 nút ứng viên nhận tin khi chưa qua thẻ luật | nút | 0 tin; 170 nút ứng viên | 470 nút S06 đã qua thẻ (13.596 tin) | L8 | 1, 2, 3 |
| Mọi luật: thiếu bảng, không có vật để xét, câu lỗi, hết giờ | kiểm | — | số 0 thật | — | 6 |

**Ngoài phạm vi:** L9, L11, L12 không có kiểm dữ liệu theo chính bảng luật. L10 kiểm bản khai của bộ nạp, thuộc LC1. Vật ngoài dự án (114.497 tin) theo L12. «Có thẻ» của L2 và L5: hôm nay chưa có
chỗ lưu loại thẻ này, nên mọi cặp đều đếm; DA62 và DA19 thêm miễn trừ khi dựng thẻ.

**Ai đọc đầu ra phía sau**

| Bên đọc | Đọc gì | Đổi gì |
|---|---|---|
| Khối mới trên `/ops/quality`, máy thu và máy chủ | tám dòng của 60 ngày | mới |
| Bảng «Kiểm chất lượng (7 ngày)» | mọi dòng trừ kiểm có khối riêng | loại tám dòng này, không hiện hai lần |
| Báo cáo buổi sáng, chỉ số Q1 | dòng `fail` trong 26 giờ | không sửa mã; chỉ thấy kiểm có vi phạm mới |
| `sync-cloud` | cả bảng | thêm 8 dòng mỗi ngày |
| DA8, DA12, DA19, DA62 | số trước và sau của L1, L4, L5, L2, L3 | đọc trên màn hoặc lệnh `--thu` |

## 3. Cách đếm

Mỗi luật ra một danh sách khoá vi phạm. Số hiện trên màn là độ dài danh sách, nên số và danh sách không lệch nhau.

- **L4 theo trường của nguồn.** Căn của toà mà S16 khai `LOW_RISE` ở lần thu mới nhất của mã căn ấy. Không dùng `v_toa_l4`: view ấy tìm căn mang loại
  «nhà riêng», nên bỏ sót khu shophouse đang ghi mặt bằng (12 khu, 1.177 căn).
- **L7, L8 theo vật, không theo tin.** Số tin tăng mỗi ngày vì có tin mới, dù cây không sai thêm. Đếm theo tin thì kiểm đỏ mỗi sáng. Số tin ghi kèm.
- **L5** so tên và bí danh sau khi bỏ dấu, bỏ «The» đầu, bỏ khoảng trắng và gạch: bắt được «Ktown» với «The K-town», «Sapphire 2» với S2.
  Hai chữ khác dấu mà cùng khoá thì cũng là trùng.
- **L3** chỉ tính HẬU TỐ, đúng chữ bảng luật: `_CT`, `_TT`, «CT2», «thấp tầng», «cao tầng», «shophouse» ở cuối tên. Chữ ấy đứng giữa tên, và phân khu mang tên
  loại hàng (TMDV…), hiện kèm mà không tính.
- **Số vật đã xét** ghi cùng mỗi số. Bằng 0 thì «không đo được», không phải «đạt»: nguồn rỗng hay đổi mã giá trị không được ra màu xanh.
- **Một tin trỏ nút loại toà** phạm cả L1 và L7. Trong L7, một phát biểu chỉ vào một kiểu: sai loại hay nút nghỉ trước, rồi mới xét lệch dự án.

## 4. Vi phạm cũ và vi phạm mới (Hỏi-1)

Bảy trong tám kiểm sẽ có vi phạm ngay đêm đầu, và năm hàng sửa chúng (DA8, DA12, DA19, DA38, DA62) chưa có lịch. Nếu còn vi phạm là đỏ thì các kiểm ấy đỏ
nhiều tuần, và một vi phạm mới không làm đổi màu nào.

Cột «Kiểm đỏ khi» của bảng luật viết khác nhau: L2 và L3 đỏ khi có gốc hay phân khu **mới**; L1, L4, L5, L6, L7 đỏ khi còn vi phạm. Theo đúng chữ thì năm kiểm đỏ
suốt. Báo cáo buổi sáng đã có chỗ khai «đã biết» kèm hạn (`da_biet` trong `scripts/bao-cao-ngay/muc-tieu.json`), nhưng khai tay từng dòng và khai cho cả kiểm, nên
vi phạm mới của kiểm ấy cũng bị che.

Cách đề nghị: mỗi dòng lưu tập khoá đã biết (băm 8 ký tự của id nút hay khoá toà, không băm tên, nên đổi tên không thành vi phạm mới).

```
đêm đầu của một cách đếm : đã biết = mọi khoá đêm ấy
đêm sau                  : mới     = khoá hôm nay − đã biết đêm trước
                           đã biết = đã biết đêm trước ∩ khoá hôm nay
0 khoá → đạt · chỉ có khoá đã biết → còn vi phạm cũ (vàng) · có khoá mới → không đạt (đỏ), đỏ tới khi khoá ấy hết
```

- Sửa xong một vi phạm rồi nó quay lại thì là vi phạm mới. Riêng L7, L8: khoá sống theo tin, tin cuối hết hạn thì khoá mất dù cây chưa sửa, nên khoá phải vắng bảy
  đêm đo được liền nhau mới coi là hết.
- L8 và phần «trỏ nút nghỉ» của L7 bắt đầu với tập rỗng: ngày 02/12 đã là 0, nên có vi phạm ở đêm đầu là đỏ ngay.
- Các luật còn lại lấy mốc «cũ» là đêm đầu kiểm chạy, không phải 02/12: sai sinh giữa hai ngày ấy cũng là cũ, nhưng hồ sơ áp liệt chỗ tăng so với 02/12.
- Giá của cách này: một kiểm đã đỏ vì vi phạm mới thì vi phạm mới kế tiếp chỉ đổi con số, không đổi màu. Không có nút «nhận» trên màn.
- Đổi một sửa cũ lấy một sai mới, tổng không đổi, vẫn đỏ.
- Đêm không đo được không đổi tập đã biết.
- Đổi cách đếm thì tăng số bản; đêm ấy lập lại tập đã biết và màn ghi rõ.

## 5. Chạy và lưu

- `pipeline/lib/luat-danh-ba.mjs`: tám hàm đếm, phần xét cũ mới. `pipeline/do-luat-danh-ba.mjs`: lệnh, `--thu` in mà không ghi, `--ghi-lai` đo lại ngày hôm nay.
- `pipeline/do-lam-giau.mjs` gọi lệnh này sau bước C2, như tiến trình con, trần 120 giây, hỏng thì một dòng `JOB WARN`, không đổi mã thoát. Lượt đầu sau
  06:00 giờ Việt Nam thì đo, lượt sau trong ngày bỏ qua. Bước này nằm trong job đo mỗi giờ (`cloud-sync-do.sh`), hoặc lượt 15 phút khi job giờ đứng quá hai giờ, nên số
  có lúc khoảng 06:00–07:15 và lên máy chủ ở lượt đồng bộ kế. Tối đa ba lần thử mỗi ngày, cách một giờ, như C2. Nhờ vậy không sửa `scripts/cloud-sync.sh`.
- Đọc trong một giao dịch chỉ đọc. Ngân sách chung 100 giây: mỗi câu được tối đa 60 giây và không quá phần còn lại; hết ngân sách thì luật chưa đếm là «không đo được»,
  luật đã đếm vẫn ghi. Ngày đã có đủ tám dòng thì không tự đo lại, kể cả khi có dòng «không đo được». Ghi trong giao dịch riêng: xoá tám dòng của ngày ấy rồi chèn.
- Dòng: `check_name = 'luat-danh-ba:L1'…'L8'`, `entity = 'danh-ba'`, `status` là `pass`, `warn`, `fail` hay `skip`.
  `detail`: `ngay`, `ban`, `so`, `da_xet`, `phu` (số căn hay số tin), `moi`, `da_biet`, `vi_du` (tối đa năm tên dự án, phân khu, toà), `ly_do` khi không đo được.
- `detail` qua `chanLo` với sổ tên nguồn trước khi ghi. Không mã tin, mã dự án của nguồn, tên nguồn.

## 6. Màn

Khối «Luật cấu trúc danh bạ» trên `/ops/quality`, ngay trước bảng «Kiểm chất lượng». Tám ô, mỗi ô: tên luật bằng lời, số vi phạm, nhãn kết quả, số mới, đường theo
ngày với mức phải về là 0, ví dụ. Ngày không đo để hở. Phác tĩnh: `_acceptance/kiem-luat-cau-truc-hang-dem/ban-mau/phac.html`.

Dùng lại Frame, Badge, ChartContainer và cách vẽ của khối «Số mốc S03 theo ngày». Viết sau khi BT34 vào main, vì cùng sửa `page.tsx`, `dq-checks.ts`.

## Đặc tả UX

- **Người dùng và việc:** người vận hành, mỗi sáng, muốn biết đêm qua cây danh bạ có sai thêm không, sai ở đâu.
- **Khuôn:** lưới ô số có đường nhỏ, như «Số mốc S03 theo ngày». Không dùng bảng: Mạnh đã nói bảng chữ một thời điểm không dùng được (26/12).
- **Thứ tự:** kiểm đỏ lên đầu, rồi vàng, không đo được, đạt; cùng màu thì theo số luật.
- **Trạng thái:** đang tải · chưa có đêm nào · đọc hỏng kèm «Thử lại» · đo đứng nhiều ngày thì ghi «Chưa đo từ ngày …» · một ngày số thì hiện chấm, chưa có đường.

## 7. Thứ tự và ranh giới

- Đứng sau BT34 (PR 914). Đứng trước GT7 và DA8. BT37 cũng thêm tên kiểm vào `dq-checks.ts`: ai vào sau lấy main.
- Không migration, không đổi `sync-cloud.mjs`, `cloud-sync.sh`, lịch launchd, không sửa danh bạ.
- Áp: gộp vào main là có hiệu lực ở lượt đo kế của máy thu. Lùi: hoàn commit gộp, xoá tám tên kiểm.

## 8. Chưa biết

- Mọi số hiện tại của tám kiểm: chờ GS chạy `dem/dem-so.sql`.
- Câu nào chậm: audit 02/12 ghi câu chậm nhất 15 giây.
- Danh sách chữ của L3 và hai dự án khác tỉnh trùng tên ở L2: bảng luật không miễn, nên đang tính cả; xem danh sách đếm lại rồi chốt trước khi trình.
