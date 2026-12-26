# Review findings: pheu-s03-bo-dong-nhip-do (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test mới ghi bản đột biến vào app/src/lib thật, trái bài học CG7b và có thể làm test khác trong suite app đỏ chập chờn (ENOENT)**
  Người dùng thấy gì: Người dùng Ops không thấy gì khác. Đội phát triển thỉnh thoảng có thể gặp một lượt kiểm thử báo đỏ giả và phải chạy lại.
  Căn cứ: Không ảnh hưởng số trên màn, không mất hay lộ dữ liệu; chạy lại là qua, chưa tái hiện được lần đỏ nào và sửa sau thì rẻ.
  file: `app/tests/pheu-s03-nhip-do.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: dòng «beat lan-thu <mã>» không rút từ bên ghi (ZC7)**
  Người dùng thấy gì: Hiện số tin vẫn đúng. Nếu phần nhịp dò đổi cách ghi nhật ký trước khi được đưa vào dùng, số tin S03 trên Ops có thể lại bị cộng nhầm mà không kiểm thử nào báo.
  Căn cứ: Nếu xảy ra thì chỉ sai số đếm trên màn nội bộ, không mất hay lộ dữ liệu; rủi ro đã được ghi trong hợp đồng và cần đối chiếu lại khi phần nhịp dò được gộp.
  file: `pipeline/scripts/pheu-s03-nhip-do.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay: MUOI_BON gõ tay mười bốn loại dòng dù bên ghi có sẵn và chạy được trong cây**
  Người dùng thấy gì: Người dùng không thấy gì khác hôm nay. Nếu sau này cách ghi nhật ký tin đổi, kiểm thử này sẽ không báo việc hai màn đếm tin lệch nhau.
  Căn cứ: Đây là lỗ hổng của phép kiểm chứ chưa phải số sai, không mất hay lộ dữ liệu, và bổ sung sau được với chi phí thấp.
  file: `app/tests/pheu-s03-nhip-do.test.tsx`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật (theo đúng thứ tự các mục trên)

### 1. app/tests/pheu-s03-nhip-do.test.tsx:39 (low, nguồn: conventions)

Hàm `banPha` đặt bản sao `.ht102-<tên>-<pid>-collections-queries.ts` cạnh bản thật, tức trong `app/src/lib`, rồi xoá ngay sau khi import. Mỗi lượt chạy làm việc này ba lần (dòng 74, 118, 137).

`npm test` của app chạy `tests/*.test.tsx` với `--test-concurrency=8`. Trong đó có test quét toàn `app/src` bằng `readdirSync` rồi `statSync`/`readFileSync`, không bỏ tệp ẩn và không chịu ENOENT: `app/tests/compare-saved.test.tsx` (hàm `walk`, ca CS-AC-2) và `app/tests/ops-facts-so-tong-hop.test.tsx` (ca ON22-AC-9). Nếu tệp tạm biến mất giữa lúc liệt kê và lúc đọc, các ca đó ném ENOENT dù mã không sai.

Kho đã sửa đúng lớp lỗi này ở PR #643 (81553a5b7, CG7b). `app/tests/can-gia-tot-invest.test.tsx` ghi rõ bản đột biến phải nằm NGOÀI `app/src` vì «ghi vào app/src làm test khác đang quét cây gặp ENOENT», và viết lại import tương đối thành đường tuyệt đối. `api-surface-tep-an.test.tsx` cũng được dựng vì lỗi này.

Hướng sửa: ghi bản sao của `collections-queries.ts` ra ngoài `app/src` theo mẫu `banSao` của CG7b (thư mục riêng dưới `app/tests/`, có dòng .gitignore).

Giới hạn: chưa tái hiện được lần đỏ nào, kết luận từ đọc mã. Cửa sổ đụng nhau ngắn. Vài test cũ vẫn ghi vào `app/src/lib` (ví dụ `tin-rao-cong-khai`, `ten-duong-trang-tin`), nên vòng này làm tăng rủi ro sẵn có chứ không tạo rủi ro mới. Không ảnh hưởng mã chạy thật; các lệnh đo của E1–E6 đều xanh khi chạy lẻ.

