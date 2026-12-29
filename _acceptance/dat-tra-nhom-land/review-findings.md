# Review findings: dat-tra-nhom-land (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Header của migration 184 ghi «ref_* chỉ ở DB local», trái với thực tế cloud đã có ref_lookup và app cloud đang đọc**
  Người dùng thấy gì: Người dùng không thấy gì khác, nhưng ghi chú nội bộ nói cloud không có bảng này trong khi thực ra có. Người làm sau có thể tưởng không còn gì phải cập nhật trên cloud, để hai nơi lệch nhau.
  Căn cứ: Không lộ hay mất dữ liệu và màn hình vẫn đúng chữ «Đất»; hậu quả chỉ là người bảo trì hiểu nhầm, sửa rất rẻ trước khi gộp nhưng khó hơn hẳn sau đó nên người ký có thể muốn sửa ngay.
  file: `db/migrations/184_loai_hinh_dat_nhom_land.sql`
  severity: low
  Đề xuất: known-limits

- **Thẻ duyệt nói dòng ref_lookup trên cloud «không màn nào đọc», nhưng hồ sơ Người ở Ops có đọc**
  Người dùng thấy gì: Thẻ duyệt đưa cho người ký nói không màn nào đọc dòng này trên cloud, nhưng trang hồ sơ Người ở Ops có đọc. Người dùng vẫn thấy chữ «Đất» như cũ.
  Căn cứ: Kết luận không ai thấy đổi vẫn đúng, chỉ lý do ghi trên thẻ sai; không ảnh hưởng dữ liệu và chữa bằng một câu khi dựng lại thẻ.
  file: `_acceptance/dat-tra-nhom-land/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **Rào ổ đĩa của m5-an-toan.sh thoát sau lần dừng đầu; chay-thu.sh vẫn chạy tiếp và chép DB mới không còn ai canh**
  Người dùng thấy gì: Khi chạy thử trên máy phụ mà ổ đĩa gần đầy, lớp canh chỉ dừng một lần rồi thôi, phần chạy tiếp có thể ăn thêm ổ đĩa. Khách dùng sản phẩm không bị ảnh hưởng.
  Căn cứ: Chỉ chạm công cụ chạy thử trên máy phụ và còn một chốt dung lượng thấp hơn đỡ phía sau; không mất dữ liệu người dùng, chạy lại được.
  file: `_acceptance/dat-tra-nhom-land/rang/m5-an-toan.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (mốc so không độc lập với thứ đang đo): «lùi về đúng bản trước» so kết quả lui-184 với chính kết quả lui-184**
  Người dùng thấy gì: Phép thử việc hoàn tác thay đổi không tự chứng minh được rằng mọi thứ về đúng như trước; nếu bản hoàn tác lỡ đổi thứ tự sắp xếp thì phép thử vẫn báo đạt. Người dùng hiện chưa thấy hậu quả nào.
  Căn cứ: Chỉ lộ ra khi phải hoàn tác và bản hoàn tác có lỗi ngoài giá trị và nhãn đã được kiểm; không mất hay lộ dữ liệu, người ký cân nhắc vì liên quan độ tin của lời hứa hoàn tác.
  file: `_acceptance/dat-tra-nhom-land/rang/so-tu-vung.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): vế «lộ trình chỉ đổi hàng PB44» không có đối chứng dương**
  Người dùng thấy gì: Phép soát xem việc này có sửa lấn sang mục khác trong lộ trình không chưa tự chứng minh là bắt được lỗi. Người dùng sản phẩm không bị ảnh hưởng.
  Căn cứ: Hôm nay phép soát vẫn đọc đủ dữ liệu, rủi ro chỉ xuất hiện nếu cấu trúc lộ trình đổi sau này; không chạm dữ liệu người dùng.
  file: `_acceptance/dat-tra-nhom-land/rang/pham-vi.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật

### 1. Header của migration 184 — db/migrations/184_loai_hinh_dat_nhom_land.sql:4 (low, nguồn: conventions)

Dòng 4 ghi «KHÔNG sync cloud (ref_* chỉ ở DB local)». Câu này sai. docs/ops/cloud-schema-catchup-2026-10-26-043.sql (dòng 2 ghi ĐÃ ÁP lên cloud 26/10) tạo ref_lookup trên Supabase và nạp đúng dòng ('property_type','land','UnimprovedLand','Đất') ở dòng 68. Tệp catchup 050 ghi «cloud có ref_lookup từ catchup 043». Tệp catchup 2026-12-20-danh-ba-nguoi ghi «Nhãn kind, property_type cloud đã có từ 043», và app/src/lib/ops/people-ho-so.ts:423 JOIN bảng này để lấy nhãn. Chính hợp đồng của hồ sơ (Out of scope) và design doc dòng 25 cũng nói cloud có dòng tương ứng, cần lời riêng. Câu trong migration có vẻ chép từ header cũ của 043, viết trước khi 043 lên cloud.

Hệ quả: sau khi áp 184 ở máy thu, dòng trên cloud vẫn là UnimprovedLand, nên cloud lệch sổ mappings.yaml (vocab.mjs --check-db trỏ cloud sẽ đỏ). Người đọc header lại kết luận không có gì phải bắt kịp. Theo .claude/rules và skill new-migration, nhãn «KHÔNG sync cloud» dành cho bảng chứa PII tầng A, còn ref_lookup không có PII.

Nên sửa trước khi gộp, vì sau đó luật bất biến 2 cấm sửa migration. Câu đúng: cloud có bản ref_lookup riêng từ catchup 043; dòng land ở đó chưa đổi, cần lời riêng của Mạnh. Hiện không người dùng nào thấy khác vì app chỉ đọc label_vi.

