# BT11 quyền dùng của nguồn một chỗ — thiết kế

Hàng `BT11` của `docs/plan/lo-trinh.json`, mốc MSD6. Hạng T3: chạm luật 5 và luật 6. Bản này chỉ có hồ sơ và kế hoạch, chưa có mã.
Nguồn chỉ gọi bằng mã `S0x`.

## 1. Vì sao

Muốn biết một nguồn được hiện ở đâu, hôm nay phải đọc hai luật dài trong `AGENTS.md`, tám mục ROADMAP, rồi tìm trong mã. Sổ từ vựng đã có danh
sách «nguồn không hiển thị» (S02, S08), nhưng danh sách ấy có hai chỗ hở:

- Nó chỉ trả lời cho tin rao. Ảnh tin, thông tin dự án và chỉ số giá tổng hợp không có chỗ khai.
- Nó là danh sách cấm. Nguồn mới mà quên khai thì **hiện ra công khai**, không phải bị chặn.

## 2. Quyền của 17 nguồn

Một nguồn không có một quyền chung. S08 có thông tin dự án công khai (mục 38) nhưng tin thì không bao giờ hiện (luật 6). Giá chủ đầu tư của S08
công khai (luật 5, 08/11), còn giá của S16 thì chưa lên cổng (Mạnh duyệt DA13, 05/12). Vì vậy sổ khai theo **năm loại dữ liệu**:
tin rao · ảnh tin · thông tin dự án (gồm tên toà, căn, ranh giới) · giá và quỹ căn chủ đầu tư · chỉ số giá tổng hợp.

Mỗi ô nhận một trong năm giá trị: `portal` + `api` (cổng và API) · chỉ `portal` · chỉ `api` · `calibration` (chỉ hiệu chuẩn, chỉ ở trang
Chất lượng của Ops) · `internal` (chỉ nội bộ, ở Ops). Ô bỏ trống đọc là chưa khai và bị chặn như `internal`.

| Nguồn | Tin rao | Ảnh tin | Thông tin dự án | Giá, quỹ căn CĐT | Chỉ số tổng hợp | Chờ Mạnh |
|---|---|---|---|---|---|---|
| S01 | cổng, API | chỉ cổng | — | — | — | |
| S02 | chỉ hiệu chuẩn | — | — | — | chỉ hiệu chuẩn | |
| S03 | cổng, API | cổng, API | cổng, API | — | — | |
| S04 | — | — | cổng, API | — | — | Hỏi-3 |
| S05 | cổng, API | chỉ nội bộ | — | — | — | Hỏi-3 |
| S06 | cổng, API | cổng, API | cổng, API | — | chỉ nội bộ | |
| S07 | chỉ nội bộ | — | cổng, API | — | chỉ nội bộ | Hỏi-3 |
| S08 | chỉ nội bộ | — | cổng, API | cổng, API | — | Hỏi-4 |
| S09 | — | — | cổng, API | cổng, API | — | |
| S10 | — | — | chỉ nội bộ | chỉ nội bộ | — | Hỏi-2 |
| S11 | — | — | cổng, API | — | — | |
| S12–S15 | — | — | chỉ nội bộ | — | — | Hỏi-3 |
| S16 | chỉ nội bộ | — | cổng, API | chỉ nội bộ | — | Hỏi-1 |
| S17 | — | — | chỉ nội bộ | — | — | Hỏi-3 |

«—» là nguồn không có loại dữ liệu ấy; trong sổ là ô bỏ trống. Hai điều sổ này không khai lại vì không phải quyền theo nguồn: số người bán
hiện theo luật 6 (nút «Xem số», lớp L3 của API), và ID căn S02 dùng làm danh sách thu của S01.

**Căn cứ của từng ô công khai.** Lời ở luật là gốc; ô nào luật không nói tới mặt ấy thì dẫn hồ sơ Mạnh đã ký.

