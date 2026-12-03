# Review findings: bi-danh-toa-con-thieu (vòng 2)

## Trong hợp đồng

- **Bước lùi 2 gọi một script đã bị chính bước lùi 1 xoá**
  file: `_acceptance/bi-danh-toa-con-thieu/ho-so-ap.md`
  severity: high
  AC: AC-8
  source: conventions
  detail: Mục 4 «Cách lùi»: bước 1 revert PR DA75 rồi kéo `main` ở `~/dev/onehub-invest`. Bước 2 chạy `node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --lui …` cũng ở đó và ghi «Chỉ chạy bước 2 sau bước 1». Nhưng `sao-luu-lui.mjs` do chính PR này thêm, nên revert sẽ xoá nó và bước 2 hỏng với «Cannot find module». Diễn tập `dien-tap.sh` không làm bước revert nên vẫn xanh. AGENTS.md (ROADMAP §3 mục 50) đòi hồ sơ có cách lùi thì chữ ký mới phủ lời áp; đường «về ngay, không chờ lượt nạp» hiện không chạy được.

- **Lệnh sao lưu và lệnh lùi trong hồ sơ áp gọi một tệp không có ở checkout chính lúc cần chạy**
  file: `_acceptance/bi-danh-toa-con-thieu/ho-so-ap.md:75`
  severity: high
  AC: AC-8
  source: bugs
  detail: Mục 3 bảo chạy `cd ~/dev/onehub-invest && node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --sao-luu …` TRƯỚC khi gộp PR. Tệp này do chính PR thêm vào. Checkout chính luôn ở `main`; đã kiểm `origin/main` không có tệp và thư mục `pipeline/scripts/bi-danh-toa` chưa tồn tại ở đó. Lệnh sẽ báo «Cannot find module» và không có bản sao lưu. Mục 4 hỏng cùng kiểu: bước 2 (`--lui`) chỉ được chạy sau bước 1, mà bước 1 hoàn lại PR rồi kéo `main` nên xoá luôn `sao-luu-lui.mjs`. Diễn tập vẫn xanh vì `dien-tap.sh` chạy từ nhánh, nơi tệp có sẵn, và không thử thứ tự gộp và hoàn lại thật. Hậu quả: chữ ký Cổng Bằng chứng phủ lời áp dựa trên năm thứ, nhưng hai thứ (sao lưu, cách lùi) không chạy đúng như viết. Hướng sửa: chạy hai lệnh từ worktree của nhánh, hoặc chép tệp cùng các tệp nó import ra chỗ không bị gộp hay hoàn lại tác động.

- **Hình dạng 3 — Lời hứa là quan hệ nhưng so một vật với chính nó: «tin của chính dự án con ra cùng kết quả khi có và không có hệ»**
  file: `pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs:91`
  severity: medium
  AC: AC-2
  source: measurement
  detail: Dòng 88–91 gọi xetTin(tin(MW)) hai lần. Cả hai lần Map đều chứa cùng một object `rieng` ở khoá MW; chỉ mục OP1 khác nhau. xetTin chỉ đọc `danhBaTheoDuAn.get(tin.du_an)`, tức `rieng`, nên `assert.deepEqual(coHe, khongHe)` luôn đúng dù luật hệ sai thế nào. `rieng` còn được dựng tay bằng danhBaDuAn(MW, [], toaMw) không có conIds, nên hệ không chạm tới nó. Ca này không đi qua docDauVao với heDuAn bật rồi tắt. Vế AC-2/E2 «tin của chính dự án con không đổi kết quả» vì vậy chưa có phép đo nào có thể đỏ.

