## Trong hợp đồng

- **pham-vi.mjs (E4) bỏ năm loại tệp đã commit khỏi lượt quét tên nguồn thật, trái AC-4(c) và luật tầng A trên kho công khai**
  AC: AC-4
  file: `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs:66`
  severity: medium
  source: conventions
  detail: Vòng 3 thêm danh sách TAO_PHAM_CHAM (`s4-args*.json`, `run-log.jsonl`, `evidence-report.md`, `review-findings.md`, `usage-report.md`, `evidence-page.html`, `evidence/`, `*-cham.json`). Ở dòng 84, `laTaoPhamCham(f)` khiến các tệp này bị bỏ hẳn khỏi lượt quét `findSourceNames`. Hợp đồng đã ký ở Gate 1 vẫn ghi AC-4(c): «MỌI tệp đổi so nền (tệp test, probe, design, hồ sơ) không chứa chuỗi tên nguồn thật … 0». Hợp đồng chưa được sửa, nên thước nay đo hẹp hơn điều Mạnh đã ký. Việc đổi phạm vi chỉ ghi trong sổ fix `d-20261129T151158Z-10`. Phạm vi bỏ cũng rộng hơn lý do đã nêu: finding vòng 2 chỉ nhắm `s4-args-r*.json` và đề xuất xử như DUNG_CHUNG (đếm không tăng so nền). Bản sửa lại miễn trọn `evidence-report.md`, `run-log.jsonl`, `review-findings.md` và `evidence/*.txt`, đều nằm trong diff và được commit lên kho công khai; chúng chứa đầu ra probe và chữ do bộ chấm viết nên có thể trích nguyên văn nội dung tệp. Cụ thể hơn, tệp chưa track `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/s4-args-r3.json` đang có tên nguồn thật (S03 13 lần, S06 4 lần, S01 1 lần; đếm bằng `findSourceNames` với `sourceRegistrySeeds`). Kho có quy ước commit `s4-args-r*.json`. Probe giờ cho tệp này qua xanh; nếu được commit theo quy ước, kho công khai có thêm lần xuất hiện tên tầng A mới mà thước không bắt, trái luật bất biến 6 và lời chốt «trước khi dọn chỉ chặn tên mới». Cách nên làm: với tạo phẩm chấm, đo theo kiểu «không thêm lần xuất hiện so nền» như DUNG_CHUNG thay vì bỏ khỏi lượt quét; hoặc sửa AC-4(c) qua cổng. Không commit `s4-args-r3.json` khi tệp còn tên thật.
  rationale: AC-4(c) đòi MỌI tệp đổi so nền, kể cả hồ sơ, không chứa tên nguồn thật; probe bỏ quét nhiều loại tệp hồ sơ nên không đo đủ điều đã ký.

- **pham-vi.mjs (E4) bỏ quét tên nguồn trên cả nhóm tệp hồ sơ do tác tử viết tay, rộng hơn nhóm tạo phẩm của kit, trái AC-4(c)**
  AC: AC-4
  file: `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs:59`
  severity: medium
  source: bugs
  detail: Danh sách TAO_PHAM_CHAM (dòng 59-60) bỏ quét bằng `continue` (dòng 89) với `s4-args*.json`, đồng thời với `evidence-report.md`, `review-findings.md`, `run-log.jsonl`, `usage-report.md`, `evidence-page.html` và toàn bộ `evidence/**`. Chú thích ở dòng 54-58 chỉ biện minh được cho s4-args (liệt nguyên văn đường dẫn kho, mang nợ tên cũ). Các tệp còn lại không phải tệp kit sinh từ đường dẫn: diff này commit `evidence/m5-ngoai-vong-r1.txt` và `evidence/m5-ngoai-vong-r2.txt`, do tác tử viết tay để ghi đầu ra probe. evidence-report.md và review-findings.md chép nguyên văn đầu ra lệnh, mà dòng vi phạm của probe có dạng `PB21 tên nguồn thật trong <đường dẫn>` hay `PB21 NGOÀI PHẠM VI: <đường dẫn>`. Hiện cả năm tệp đều sạch (chạy `findSourceNames` ra 0). Dù vậy AC-4(c) ghi rõ «MỌI tệp đổi so nền (tệp test, probe, design, hồ sơ) không chứa chuỗi tên nguồn thật: 0», còn kho là kho công khai. Nếu tên thật lọt vào các tệp này, E4 vẫn xanh, vẫn in «N tệp đổi 0 chuỗi tên nguồn thật», và đếm soTepQuet không cho thấy tệp nào bị bỏ qua: một fallback âm thầm trong thước soát rò tầng A. Ô đỏ `pha-tao-pham` (dòng 111) còn khẳng định `evidence/x.txt` được miễn, tức chốt cứng lỗ này. Cách sửa: chỉ miễn `s4-args*.json`, hoặc đo «không tăng so nền» như nhóm DUNG_CHUNG; các tệp hồ sơ khác quét trọn; in danh sách tệp được miễn ra đầu ra.
  rationale: AC-4(c) nói «MỌI tệp đổi ... hồ sơ» không chứa tên nguồn thật; miễn quét cả nhóm tệp tác tử viết tay làm thước hẹp hơn hợp đồng.

- **Hình dạng 5 (tuyên quét LỚP «mọi tệp đổi» nhưng loại bớt phần tử): bộ quét tên nguồn của E4 bỏ qua cả tệp bằng chứng do tác giả viết**
  AC: AC-4
  file: `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs:64`
  severity: medium
  source: measurement
  detail: AC-4(c) trong contract.md và expected của E4 hứa «MỌI tệp đổi so nền (tệp test, probe, design, hồ sơ) không chứa chuỗi tên nguồn thật» và in «<n> tệp đổi 0 chuỗi tên nguồn thật». Nhưng TAO_PHAM_CHAM (dòng 64-65) và `if (!existsSync(p) || laTaoPhamCham(f)) continue;` loại khỏi tập quét các tệp đã commit trong diff: run-log.jsonl, evidence-report.md, review-findings.md và mọi thứ dưới `evidence/`. decisions.jsonl d-…-10 biện minh rằng đó là «tệp do kit sinh», nhưng `evidence/m5-ngoai-vong-r1.txt` và `m5-ngoai-vong-r2.txt` do phiên tự viết (commit 1abd0fd4d), có đầu ra probe và nằm trên kho công khai. Ô đỏ `pha-tao-pham` chỉ khẳng định danh sách loại trừ hoạt động như đã định, không cho thấy các tệp bị loại sạch tên nguồn. Hệ quả: tập được quét nhỏ hơn lớp mà lời hứa tuyên bố, và dòng in «N tệp đổi 0 chuỗi» che mất phần bị bỏ.
  rationale: Cùng lỗi với AC-4(c): tập quét nhỏ hơn «mọi tệp đổi» mà hợp đồng hứa, dòng in ra che phần bị bỏ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 5 (tuyên «các ca PB5-AC-1..3 xanh» nhưng chỉ đo một điểm): ô (b) của E4 chỉ cần thoát 0 và pass > 0**
  Người dùng thấy gì: Phép kiểm các ca cũ khi không có cơ sở dữ liệu có thể vẫn báo xanh dù một ca bị bỏ qua, miễn còn ca khác qua. Người dùng cuối không thấy ảnh hưởng gì, chỉ là lưới soát hơi thưa.
  Căn cứ: Chỉ làm lưới soát nội bộ lỏng hơn, không làm mất hay lộ dữ liệu của người dùng, và dễ siết lại sau khi cần.
  file: `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