| Ô | Cổng | API |
|---|---|---|
| S01 tin rao | luật 5: «dữ liệu lên cổng vẫn do S01 tự thu» | hồ sơ `data-api-tin-hien-thi`, ký 27/11: tin thuê ngắn hạn mang S01 |
| S01 ảnh tin | đang chạy ở trang thuê ngắn hạn, ảnh tự thu | không: API trả tin ngắn hạn không kèm ảnh, chốt 27/11 |
| S03, S06 tin rao | luật 6 (02/11) | luật 6 (28/11) |
| S03, S06 ảnh tin | luật 6 (02/11, nhắc lại 02/12); chưa màn nào đọc | luật 6 (02/12) |
| S03 thông tin dự án (tên toà) | hồ sơ `gan-tin-len-cloud`, duyệt 01/12 | hồ sơ `danh-ba-len-cloud`, duyệt 16/12 |
| S06 thông tin dự án (nối tin vào dự án) | hồ sơ `trang-du-an-invest` Hỏi-2, duyệt 05/12 | hồ sơ `data-api-du-an-cho-inventory`, duyệt 23/12 |
| S07, S08, S09 thông tin dự án | luật 5 (08/11) | luật 5 (08/11) |
| S08 giá, quỹ căn | luật 5 (08/11): «cũng công khai» | luật 5 (08/11) |
| S09 giá, quỹ căn | hồ sơ `trang-du-an-invest` AC-2, duyệt 05/12 | hồ sơ `data-api-du-an-cho-inventory`, duyệt 23/12 |
| S11 thông tin dự án | luật 5 (08/11): «nguồn nhà nước» | như bên; chưa nạp dòng nào |
| S16 thông tin dự án | tên toà: hồ sơ `gan-tin-len-cloud` Ngoài-1, ký 02/12 → **Hỏi-1** | tra từng căn: PB6 (27/11), DN4 (16/12) → **Hỏi-1** |
| S04, S05 | không lời nào → **Hỏi-3** | không lời nào → **Hỏi-3** |

## 3. Chỗ hai nơi nói khác nhau

| # | Một nơi nói | Nơi khác nói | Khuyến nghị |
|---|---|---|---|
| Hỏi-1 · S16 | ROADMAP §3 mục 48 (14/11): hiện mã căn lấy bằng đăng nhập lên cổng hay API «chưa có lời», mặc định chỉ nội bộ. Ghi chú S16 trong sổ từ vựng: không rời máy thu | Mạnh ký ba lần sau đó: tên toà S16 lên cổng (02/12), API tra từng căn (27/11 và 16/12, mã căn chỉ ở dạng băm có khoá). `AGENTS.md` không nhắc S16 | Theo ba lời sau: thông tin dự án S16 **ra cổng ở mức tên toà, ra API ở mức tra từng căn**; tin rao, giá và quỹ căn S16 chỉ nội bộ |
| Hỏi-2 · S10 | Luật 5 và mục 38 (08/11) kể tên S07, S08, S09 và nguồn nhà nước, không có S10 | Migration 089 và ghi chú S10 trong sổ từ vựng viết «thông tin dự án S10 là công khai theo mục 38». Migration 181 lại viết: đưa số bù S10 lên cloud cần lời riêng của Mạnh | **Chỉ nội bộ** tới khi có lời. Hôm nay S10 chỉ góp phần chứng một dự án có thật; tên, giá, thuộc tính căn của S10 không ra ngoài |
| Hỏi-4 · S08 | Câu đầu của luật 5 (24/10) và bảng nguồn ROADMAP §2.3: chỉ nội bộ | Câu sửa đổi của luật 5 và mục 38 (08/11): thông tin dự án, giá chủ đầu tư, trạng thái quỹ căn là công khai | Theo lời 08/11, và sửa dòng cũ ở §2.3. Tin S08 vẫn không bao giờ hiện |

Hỏi-3 là chỗ **không nơi nào nói**: S04, S05, phần tin rao của S07, S12 tới S15 và S17. Khuyến nghị: giữ đúng cái đang chạy (S04 và tin S05
hiện công khai; ảnh S05 chưa), còn lại chỉ nội bộ.

Lời Mạnh trả ở Cổng Phạm vi vào ROADMAP §3 thành một mục, và `AGENTS.md` luật 5 thêm một dòng trỏ tới sổ quyền. Chữ luật cũ không xoá.

