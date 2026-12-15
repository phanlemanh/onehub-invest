# Review findings: hang-gia-tren-trang-tin (round 2)

## Trong hợp đồng

(không có finding)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Comment đầu probe vẫn tả luật so tập cũ (bằng đúng), lệch với code và evals E8 mới (đo hai lần, chấp nhận nằm giữa)**
  Người dùng thấy gì: Phần chú thích đầu tệp đo mô tả luật so sánh cũ, nên người duyệt đọc đầu tệp có thể hiểu sai khi nào phép đo báo đạt. Người dùng cuối không thấy gì khác đi trên Trang tin.
  Căn cứ: Chỉ là chữ giải thích sai, không ảnh hưởng dữ liệu hay màn hình của người dùng, và chỉ gây nhầm lẫn nhẹ cho người duyệt, mà bản đặc tả đo đã ghi đúng luật mới.
  file: `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts`
  severity: low
  Đề xuất: known-limits

- **Các ca làm tròn của AC-1/AC-4 không đi qua phép làm tròn trong rankOf: cột numeric(7,1) đã làm tròn sẵn lúc INSERT (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một bài kiểm tự động tưởng là đã thử các trường hợp số lẻ sát biên nhưng thực ra không thử. Người dùng không thấy khác biệt vì dữ liệu thật đã được làm tròn sẵn.
  Căn cứ: Không ảnh hưởng người dùng hiện tại vì dữ liệu đã tròn sẵn, chỉ làm lưới an toàn yếu hơn về sau; sửa sau vẫn rẻ.
  file: `app/tests/hang-gia-tren-trang-tin.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Đối chứng đỏ của probe E8 chỉ tự so câu SQL với chính nó, không đi qua loader nên luôn «đỏ đúng kỳ vọng» (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép tự thử của công cụ đo số tin không chứng minh được nó phát hiện lệch ở ngưỡng 50%. Người dùng không thấy ảnh hưởng ngay, chỉ là độ tin cậy của số đo thấp hơn công bố.
  Căn cứ: Không làm sai chữ hiển thị cho người dùng; chỉ làm bằng chứng đo yếu hơn mô tả, sửa sau không đắt.
  file: `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: đối chứng đỏ của probe E8 không đi qua bộ so, chỉ kiểm dữ liệu có tin quá trần (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép tự thử của công cụ đo không thật sự đi qua bộ so sánh, nên có thể báo an toàn khi nó mù trước ngưỡng 50%. Người dùng cuối không thấy gì khác.
  Căn cứ: Chỉ làm yếu bằng chứng đo, không làm sai thông tin trên trang; sửa sau không đắt.
  file: `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2: hồ sơ tuyên dòng hạng nạp qua câu 422 thật, nhưng AC-1, 3, 4, 5, 6 chèn tay dòng offer_price_rank theo khuôn bên đọc (r1 · tệp đã đổi)**
  Người dùng thấy gì: Dữ liệu thử của một số bài kiểm do tay dựng, không đi qua bước tính hạng thật, nên lệch quy ước dấu có thể lọt. Dữ liệu thật vẫn được đối chiếu ở bước đếm trên bản chép máy thu.
  Căn cứ: Rủi ro được che một phần bởi phép đếm trên dữ liệu thật, và nếu lệch thì người dùng chỉ gặp sai chiều chữ, sửa sau không đắt.
  file: `_acceptance/hang-gia-tren-trang-tin/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: AC-2 round-trip dựng chuỗi kỳ vọng bằng chính công thức của code thay vì chuỗi viết tay (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm tính chữ kỳ vọng bằng cùng công thức với trang, nên nếu cả hai cùng đảo chiều thì bài kiểm vẫn xanh. Người dùng chưa gặp lỗi nào.
  Căn cứ: Chỉ làm lưới an toàn yếu hơn, không gây sai trên trang hôm nay; sửa sau không đắt.
  file: `app/tests/hang-gia-tren-trang-tin.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: kiểm «không có chữ chưa có» ở AC-4 là âm tính đứng một mình (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm chỉ bắt đúng cụm «chưa có», nên một chữ giữ chỗ khác sẽ lọt. Hiện trang không hiện chữ giữ chỗ nào.
  Căn cứ: Hậu quả rất nhẹ và tự lộ khi nhìn trang, chi phí siết bài kiểm vượt xa lợi ích.
  file: `app/tests/hang-gia-tren-trang-tin.test.tsx`
  severity: low
  Đề xuất: wont-fix

- **Câu đếm của probe E8 lọc 30 ngày theo now(), nên trên bản chép đứng yên các tổng trượt ra ngoài ±3% số ghim theo giờ đo (r3)**
  Người dùng thấy gì: Không thấy gì khác trên Trang tin — loader và câu đếm độc lập khớp từng ô. Chỉ phép đo E8 báo đỏ khi đo muộn hơn giờ ghim số: đo cách giờ ghim khoảng 40 giờ thì tổng giảm 5,5%.
  Căn cứ: Đổi câu đếm (và phép so tập của loader) sang một mốc giờ cố định — giờ đếm số ghim — thì cùng bản chép ra đúng số ghim ở mọi lần đo, không phải ghim lại số mỗi lần chép. Đó là việc riêng có tiêu chí của nó, không sửa trong vòng này (GS phán 06/12 không mở vòng sửa mã).
  file: `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: new-contract

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
