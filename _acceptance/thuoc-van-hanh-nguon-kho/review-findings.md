# Review findings: thuoc-van-hanh-nguon-kho (round 3)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Khối «Nguồn kho» hiện mã enum tiếng Anh của source_registry.status (active/draft/paused/completed) thay vì nhãn chuẩn**
  Người dùng thấy gì: Trên trang Thu thập, trạng thái nguồn hiện bằng chữ tiếng Anh như active, draft, và dòng «Không đo: nguồn draft» thay vì nhãn tiếng Việt chuẩn. Người vận hành vẫn hiểu được nhưng giao diện không nhất quán với phần còn lại.
  Căn cứ: Chỉ sai chữ hiển thị, số liệu vẫn đúng và không mất dữ liệu; sửa sau rẻ và không ảnh hưởng quyết định của người vận hành.
  file: `app/src/components/ops/collections/nguon-kho.tsx`
  severity: medium
  Đề xuất: new-contract

- **Câu lý do co-rut in số dòng không có dấu chấm ngăn nghìn, lệch với số trên cùng thẻ**
  Người dùng thấy gì: Ở câu cảnh báo kho co rút, số dòng hiện như 38683 trong khi cùng thẻ số khác hiện 38.683, nên nhìn hơi lệch.
  Căn cứ: Chỉ là lỗi trình bày nhỏ, số vẫn đúng và dễ đọc ra; không gây hiểu nhầm đáng kể nên có thể ghi lại và để sau.
  file: `pipeline/lib/nguon-kho.mjs`
  severity: low
  Đề xuất: known-limits

- **Ca AC-6 không khẳng định lượt lành thoát 0 — DO3 hỏng ở cả hai lượt vẫn xanh**
  Người dùng thấy gì: Phép kiểm tra việc bước nguồn kho lỗi không làm hỏng bước khác có thể báo xanh dù cả hai lượt đều hỏng. Người dùng không gặp lỗi trực tiếp, nhưng một lỗi tương lai có thể lọt qua mà không ai biết.
  Căn cứ: Không ảnh hưởng người dùng ngay, chỉ làm lưới an toàn lỏng hơn; sửa sau rất rẻ vì chỉ thêm vài dòng kiểm.
  file: `pipeline/tests/nguon-kho.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **docThe ném TypeError khi mảng canh_bao có phần tử null, cả khối thành lỗi thay vì một thẻ detail-hong**
  Người dùng thấy gì: Nếu một dòng dữ liệu cảnh báo bị hỏng theo kiểu hiếm, cả khối «Nguồn kho» hiện báo lỗi thay vì chỉ một thẻ bị đỏ. Hiện chưa có đường nào tạo ra dữ liệu hỏng như vậy.
  Căn cứ: Khả năng xảy ra thấp, không mất dữ liệu và người dùng bấm Thử lại hoặc đợi lượt đo kế là qua; chỉ nên ghi là hạn chế đã biết.
  file: `app/src/lib/nguon-kho.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «đột biến đếm một bảng» của AC-2 chỉ là một notEqual trên số của fixture, không đột biến bên đếm**
  Người dùng thấy gì: Phép kiểm chứng minh số đếm dòng nạp đúng chưa thật sự thử trường hợp bên đếm bỏ sót một bảng. Nếu sau này đếm sai thì phép kiểm có thể không bắt được.
  Căn cứ: Số liệu hiện đúng theo các phép đối chiếu khác nên người dùng chưa chịu hậu quả; chỉ là lưới kiểm lỏng, sửa sau không đắt.
  file: `pipeline/tests/nguon-kho.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng không thể đỏ): đối chứng «câu đếm bỏ một bảng phải lệch» của E12 đúng theo cấu tạo**
  Người dùng thấy gì: Một phép đối chứng trong bằng chứng nghiệm thu luôn xanh theo cấu tạo nên không chứng minh thêm điều gì. Người dùng không thấy khác biệt, chỉ là bằng chứng kém sức nặng hơn vẻ ngoài.
  Căn cứ: Không ảnh hưởng sản phẩm hay dữ liệu; các phép so chính khác vẫn phủ AC-9, nên ghi lại là đủ.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (quan hệ bằng nhau không có mốc dương): «mã thoát và dòng do3-* như lượt lành» không ghim lượt lành là lành**
  Người dùng thấy gì: Phép kiểm xem bước nguồn kho lỗi có làm đổi kết quả bước khác không chưa chắc lượt đối chiếu là lượt chạy tốt. Một lỗi tương lai có thể lọt qua mà vẫn báo xanh.
  Căn cứ: Người dùng chưa gặp hậu quả, chỉ là lưới an toàn lỏng; trùng với một điểm tương tự khác nên có thể sửa chung sau với chi phí thấp.
  file: `pipeline/tests/nguon-kho.itest.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