## 4. Bảng phủ ca — mọi chỗ mã tự ghi quyền

Quét ngày 25/12 trên `a37af9331`. «Quyền» là chỗ quyết nguồn nào được hiện hay không; chỗ ghi mã nguồn vì lý do khác nằm ở cuối bảng.

| # | Chỗ | Nay ghi gì | Ai đọc phía sau | Xử lý |
|---|---|---|---|---|
| Q1 | `pipeline/mappings.yaml` `nguon_khong_hien_thi` | cấm S02, S08 | bộ sinh hằng cho app, API, agent, pipeline | thay bằng sổ quyền `source_rights` |
| Q2 | `app/src/lib/offers-filters.ts`, `offers-public.ts` | loại nguồn có tên trong danh sách cấm | trang Bán, Cho thuê, chi tiết, «Xem số», trang dự án | đổi sang chỉ nhận nguồn được phép |
| Q3 | `data-api/src/routes/listings.ts`, `lib/nguon-an.ts` | như Q2; nhánh thuê ngắn hạn luôn trả S01 | khách API | như Q2; nhánh S01 cũng hỏi quyền |
| Q4 | `data-api/src/lib/anh-kho-rieng.ts` | trả ảnh của mọi nguồn có dòng | khách API | chỉ ảnh của nguồn có quyền ảnh |
| Q5 | `pipeline/anh-cong-khai.mjs` | mặc định S03, S06 | thùng ảnh công khai | đọc từ sổ |
| Q6 | `pipeline/lib/dien-tich-suy-ra.mjs` | cấm S02, S08 | lệnh đếm tin có dải diện tích | đọc từ sổ |
| Q7 | `components/ops/collections/` ba tệp, bốn chỗ | riêng S02 không hiện số | trang Thu thập | hỏi «nguồn này chỉ hiệu chuẩn?» |
| Q8 | `data-api/src/lib/ten-toa.ts` | thứ tự S09, S08, S16, S03 | phép đo tên toà | giữ thứ tự; bộ kiểm so với sổ |
| Q9a | view 173 `registry_buildings` (tên toà chính) | chỉ nhận S09, S08, S16, S03 | trang dự án và chi tiết tin ở cổng; API | **BT11b**; hàng này so với sổ theo mặt cổng, lệch thì đỏ |
| Q9b | view 173 `registry_building_names`, `registry_code_hashes`, 181 `v_chieu_units` | **không lọc nguồn nào** ngoài số bù | API tra toà, tra căn | **BT11b**; hàng này đếm nguồn thật trên bản chép DB, có nguồn không được phép thì đỏ |
| Q9c | view 164 (hồ sơ dự án): phần tin | loại S02, S08 | dự án nào có trang | **BT11b**; hàng này đếm nguồn thật như Q9b |
| Q10 | view 181 | số bù S08, S10 ở lại máy thu | bản danh bạ lên cloud | **BT11b** |
| Q11 | `pipeline/sync-cloud.mjs`, `lib/s16-soat.mjs` | bảng S16, mã tài khoản S03 không lên cloud | cloud | **BT11b** |
| Q12 | `docs/`, `AGENTS.md`, ghi chú `policy` S08, S10, S16 của sổ từ vựng | quyền bằng lời | người đọc | ghi chú `policy` trỏ về sổ; luật giữ chữ |

Không phải quyền, để nguyên: nhãn «Chưa xác minh» của S03; danh sách nguồn mà một thước đo hay một bộ nạp áp dụng (S03, S05, S06…); thứ tự
tin cậy khi hai nguồn lệch nhau; danh mục lượt chạy; ai được duyệt lệnh S03; số S02 mà trang Chất lượng đọc.

## 5. Cách làm

**Một chỗ khai.** `source_rights` trong `pipeline/mappings.yaml`, thay `nguon_khong_hien_thi`. Mỗi nguồn một mục:

```yaml
source_rights:
  - code: S06
    listings: [portal, api]
    media: [portal, api]
    project_info: [portal, api]
    developer_price: []
    aggregate_index: [internal]
    basis: "AGENTS.md luật 6; ROADMAP §3 mục 27"
```