- **Hình dạng 2 — Client giả viết tay tự khử trùng: «con không vào hai lần» luôn xanh**
  file: `pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs:109`
  severity: medium
  AC: AC-2
  source: measurement
  detail: Dòng 109–110 assert dự án con và toà H2 vào đúng một lần. Nhưng clientGia (dòng 36–39) viết lại câu đệ quy bằng JS và khử trùng theo id (`if (ra.has(n.id)) continue`), không chạy câu SQL thật. Bỏ `SELECT DISTINCT` trong docDanhBa thì ca vẫn xanh, vì đầu ra của client giả không phụ thuộc câu SQL. Ca DB trong bi-danh-toa.itest.mjs dòng 116–120 cũng không bù được: nó đặt parent_id trỏ thẳng cha, nên vế gốc `parent_id = $1 OR id = ANY($2)` chỉ ra một dòng dù có DISTINCT hay không. Ca dễ bị đôi (con khai trong hằng, đồng thời nằm dưới một phân khu của cha) không được cấy ở đâu.

- **Hình dạng 4 — Assertion âm tính không đối chứng: phần tử «75m2» xanh cả khi bỏ luật chặn**
  file: `pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs:137`
  severity: medium
  AC: AC-3
  source: measurement
  detail: Với phần tử âm, dòng 130 chỉ assert `kq.muc !== 'toa'`. Chiều đỏ ở dòng 137 chỉ chạy MA_TRAN[0] («75 m2»). Đã chạy thử bản phá (boDonVi trả nguyên chuỗi) trên cả 9 phần tử: «75 m2», «50tr/m2», «3 m3», «43m m2» đều ra toà, còn «75m2» vẫn ra `nguon-tat`, không phải toà. Lý do: mẫu tên có `(?<![A-Z0-9.])` nên «75M2» viết liền vốn không khớp M2. Vậy phần tử «75m2» không đo luật DA75; E3 tuyên 9 phần tử nhưng phần tử này không thể đỏ khi bỏ luật. Ba phần tử âm còn lại đỏ được nhưng test không chứng điều đó.

- **Hình dạng 4 — Chiều đỏ chỉ kiểm mã thoát 1 và vứt thông điệp: bước «sau áp tập phải khác bản sao lưu»**
  file: `_acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh:52`
  severity: low
  AC: AC-8
  source: measurement
  detail: Dòng 52 chạy `sao-luu-lui.mjs --so … >/dev/null 2>&1`, dòng 53 chỉ đòi rc = 1. Nhưng main() của sao-luu-lui cũng thoát 1 với mọi lỗi (`.catch(… process.exit(1))`: không nối được DB, không đọc được tệp, lỗi SQL). Script hỏng vì thế vẫn được tính là «tập đã khác». Không ghim dòng «lech tap sau lui: N» với N > 0, trong khi bước tương tự ở dòng 61–64 đã ghim.

- **Hình dạng 3 — Chỉ kiểm tiêu đề có mặt trong khi lời hứa là hồ sơ có đủ năm thứ**
  file: `_acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh:14`
  severity: low
  AC: AC-8
  source: measurement
  detail: Dòng 13–15 chỉ `grep -q "^## <tiêu đề>"`. Mục có tiêu đề mà thân rỗng (không lệnh áp, không số, không lệnh lùi) vẫn qua. Chiều đỏ ở dòng 23 chỉ xoá đúng dòng tiêu đề «## 4. Cách lùi» và để nguyên thân, nên nó chứng thước thấy tiêu đề, không chứng thước thấy nội dung. Diễn tập cũng không lấy lệnh từ hồ sơ: lệnh áp được viết lại ở dòng 41–44, số chạy thử ở mục 2 không được so với số do-that in ở dòng 50. AC-8 hứa năm thứ, phép đo chỉ thấy năm chuỗi.

