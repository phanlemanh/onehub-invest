# Review findings: nang-kit-3-12-0 (round 1)

## Trong hợp đồng

- **Điều kiện 5 trước khoảng ngừng không bao giờ đạt: lệnh lọc `grep 'có ghim'` bắt luôn dòng tổng MAIN của do-ho-so-cu.cjs** — `docs/plan/nang-kit-3-12-0.md:77` · medium · AC: AC-7
  Mục «Trước khoảng ngừng — đủ cả sáu mới ngừng cấp lượt», điều kiện 5, ghi: «Đạt khi lệnh in ít nhất một dòng, và mọi dòng đều kết bằng `không cũ`». Lệnh kết thúc bằng `| grep 'có ghim'`. Nhưng `_acceptance/nang-kit-3-12-0/rang/do-ho-so-cu.cjs` luôn in dòng tổng `MAIN: ${m.length} hồ sơ đã đóng có ghim; thành cũ …`, dòng này cũng chứa chữ «có ghim» nên luôn lọt qua bộ lọc.  Đã chạy nguyên văn lệnh của tài liệu trên đầu nhánh, với ba PR đang mở. Đầu ra: `MAIN: 615 hồ sơ đã đóng có ghim; thành cũ 185: 56 vì paths khớp, 129 vì bộ lọc không áp (cũ với mọi PR)` `  danh-tinh-rieng-tro-ly-gan-nhan (signed-off, có ghim): không cũ` `  bao-may-thu-chet-dung-hen (signed-off, có ghim): không cũ` `  s06-thu-so-hong-phai-bao (signed-off, có ghim): không cũ`  Cả ba nhánh mở đều sạch, nhưng dòng đầu không kết bằng `không cũ`. Theo đúng chữ tài liệu thì điều kiện đỏ ở mọi lượt chạy. Giám sát sẽ bị chặn không mở được khoảng ngừng, hoặc phải tự bỏ qua câu «đạt khi» của một rào bắt buộc. Chiều ngược lại cũng hỏng: khi không có nhánh mở nào được xét (ví dụ `gh pr list` lỗi, trả rỗng), dòng MAIN vẫn thoả vế «in ít nhất một dòng», nên vế đó không còn bắt được lượt chạy rỗng.  Không phép đo nào bắt lỗi này: Known limits của contract ghi do-ho-so-cu.cjs không có phép đo riêng, và E8 chỉ chạy các lệnh chạm bộ phát lịch.  Cách sửa: lọc bằng `grep ', có ghim)'` (chỉ khớp dòng hồ sơ của nhánh mở), hoặc đổi chữ dòng MAIN trong do-ho-so-cu.cjs.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **paths của E5 bỏ sót app/src và app/eslint.config.mjs mà phép đo thật sự đọc, nên bằng chứng có thể cũ mà lưới không báo**
  Người dùng thấy gì: Nếu sau này giao diện đổi, kết quả kiểm của đợt nâng kit vẫn được coi là còn mới dù có thể không còn đúng. Người duyệt có thể tin vào một bằng chứng đã cũ.
  Căn cứ: Người dùng cuối không bị ảnh hưởng và không mất dữ liệu; hiện chưa lệch, chỉ cần ghi nhớ khi lấy bản chính mới có đổi giao diện.
  file: `_acceptance/nang-kit-3-12-0/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **card.html không được vẽ lại sau khi card-plain.json đổi, còn nói việc nâng chờ ZC43, ZC40, AC7**
  Người dùng thấy gì: Ai mở thẻ cũ trong hồ sơ sẽ đọc rằng việc nâng còn phải chờ ba việc khác, trong khi điều kiện đó đã được bỏ.
  Căn cứ: Có thể làm người đọc hoãn nhầm khoảng ngừng, nhưng hợp đồng và tài liệu thi công đều ghi đúng, không mất dữ liệu và sửa sau rẻ.
  file: `_acceptance/nang-kit-3-12-0/card.html`
  severity: low
  Đề xuất: known-limits

- **Chữ trên thẻ cho người duyệt gọi việc bằng mã trơn, trái luật «Gọi tên việc» của AGENTS.md**
  Người dùng thấy gì: Người duyệt thấy vài việc chỉ được gọi bằng mã, phải tự tra xem đó là việc gì.
  Căn cứ: Chỉ là cách viết chữ, không đổi hành vi nào và không mất dữ liệu; sửa lại hồ sơ đã viết không đáng công.
  file: `_acceptance/nang-kit-3-12-0/card-plain.json`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 (kèm 4) — E8 chỉ soát chuỗi «đã dừng hẳn» có mặt, không đo việc CHỜ bộ phát lịch cũ tắt**
  Người dùng thấy gì: Nếu sau này bước chờ bộ phát lịch cũ tắt bị làm hỏng, phép kiểm vẫn báo đạt và lỗi chỉ lộ ra lúc đang nâng.
  Căn cứ: Tài liệu hiện tại vẫn có bước chờ, không mất dữ liệu và khởi lại được bằng tay, nên ghi thành hạn chế đã biết là đủ.
  file: `_acceptance/nang-kit-3-12-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — đối chứng E5 gộp tổng ba tệp test, trong khi một tệp không hề đỏ hay bỏ ca ở nhà 3.11.0**
  Người dùng thấy gì: Phép kiểm nói cả ba nhóm kiểm đều phụ thuộc bản kit mới, nhưng thật ra một nhóm cho cùng kết quả ở cả hai bản.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu; chỉ làm lời tuyên trong hồ sơ rộng hơn điều đã đo.
  file: `_acceptance/nang-kit-3-12-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — `dungMoi` chỉ gom lỗi trên các bản ghi còn lại, mất hẳn bản ghi của kho khác vẫn in «kho khác nguyên»**
  Người dùng thấy gì: Nếu sau này công cụ nâng lỡ xoá bản ghi cài đặt của dự án khác, riêng phép kiểm chiều nâng sẽ không nhận ra.
  Căn cứ: Phép kiểm chiều lùi vẫn làm cả mục này đỏ trong tình huống đó và có bước sao lưu trước khi nâng, nên rủi ro thấp.
  file: `_acceptance/nang-kit-3-12-0/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 và 5 — E4 tuyên không chạm workflow nhưng mẫu workflow không có ca đỏ nào**
  Người dùng thấy gì: Phép kiểm chưa tự chứng minh được rằng nó sẽ báo khi có ai sửa quy trình kiểm tự động trên kho.
  Căn cứ: Phép kiểm này chỉ có nghĩa trước khi gộp, không ảnh hưởng người dùng hay dữ liệu, nên thêm ca không đáng một vòng chấm lại.
  file: `_acceptance/nang-kit-3-12-0/rang/do.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 — đối chứng check-lo-trinh ở nhà 3.11.0 chỉ đòi chữ «FAIL», không ghim thông điệp**
  Người dùng thấy gì: Một phép đối chứng chấp nhận mọi lý do báo lỗi, nên không chắc lỗi đó là do thiếu bản kit mới.
  Căn cứ: Đầu ra thật hiện đỏ đúng lý do, không ảnh hưởng người dùng hay dữ liệu.
  file: `_acceptance/nang-kit-3-12-0/rang/do.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 3/9 lỗi rơi vào file không bộ đo nào phủ (_acceptance/nang-kit-3-12-0/evals.yaml, _acceptance/nang-kit-3-12-0/card.html, _acceptance/nang-kit-3-12-0/card-plain.json) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