«Sổ nguồn» trong câu giao có thể hiểu là bảng `source_registry`. Không đặt quyền ở đó: bảng ấy là tầng A, chỉ có ở máy thu, nên cổng và API
trên cloud không đọc được. Đặt ở sổ từ vựng thì không cần DDL cloud, và đổi quyền luôn đi qua một PR có người duyệt.

**Bộ sinh** (`pipeline/lib/vocab-core.mjs`) phát hằng `SOURCE_RIGHTS` cho bốn đích sẵn có. `SOURCE_HIDDEN` bỏ hẳn; bên đọc nó đổi theo.
Một hàm nhỏ `sourcesAllowed(loại, mặt)` ở mỗi đích trả danh sách nguồn được phép.

**Đổi từ cấm sang cho phép.** Câu lọc tin đổi từ «không nằm trong danh sách cấm» thành «nằm trong danh sách được phép». Nguồn chưa khai thì
không ra. API giữ nguyên cách đóng khi sổ hỏng: trả 503 với mã lỗi `HIDDEN_SOURCES_NOT_CONFIGURED`, vì mã ấy khách đã thấy trong tài liệu.

**Đường chưa lọc được lúc chạy.** Trang thuê ngắn hạn của cổng đọc bảng chỉ có S01; thông tin dự án và giá chủ đầu tư đi qua view đã gộp nhiều
nguồn, không còn cột nguồn. Tắt quyền ở những ô này mà mã vẫn trả dữ liệu là hỏng im lặng. Vì vậy cạnh sổ có một bảng «đường đọc»: mỗi cặp
ô × mặt đang công khai thuộc **đúng một** nhóm. Bảng §2 có 33 cặp:

| Nhóm | Cặp | Số | Tắt trong sổ thì |
|---|---|---|---|
| Lọc theo sổ | tin S03, S05, S06 ở cả hai mặt; tin S01 ở API; ảnh S03, S06 ở API | 9 | dữ liệu ngừng ra, không sửa mã |
| Chưa lọc | tin và ảnh S01 ở cổng; thông tin dự án S03, S04, S06, S07, S08, S09, S16 và giá S08, S09 ở cả hai mặt | 20 | bộ kiểm đỏ, nêu đường phải sửa |
| Chưa có đường đọc | ảnh S03, S06 ở cổng; S11 ở cả hai mặt | 4 | không có gì để ngừng; khi có đường đọc thì phải chuyển nhóm |

Cặp công khai nào không nằm trong bảng thì bộ kiểm cũng đỏ, nên danh sách không thể thiếu mà không ai biết. BT11b chuyển phần thông tin dự án
và giá sang nhóm đầu.

**Đỏ ở đâu.** Sổ sai khuôn thì bộ sinh từ chối ngay, không ghi tệp nào. Tắt một ô chưa lọc thì bộ sinh vẫn chạy, còn `--check` (chạy ở CI)
đỏ, nên PR không gộp được cho tới khi sửa đường đọc.

**Bộ quét chỗ ghi cứng** (`scripts/quet-quyen-nguon.mjs`, chạy ở CI): tìm mọi danh sách hay phép so mã nguồn trong app, API, đường ống. Chỗ
không thuộc sổ phải nằm trong bảng miễn có lý do; các chỗ Q9–Q11 mang nhãn BT11b. Thêm chỗ mới thì đỏ và nêu tệp, dòng.

**Bộ quét không thấy:** thước và lệnh vận hành ở `scripts/`, `pipeline/scripts/`; phép chọn đúng một nguồn (`source = 'S10'`) ngoài lối ra, kể cả
trong view của migration mới; mã nguồn ghép từ biến hay nối chuỗi. Người soát PR phải nhìn các chỗ ấy.

**Đổi quyền sau này**, trong một PR:

1. Sửa dòng của nguồn trong `source_rights` (`pipeline/mappings.yaml`), kèm căn cứ cho quyền công khai.
2. Sửa dòng của nguồn trong bảng kỳ vọng `pipeline/scripts/fixtures/quyen-nguon-bang.json`. Bảng chép tay này là lần nhìn thứ hai: sổ đổi mà
   bảng chưa đổi thì ca BT11-AC-1 đỏ và nêu đúng dòng.
