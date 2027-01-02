# BT37 biểu đồ vòng phút theo ngày — thiết kế

Hàng BT37 của `docs/plan/lo-trinh.json`, mốc MSD2, đứng trên BT34 và PL22. Hợp đồng: `_acceptance/bieu-do-vong-phut/contract.md`.
Bản mẫu bấm được: `discovery/ban-mau.html` cùng hồ sơ.

## Hiện trạng (01/01/2027, main `56cde441e`)

- Số vòng phút chỉ in ra ở lệnh TT1 (`scripts/thuoc-dang-den-invest.mjs`), của một thời điểm. Mạnh 30/12: «Xếp việc biểu đồ vòng phút theo ngày trên Ops».
- Đích đã chốt: một nửa số tin trong 10 phút, 90% trong 30 phút, tính tới lúc tin đủ ảnh. Số tới lúc đủ ảnh chưa đo được: lệnh đo nằm ở nhánh của hàng AC7,
  chưa vào main.
- Đo trên bản chép DB ở M5 (chép 30/12 13:18, chỉ đọc): 28 ngày của S03 mất 52 giây sáng 01/01 lúc máy thiếu bộ nhớ và 60 giây tối 01/01 lúc máy đủ bộ nhớ, bảy ngày của S03 và S06 mất 34 giây.

## Số của một ngày đổi theo lúc đo

TT1 tính mọi tin đã hiện tới lúc chạy. Một tin lên muộn mười ngày mới vào mẫu sau mười ngày, nên ngày gần luôn trông nhanh hơn ngày cũ.

| Tin đăng ngày | TT1 chạy 25/12: n, một nửa, 90% | TT1 trên bản chép 30/12 | Cắt ở hết ngày kế tiếp |
|---|---|---|---|
| 20/12 | 110 · 57 phút · 1.735 phút | 140 · 1.165 · 1.771 | 136 · 1.080 · 1.756 |
| 13/12 | không đo | 107 · 48 · 11.827 | 61 · 35 · 48; 46 tin (43%) lên muộn |
| 23/12 | không đo | 214 · 48 · 822 | 204 · 47 · 139, thêm 10 tin lên muộn |

Vẽ theo cột giữa thì đường 90% dốc đều từ bảy ngày (13/12) xuống vài giờ (22/12). Đó là dấu của tin cũ lên muộn, không phải của việc nhanh lên.
Vì vậy mỗi điểm tính ở **cùng một tuổi** (Hỏi-1). Mỗi tin cổng có thể hiện của ngày D rơi vào đúng một nhóm:

| Nhóm | Nghĩa | Vào số phút |
|---|---|---|
| `n` lên kịp | hiện trước 00:00 ngày D+2 giờ VN | có |
| `muon` lên muộn | hiện từ 00:00 ngày D+2 tới lúc đo | không |
| `cho` còn chờ | đã đủ trường để cổng hiện, chưa có lượt đồng bộ nào mang lên | không |
| `chua_hien` | thiếu trường nên cổng chưa hiện; về sau hiện được thì chuyển sang `muon` | không |

`n + muon + cho + chua_hien` bằng tổng tin của ngày. Tỉ lệ muộn là `(muon + cho) / (n + muon + cho)`. Tin muộn được đếm tiếp tới khi ngày ấy 28 ngày tuổi, nên số này của ngày gần còn có thể tăng;
hai số phút thì không đổi. Trong 27 ngày đã chốt có 15 ngày muộn từ 10%.

### Điểm đẹp không được che tin chậm

Giám sát phán 01/01 khi nhận cách tính này, hai điều bắt buộc:

- **Số và tỉ lệ tin muộn của từng ngày hiện sẵn** ở dải «Tin lên muộn mỗi ngày» ngay dưới hai ô, không phải rê chuột. Ô từ 10% được tô đậm.
- **«Đạt» tính trên mọi tin**, tin muộn hay còn chờ là không đạt: một nửa đạt khi `(tin lên kịp trong 10 phút) / (n + muon + cho)` từ 50%; 90% đạt khi `(tin lên kịp trong 30 phút) / (n + muon + cho)` từ 90%.
  Điểm nằm dưới vạch đích mà ngày vẫn chưa đạt thì vẽ dấu ✕ đỏ thay cho chấm. Tin muộn lên thêm có thể lật một ngày từ đạt sang chưa đạt; ngày chưa chốt thì không kết luận.

