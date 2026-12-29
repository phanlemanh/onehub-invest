# PB43 số nhà không ra ngoài: thiết kế

Slug `so-nha-khong-ra-ngoai` · hạng T2 · 23/12/2026 · hàng 12, mục 6 của `docs/research/ra-soat-bon-luat-chung-2312.md` (PR 846).

## 1. Vấn đề

Người đăng tin S06 gõ địa chỉ vào ô đường (`street_raw`), nên ô ấy lẫn số nhà và số ngõ. Hai mặt đang đưa nó ra ngoài:

- **API:** `streetName` của `/v1/listings` trả nguyên ô (`data-api/src/routes/listings.ts:146`).
- **Trang tin:** dòng «Đường» trên thẻ và trang chi tiết chỉ cắt số ở đầu chuỗi (`app/src/lib/offers-public.ts:231`). Số nằm sau
  chữ thì còn, và phép cắt ấy làm hỏng tên đường bắt đầu bằng số: «3 Tháng 2» thành «Tháng 2».

`docs/product/FRAMING.md` §3.3: «không bao giờ hiển thị số nhà mà người đăng đã giấu». Gói luật của phần mềm sàn ghi khách thấy tới
đường và phường. Mạnh chưa chốt kho này bỏ tới đâu (ROADMAP §3 mục 81), nên hàng hỏi hai câu ở Cổng Phạm vi.

## 2. Số đo

Đo 23/12 trên bản chép DB máy thu ở M5 (tin thấy lần cuối 13:47 giờ VN ngày 23/12), bằng luật cắt thử `probes/luat-thu.mjs` và bộ
đếm `probes/dem-loi.mjs`. Số thật lấy lại ở bước chấm bằng mã thật.

| | API | Trang tin |
|---|---:|---:|
| Tin mặt ấy trả ra | 242.640 | 95.471 |
| Tin có tên đường | 218.461 | 85.551 |
| Tin đang lộ số nhà | 4.274 | 470 |
| Tin đang lộ số ngõ, ngách, hẻm, kiệt | 6.440 | 2.477 |
| Tin lộ ít nhất một trong hai | 10.664 | 2.931 |

Mọi ô đường đang ra ngoài đều từ S06. Ví dụ, chữ số đã che:

- Số nhà: «Số ••• Đường Phan Văn Hớn, Phường Tân Thới Nhất» · «••• Phan Trung» · «Lô A•-• đường Lê Văn Duyệt».
- Số ngõ: «Hẻm ••• Phạm Văn Chiêu» · «Ngõ ••• Đội Cấn» · «Hẻm •• Đường số ••».

## 3. Hai câu hỏi

**Hỏi-1, sửa ở mặt nào.** Khuyến nghị cả API lẫn trang tin. Chỉ sửa API thì 2.931 tin trên trang công khai vẫn lộ.

**Hỏi-2, bỏ tới đâu.** «Hẻm ••• Phạm Văn Chiêu» ra gì:

| Lối | Ra | API đổi | Trang tin đổi | Được, mất |
|---|---|---:|---:|---|
| a. Chỉ bỏ số nhà | Hẻm ••• Phạm Văn Chiêu | 4.274 | 704 | Số ngõ vẫn khoanh được nhà còn vài chục căn |
| b. Bỏ cả số ngõ, giữ chữ (khuyến nghị) | Hẻm Phạm Văn Chiêu | 10.664 | 3.163 | Người xem vẫn biết nhà trong hẻm, không biết hẻm nào |
| c. Bỏ trọn cụm ngõ | Phạm Văn Chiêu | 10.664 | 3.163 | Nhà trong hẻm trông như nhà mặt đường |

Số tin đổi ở trang tin cao hơn số tin đang lộ vì sửa luôn tên đường bị phép cắt cũ làm hỏng. Ở lối b và c, 2.119 tin API và 196 tin
trang tin mất hẳn dòng đường: ô của chúng chỉ có số («••», «Số ••», «Ngõ ••»), không có tên đường nào để giữ.

## 4. Cách làm

Một hàm thuần `tenDuong(raw: string | null): string | null`, gọi lúc trả dữ liệu ra. Mỗi gói một bản, hai tệp giống nhau từng byte:
`data-api/src/lib/ten-duong.ts` và `app/src/lib/ten-duong.ts`. `data-api` được đẩy riêng ra kho công khai nên không import chéo từ `app`;
kho đã có tiền lệ ở `ma-thi-truong.ts`. Một ca test so hai tệp.

Sửa 24/12, sau lượt chấm 2: việc bảo vệ tên đường mang số (bước 2) làm TRƯỚC mọi phép cắt, bằng cách thay tên ấy bằng một từ giả rồi trả về ở
cuối; bước 1 cũng bỏ số nhà, số ngõ đứng sau phường, tổ, ấp trong cùng đoạn.

