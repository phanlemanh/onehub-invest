# VH3 kênh S03 đứt hiện trên Ops cloud (ops-cloud-hien-s03) — thiết kế

Hàng VH3 của `docs/plan/lo-trinh.json`, đợt `van-hanh-on-dinh-1411`, mục D4 của `docs/ops/de-xuat-van-hanh-on-dinh-1411.md` §5.
Căn cứ: ADR-0014 (Ops cloud đọc số tổng hợp), hồ sơ `o-kpi-chi-do-local` (ON3), `lockdown-cloud-theo-facts` (ON23).

## 1. Vấn đề

13–14/11 kênh S03 đứt 34 giờ. Bản tin máy thu đẩy lên mỗi 15 phút đã mang trạng thái kênh (`health`), nhưng trang
`/ops/collections` trên máy chủ không đọc: nhánh máy chủ dùng `CLOUD_EMPTY.zaloHealth` và gom «Cần chú ý», «ống S03» vào một
Alert «Phần còn lại của trang chưa có số trên máy chủ». Người xem từ xa không có cách nào biết kênh đứt.

Số đo từ nhật ký cổng của máy thu, 21/12 11:52Z (chỉ đọc): 5.869 nhịp từ 20/10, 336 nhịp báo đứt gom thành 51 chuỗi; chuỗi dài
nhất 2.044 phút (13/11 01:09Z). Chạy `parseLog` trên đoạn nhật ký thật tới 14/11 11:00Z: giờ đứt ra đúng 13/11 01:09:22Z dù chuỗi dài hơn 24
giờ, nên bên ghi không phải sửa. Khoảng giữa hai nhịp: trung vị 15,3 phút, phân vị 95 là 15,6 phút, chỉ 3 lần trên 20 phút.

## 2. Ô nào trên màn đổi

Trang `/ops/collections` trên máy chủ. Trang máy thu không đổi ô nào.

| Ô | Hôm nay | Sau khi gộp |
|---|---|---|
| Vùng «Ống S03» | không có; tên vùng nằm trong Alert «Phần còn lại…» | có khung, ở mọi trạng thái bản tin |
| Nhãn của kênh khi máy thu báo đứt | không có | «Kênh đứt» đỏ, Alert «Kênh S03 đứt từ 2026-11-13 08:09 (GMT+7)» |
| Nhãn của kênh khi máy thu báo nối | không có | «Kênh kết nối» xanh (Hỏi-1) |
| Nhãn của kênh khi bản tin quá 45 phút | không có | giữ chữ của lần đo cuối, không xanh; Alert «Máy thu không đẩy số từ …» đã có |
| Nhãn của kênh khi không có số | không có | «Chưa có tín hiệu sống», viền xám |
| Vùng «Cần chú ý» | không có; tên vùng nằm trong Alert «Phần còn lại…» | có danh sách khi đã có bản tin; kênh đứt là mục «Đứt» |
| Alert «Phần còn lại…» | «Cần chú ý, ống S03, xoay vòng» | «xoay vòng» |

## 3. Cách làm

### 3.1 Đọc `health` ở một chỗ

`app/src/lib/ops-cloud.ts` thêm `CloudOpsView.kenhS03: CloudKenhS03 | null`, dựng bằng `toCloudKenhS03(facts)`:

```ts
export type CloudKenhS03 = {
  connected: boolean            // chỉ nhận boolean thật
  downSince: string | null      // chỉ khi connected = false và chuỗi giờ đọc được
  lastHeartbeatAt: string | null
  /** tuổi nhịp cuối LÚC ĐO (bên ghi tính), không tính lại theo giờ xem */
  heartbeatAgeMin: number | null
  /** cờ của bên ghi: có cảnh báo trong 24 giờ qua, có thể đã hết */
  imLang24h: boolean
  lechDanhSach24h: boolean
  uptime24h: number | null
  lastPostAt: string | null
}
```

`connected` không phải boolean, `health` vắng hay sai kiểu, hay nối mà `heartbeatAgeMin` không phải số → `null`: màn ghi «Chưa có tín hiệu
sống». Khuôn chọn trường theo `chonTruong` của route dead-man (VH4).
Thêm `CloudOpsView.nguonCu: boolean` (khối `freshness` quá 45 phút trong bản tin còn tươi) để 3.3 biết đầu vào nguồn đã cũ; khối
`lockdown` và `s03` đã có cờ `stale` riêng. `health` là khoá cấp ngoài của bản tin, không mang mốc đo riêng → cũ hay tươi theo `pushedAt`, tức `CloudOpsView.state`.

### 3.2 Khi nào được tô xanh

Xanh khi và chỉ khi: bản tin tươi (≤ 45 phút) ∧ `connected === true` ∧ `heartbeatAgeMin` là số ≤ 20. Nhịp cuối quá 20 phút lúc đo
nghĩa là bộ dò đã chết: trạng thái «nối» là của nhịp cuối, không phải của hiện tại. Trang máy thu hôm nay vẫn tô xanh ở ca này;
vòng này không sửa trang máy thu.

