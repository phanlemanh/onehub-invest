# PB17 — Property của data-api không đọc `source_registry`

Hàng PB17 (đợt quản lý khách API 28/11), hợp đồng mới từ Cổng Bằng chứng PB6 (Ngoài-1, Ngoài-2 của
`_acceptance/data-api-property-danh-ba-nha/review-findings.md`). T2, hàng nền API: không ô nào trên màn Invest đổi.

## 1. Hiện trạng (đo trên `main` 48ec70352, DB máy thu)

`data-api/src/routes/properties.ts` đọc `source_registry` ở đúng một chỗ: `cacNguonMa()` lấy danh sách mã nguồn
(`code ~ '^S[0-9]{2}$'`) để câu tra bí danh `kind = 'ma_nguon'` đi được chỉ mục `registry_aliases_ma_nguon_uq
(source, kind, value)`. Hai nơi dùng danh sách:

- `laMaNguon()` — chặn mã nguồn làm đầu vào (400 `SOURCE_CODE_NOT_ACCEPTED`) ở `GET /v1/properties` và `/lookup`;
- `/lookup` — tra căn theo phần mã căn của bí danh `ma_nguon`.

`source_registry` là bảng tầng A, không vào `FILL` của `pipeline/sync-cloud.mjs`; leak gate (`leakGate`) buộc nó
**vắng hoặc 0 dòng** ở cloud. Vậy khi danh bạ lên cloud:

| Trạng thái `source_registry` | `cacNguonMa()` | Hậu quả |
|---|---|---|
| có, đủ dòng (máy thu) | 17 mã | đúng |
| vắng | lỗi `relation does not exist` | `GET /v1/properties?project=` và `/lookup` ra **500** |
| có, 0 dòng | `[]` | **sai lặng**: mã nguồn được nhận làm đầu vào; `/lookup` luôn ra rỗng |

Đo DB máy thu 29/11: `registry_aliases` 208 270 dòng; nguồn có `kind = 'ma_nguon'`: S06 341 · S08 2 391 · S09 1 005 ·
S16 114 600 (bốn nguồn). `SELECT DISTINCT source … WHERE kind = 'ma_nguon'` chạy 10 ms.

## 2. Phương án

`cacNguonMa()` lấy danh sách từ chính bảng nó tra:

```sql
SELECT DISTINCT source FROM registry_aliases WHERE kind = 'ma_nguon' AND source ~ '^S[0-9]{2}$' ORDER BY source
```

`registry_aliases` là một trong năm bảng mà middleware `danhBaCoMat()` đòi có mặt trước khi phục vụ, nên ở bất kỳ
DB nào route chạy được, bảng này có. Kết quả trên máy thu không đổi: hai câu dùng danh sách đều lọc thêm
`kind = 'ma_nguon'`, nên mã có trong `source_registry` mà không có bí danh `ma_nguon` vốn không khớp dòng nào.

Bộ nhớ đệm đổi theo nguồn mới của danh sách (phản biện P1): trước đây danh sách chỉ đổi khi người ghi tay một dòng
`source_registry`; nay nó đổi theo dữ liệu nạp (bí danh `ma_nguon` đầu tiên của một nguồn), và middleware chỉ đòi bảng có
mặt, không đòi có dòng. Nên: **không giữ kết quả rỗng**, và làm tươi sau 10 phút như hai bộ nhớ khác của tệp
(`LAM_TUOI_MS`). `xoaBoNhoProperty()` vẫn xoá ngay.

Lối đã loại:

- **Bỏ lọc `source`** trong câu tra: chỉ mục `(source, kind, value)` không đi được khi thiếu cột đầu → quét
  119 k dòng `ma_nguon` mỗi lời gọi, ba lần ở `/lookup`.
- **Hai đường** (đọc `source_registry` khi có, rơi về bí danh khi vắng): máy thu và cloud chạy hai hành vi, ca rỗng
  vẫn sai lặng, và route công khai vẫn đọc bảng tầng A.
- **Danh sách viết tay** trong mã: thêm nguồn mới là sai lặng.

## 3. Bảng phủ ca

