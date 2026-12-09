# Review findings: canh-bao-day-node-on-dinh (vòng 2)

Vòng 2 REJECT vì E6 (AC-6): thước chưa phân biệt lỗi đã cấy ở vế «kiem bỏ xem node» (xem evidence-report.md, phán GS 09/12). Các mục dưới là phát hiện của lượt kit wf_8a34deef-daa cùng phép cấy thêm của người chấm M5. Bốn mục ngoài hợp đồng để Mạnh định đoạt ở Cổng Bằng chứng.

## Trong hợp đồng

- **Thước AC-6 chưa phân biệt lỗi đã cấy ở vế «kiem bỏ xem node»: vế chỉ đổi dấu gạch vẫn được tính «đỏ gọi tên»**
  AC: AC-6
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs:18`
  severity: high
  source: measurement (người chấm M5, phán GS 09/12)
  detail: Người chấm thêm vào bản chép của probe (thư mục tạm, cùng mã b79cadff1) một vế thay `ghi(\`node: ${node ?? "?"} — HỎNG: không chạy được\`)` thành cùng câu với «-» thay «—» (cai.mjs:211) — kiem vẫn xem node, vẫn báo HỎNG, chỉ đổi dấu. Probe in «vế kiem đổi gạch (người chấm): đỏ — VH15-DO: node «<tạm>/vh15-cay-…/local/bin/node» không chạy được», «cay-node: 6/6 vế đỏ gọi tên, 0 sống», thoát 0 — câu y hệt vế «kiem bỏ xem node». Lý do: ở ca AC-5 (node-on-dinh.test.mjs:381) chẩn đoán là chanDoanDia(mt), đọc plist do chính test ghi bằng vePlist trên cây mà test đã cố ý xoá node, nên dòng VH15-DO có mặt mỗi khi assert dòng 381 đỏ, bất kể kiem sai kiểu gì. Cùng kiểu ở AC-3 «vắng»/«không chạy được» (dòng 287, 300): chanDoanNode dựng từ đường --node do test tự chọn là đường hỏng. Hai vế tự kiểm khác của người chấm (lạc tên; chay sập ngay đầu) cho «ĐỎ KHÔNG TÊN» đúng như phải, nên bốn vế execPath, realpath, bỏ từ chối, PATH đã giải gọi tên từ vật thật; chỗ hở chỉ ở các chẩn đoán dựng từ đầu vào do test tự chọn.
  rationale: GS phán E6 đỏ cùng luật vòng 1: lời hứa của AC-6 là chứng bằng vật thật; thước còn tính đỏ gọi tên cho vế cấy lệch thì chưa chứng được quan hệ giữa vế cấy và câu đỏ.

- **Hình dạng 3/4: AC-6 «đỏ gọi tên» chỉ kiểm chuỗi có mặt; ở vế «kiem bỏ xem node» dòng VH15-DO lấy từ fixture test tự dựng, không từ hành vi lỗi** (lượt kit xếp ngoài hợp đồng, chuyển vào đây theo phán GS)
  AC: AC-6
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs:112`
  severity: medium
  source: measurement
  detail: Probe lấy dòng đầu tiên trong mọi khối lỗi khớp `CAU_TEN = /VH15-DO:.*(số phiên bản|không chạy được)/` (dòng 18, 112). Regex này dùng chung cho cả năm vế, không buộc câu đỏ phải gọi đúng lỗi đã cấy. Lời hứa của AC-6 là quan hệ giữa vế cấy và câu đỏ, nhưng phép đo chỉ xem chuỗi có mặt. Chạy thật probe ra: `vế kiem bỏ xem node: đỏ — VH15-DO: node «…/local/bin/node» không chạy được`. Dòng này sinh ở node-on-dinh.test.mjs:381 qua `chanDoan(chanDoanDia(mt), …)`, và `chanDoanDia` (dòng 138–141) đọc plist do chính test ghi bằng `vePlist` ở dòng 377, trên cây mà `dung` (dòng 359) đã cố ý xoá node-v2.0.0. `kiem` không ghi plist nên dòng VH15-DO này giữ nguyên dù `kiem` in gì. Nó mô tả điều kiện đầu vào của ca «vắng», không mô tả lỗi «kiem bỏ xem node». Vì thế ba ca AC-5 «vắng», «số phiên bản còn tệp», «số phiên bản tệp vắng» luôn sinh được câu «gọi tên» khi `kiem` sai bất kỳ kiểu nào ở assert dòng 381 (đổi chữ, in thiếu, in sai dòng). Ca chiều đỏ `--them-ve-lac-ten` chỉ ra «ĐỎ KHÔNG TÊN» vì nó làm hỏng assert dòng 385, nằm sau dòng 381, nơi không gắn chẩn đoán. Nó không chứng minh câu đỏ phân biệt được lỗi. AC-3 «vắng» và «không chạy được» (dòng 287, 300) cũng mắc cùng kiểu: `chanDoanNode(node)` dựng từ đường `--node` do test tự chọn là đường hỏng. Câu ấy có ngay khi `cai` không thoát 2, bất kể lỗi là gì.
  rationale: Cùng gốc với mục trên; phép cấy của người chấm xác nhận.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **chonNode nhận đường node tương đối (--node hay mục PATH tương đối), plist mang ProgramArguments[0] và PATH tương đối**
  Người dùng thấy gì: Nếu người vận hành gõ đường node tương đối khi cài, bộ cài vẫn báo thành công nhưng job cảnh báo có thể không chạy được, và lệnh kiểm tra có thể báo nhầm là ổn.
  Căn cứ: Chỉ xảy ra khi người vận hành tự gõ sai kiểu đường dẫn, chạy lại bộ cài với đường tuyệt đối là sửa được, không mất dữ liệu.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: medium
  Đề xuất: known-limits

- **--node nhận đường tương đối và ghi nguyên văn vào plist; kiểm chạy được theo thư mục đang đứng chứ không theo cách launchd đọc**
  Người dùng thấy gì: Cài với đường node tương đối có thể báo đã cài xong nhưng job cảnh báo không chạy, đúng kiểu im lặng mà tính năng này muốn tránh, dù chỉ khi gõ sai đường.
  Căn cứ: Lỗi chỉ gặp khi nhập đường sai kiểu, không mất dữ liệu, cài lại với đường tuyệt đối là xong.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: medium
  Đề xuất: known-limits

- **Viết dạng --node=<đường> thì cờ bị bỏ qua không báo, bộ cài lặng lẽ dùng node trên PATH**
  Người dùng thấy gì: Nếu gõ cờ chỉ định node theo dạng có dấu bằng, bộ cài lặng lẽ bỏ qua và dùng node khác với ý người vận hành, không báo gì.
  Căn cứ: Hậu quả nhẹ, người vận hành thấy ngay đường node trong kết quả kiểm và cài lại được, không mất dữ liệu.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: low
  Đề xuất: known-limits

- **Vế cấy «execPath» của probe AC-6 chỉ đỏ có tên khi đường thật của node có số phiên bản; máy có node ở đường không phiên bản sẽ đỏ không tên**
  Người dùng thấy gì: Phép thử kiểm tra việc cấy lỗi có thể báo đỏ sai trên máy cài node ở đường không mang số phiên bản, dù mã đúng. Chỉ ảnh hưởng người chấm, không ảnh hưởng người dùng cuối.
  Căn cứ: Chỉ ảnh hưởng công cụ chấm trên máy khác, không đụng người dùng, chạy lại trên máy chấm đang dùng là ra kết quả đúng.
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs`
  severity: low
  Đề xuất: known-limits


Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