3. `node pipeline/vocab.mjs --write`, rồi `node pipeline/vocab.mjs --check`.

Đóng quyền ảnh của một nguồn thì chỉ có vậy, không sửa mã. Thêm việc ở bốn ca:

- Đóng một cặp tin rao: tin ngừng ra ngay, nhưng số tổng hợp tính từ tin (giá theo phường, hạng giá, giá để so, số tin theo toà, dự án có trang nhờ có tin, số tin ở `/v1/markets`, `/v1/coverage`) chưa hỏi
  sổ, nên `--check` đỏ và nêu tệp phải sửa; cho tệp ấy đọc sổ rồi bỏ dòng của nó trong `DUONG_SUY` (`pipeline/lib/quyen-nguon.mjs`).
- Đóng một cặp chưa lọc: `--check` đỏ; sửa đường đọc trước rồi chuyển nhóm trong `DUONG_DOC` (`pipeline/lib/quyen-nguon.mjs`).
- Mở một cặp công khai mới: thêm dòng của nó vào `DUONG_DOC` và sửa số cặp `nhom_duong` trong bảng kỳ vọng. Cặp thuộc nhóm lọc theo sổ thì thêm cả ô
  đo ở `rang/o-do.mjs` của hồ sơ.
- Các phép đo trên dữ liệu cấy của hồ sơ này (E2, E3, E5) lấy quyền ngày 25/12 làm mốc. Đổi quyền tin rao hay ảnh của S01, S03, S05, S06 thì sửa danh
  sách ở `rang/o-do.mjs` trước khi ghim lại hồ sơ.

Rút quyền ảnh thì API và lượt dựng ngừng ngay sau khi triển khai, nhưng tệp ảnh thu nhỏ đã nằm trong thùng công khai vẫn còn; gỡ tệp là một lệnh riêng.

## 6. Lối đã loại

| Lối | Vì sao không |
|---|---|
| Cột quyền trong `source_registry` | cloud không có bảng này; đưa lên cần DDL cloud và kéo tầng A theo |
| Một quyền chung cho mỗi nguồn | S06 có tin công khai mà chỉ số thì không; S08 ngược lại. Một ô không ghi được cả hai |
| Giữ danh sách cấm, thêm cột | nguồn quên khai vẫn hiện ra công khai |
| Bốn loại dữ liệu, gộp giá vào thông tin dự án | giá S08 công khai mà giá S16 thì không; một ô không ghi được cả hai |
| Đổi luôn đường cloud và view 164, 173, 181 | đó là BT11b; gộp vào là hai lớp khó đảo trong một PR |

## Đặc tả UX

<!-- <<<UX-SPEC-TEMPLATE -->
### 1. Luồng

- Suôn sẻ: quản trị viên mở Nguồn dữ liệu → bảng «Quyền dùng của nguồn» đứng ngay dưới tiêu đề → đọc ô của nguồn cần xem (điểm ra: Thu thập)
- Biên: nguồn có trong danh mục mà sổ quyền chưa khai → vẫn có hàng, cả năm ô ghi «Chưa khai»; máy chủ không có danh mục → bảng vẫn hiện
- Lỗi & quay lại: đọc danh mục lỗi → bảng vẫn hiện từ sổ, cột Vai trò chỉ còn «—»

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| `/ops/sources` | xem mỗi nguồn được dùng ở đâu | thanh bên Ops / Thu thập |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-nguon-day-du | `/ops/sources` | 17 hàng, mỗi hàng: mã, vai trò, năm ô quyền, căn cứ | đọc, lọc theo mã |
| ST-nguon-chua-khai | `/ops/sources` | hàng có năm huy hiệu «Chưa khai», dòng phụ «Không lên cổng, không ra API» | khai trong sổ quyền rồi mở PR |
| ST-nguon-may-chu | `/ops/sources` trên máy chủ | bảng quyền, dưới là thông báo «Nguồn dữ liệu chỉ quản trị ở máy thu» như nay | sang cổng Ops trên máy thu để quản trị |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Chỉ đọc, không có nút đổi quyền. Câu mô tả: «Đổi quyền là sửa sổ quyền trong kho và qua người duyệt.»
- Chỉ quản trị viên mở được trang, như nay. Bảng quyền không có cột tên thật.
- Màn 375 px: bảng cuộn ngang trong khung của nó, trang không tràn; cột Mã đứng yên.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `InsightGrid` | dùng | bảng danh mục cạnh nó đang dùng |
| `Badge` ReUI | dùng | năm nhãn quyền: `success-light` khi ra ngoài, `warning-light` khi chưa khai, `outline` cho phần còn lại |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: một-cột-cuộn
Căn cứ: trang hiện có đã là các khung xếp dọc, chỉ thêm một khung bảng; không có khuôn thứ hai khả dĩ.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | quản trị viên Ops |
| Việc chính | tra xem một nguồn được hiện ở đâu và theo lời nào |
| Tần suất | hiếm |
| Số bản ghi | vài chục |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->