Phân loại phạm vi: đây là độ ổn định của bộ kiểm thử, không AC nào (số phễu của hai bộ đọc, tin có chữ beat) bị sai vì nó.

### 2. pipeline/scripts/pheu-s03-nhip-do.test.mjs:30 (medium, nguồn: measurement)

`const NHIP_DO = [...].map(([ma, p]) => `${truoc(p)} beat lan-thu ${ma}`)` ở dòng 30, và bản chép y hệt ở app/tests/pheu-s03-nhip-do.test.tsx:55, tự gõ chuỗi khớp sẵn với mẫu `/^\S+ beat /` của hai bộ đọc (pipeline/lib/ops-flow.mjs, app/src/lib/collections-queries.ts). Bên ghi thật là hàm `beat_lan_thu` trong collector/scripts/zalo-heartbeat.sh (`echo "$TS beat lan-thu $ma" >> "$LOG"`), chỉ có ở nhánh chưa gộp feat/zc7-tin-hieu-lan-thu (32946a18b). Trên cây đang kiểm, `git grep 'beat lan-thu' -- collector` ra 0 dòng. Không ca nào chạy hay rút dòng từ script ấy rồi đọc bằng parseLog/readGateFunnel, và không ca nào đỏ khi bên ghi đổi khuôn. AC-1, AC-2, AC-3 (E1, E3, E4) vì vậy chỉ chứng minh bộ đọc bỏ được chuỗi do chính test đặt ra. Nếu ZC7 đổi khuôn trước khi gộp, mọi eval vẫn xanh trong khi dòng thật lại bị đếm thành tin. contract.md mục Notes có ghi rủi ro này («đổi khuôn dòng trước khi gộp thì phải sửa lại») nhưng không phép đo nào canh nó. Đối chiếu tay hôm nay: khuôn trong test khớp với 32946a18b, nên đây là lỗ hổng của phép đo, chưa phải sai số hiện tại.

Phân loại phạm vi: khuôn dòng hôm nay khớp bên ghi nên AC-1 đến AC-3 không bị sai; thiếu phép canh khi ZC7 đổi khuôn là rủi ro hợp đồng đã ghi ở Notes, bên ghi nằm ngoài phạm vi.

### 3. app/tests/pheu-s03-nhip-do.test.tsx:82 (low, nguồn: measurement)

Mảng `MUOI_BON` (dòng 82) là đầu vào duy nhất của HT102-AC-3 (E4) và được gõ tay toàn bộ. Phần lớn loại dòng do collector/openclaw/handler.js ghi qua `log(...)`; `heartbeat` và `alert` do collector/scripts/zalo-heartbeat.sh ghi. Bên ghi này chạy được trong test: collector/openclaw/handler.test.mjs đã có mẫu round-trip, chạy handler thật với HOME tạm, lấy dòng `post 202` từ log rồi đưa vào parseLog. Ca AC-3 không dùng đường đó, cũng không rút khuôn từ mã nguồn, nên không đỏ khi khuôn dòng của hook đổi. Danh sách gõ tay cũng đã lệch với bên ghi: handler.js:235 còn ghi biến thể `post-error (spool cũng lỗi) …` mà mảng không có, còn `kev null` và `gate-error` có trong mảng nhưng không còn chỗ nào trong collector/ ghi ra (chỉ còn ở nhật ký cũ). Vế «hai bộ đọc cùng số trên các loại dòng đã biết» vì vậy chỉ đo trên chuỗi do test tự đặt.

Phân loại phạm vi: AC-3 chỉ đòi hai bộ đọc cho cùng số trên nhật ký có mười bốn loại dòng đã biết; việc các dòng ấy gõ tay thay vì rút từ bên ghi là độ chặt của phép đo, finding không chỉ ra số nào lệch.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
