# Review findings: s03-loc-gia-thue-sai (round 1)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hàm transform-zalo lấy luật mặc định không thống nhất: parsePost cũ, suyLoai/chinhLoaiThueTy mới, nên bên gọi không truyền luật nhận luật lai**
  Người dùng thấy gì: Một công cụ đo phụ có thể ra số hơi lệch so với lần nạp thật, vì nó trộn luật cũ và luật mới. Tin trên cổng và kho thật không bị ảnh hưởng.
  Căn cứ: Chỉ làm lệch một con số đo nội bộ, không mất hay lộ dữ liệu người dùng, và sửa sau vẫn rẻ.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **pipeline/CLAUDE.md thêm dòng cho thước PL43 nhưng thiếu dòng cho thước PL44 do-gia-thue-sai.mjs**
  Người dùng thấy gì: Tài liệu hướng dẫn của đường ống thiếu một dòng mô tả cho công cụ đo mới, nên người vận hành mới có thể không biết đến nó.
  Căn cứ: Chỉ là thiếu tài liệu, không ảnh hưởng người dùng cuối hay dữ liệu, bổ sung lúc nào cũng được.
  file: `pipeline/CLAUDE.md`
  severity: low
  Đề xuất: known-limits

- **P3 bỏ oan tin thuê thật 100 triệu–1 tỷ ghi giá bằng đồng («150.000.000đ/tháng») hoặc «/thg», và thước AC-6 không bắt được**
  Người dùng thấy gì: Một số tin cho thuê biệt thự hay nhà phố giá trên 100 triệu mỗi tháng sẽ bị bỏ khỏi kho nếu chủ tin viết giá bằng đồng hay viết tắt «thg». Người tìm thuê sẽ không thấy các tin này và thước đo hiện tại cũng không báo.
  Căn cứ: Mất tin thuê thật mà không ai hay, nhưng chỉ với vài cách viết hiếm, tin gốc vẫn còn nên nạp lại được sau khi sửa.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: new-contract

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