Bản thử nhìn (số liệu theo bảng §2):

| Mã | Vai trò | Tin rao | Ảnh tin | Thông tin dự án | Giá, quỹ căn CĐT | Chỉ số tổng hợp | Căn cứ |
|---|---|---|---|---|---|---|---|
| S02 | Hiệu chuẩn | Chỉ hiệu chuẩn | — | — | — | Chỉ hiệu chuẩn | Luật 5, luật 6 |
| S06 | Rao vặt công khai | Cổng và API | Cổng và API | Cổng và API | — | Chỉ nội bộ | Luật 6; mục 27 |
| S16 | Danh mục chủ đầu tư | Chỉ nội bộ | — | Cổng và API | Chỉ nội bộ | — | Lời 27/11, 02/12, 16/12 |

## 7. Từ vựng thêm vào `CONTEXT.md`

- **Quyền dùng của nguồn** — nguồn được hiện ở mặt nào, theo từng loại dữ liệu. Code `source_rights`, `SOURCE_RIGHTS` · RESO: — (chính sách, không
  phải field dữ liệu) · _Tránh_: phân quyền nguồn (lẫn với vai người dùng), nguồn ẩn.
- Nhãn giá trị: «Cổng và API» · «Chỉ cổng» · «Chỉ API» · «Chỉ hiệu chuẩn» · «Chỉ nội bộ» · «Chưa khai».

## 8. Kế hoạch thi công (sau Cổng Phạm vi; Cổng 1.5 duyệt bản chi tiết)

1. Sổ quyền, bộ kiểm sổ, bộ sinh; ca đỏ cho từng kiểu sai.
2. Cổng: câu lọc tin. API: câu lọc tin, nhánh thuê ngắn hạn, ảnh. Đổi các thước đang đọc chữ `SOURCE_HIDDEN`
   (`thuoc-dang-den-invest*.mjs`, `do-s03-len-cong.mjs`, `dien-tich-suy-ra-db.test.mjs`, test của vocab, của API và của trang dự án).
3. Bộ dựng ảnh, lệnh đếm dải diện tích, trang Thu thập.
4. Bảng trên trang Nguồn, cả máy thu lẫn máy chủ.
5. Bộ quét chỗ ghi cứng, nối vào CI.
6. ROADMAP §3 mục mới theo lời Mạnh, dòng trỏ ở luật 5, sửa dòng S08 ở §2.3, `CONTEXT.md`, `data-api/CLAUDE.md`.

Tệp mã ngoài vùng khai của hàng: `app/src/lib/offers-public.ts`, `app/src/components/ops/collections/**`, `app/src/components/ops/sources/**`,
`data-api/src/{app.ts,routes/listings.ts}`, `pipeline/{anh-cong-khai.mjs,lib/vocab-core.mjs,lib/dien-tich-suy-ra.mjs,scripts/**}`,
`scripts/**`. Không migration, không DDL, không ghi DB nào.

**Triển khai:** gộp là app và API trên Vercel dựng lại. Lùi: hoàn lại PR. Hành vi hôm nay giữ nguyên (AC-6), nên lần gộp này không đổi gì
người dùng cổng hay khách API thấy.