### 2. Thẻ duyệt — _acceptance/dat-tra-nhom-land/card-plain.json (low, nguồn: conventions)

Mục OOS-2 của card-plain.json (và bản dựng card.html) viết cho người ký: «Không ghi gì lên cloud. Dòng tương ứng ở đó không màn nào đọc.» Thực tế app/src/lib/ops/people-ho-so.ts:423 có LEFT JOIN ref_lookup (lookup_name = 'property_type') và lấy lp.label_vi làm nhãn loại hình trong danh sách tin của hồ sơ Người. Trang này chạy trên cloud từ NG5 (commit 5e029aeca).

Hợp đồng và design doc nói đúng hơn: «App trên cloud chỉ đọc nhãn «Đất» nên không ai thấy khác». Kết luận không ai thấy đổi vẫn đúng, vì chỉ cột standard_lookup_value khác, nhưng lý do ghi trên thẻ là sai và mâu thuẫn với hợp đồng. Nên sửa theo câu của hợp đồng khi dựng lại thẻ cho Cổng Bằng chứng.

### 3. Rào ổ đĩa — _acceptance/dat-tra-nhom-land/rang/m5-an-toan.sh:29 (low, nguồn: bugs)

Vòng canh nền làm pkill -TERM -f 'db/db-thu.sh oneinvest_suite_pb44_' rồi exit khi ổ còn dưới 40 GB. Nó chỉ dừng các tiến trình db-thu.sh đang sống, không dừng lệnh cha "$@", rồi tự thoát.

Ca hỏng: chạy m5-an-toan.sh bash .../rang/chay-thu.sh. Ổ tụt dưới 40 GB lúc năm ô chạy song song, nên năm db-thu bị TERM. Hàm o() của chay-thu.sh chỉ ghi mã thoát, và script không có set -e, nên nó chạy tiếp o so-that; o pham-vi. Ô pham-vi gọi api-tron.sh, script này mở thêm một bản chép DB (--chay) và một cụm PostGIS dùng một lần (--chay-trong). Lúc đó vòng canh đã thoát, nên ngưỡng 40 GB không còn được kiểm; chỉ còn chốt 10 GB riêng của nhánh --chay trong db-thu.sh.

Hành vi này trái chú thích đầu tệp («dưới 40 GB giữa chừng thì dừng lượt của chính hồ sơ này»). Cách sửa: dừng luôn tiến trình LENH và con của nó, hoặc bỏ exit để vòng canh chạy tới khi LENH kết thúc. Chỉ ảnh hưởng công cụ chạy thử trên M5. Kết luận từ đọc mã, chưa chạy tái hiện.

### 4. Mốc so của phép lùi — _acceptance/dat-tra-nhom-land/rang/so-tu-vung.mjs:42 (medium, nguồn: measurement)

AC-5 và E5 hứa: trên DB dựng từ mọi migration TRƯỚC 184, áp rồi lùi thì mọi dòng bằng bản trước khi áp. DB của ca này đã có sẵn 184. Dòng 41 chạy c.query(LUI), rồi dòng 42 mới chụp goc = await chup(), nên mốc «trước khi áp» do chính lui-184.sql tạo ra. Dòng 59-60 chạy LUI lần nữa và assert khac(goc, await chup()) rỗng, tức chỉ chứng minh LUI cho cùng kết quả ở hai lần chạy.

Các assert khác chỉ bù một phần. Dòng 44 ghim standard_lookup_value = UnimprovedLand, dòng 53 ghim nhãn. checkDb (pipeline/lib/vocab-core.mjs:509-518) chỉ đọc standard_lookup_value, label_vi, is_local, không đọc sort_order.

Ví dụ lọt: lui-184.sql sửa nhầm sort_order của dòng land hay của một dòng khác. Sai lệch ấy nằm sẵn trong goc, lan1.sau so với dat lấy từ goc vẫn khớp, và mọi assert xanh. Thiếu phép so bản chụp trước và sau lần LUI đầu (chỉ được khác property_type · land, một cột), hoặc bản chụp từ DB dừng ở migration ngay trước 184.

### 5. Vế lộ trình — _acceptance/dat-tra-nhom-land/rang/pham-vi.mjs:37 (low, nguồn: measurement)

Dòng 36-38 dựng hai Map bằng hang(), lọc ra hangLa, và chỉ báo lỗi khi hangLa.length khác 0. Không dòng nào kiểm hai Map có phần tử, sau có chứa PB44, hay một hàng lạ cấy vào thì bị bắt. hang() chỉ nhận object có đủ ma và cau_giao. Nếu tên khoá của lo-trinh.json đổi, cả hai Map rỗng, hangLa rỗng và vế này vẫn in «PHẠM VI ĐẠT».

Hai vế còn lại trong cùng tệp đều có chiều đỏ cấy sẵn: sổ giới hạn ở dòng 45-46, danh sách tệp ở dòng 48-49. Chỉ vế lộ trình thiếu. Hiện trạng: chạy cùng bộ lọc trên cây này đọc được 714 hàng, có PB44, nên hôm nay vế ấy chưa rỗng.

⚠ Cụm ngoài vùng phủ: 4/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/dat-tra-nhom-land/card-plain.json, _acceptance/dat-tra-nhom-land/rang/m5-an-toan.sh, _acceptance/dat-tra-nhom-land/rang/so-tu-vung.mjs, _acceptance/dat-tra-nhom-land/rang/pham-vi.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