Thứ tự cắt, theo từng đoạn giữa hai dấu phẩy:

1. Đoạn hành chính (phường, quận, huyện, thành phố, ấp, tổ…) giữ nguyên.
2. Tên đường mang số được bảo vệ trước khi cắt: «Đường số 7», «Quốc lộ 13», «Tỉnh lộ 782C», «Hương lộ 2», «ĐT 743», «Liên khu 4-5»,
   «Cách Mạng Tháng 8», «3 Tháng 2», «Thạnh Lộc 15», «Đường D2» và mười ngày
   3/2, 8/3, 26/3, 30/4, 1/5, 19/5, 27/7, 2/9, 23/9, 22/12. Ngày chỉ được giữ khi nó là trọn phần tên của đoạn: «30/4 Phan Văn Hớn» và
   «Trần Phú 30/4» là số nhà. Bảo vệ phần tên, không bảo vệ cả ô: «Hẻm 45 Đường số 10» ra «Hẻm Đường số 10».
3. Bỏ số nhà: số đứng đầu («12 Phố Huế», «458/3A Minh Khai»), «số nhà N», «Số N đường…», «Lô A1-2», số có gạch chéo ở cuối
   («Trần Phú 123/4»). Số trần ở cuối tên thì giữ, xem mục 5.
4. Cụm ngõ, ngách, hẻm, kiệt kèm số xử theo lối Mạnh chọn. Nhiều cụm lồng nhau thì giữ chữ của cụm gần đường nhất: «Ngách 12/3 ngõ
   45 Láng» ra «Ngõ Láng». «Tôn Thất Tùng hẻm 86» ra «Hẻm Tôn Thất Tùng».
5. Cắt xong không còn tên đường thì trả `null`. Trang tin đã ẩn dòng «Đường» khi `null`; API trả `streetName: null`.

Không cắt ở bước đẩy lên cloud (`pipeline/sync-cloud.mjs`): Ops trên cloud cần địa chỉ gốc để duyệt và gắn căn. Không đổi `street_raw`,
không migration, không ghi dữ liệu.

## 5. Bảng phủ ca

Đếm trên 47.130 tin API có ô đường mang chữ số.

| Dạng ô | Ví dụ | Xử | Ai đọc phía sau |
|---|---|---|---|
| Tên đường mang số | Đường số ••, Thạnh Lộc ••, Quốc lộ •• | giữ nguyên | thẻ tin, trang tin, `streetName` |
| Số nhà, 4.274 tin | ••• Phan Trung | bỏ số | như trên |
| Cụm ngõ kèm số, 6.440 tin | Hẻm ••• Lê Văn Thọ | theo Hỏi-2 | như trên |
| Chỉ có số, 1.992 tin | ••, Số • | `null` | như trên |
| Ngày làm tên đường | 30/4, 3/2 | giữ nguyên | như trên |
| Bề rộng | hẻm 4m Lê Văn Sỹ | bỏ số cùng cụm hẻm | như trên |
| Đuôi địa chỉ | …, Phường ••, Quận • | giữ nguyên | như trên |

**Số trần ở cuối tên thì giữ** («An Thượng 2», «Bàu Cát 4», «Lái Thiêu 107»): 8.899 tin API, 3.456 tin trang tin. Bỏ thì hỏng hàng nghìn tên
đường thật. Phần có thể là số nhà nhiều nhất là 817 tin API và 336 tin trang tin, đếm bằng cách tìm tên đường vẫn hay đứng một mình
không có số. Các dạng đông nhất trong phần ấy (An Thượng, Bàu Cát, An Phú, Thạnh Xuân) vẫn là tên đường đánh số, nên số nhà thật còn
sót ít hơn thế nhiều.

Ngoài phạm vi, vì không phải ô đường: tầng, chữ bài, ảnh, và ô toà (`buildingName`; 14 tin mang số nhà hay số ngõ).

## 6. Sau khi gộp

- **Trang tin:** đổi khi bản app mới lên Vercel. Không cần áp gì lên DB.
- **API:** `vnre.io` chạy bản 0.3.0 từ 21:22 ngày 23/12 (đính chính 24/12: lúc viết thiết kế là 0.2.0), chưa có mã này. Đối tác thấy
  thay đổi khi bản kế được triển khai; lần triển khai ấy cần lời riêng của Mạnh. Hàng không tăng `API_VERSION` và không sửa nhật ký thay
  đổi công khai: số phiên bản và dòng nhật ký cho `streetName` làm ở một PR nhỏ lúc triển khai (`_acceptance/so-nha-khong-ra-ngoai/ap.md`).
- **Cách lùi:** hoàn lại một commit. Dữ liệu gốc không đổi.
