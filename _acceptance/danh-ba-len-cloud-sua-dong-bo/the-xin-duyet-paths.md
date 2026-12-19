# DN8 sửa đồng bộ danh bạ — xin duyệt sửa hồ sơ đã ký (18/12)

**Câu hỏi:** cho sửa vùng tệp mà hai tiêu chí E7, E10 theo dõi trong tệp tiêu chí đã ký, để DN8 không bị coi là cũ mỗi khi một PR khác gộp vào main?
Máy khuyên **đồng ý**.

## Vì sao cần

- DN8 đã ký ngày 18/12 nhưng chưa gộp được: bằng chứng phải ghim lại trên M5, mỗi lượt khoảng 330 phút.
- Bộ lọc «chỉ coi là cũ khi tệp mình đo đổi» đang không áp cho DN8, vì E10 (thẩm định tờ áp) chưa khai vùng tệp. Kết quả: PR
  nào gộp vào main cũng làm DN8 cũ, kể cả PR không chạm danh bạ. Hàng gộp còn NG2, DS2, DA7, GT5, nên ghim lúc này sẽ cũ lại ngay.
- E7 khai vùng `db/migrations/*`, khớp cả thư mục con `db/migrations/lui`, nên bộ lọc cũng từ chối.

## Sửa gì (chỉ vùng tệp, không đổi phép đo)

| Tiêu chí | Hiện tại | Sửa thành |
|---|---|---|
| E10 tờ áp đủ năm thứ | không khai vùng | `db/migrations/173_*`, `174_*`, `175_*`, `pipeline/sync-cloud.mjs`, `pipeline/lam-tuoi-ban-chieu.mjs`, `pipeline/lib/ap-danh-ba-cloud.mjs`, `pipeline/scripts/do-sync-ban-chieu.mjs`, `pipeline/scripts/danh-ba-cloud-db.sh`, `scripts/cloud-sync.sh`, `data-api/src/routes/properties.ts` — các tệp mà các bước trong tờ áp gọi tới |
| E7 năm view chiếu | `db/migrations/*` | `db/migrations/*.sql` (cùng các tệp migration, bỏ thư mục con) |

Lệnh chấm, câu hỏi thẩm định, đầu vào và kết quả mong đợi của mọi tiêu chí giữ nguyên.

## Số đo

- Chạy thử bộ lọc với hai sửa trên: trong 35 tệp làm DN8 cũ so với bản đã chấm, bỏ qua 32 tệp (của BT22, AC6, LL…), chỉ giữ 3 tệp
  do chính DN8 sửa sau chữ ký — ba tệp này dù sao cũng cần ghim lại.
- PR đang chờ gộp: NG2 hồ sơ 360 người (#794) và DS2 dự án S06 lên tin căn (#795) không chạm tệp nào trong vùng mới.
- Sửa tệp tiêu chí không làm làn ghim lại chạy thêm lượt đo nền (lượt đo nền chỉ có ở lượt chấm S4). Lượt ghim ước như lượt vừa
  rồi: 326,6 phút trên M5 chạy chung việc khác, trần 450 phút.

## Kèm để anh thấy: sửa sau chữ ký đã làm (giám sát đã nhận)

Lệnh đo E6 nay ghi tệp đo ra `.acceptance-runs/`, không ghi đè tệp đo 17/12 trong hồ sơ nữa (làn ghim lại đỏ vì E6 chạm hồ sơ đã ký).
Mã thoát và các dòng in không đổi; câu kết quả mong đợi của E6 vẫn nhắc đường cũ. Sổ quyết định dòng 36, commit `b8544a93`.

## Nếu không duyệt

DN8 chờ khe yên cuối hàng gộp, ghim khi không còn PR nào sắp gộp.

## Trả lời

```text
Sửa vùng tệp E7, E10 của DN8: đồng ý
```