Ngày 13/12: 48 phút với tin lên kịp, khoảng 8 ngày với mọi tin, nên đọc ra «chưa đạt».

Chữ «đạt đích» chỉ dùng cho đường đủ ảnh. Đường chữ hiện đủ điều kiện thì ghi «chữ kịp 10 phút, chưa tính ảnh».

Cột một nửa của 20/12 vẫn cao (1.080 phút): hôm ấy phần lớn tin lên vào ngày hôm sau, và hình phải cho thấy điều đó.

## Lưu gì

Bảng `dq_check_results`, tên kiểm `s03-vong-phut`, `status` luôn `pass`, mỗi NGÀY ĐĂNG một dòng, `entity` là ngày. `detail`:

```
{ v:1, ngay, do_luc, chot, dung_lai, bai, thieu_bai, chua_hien,
  chu: { n, p50, p90, kip10, kip30, muon, cho },
  anh: null | { n, p50, p90, kip10, kip30, muon, cho, khong_anh },
  doi: [{ ten, tu, toi, luc }] }
```

- `chot` là đúng khi đo từ 00:00 ngày D+2. Lúc ấy `n`, `p50`, `p90`, `kip10`, `kip30` chốt: các lượt sau chép lại từ dòng cũ, không tính lại, kể cả khi tin bị gỡ hay gộp. `muon`, `cho`, `chua_hien` cập nhật tới
  khi ngày ấy 28 ngày tuổi rồi cả dòng thôi đổi; `muon` không bao giờ giảm, kể cả khi tin muộn bị gỡ. Tin lên kịp bị gỡ sau khi chốt không được trừ vào
  tin muộn mới: `muon` ít nhất bằng số tin có giờ hiện từ 00:00 ngày D+2.
- `thieu_bai`: số bài S03 của ngày dưới nửa trung vị 14 ngày trước, không gồm ngày đang xét. Ngày 28/12 có 1.447 bài, ngày thường khoảng 11.000. 0 bài thì vẽ «đứt».
- `doi` là các lần đổi công tắc trong ngày, đọc từ `ops_audit`: đường nhanh (`s03:lan-nhanh`). Công tắc ảnh công khai
  chưa có trong main, nối cùng lúc với số đủ ảnh. Ghi vào dòng để máy chủ đọc cùng chỗ.
- `anh` để trống ở vòng này. Khi AC7 vào main, một việc nối sau điền nó theo ba luật Mạnh duyệt 30/12 07:16. Hình đã vẽ được đường thứ hai và được thử bằng dữ liệu giả.
- Dòng không có mã tin, chữ bài, tên nhóm hay tên nguồn.

Bảng đã trong danh sách gửi cloud nên không đổi đường gửi, không migration. Bên đọc lấy dòng mới nhất của mỗi ngày, nên dòng cũ còn sót ở máy chủ không đổi hình.

## Lệnh đo

`scripts/vong-phut/do-ngay.mjs`, mượn `cauDo`, `cuaSo`, `docLuotSync`, `docTepRieng`, `docHangSoVisible` của TT1 nên định nghĩa «đăng», «hiện», «cổng hiện được» chỉ
có một chỗ. Lệnh chỉ thay câu gộp cuối để thêm mốc cắt. TT1 không sửa.

- Không tham số, gọi trong ngày T: đo các ngày từ T−28 tới T−1, không lùi trước dòng đầu tiên. Nhờ vậy bước đo đứng nhiều
  ngày thì lượt kế tiếp tự bù, và không dòng tạm tính nào kẹt lại. Ghi trong một giao dịch, tối đa ba lần thử một ngày, cách nhau một giờ (nếp C2).
- **Chưa có dòng nào thì bước hằng ngày không đo, không ghi.** Lệnh dựng lại là công tắc bật: gộp mã vào main chưa làm DB máy thu đổi gì. Tắt: xoá các dòng của tên kiểm này, hoặc đặt tệp dừng.
- `--dung-lai <số ngày>`: chạy tay một lần khi áp, tối đa 28 ngày, chỉ điền ngày chưa có dòng hay chưa chốt, `dung_lai: true`. 28 ngày là bề rộng đo được trong một phút, và
  cổng chỉ giữ tin thấy trong 30 ngày nên lùi nữa số sẽ thấp dần.
