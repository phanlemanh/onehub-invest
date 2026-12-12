# Review findings: tai-lieu-data-api-bon-trang-vao-viec

## Trong hợp đồng

- **AC-8 chỉ quét vỏ HTML của trang Tra cứu; chữ trang thật hiện ra (dựng từ /openapi.json) có «S08» mà E9 vẫn xanh**
  file: `data-api/test/docs.test.ts:238`
  severity: medium
  AC: AC-8
  source: bugs
  detail: Bộ dựng Scalar vẽ nội dung trang /docs/reference phía trình duyệt, đọc từ /openapi.json. quetChu (E9) và scripts/data-api-docs-ten-nguon.mjs (E10) chỉ quét chuỗi HTML máy chủ trả về. Với /docs/reference, chuỗi ấy chỉ là khung cộng một thẻ <div data-url> và hai thẻ script, nên hai lượt quét không bao giờ thấy chữ người đọc thật sự nhìn trên trang. Đã đo: /openapi.json của chính app chứa \bS08\b 3 lần, ở mô tả trường buildingName «tên toà, chọn theo thứ tự nguồn S09 → S08 → S16 → S03», lấy từ data-api/src/contract/property.ts:37. Từ này nằm trong TU_CAM của test và trong danh sách từ cấm của AC-8 («Given chữ bốn trang đã dựng … 0 từ cấm … S08»). Vậy trang Tra cứu hiện từ cấm cho khách xem mà E9 vẫn báo xanh. Với E10 cũng vậy: tên nguồn thật lọt vào /openapi.json sẽ không bị bắt, dù dòng ĐẠT in «0/<k> tên» cho bốn trang. Cần quét thêm thân /openapi.json khi soát trang Tra cứu, hoặc thu hẹp lời AC-8 và lời ĐẠT cho đúng phần được quét.
  rationale: AC-8 đòi chữ bốn trang đã dựng có 0 từ cấm gồm S08, mà trang Tra cứu dựng từ /openapi.json hiện «S08».

- **Hình dạng 1 — đo CHỈ DẪN thay vì ĐẦU RA: E9/E10 quét vỏ HTML của /docs/reference, không quét chữ mà trang Tra cứu hiện ra (đọc từ /openapi.json)**
  file: `data-api/test/docs.test.ts:462`
  severity: high
  AC: AC-8
  source: measurement
  detail: Ca «PB29-AC-8 chữ cấm» (dòng 462–477) gọi quetChu(d, html[d]) trên HTML trả từ app.request("/docs/reference"). HTML đó chỉ là vỏ: một <div data-url="/openapi.json"> cộng thẻ script Scalar (khung.ts trangTraCuu). Mọi chữ người đọc thấy trên trang Tra cứu do bộ dựng lấy từ /openapi.json lúc chạy, và không phép đo nào quét tệp ấy. scripts/data-api-docs-ten-nguon.mjs (E10) cũng quét đúng chuỗi vỏ này cho trang Tra cứu. Bằng chứng cụ thể: /openapi.json của app đang có \bS08\b 3 lần (mô tả buildingName «tên toà, chọn theo thứ tự nguồn S09 → S08 → S16 → S03», lấy từ contract/property.ts), nên trang Tra cứu khi dựng ra hiện «S08», đúng một từ trong TU_CAM. Vậy mà E9 vẫn xanh. AC-8 nói «chữ bốn trang đã dựng», nhưng phép đo chỉ đọc chỉ dẫn nạp chứ không đọc đầu ra mà bộ dựng hiện lên. Tên nguồn thật sau này lọt vào mô tả openapi cũng sẽ không bị E10 bắt.
  rationale: Cùng gốc với finding trước: chữ thật trên trang Tra cứu có «S08», là từ cấm của AC-8 mà phép đo không thấy.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ba slug mới quickstart, authentication, reference và bốn nhãn trang chưa có trong CONTEXT.md**
  Người dùng thấy gì: Tên các trang tài liệu mới chưa được ghi vào bảng từ vựng chung của dự án. Khách không thấy gì khác, nhưng đội về sau dễ gọi lệch tên các trang này.
  Căn cứ: Chỉ là sổ từ vựng nội bộ, không ảnh hưởng khách và thêm sau rất rẻ.
  file: `data-api/src/docs/khung.ts`
  severity: medium
  Đề xuất: new-contract
