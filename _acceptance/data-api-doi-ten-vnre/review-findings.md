# Review findings: data-api-doi-ten-vnre (round 3)

## Trong hợp đồng

- **Soát AC-6 cho qua mọi dòng template literal trong một khúc diff chỉ cần có một dòng xoá mang tên cũ**
  file: `_acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs:62`
  severity: low
  AC: AC-6
  source: bugs
  detail: Trong soatAc6, nếu dòng thêm nằm trong template literal (trongTpl.has(t.so)) và khúc có BẤT KỲ dòng xoá nào khớp /onehub|ohk_/i (boCoTenCu), dòng thêm được `return` ngay. Hàm không so khung hay so chuỗi giữa dòng mới và dòng cũ tương ứng. Vậy trong khúc pages.ts quanh dòng 102–106, hay các khúc của khung.ts, mọi dòng HTML khác trong template có thể đổi tuỳ ý (đường dẫn, mã lỗi, tên header in trên trang) mà AC-6 vẫn xanh. Probe tự nhận là bắt «mọi dòng đổi khác — kể cả một chuỗi đường route», nhưng với dòng trong template thì không bắt được. Chiều đỏ dựng sẵn cũng không có ca template nên không lộ lỗ này.
  rationale: AC-6 đòi probe bắt mọi dòng đổi ngoài danh sách, kể cả đường route; nhánh template để lọt.

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): probe phạm vi AC-6 có hai nhánh miễn rộng mà không có ca đỏ nào**
  file: `_acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs:62`
  severity: medium
  AC: AC-6
  source: measurement
  detail: E7 tuyên «mọi dòng đổi khác (kể cả chuỗi đường route, mã lỗi, tên đầu header) là lỗi». Có hai chỗ hở. (1) Dòng 62–64: mọi dòng thêm nằm trong template literal đều được nhận, miễn trong khúc có MỘT dòng xoá mang tên cũ (`if (boCoTenCu) return;`). Trong data-api/src, HTML của docs/pages.ts và các câu SQL đều viết bằng template literal, nên một khúc vừa đổi «OneHub» vừa sửa một href, một câu SQL hay một mã lỗi trong cùng template vẫn xanh. (2) Dòng 71: chuỗi cũ khớp TEN_CU thì chuỗi mới được là bất cứ gì (`x === b[j] || TEN_CU.test(x)`), vd `"OneHub … /v1/markets"` thành `"VNRE … /v1/thi-truong"` vẫn qua. Bộ đỏ DIFF_DO (dòng 112) chỉ có ba điểm-case nằm ngoài template và không mang tên cũ, nên không ca nào phủ nhánh template hay nhánh chuỗi tên cũ. Lời «chiều đỏ bắt đủ 4/4» vì thế không chứng được lời hứa cho cả lớp dòng đổi.
  rationale: AC-6 yêu cầu chiều đỏ bắt chuỗi đường route bị sửa; hai nhánh miễn làm lời hứa này không đứng được.

- **Hình dạng 2 (fixture VIẾT TAY thay cho số đo): vế cloud của E13 đọc số 0 gõ tay trong so-cloud.json**
  file: `_acceptance/data-api-doi-ten-vnre/probes/dem-khoa-cu.mjs:105`
  severity: medium
  AC: AC-5
  source: measurement
  detail: E13 hứa đếm khoá họ cũ còn hiệu lực «trên cloud (Management API, chỉ đọc)» và exit 0 khi cả hai số bằng 0. Khi vắng cờ --cloud và biến PB36_CLOUD_KHOA_CU (đúng trường hợp của tác tử chấm), probe đọc `probes/so-cloud.json`. Tệp này là JSON viết tay `{"khoa_cu": 0, "gio": "2026-12-14T07:28:41Z", ...}`, được commit cạnh probe, rồi đưa thẳng vào quyet(mayThu, cloud). Không có lượt khứ hồi nào sinh số ấy từ bên ghi thật (truy vấn Management API) trong lượt chấm. Vế đối chứng bảng tạm chỉ chứng câu SQL trên DB máy thu. Vì vậy exit 0 của vế cloud do một hằng gõ tay quyết, không do phép đo. Probe có in rằng số là «lời khai», nhưng luật quyết vẫn coi nó như số đo.
  rationale: AC-5 đòi số khoá cloud được đọc từ cloud trước khi gộp, không phải số gõ tay.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **ten-vnre.test.ts đọc đường dẫn theo bố cục monorepo, sẽ đỏ khi chạy trong kho công khai vnre-data-api**
  Người dùng thấy gì: Ai tải kho công khai về rồi chạy bộ kiểm thử sẽ thấy hai ca đổi tên báo đỏ dù sản phẩm không lỗi. Khách dùng API không bị ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng người đọc kho công khai khi tự chạy thử, không mất dữ liệu, sửa sau không tốn kém.
  file: `data-api/test/ten-vnre.test.ts`
  severity: low
  Đề xuất: known-limits

- **sync-public.sh: cây ảnh chụp lấy từ HEAD đã commit, còn phiên bản trong lời commit đọc từ cây làm việc**
  Người dùng thấy gì: Nếu lúc đẩy lên kho công khai có sửa dở, dòng ghi phiên bản trong lời commit có thể lệch với mã thật được đẩy. Chỉ là nhãn ghi sai, mã vẫn đúng.
  Căn cứ: Hậu quả rất nhẹ, chỉ xảy ra khi đẩy lúc đang sửa dở và người đẩy tự thấy ngay, không đáng mở việc.
  file: `tools/sync-public.sh`
  severity: low
  Đề xuất: wont-fix

- **Skill /sync-public và AGENTS.md vẫn tả đường subtree sang onehub-data-api, không nhắc --lan-dau**
  Người dùng thấy gì: Người chạy đồng bộ theo hướng dẫn cũ có thể đẩy lên kho công khai theo cách giữ lại lịch sử mang tên OneHub cũ. Tên cũ sẽ còn lộ trên kho công khai.
  Căn cứ: Lệnh đẩy chỉ chạy khi Mạnh cho phép nên có người chặn trước, nhưng nếu lỡ đẩy thì lịch sử cũ lộ công khai, khó gỡ.
  file: `.claude/skills/sync-public/SKILL.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo CHỈ DẪN thay vì ĐẦU RA): rào lộ khoá của PB29 được «chứng» bằng grep mã nguồn docs.test.ts và một bản dựng lại**
  Người dùng thấy gì: Rào chống lộ khoá trên trang tài liệu chưa được thử trực tiếp với khoá thử mới, chỉ được kiểm gián tiếp. Nếu rào sai, khoá thử có thể lọt lên trang công khai.
  Căn cứ: Khoá thử ít nhạy cảm hơn khoá thật và mẫu rào đã khớp trong mã, nên rủi ro thấp; bổ sung phép thử trực tiếp sau cũng rẻ.
  file: `data-api/test/ten-vnre.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «có mặt trong tập» trong khi lời hứa là QUAN HỆ): số độ dài khoá chỉ cần thuộc {53, 43, 16}**
  Người dùng thấy gì: Tài liệu có thể ghi sai độ dài khoá bằng một con số hợp lệ khác mà kiểm thử không phát hiện. Lập trình viên đọc có thể hiểu nhầm độ dài khoá.
  Căn cứ: Chỉ gây nhầm lẫn chữ nghĩa trong tài liệu, khách thử khoá là biết ngay, sửa tài liệu sau rất rẻ.
  file: `data-api/test/ten-vnre.test.ts`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs, .claude/skills/sync-public/SKILL.md, _acceptance/data-api-doi-ten-vnre/probes/dem-khoa-cu.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