- `--thu`: in dòng sẽ ghi, không ghi.
- Trần 90 giây cho câu đo, 120 giây cho cả lệnh. Câu 28 ngày mất 52 và 60 giây ở hai lần đo trên M5; máy thu chưa đo. Khi chạy thử `--thu` trên máy thu mà câu quá 60 giây thì chia thành hai câu 14 ngày, không nới trần. Quá trần hay lỗi thì không ghi, không xoá dòng nào và in một dòng `JOB WARN [vong-phut]`.

Chỗ cắm: cuối `pipeline/do-lam-giau.mjs`, ngay sau bước C2, thành một tiến trình riêng. Lỗi hay quá trần ở đây không đụng số của C2 và không đổi mã thoát của lượt. Không sửa
`cloud-sync.sh` hay `cloud-sync-do.sh`. Không thêm lịch launchd.

## Vẽ gì

Câu dưới tiêu đề nói mỗi điểm là gì. Khi đường đủ ảnh chưa có số, chú giải của vạch đích ghi «đích, tính tới lúc đủ ảnh» và số chữ hiện không được gọi là đã đạt đích.

Tên khối: «Vòng phút của tin S03, tới lúc hiện chữ»; khi có số đủ ảnh thì bỏ vế sau. Hai ô cạnh nhau, cùng trục ngày: «Một nửa số tin lên kịp, trong» (đích 10 phút) và «90% số tin lên kịp, trong» (đích 30 phút). Mỗi ô hai đường: đủ ảnh (xanh) và chữ hiện
(cam). Dưới là bốn số: tin lên kịp, tin lên muộn, tin cổng chưa hiện được, tin không có ảnh dùng được.

- Trục (máy quyết, người lật được): nén theo phút, giờ, ngày, vạch ở 10 phút, 30 phút, 1 giờ, 3 giờ, 12 giờ, 1 ngày, 7 ngày. Số thật trải từ 24 phút tới hơn một ngày; cắt ở 180 phút thì 10 trên 28
  điểm của ô 90% ra ngoài khung và đường đứt thành mẩu. Hình ghi rõ trục nén.
- Trống: ngày chưa đo để hở, đường không nối qua. Ngày gần nhất chưa hết hạn vẽ nét đứt, nhãn «tạm tính».
- Chữ số dưới 90 phút ghi phút, dưới 36 giờ ghi giờ, còn lại ghi ngày; bảng số cho trình đọc màn hình luôn ghi phút.
- Nhãn cố định tới khi cổng có ô ảnh: «Đủ ảnh tính trên API; cổng Invest chưa có ô ảnh».
- React chỉ đọc và vẽ (luật 10).

Khối đứng ở `/ops/data-flow`, ngay trên «Số mốc S03 theo ngày». Nó có bộ chọn 14, 30, 60 ngày riêng, không theo bộ lọc chung của trang, và câu dưới tiêu đề nói mỗi điểm là gì.

## Lối đã bỏ