Ma trận đo của AC-1 — ba trạng thái `source_registry` × bảy lời gọi, kỳ vọng viết trước. Lời gọi 1–6 lấy kết quả trạng
thái «có» trên `main`, đọc từ các ca PB6-AC-3, AC-4 đã ký; lời gọi 7 dùng nguồn **S19 chỉ có trong test** (bí danh
`ma_nguon` cấy cho toà T2, không có dòng `source_registry`) để giết lối «danh sách viết tay».

| # | Tên | Lời gọi (dữ liệu cấy của `test/properties.test.ts`) | Kỳ vọng ở cả ba trạng thái |
|---|---|---|---|
| 1 | liet-id | `GET /v1/properties?project=<id dự án>` | 200, `buildingKey` = [T1, T2, T3] |
| 2 | tra-c1 | `/lookup` dự án · «Tháp A» · mã C1 (bí danh S16) | 200, `unitKey` = C1 |
| 3 | tra-c3-s08 | `/lookup` dự án · «Tháp A» · mã C3 bí danh S08 | 200, `unitKey` = C3 |
| 4 | tra-ma-can | `/lookup` dự án · «Tháp A» · mã căn nguồn đầy đủ `<dự án nguồn>/<mã C1>` | 400 `SOURCE_CODE_NOT_ACCEPTED` |
| 5 | tra-ma-toa | `/lookup` dự án · mã toà nguồn (S16) · mã C1 | 400 `SOURCE_CODE_NOT_ACCEPTED` |
| 6 | liet-ma-toa | `GET /v1/properties?project=<mã toà nguồn S16>` | 400 `SOURCE_CODE_NOT_ACCEPTED` |
| 7 | liet-ma-s19 | `GET /v1/properties?project=<mã toà S19>` | 400 `SOURCE_CODE_NOT_ACCEPTED` |

21 ô. Trước mỗi trạng thái gọi `xoaBoNhoProperty()`; ca gom mọi ô lệch rồi fail một lần, in mọi dòng lệch. Trạng thái
«vắng» = `ALTER TABLE source_registry RENAME`; «rỗng» = đổi tên rồi `CREATE TABLE source_registry (LIKE … INCLUDING
ALL)`; cả hai trả lại trong `finally` (cùng khuôn ca PB6-AC-10).

Ca AC-2 (danh sách theo dữ liệu): đổi tên `registry_aliases`, tạo bảng rỗng cùng hình, gọi liet-ma-toa (kỳ vọng 200 rỗng:
chưa có bí danh nào); chép lại các bí danh của dữ liệu cấy, gọi lại liet-ma-toa và tra-c1 **không** xoá đệm (kỳ vọng 400 và
200 C1); trả bảng gốc trong `finally`.

| Chiều | Giá trị | Ai đọc đầu ra |
|---|---|---|
| Trạng thái `source_registry` | có · rỗng · vắng | khách API máy thu · cloud |
| Đường dùng danh sách | `GET /v1/properties` · `/lookup` | khách API |
| Nguồn bí danh `ma_nguon` | S16 · S08 · S19 (chỉ trong test) | `/lookup`, chặn mã nguồn |
| Đệm | rỗng rồi có dữ liệu, không xoá đệm | khách API ở cloud sau lượt nạp đầu |
| Chiều đỏ | đọc lại bảng · danh sách rỗng · viết tay · giữ rỗng | probe `pha.mjs` |

Ngoài phạm vi, vì: hai đường `/:upi` và `/:upi/units/:unitKey` không gọi `cacNguonMa()` (đã có ca PB6); cửa sổ làm tươi
10 phút không đo bằng đồng hồ (ca AC-2 đo phần «không giữ rỗng»).

## 4. Đo chiều đỏ (AC-3)

`probes/pha.mjs` chép `data-api/` sang thư mục tạm, chạy `test/properties.test.ts` ở ba ô, mỗi ô một DB thử:
`goc` (xanh) · `doc-lai` (`cacNguonMa()` đọc lại `source_registry`) · `nguon-rong` (`cacNguonMa()` trả `[]`) ·
`viet-tay` (`cacNguonMa()` trả `["S06","S08","S09","S16"]`) · `giu-rong` (đệm giữ cả kết quả rỗng, không hạn).

## 5. Bỏ đặc tả UX

Không chạm giao diện: hàng chỉ đổi một hàm của route data-api.