- **Hình dạng 1 — Đo số tính trong bộ nhớ thay vì dòng đã ghi: «lần một ghi phát biểu … cho tin Smart City»**
  file: `pipeline/tests/bi-danh-toa.itest.mjs:78`
  severity: medium
  AC: AC-7
  source: measurement
  detail: Tên ca (dòng 62) hứa lần một GHI phát biểu cho tin Smart City. Dòng 78 chỉ assert `dau.kq.dem.theo_khu[idSc] > 0`; `dau.kq` là một lượt tinhGan chạy lại riêng ở dòng 58, không đọc field_assertions. Các assert đọc DB (dòng 64–76) gộp cả hai hệ vào idCha và chỉ đòi > 0, nên dòng của OP1 ← Masteri Waterfront là đủ để xanh. Nếu bước ghi bỏ mọi dòng Smart City (hay mọi dòng Smart City ← Lumière Evergreen), ca vẫn xanh. `theo_khu` còn đếm cả mức vùng lẫn mức toà, trong khi E7 nói phát biểu toà.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Dự án con làm «vùng» sinh phát biểu mà trigger DB từ chối, khiến cả lượt gắn S03 bị lùi**
  Người dùng thấy gì: Chỉ một tin chỉ nêu tên dự án con mà không nêu toà cũng làm cả lượt gắn toà bị huỷ, nên ba dự án ngừng được cập nhật gắn toà cho tới khi tin đó biến mất.
  Căn cứ: Hậu quả nặng nhưng chưa có tin nào dính lúc này, không mất dữ liệu đã có, và lượt sau tự chạy lại được khi sửa.
  file: `pipeline/lib/ghep-tin-danh-muc-doc.mjs`
  severity: high
  Đề xuất: new-contract

- **Hồ sơ áp ghi «không cloud», nhưng kết quả gắn mới sẽ lên cloud qua offer_registry_link**
  Người dùng thấy gì: Người ký được báo là việc này không đụng tới cloud, nhưng các tin mới gắn toà sẽ được đồng bộ lên cloud ở lượt đồng bộ kế tiếp.
  Căn cứ: Dữ liệu lên cloud là kết quả gắn toà đúng ý, không lộ thông tin, nhưng người ký cần biết đúng phạm vi; ghi rõ vào hồ sơ là đủ và rẻ.
  file: `_acceptance/bi-danh-toa-con-thieu/ho-so-ap.md`
  severity: medium
  Đề xuất: known-limits

- **Luật chặn đơn vị xoá cả tên toà thật sau «/», làm tin hai toà bị gắn một toà**
  Người dùng thấy gì: Tin viết kiểu «toà M1/M2» có thể bị gắn chắc vào một toà thay vì bị bỏ qua vì nêu hai toà.
  Căn cứ: Chỉ ảnh hưởng một số ít tin viết kiểu liệt kê bằng dấu gạch chéo, sai ở mức gắn một toà và sửa lại được ở lượt sau khi siết luật.
  file: `pipeline/lib/ghep-tin-danh-muc.mjs`
  severity: medium
  Đề xuất: known-limits

- **Một bài chỉ ghi tên dự án con làm hỏng cả lượt gắn toà của cả ba dự án**
  Người dùng thấy gì: Một tin chỉ ghi tên dự án con làm toàn bộ lượt cập nhật gắn toà của ba dự án bị huỷ và chỉ để lại một dòng cảnh báo.
  Căn cứ: Hậu quả rộng nhưng không mất dữ liệu có sẵn và chưa có tin nào dính; cần sửa trước khi tin như vậy xuất hiện.
  file: `pipeline/lib/ghep-tin-danh-muc-doc.mjs`
  severity: high
  Đề xuất: new-contract

- **Bài liệt kê toà bằng dấu «/» («M1/M2») bị hiểu là chỉ nói một toà**
  Người dùng thấy gì: Tin nói hai toà bằng dấu gạch chéo có thể bị gắn nhầm vào một toà.
  Căn cứ: Số tin dính chưa đếm, sai ở mức một toà và gỡ được khi siết luật sau, nên ghi lại là đủ.
  file: `pipeline/lib/ghep-tin-danh-muc.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc cho gcq1-quy-uoc**
  Người dùng thấy gì: Nếu bên ghi đổi tên khoá, trang chất lượng của nhóm vận hành có thể hiện «chưa diễn giải» mà bộ kiểm không báo.
  Căn cứ: Chỉ ảnh hưởng chữ hiển thị ở trang nội bộ, không mất dữ liệu và tự thấy ngay khi mở trang.
  file: `app/tests/ops-nhan-theo-context.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