- Vẽ thẳng số TT1 và tính lại bảy ngày gần nhất (phán của giám sát 30/12, trước khi có số trên): ngày 13/12 tới ngày thứ bảy vẫn là 48 phút rồi sau đó nhảy lên 11.827.
- Chỉ tính lại bảy ngày gần nhất: bước đo đứng mười ngày thì dòng tạm tính cuối cùng kẹt lại với số đẹp giả, và 46 tin muộn của 13/12 không bao giờ được đếm.
- Trục đều, cắt ở 180 phút: xem mục trục ở trên.
- Hạn bảy ngày: ngày nào cũng phải chờ bảy ngày mới chốt, và đường 90% lại mang dấu của tin lên muộn.
- Đợi AC7 rồi vẽ cả hai đường: chưa thấy gì trước khi bật đường nhanh, mất phần «trước» để so.
- Lưu mỗi lần đo một dòng bảy ngày: bên đọc phải tự chọn bản nào thắng.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: mở Ops → Dòng chảy dữ liệu → thấy khối «Vòng phút của tin S03» → đọc hai số lớn so với đích → nhìn đường trước và sau vạch bật công tắc → rê vào ngày lạ đọc số.
- Biên: đường đủ ảnh chưa có số; ngày S03 đứt hay thiếu bài; ngày nhiều tin lên muộn; ngày gần nhất còn tạm tính.
- Lỗi & quay lại: đọc hỏng → khối báo lỗi kèm «Thử lại», phần khác của trang vẫn dùng được.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Dòng chảy dữ liệu (`/ops/data-flow`) | biết tin S03 lên nhanh hay chậm theo thời gian, so với đích | menu Ops / khối «Số mốc S03 theo ngày» ngay dưới |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-vong-phut-chu | Dòng chảy dữ liệu | đường chữ hiện, ô đủ ảnh ghi «chưa đo» | rê vào ngày lạ |
| ST-vong-phut-du-anh | Dòng chảy dữ liệu | hai đường, vạch ngày bật công tắc | so trước và sau vạch |
| ST-vong-phut-trong | Dòng chảy dữ liệu | «Chưa có ngày nào được đo» và giờ bước đo chạy | quay lại hôm sau |
| ST-vong-phut-dung-do | Dòng chảy dữ liệu | hình cũ còn nguyên, câu «Chưa đo từ ngày …» | xem trang Lượt chạy |
| ST-vong-phut-loi | Dòng chảy dữ liệu | «Không đọc được số vòng phút» và nút «Thử lại» | bấm Thử lại |
| ST-vong-phut-dang-tai | Dòng chảy dữ liệu | khung xương đúng chỗ hai ô | chờ |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Chọn 14, 30 hay 60 ngày, mặc định 30; không tải lại trang.
- Dưới 820 px hai ô xếp dọc; không cuộn ngang ở 375 px.
- Phím mũi tên trái, phải đi từng ngày; nhãn hiện như khi rê chuột.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| Frame, SectionHeader, ToggleGroup, ChartContainer, Empty, Alert, Skeleton | dùng | đã có ở trang này hay khối BT34 |
| Hình hai đường có đích, vạch công tắc, dấu ✕; dải tin muộn | ghép | `HinhDuong` của BT34 chỉ một đường, không có đích |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: bảng-điều-khiển (dashboard-first)
Căn cứ: `/ops/data-flow` đã là khuôn này trong `routes.md`; khối mới là một vùng của nó.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | người vận hành, ở đây là Mạnh |
| Việc chính | nhìn phút lên cổng theo ngày để biết đang tốt lên hay xấu đi |
| Tần suất | mỗi ngày |
| Số bản ghi | một dòng mỗi ngày, tới 60 ngày |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->

## Kế hoạch giao diện (7 dòng)

1. Bề mặt: operational. 2. Khuôn: Dashboard grid. 3. Khung: Frame. 4. Mật độ: dense. 5. Vùng: các khối trên (giữ) → «Vòng phút của tin S03» → «Số mốc S03 theo
ngày» và phần dưới (giữ). 6. Trạng thái: như bảng trên. 7. Chuyển động: không.

## Không gian đã quét

Preset ma trận kiểm. Thước đủ: kết quả đo 28 ngày trên bản chép, khuôn dòng C2, khối BT34. Chân ngành: để hở khi thiếu số và ghi chú sự kiện trên trục thời gian [NGÀNH: Grafana].

- A. Một ngày: có số đã chốt · tạm tính · nhiều tin lên muộn · dưới đích mà chưa đạt · 0 tin lên kịp · thiếu bài · đứt · chưa đo · dựng lại.
- B. Đường: chữ hiện · đủ ảnh có số · đủ ảnh chưa đo · 90% chưa tới vì còn chờ.
- C. Lượt đo: đúng giờ · chạy lại · quá trần · hỏng giữa lúc ghi · đứng 3 ngày · đứng 10 ngày · chưa dựng lại lần nào.
- D. Chỗ đọc: Ops máy thu · Ops máy chủ · bảng «Kiểm chất lượng».

Core: A đủ 9, B đủ 4, C đủ 7, D đủ 3. Later: nối số đủ ảnh, đường S06, giờ làm giàu, tách theo chặng. Never: cảnh báo từ hình này.