- **data-api/CLAUDE.md chưa ghi src/docs/ và ngoại lệ đăng ký route trước auth**
  Người dùng thấy gì: Hướng dẫn nội bộ của API chưa nói các trang tài liệu được đăng ký theo cách riêng. Người sửa sau có thể thêm trang mới mà không biết luật riêng của nhóm này.
  Căn cứ: Không ảnh hưởng khách đang dùng; chỉ làm người sửa sau dễ nhầm, và có thể bổ sung ghi chú bất cứ lúc nào.
  file: `data-api/src/app.ts`
  severity: low
  Đề xuất: known-limits
- **E10: thiếu pg của app/ thì script sập ra mã 1 («không đạt») thay vì 2 (hạ tầng)**
  Người dùng thấy gì: Khi máy chấm thiếu một thành phần phụ, bước soát tên nguồn báo là không đạt thay vì báo là lỗi môi trường. Người chấm có thể đọc nhầm lỗi máy thành lỗi nội dung.
  Căn cứ: Chỉ gây nhầm lẫn khi chấm, chạy lại sau khi sửa môi trường là hết, không đụng tới khách.
  file: `scripts/data-api-docs-ten-nguon.mjs`
  severity: low
  Đề xuất: known-limits
- **E7 vứt stderr của npm ci và tao-khoa, mất lý do khi hạ tầng hỏng**
  Người dùng thấy gì: Khi bước thử lệnh đầu tiên hỏng vì môi trường, script không cho biết lý do chi tiết. Người chấm phải tự chạy lại để tìm nguyên nhân.
  Căn cứ: Chỉ làm khó chẩn đoán lúc máy chấm hỏng, không ảnh hưởng khách; chạy lại bằng tay là đủ.
  file: `scripts/data-api-docs-bat-dau-nhanh.sh`
  severity: low
  Đề xuất: wont-fix
- **Hình dạng 3 — lời hứa là QUAN HỆ (mã HTTP ↔ code trong mã data-api) nhưng nửa mã HTTP viết tay trong test**
  Người dùng thấy gì: Phép kiểm các mã lỗi trên trang Xác thực chưa chắc bắt được trường hợp mã HTTP của API đổi mà trang quên đổi theo. Hiện trang vẫn đúng, nhưng sau này có thể lệch mà không ai hay.
  Căn cứ: Hiện chưa sai với khách, rủi ro chỉ có khi API đổi mã sau này; siết phép kiểm sau không đắt.
  file: `data-api/test/docs.test.ts`
  severity: medium
  Đề xuất: known-limits
- **Hình dạng 4 — khẳng định âm-tính-một-mình: bộ đếm truy vấn pool = 0 không có đối chứng dương**
  Người dùng thấy gì: Phép kiểm rằng trang tài liệu không động tới cơ sở dữ liệu chưa chứng minh được bộ đếm có khả năng phát hiện. Trang vẫn không truy vấn DB, chỉ là bằng chứng yếu hơn mong muốn.
  Căn cứ: Không có hậu quả cho khách ở hiện tại, chỉ là bằng chứng kiểm thử yếu; bổ sung đối chứng sau rất rẻ.
  file: `data-api/test/docs.test.ts`
  severity: low
  Đề xuất: known-limits
- **Hình dạng 4 — E10 chỉ có đối chứng «sổ không rỗng», không có chiều đỏ chứng bộ quét bắt được tên đã cài**
  Người dùng thấy gì: Bước soát tên nguồn thật trên các trang chưa được thử bằng cách cài tên vào để xem có bắt được không. Nếu bộ quét hỏng thầm lặng, tên nguồn thật có thể lọt lên trang mà vẫn báo đạt.
  Căn cứ: Hiện chưa thấy tên thật lọt ra, nhưng bộ quét chưa được chứng minh bắt được; thêm thử nghiệm đỏ sau là việc nhỏ.
  file: `scripts/data-api-docs-ten-nguon.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