Tuổi nhịp lấy lúc đo, không tính lại theo giờ xem: nhịp 15 phút cộng chu kỳ đẩy 15 phút làm tuổi tính theo giờ xem vượt 20 phút
ngay cả khi kênh khoẻ, tức là báo động giả. Màn hiện giờ tuyệt đối của nhịp cuối.

### 3.3 Danh sách «Cần chú ý» trên máy chủ

Dùng lại `issuesOf` và `AttentionList`. Đầu vào từ bản tin: nguồn (khối `freshness`), lớp khoá an toàn và lượt máy tự trả lời
(khối `lockdown`), nhóm S03 (khối `s03`), kênh S03 (`health`). Danh sách gom đủ các đầu vào ấy chứ không riêng S03: một danh sách
«Cần chú ý» chỉ biết S03 mà ghi «Không có việc nào chờ» trong lúc nguồn khác trễ là trấn an sai.

Kết luận khi rỗng có hai mức:
- «Mọi thứ ổn» chỉ khi bản tin tươi, mọi khối đọc được và còn tươi, không lớp khoá an toàn nào «chưa kiểm được», kênh S03 đủ điều
  kiện tô xanh ở 3.2, hai cảnh báo ở 3.4 đều tắt.
- Còn lại: «Chưa kết luận được», mô tả nêu đúng phần chưa đo được. Danh sách có việc thì dòng nêu phần chưa đo được nằm ở mô tả
  đầu khung.

Mục riêng của máy chủ, không đi vào `issuesOf` của trang máy thu: bộ dò trễ («Dò kênh S03 trễ», nhãn «Trễ»). Mục kênh đứt trên máy
chủ ghi «đứt từ <giờ> · đăng nhập lại ở cổng Ops trên máy thu», không trỏ trang Nguồn dữ liệu của máy chủ vì ở đó không quét mã được.
Bản tin cũ không thành mục (đã có Alert vàng đầu trang).

### 3.4 Cảnh báo im lặng và lệch danh sách: nói là chuyện của 24 giờ qua

`parseLog` ở bên ghi giữ hai cờ này trọn 24 giờ kể cả khi đã hồi phục, còn `readZaloHealth` của trang máy thu tự hạ khi có bằng chứng
hồi phục. Biến cờ thành mục «Cần chú ý» là báo động giả tới 24 giờ (nhật ký có 4 dòng lệch danh sách ngày 17/12); giấu đi thì máy chủ có
thể ghi «Mọi thứ ổn» trong lúc ống đang im. Vì vậy: cờ tắt thì tin được là không có gì; cờ bật thì khung ống ghi một dòng chữ thường «Trong
24 giờ qua có cảnh báo im lặng; trạng thái hiện tại xem ở máy thu», và danh sách không được kết luận «Mọi thứ ổn».

### 3.5 Bố cục

Trên máy chủ: ô số → «Cần chú ý» (khi có bản tin) → sức khoẻ nguồn → luồng 7 ngày → «Ống S03» → khoá an toàn → nhóm S03 → Alert
«Phần còn lại…» → máy móc. «Cần chú ý» đứng ngay dưới hàng ô số để thấy trên điện thoại sau một lần cuộn.

`ZaloPipePanel` nhận thêm prop tuỳ chọn `cloud`; vắng prop thì ra đúng HTML hôm nay. `AttentionList` nhận thêm prop tuỳ chọn
`chuaDo` (danh sách phần chưa đo được) với cùng luật.

### 3.6 Ca thử đã có phải nới

`app/tests/o-kpi-chi-do-local.test.tsx`, ca «ON3-AC-4 ba trạng thái», khoá danh sách tiêu đề vùng được dựng trên máy chủ. Thêm hai
tiêu đề «Ống S03 …» và «Cần chú ý», như ON5 đã làm cho «Luồng 7 ngày qua». Lời của tiêu chí và bài đo đã ký của ON3 không đổi; lệnh
cấm chữ «Mọi thứ ổn», «Kênh kết nối» của ca ấy giữ nguyên, vì bản tin của ca không có nhịp nào.

### 3.7 Trùng với PR đang mở

**NK2 nguồn kho (PR 816, dãy P2) — trùng ba tệp mã.** PR ấy thêm khối «Nguồn kho» vào `collections-content.tsx`,
`collections-view.tsx` và sửa cùng dòng `CLOUD_HEADINGS` của `app/tests/o-kpi-chi-do-local.test.tsx`. Hai khối đứng ở hai chỗ khác nhau
của trang nên không giẫm nghĩa, nhưng git sẽ báo xung đột ở dòng `CLOUD_HEADINGS`. Khuyến nghị: NK2 gộp trước, VH3 viết mã trên main đã
có nó. Bài đo «trang máy thu không đổi» so với gốc chung của nhánh và main, không ghim một commit, để khối của NK2 không làm nó đỏ.

