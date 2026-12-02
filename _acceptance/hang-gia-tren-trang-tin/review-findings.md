## Trong hợp đồng

- **Probe E8 chỉ duyệt các tin mà câu đếm độc lập liệt kê; tin loader hiện mà câu đếm sót sẽ không bị phát hiện**
  file: `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts:47`
  severity: low
  AC: AC-8
  source: bugs
  detail: `ketQua` chỉ được nạp cho các `r.offer_id` có trong `tap`, tức các dòng dem-hang.sql trả về. Vì vậy tin nằm trong VISIBLE thật của offers-public.ts mà bản viết lại VISIBLE trong dem-hang.sql bỏ sót sẽ không bao giờ qua loader và không thành lệch. Chú thích ở dòng 45 («Tin loader đọc được mà câu đếm không có thì vẫn là lệch») vì thế không đúng: probe không có đường nào phát hiện chiều lệch này. Khi VISIBLE thật đổi (thêm nguồn ẩn, đổi ngưỡng giá), probe vẫn báo KHỚP.

- **Hình dạng 5: probe E8 tuyên «mọi tin hiện công khai qua loader» nhưng chỉ duyệt tập do câu đếm kỳ vọng sinh ra**
  file: `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts:44`
  severity: medium
  AC: AC-8
  source: measurement
  detail: `await song(tap, 8, async (r) => { const d = await offers.getPublicOffer(r.offer_id) ... })`, trong đó `tap` là các dòng của dem-hang.sql, tức tập VISIBLE viết lại ở phía kỳ vọng. Comment dòng 41–42 nói «Tin loader đọc được mà câu đếm không có thì vẫn là lệch», nhưng probe không bao giờ liệt kê tập tin của loader. Một tin VISIBLE thật có hiện và có câu HG1 mà câu đếm độc lập bỏ sót sẽ không được gọi loader, nên không vào `ld` và không bao giờ thành lệch. Phép quét toàn tập thực chất bị giới hạn trong tập của bên kỳ vọng, không phải ma trận toàn phần của hai phía.

- **Hình dạng 5 và 4: E6 tuyên ba chế độ cùng đối chứng đỏ, test chỉ có một điểm ở chế độ thường và khẳng định âm tính đứng một mình**
  file: `app/tests/hang-gia-tren-trang-tin.test.tsx:244`
  severity: medium
  AC: AC-6
  source: measurement
  detail: evals.yaml E6 hứa so «thứ tự mã, tổng, công tắc giá tốt, tập Badge và dòng vị trí của thẻ (chế độ thường, deal=1, Tin cùng tiêu chí)» với danh sách viết tay, kèm «Đối chứng đỏ: thêm câu HG1 vào thẻ thì ca đỏ nêu mã tin». Test HG1-AC-6 chỉ dựng `trang("kind=sale")`, không có deal=1, không có Tin cùng tiêu chí, không so tập Badge hay dòng vị trí, và không có bản sao đột biến nào. Ngoài ra `for (const r of rows) assert.ok(!("rank" in r), ...)` là khẳng định âm tính đứng một mình: không có đối chứng dương cho thấy cùng cách kiểm này bắt được `rank` khi khoá có mặt, nên nó xanh cả khi loader đổi tên khoá.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Các ca làm tròn của AC-1/AC-4 không đi qua phép làm tròn trong rankOf: cột numeric(7,1) đã làm tròn sẵn lúc INSERT**
  Người dùng thấy gì: Một bài kiểm tự động tưởng là đã thử các trường hợp số lẻ sát biên nhưng thực ra không thử. Người dùng không thấy khác biệt vì dữ liệu thật đã được làm tròn sẵn.
  Căn cứ: Không ảnh hưởng người dùng hiện tại vì dữ liệu đã tròn sẵn, chỉ làm lưới an toàn yếu hơn về sau; sửa sau vẫn rẻ.
  file: `app/tests/hang-gia-tren-trang-tin.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Đối chứng đỏ của probe E8 chỉ tự so câu SQL với chính nó, không đi qua loader nên luôn «đỏ đúng kỳ vọng»**
  Người dùng thấy gì: Phép tự thử của công cụ đo số tin không chứng minh được nó phát hiện lệch ở ngưỡng 50%. Người dùng không thấy ảnh hưởng ngay, chỉ là độ tin cậy của số đo thấp hơn công bố.
  Căn cứ: Không làm sai chữ hiển thị cho người dùng; chỉ làm bằng chứng đo yếu hơn mô tả, sửa sau không đắt.
  file: `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: đối chứng đỏ của probe E8 không đi qua bộ so, chỉ kiểm dữ liệu có tin quá trần**
  Người dùng thấy gì: Phép tự thử của công cụ đo không thật sự đi qua bộ so sánh, nên có thể báo an toàn khi nó mù trước ngưỡng 50%. Người dùng cuối không thấy gì khác.
  Căn cứ: Chỉ làm yếu bằng chứng đo, không làm sai thông tin trên trang; sửa sau không đắt.
  file: `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2: hồ sơ tuyên dòng hạng nạp qua câu 422 thật, nhưng AC-1, 3, 4, 5, 6 chèn tay dòng offer_price_rank theo khuôn bên đọc**
  Người dùng thấy gì: Dữ liệu thử của một số bài kiểm do tay dựng, không đi qua bước tính hạng thật, nên lệch quy ước dấu có thể lọt. Dữ liệu thật vẫn được đối chiếu ở bước đếm trên bản chép máy thu.
  Căn cứ: Rủi ro được che một phần bởi phép đếm trên dữ liệu thật, và nếu lệch thì người dùng chỉ gặp sai chiều chữ, sửa sau không đắt.
  file: `_acceptance/hang-gia-tren-trang-tin/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: AC-2 round-trip dựng chuỗi kỳ vọng bằng chính công thức của code thay vì chuỗi viết tay**
  Người dùng thấy gì: Bài kiểm tính chữ kỳ vọng bằng cùng công thức với trang, nên nếu cả hai cùng đảo chiều thì bài kiểm vẫn xanh. Người dùng chưa gặp lỗi nào.
  Căn cứ: Chỉ làm lưới an toàn yếu hơn, không gây sai trên trang hôm nay; sửa sau không đắt.
  file: `app/tests/hang-gia-tren-trang-tin.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: kiểm «không có chữ chưa có» ở AC-4 là âm tính đứng một mình**
  Người dùng thấy gì: Bài kiểm chỉ bắt đúng cụm «chưa có», nên một chữ giữ chỗ khác sẽ lọt. Hiện trang không hiện chữ giữ chỗ nào.
  Căn cứ: Hậu quả rất nhẹ và tự lộ khi nhìn trang, chi phí siết bài kiểm vượt xa lợi ích.
  file: `app/tests/hang-gia-tren-trang-tin.test.tsx`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
