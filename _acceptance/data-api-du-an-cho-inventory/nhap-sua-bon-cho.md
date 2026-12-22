# Nháp: thêm bốn chỗ vào phạm vi PB41 đường tìm dự án cho Inventory

**Trạng thái: soạn 23/12, CHƯA có lời Mạnh.** `contract.md` và `evals.yaml` chưa đổi. Mạnh trả lại để sửa thì chép phần dưới vào hai tệp ấy,
ghi sổ quyết định rồi chấm vòng 3 (vòng cuối). Mạnh ký luôn thì nhánh này thành một PR sửa nhỏ, phải vào `main` trước bước B2 của `ap.md`.

Bốn chỗ viết thành vế thêm của ba tiêu chí đang có, không thành tiêu chí mới: hợp đồng đang có 10 tiêu chí, thêm bốn thành 14 thì vượt mức phải
tách vòng (từ 13).

## Câu thêm vào hợp đồng

| Mục | Tiêu chí | Câu thêm |
|---|---|---|
| Ngoài-3 | AC-7 | `updatedSince` mang ngày không có thật (31/02, 31/04, 29/02 của năm không nhuận) → 400 `BAD_REQUEST`; 29/02 của năm nhuận vẫn nhận |
| Ngoài-7 | AC-9 | mọi chữ của `/openapi.json`, mọi trang `/docs` và README không mang mã việc, mã quyết định, mục ROADMAP, số migration hay ngày chốt; phép quét bắt được mọi mã đang có trong `docs/plan/lo-trinh.json` |
| Ngoài-5 | AC-10 | lệnh kiểm sau không đọc được mã nguồn thử thì dừng trước khi gọi API, nói thiếu gì, thoát 2, không báo đạt |
| Ngoài-6 | AC-10 | tệp tạo bảng trên cloud nói đúng thứ tự: chưa có bảng hay bảng rỗng thì bản 0.3.0 trả 503, nên bảng và dữ liệu đi trước mã |

AC-10 đang là tiêu chí người chấm (E14). Hai vế thêm do máy đo ở E15, không đổi câu hỏi của E14.

## Phép đo đổi theo

| Phép đo | Lệnh (`rang/chay.sh`) | Ca | `paths` thêm |
|---|---|---|---|
| E9 | `api` | `PB41-api/moc` thêm ba mốc sai và một mốc năm nhuận | không |
| E12 | `tai-lieu`, tối thiểu 34 ca (trước 32) | `khong-ghi-chu-noi-bo`, `ma-viec-moi-tien-to`, `khong-ghi-chu-o-trang` | `data-api/README.md`, `data-api/src/docs/khung.ts` |
| E15 | `lenh-kiem-sau`, tối thiểu 8 ca (trước 6) | `PB41-kiem-sau/ma-nguon-thu`, `PB41-kiem-sau/thu-tu` | `_acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh`, `_acceptance/data-api-du-an-cho-inventory/chang-a/chup-ma.mjs`, `docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql` |

`docs/plan/lo-trinh.json` cố ý không vào `paths` của E12: tệp ấy đổi mỗi ngày, vào `paths` thì bằng chứng hoá cũ mỗi ngày.

## Ngoài phạm vi của phép quét mã việc

Chú thích và tên test trong mã nguồn của `data-api/` cũng lên kho công khai và còn hơn 1.800 chỗ mang mã việc. Phép quét không đụng tới chúng: chúng không
nằm trong tài liệu đối tác đọc, và lệnh chấm của các hồ sơ đã ký gọi test theo chính các tên ấy.

## Câu Mạnh trả lời một lần

> Trả lại PB41, thêm bốn chỗ Ngoài-3, 5, 6, 7 vào phạm vi, sửa rồi chấm vòng cuối.