**HT68 nhịp sống DB (PR 818) — cùng bản tin, không trùng tệp mã.**

PR 818 đổi bên ghi (`pipeline/push-ops-facts.mjs`, `scripts/lib/ops-local.mjs`, `pipeline/lib/ai-calls.mjs`) và năm tệp test; không đổi
khoá `health`, `parseLog`, `ops-facts.ts`, `ops-cloud.ts` hay `components/ops/collections/`. VH3 không sửa bên ghi. Chỗ chung còn lại:
- Kiểu `ZaloHealth` và props dựng tay ở `collections-khong-so-s02.test.tsx`: VH3 giữ nguyên kiểu này nên không phải sửa tệp ấy.
- `LO-TRINH.html`, `PRODUCT-MAP.md` là tệp sinh: vẽ lại khi gộp.
Hai PR gộp theo thứ tự nào cũng được.

## Đặc tả UX
<!-- <<<UX-SPEC-TEMPLATE -->
### 1. Luồng

- Suôn sẻ: mở `/ops/collections` trên máy chủ → «Cần chú ý» có mục «Kênh S03 đứt» → khung «Ống S03» ghi đứt từ lúc nào → sang cổng Ops trên máy thu đăng nhập lại
- Biên: bản tin không có giờ đứt (máy thu chưa cập nhật mã) → «Kênh S03 đứt», không bịa giờ
- Lỗi & quay lại: không có bản tin hay `health` hỏng → «Chưa có tín hiệu sống»; trang vẫn dựng đủ các vùng khác

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| `/ops/collections` trên máy chủ | biết từ xa kênh S03 còn chạy không, đứt từ lúc nào | thanh bên Ops / cổng Ops trên máy thu |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-vh3-dut | `/ops/collections` máy chủ | nhãn đỏ «Kênh đứt»; Alert «Kênh S03 đứt từ <giờ>»; mục «Đứt» trong «Cần chú ý» | đăng nhập lại ở cổng Ops trên máy thu |
| ST-vh3-noi | `/ops/collections` máy chủ | nhãn xanh «Kênh kết nối»; giờ nhịp cuối; không mục kênh S03 | không |
| ST-vh3-do-tre | `/ops/collections` máy chủ | nhãn «Dò trễ» vàng, không xanh; Alert «Dò trễ»; mục «Dò kênh S03 trễ» | kiểm tác vụ gửi tín hiệu sống ở máy thu |
| ST-vh3-cu | `/ops/collections` máy chủ | Alert vàng «Máy thu không đẩy số từ …»; nhãn giữ chữ lần đo cuối, không xanh; danh sách rỗng ghi «Chưa kết luận được» | kiểm tác vụ đồng bộ ở máy thu |
| ST-vh3-thieu | `/ops/collections` máy chủ | nhãn viền xám «Chưa có tín hiệu sống», số «—»; không bản tin thì «Cần chú ý» ở lại Alert «Phần còn lại…» | mở cổng Ops trên máy thu |
| ST-vh3-may-thu | `/ops/collections` máy thu | y như trước | như cũ |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Giờ theo `fmtVnDateTime`, giờ VN. Không nút, không thao tác mới. 390 px không cuộn ngang trang.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `ZaloPipePanel` | mở rộng | khung đã có trên trang máy thu, thêm prop `cloud` |
| `AttentionList`, `issuesOf` | mở rộng | cùng danh sách với trang máy thu, thêm phần chưa đo được |
| `reui/alert`, `reui/badge` | dùng | biến thể đã cài |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: bảng-điều-khiển (dashboard-first)
Căn cứ: trang đã có, giữ khuôn `@reui/solution-dev-ops-6`; chỉ thêm hai vùng trang máy thu đang có, không tra mẫu ngoài.
### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | người vận hành xem từ xa |
| Việc chính | biết kênh S03 có đang chạy không |
| Tần suất | mỗi ngày |
| Số bản ghi | một |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->

## 4. Kiểm và áp

- Ca thử `app/tests/kenh-s03-tren-cloud.test.tsx`: nhật ký cổng tạm → `push-ops-facts` thật → route ingest thật → trang thật ở chế độ
  máy chủ. Tệp nằm trong `app/tests/` nên chạy ở CI.
- Bản thử nhìn được: `scripts/ops-cloud-proto.mjs` thêm `--kenh noi|dut|do-tre` (thêm dòng nhịp vào nhật ký giả của `demoHome`).
- Không migration, không ghi DB, không việc phải áp lên máy thu. Gộp là Vercel dựng bản mới; bản tin đang chạy đã có `health` và
  `downSince` nên màn đổi ngay lượt mở kế.
- Lùi: hoàn tác PR.
