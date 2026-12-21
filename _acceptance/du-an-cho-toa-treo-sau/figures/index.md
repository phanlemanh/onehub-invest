# Hình tại điểm quyết định — du-an-cho-toa-treo-sau

| Điểm | Đếm | Hình |
|---|---|---|
| Luật dự án gần toà nhất (d-…-2, máy quyết theo L11) | dưới ngưỡng: một đường leo, không rẽ | — |
| Hỏi-1: 17 toà ở nút loại building (d-…-5) | hai nhánh rẽ (gán ngay · chờ DA8), mỗi nhánh ba bước | `hoi-1-toa-nut-building` |
| Hai chỗ viết luật (d-…-4) | dưới ngưỡng: một lối sống | — |
| Hỏi-2: dự án cha có cộng toà dự án con (d-…-11) | hai nhánh rẽ | `hoi-2-du-an-cha` |
| Hỏi-3: thứ tự gộp và triển khai (d-…-12) | hai nhánh rẽ, ba bước mỗi nhánh | `hoi-3-thu-tu-dua-ra` |

## Đề bài: hoi-1-toa-nut-building

- Loại hình: cây hai nhánh rẽ (quyết định → hệ quả hôm nay → hệ quả sau DA8).
- Gốc: «17 toà · 4.509 căn treo ở nút loại building (nút 21, 23) dưới dự án mã 16».
- Nhánh A «Gán ngay (khuyến nghị)»: hôm nay projectId = 16, tổng toà mọi dự án = 913 → sau DA8 nút thành dự án con thì cùng luật tự
  chuyển toà sang dự án con (Inventory nhận một lần đổi), nút thành phân khu thì projectId giữ 16, complexName có tên.
- Nhánh B «Chờ DA8»: hôm nay projectId rỗng, tổng = 896, buildingCount/unitCount dự án 16 thiếu 17 toà, 4.509 căn → sau DA8 mới có dự án.
- AC liên quan: AC-2, AC-7.

## Đề bài: hoi-2-du-an-cha

- Loại hình: cây hai nhánh. Gốc: «Khi có dự án con Y dưới dự án cha X (hôm nay 0 ca; DA8 sẽ đưa dự án cha vào)».
- Nhánh A «Một toà một dự án (khuyến nghị)»: ?project=X không trả toà của Y · buildingCount của X không gồm Y · tổng toà mọi dự án = số
  toà danh bạ (913).
- Nhánh B «Dự án cha gồm cả dự án con»: ?project=X trả cả toà của Y · buildingCount của X gồm Y · tổng toà mọi dự án vượt số toà danh
  bạ, Inventory phải tự trừ để khỏi đếm đôi.
- AC liên quan: AC-3, AC-5.

## Đề bài: hoi-3-thu-tu-dua-ra

- Loại hình: hai làn thời gian song song (sổ dự án · đường /v1/properties), mốc «gộp PB42», «lượt cloud-sync kế (≤ 6 giờ)», «triển khai
  data-api (lời Mạnh)».
- Nhánh A «Gộp trước lần triển khai kế (khuyến nghị)»: nếu data-api chưa chạy thật → không đối tác nào thấy lệch; nếu đã chạy thật →
  triển khai lại ngay sau gộp, khoảng lệch ≤ 6 giờ (/v1/projects 913 toà, ?project= 865).
- Nhánh B «Tắt làm tươi sổ tới khi triển khai»: hai đường cùng số cũ (865) tới lúc triển khai, rồi bật lại bước làm tươi — phải nhớ bật.
- AC liên quan: AC-6, AC-8.
