# Review findings: che-ten-nguon-trong-chu-bai (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Vòng import mới giữa collections-queries, che-chu-bai và source-roles**
  Người dùng thấy gì: Hiện người dùng không gặp gì. Rủi ro là một lần sửa về sau có thể làm trang lỗi khi mở vì các phần mã đang phụ thuộc vòng vào nhau.
  Căn cứ: Chưa có hậu quả nào với người dùng và không lộ dữ liệu, nên chỉ cần ghi vết để lần sửa sau để ý.
  file: `app/src/lib/collections-queries.ts`
  severity: low
  Đề xuất: known-limits

- **tinKe và doiChieu bỏ qua client `q` được truyền vào khi đọc sổ tên, làm hỏng ca test KTA-AC-8 «không DB» đã ký**
  Người dùng thấy gì: Người dùng Ops không thấy khác biệt trên màn. Nhưng một phép kiểm đã ký của tính năng khử trùng ảnh tin sẽ báo đỏ ở máy không có cơ sở dữ liệu, hoặc lặng lẽ đọc dữ liệu thật của máy thu.
  Căn cứ: Không ảnh hưởng người dùng cuối, nhưng làm hỏng lưới kiểm của một tính năng khác và sửa khá rẻ, nên đáng có một việc riêng thay vì để nguyên; người ký nên cân nhắc làm trước khi gộp.
  file: `app/src/lib/labels-queries.ts`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 4 (âm-tính-một-mình): AC-7 nhận MỌI lỗi là đạt, ô API nhãn và ô «Căn giá tốt, sổ đọc lỗi» không có đối chứng**
  Người dùng thấy gì: Chưa thấy lỗi nào trên màn. Nhưng nếu sau này trang gắn nhãn hay Căn giá tốt lỡ hiện chữ chưa che khi sổ tên hỏng, phép kiểm hiện tại có thể không phát hiện.
  Căn cứ: Đây là độ chắc của phép kiểm cho tình huống hiếm (sổ tên hỏng), chưa có bằng chứng lộ tên; người ký có thể đảo đề xuất nếu coi việc chặn lộ tên nguồn cần phép kiểm chặt ngay.
  file: `app/tests/che-ten-trong-chu-bai.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): nhật ký hook S03 của HT102 không rút từ bên ghi**
  Người dùng thấy gì: Nếu bộ thu đổi cách ghi nhật ký, số liệu phễu ở trang Thu thập có thể sai mà không phép kiểm nào báo.
  Căn cứ: Việc thuộc hàng khác đã gộp, hiện chưa gây sai số và không lộ dữ liệu, nên ghi lại hạn chế là đủ.
  file: `app/tests/pheu-s03-nhip-do.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính-một-mình): phép soát «lọt ngoài 24 ô» của E1 không có đối chứng dương, và đạt rỗng khi không cấy được cột nào**
  Người dùng thấy gì: Chưa thấy tên nguồn nào lọt ra màn. Nhưng phần soát thêm ngoài 24 ô đã liệt kê chưa chứng minh được là sẽ bắt được chỗ lọt, nên không nên coi đó là bảo đảm rằng không còn ô nào sót.
  Căn cứ: 24 ô chính vẫn có đối chứng, phần yếu chỉ là lớp soát thêm; ghi rõ hạn chế để người ký không hiểu kết quả đạt là đã soát hết trang.
  file: `_acceptance/che-ten-nguon-trong-chu-bai/rang/luat-do.mjs`
  severity: medium
  Đề xuất: known-limits

## Chi tiết kỹ thuật

### 1. Vòng import (app/src/lib/collections-queries.ts:5, low, nguồn: conventions)

Diff thêm `import { cheChu } from "./che-chu-bai"` vào collections-queries.ts. che-chu-bai.ts (dòng 4) import `docSourceNameEntries` từ source-roles.ts, còn source-roles.ts (dòng 4) import `getFactsSourceRuns` từ collections-queries.ts. Kết quả là vòng collections-queries -> che-chu-bai -> source-roles -> collections-queries, trước diff không có. Hiện không gây lỗi chạy vì cả ba tệp chỉ dùng hàm của nhau lúc gọi; một hằng hay lời gọi ở cấp module thêm về sau có thể đọc phải giá trị chưa khởi tạo. Hướng gỡ: che-chu-bai.ts gọi `docSourceNameEntriesVoi(pool)` từ mask-source-names và pool từ ./db, không đi qua source-roles.

### 2. Client `q` bị bỏ qua khi đọc sổ tên (app/src/lib/labels-queries.ts:72, medium, nguồn: bugs)

`tinKe` (labels-queries.ts:72), `nhomCuaLat` (:129), `doiChieu` (labels-luot-hai.ts:63) và `bangTruongHop` (:176) đều nhận `q` để tiêm client, nhưng `docSoTenBatBuoc()` luôn đọc qua `pool` toàn cục và ném lỗi khi không đọc được. Trước vòng này, `tinKe` chỉ đọc sổ khi bài có tên người đăng và nuốt lỗi; `doiChieu` không đọc sổ.

`app/tests/khu-trung-anh.test.tsx` khai «Không DB, không mạng», gọi `tinKe("u","a",qThe)` và `doiChieu("u",7,qThe)` với client giả, và không được sửa theo trong diff. Lệnh đo: `cd app && DATABASE_URL=postgres://127.0.0.1:1/khong node --import tsx --test tests/khu-trung-anh.test.tsx`. Ở HEAD: 6 đạt, 2 đỏ (hai ca «dữ liệu thẻ gửi xuống trình duyệt không mang băm» và «ca đỏ: bộ dựng thẻ để lọt nguồn ảnh», cùng lỗi ECONNREFUSED). Ở 1f98ef2bb: 8 đạt, 0 đỏ.

Đây là lệnh `kta_app` (`_acceptance/config.yaml:457`, ghi «không DB»), eval E9 của hồ sơ khu-trung-anh-tin. Lệnh không đặt DATABASE_URL nên `pool` rơi về `localhost:5433`: trên Mac mini nó đọc DB máy thu, ở máy không có DB tại cổng ấy thì nó đỏ. Bộ `npm test` có DB riêng kèm sổ tên có dữ liệu nên có thể che lỗi này. Cách sửa: cho `docSoTenBatBuoc` nhận `q` (dùng `docSourceNameEntriesVoi(q)`), truyền `q` ở bốn chỗ gọi, rồi cho client giả `qThe` trả lời câu hỏi hình sổ và câu đọc sổ.

### 3. Phép đo AC-7 (app/tests/che-ten-trong-chu-bai.test.tsx:419, medium, nguồn: measurement)

Hàm `loi` (dòng 416-420) chỉ đòi có lỗi, `message.length > 3` và không chứa tên giả; không ghim thông điệp «Chưa có sổ tên nguồn để che chữ bài» hay mã lỗi 57014, trong khi E9 hứa «ném lỗi có tên». Dòng 424 biến mọi lời đáp khác 200 thành lỗi, nên 401, 403 hay 400 đều được tính là «API nhãn báo lỗi khi sổ hỏng». Ô này không có chiều đỏ: `nhanNuot` và `nhanTrong` được dựng (dòng 436) và đưa vào `tNuot.api`, `tTrong.api`, nhưng vòng lặp 440-450 không gọi `.api()`. Ô «Căn giá tốt, sổ đọc lỗi» cũng nhận mọi lỗi (dòng 428), còn chiều đỏ bị bỏ qua ở dòng 447. `labels-nguoi-dang.test.tsx` đã ghim đúng `/Chưa có sổ tên nguồn/` cho cùng route.

### 4. Fixture nhật ký hook S03 (app/tests/pheu-s03-nhip-do.test.tsx:80, medium, nguồn: measurement)

`NHIP_DO` (dòng 55), `NEN` và `MUOI_BON` (dòng 80-95) là chuỗi gõ tay; `pipeline/scripts/pheu-s03-nhip-do.test.mjs` dòng 26-30 cũng vậy. Bên ghi của các dòng `post`, `skip`, `media-only`, `spool`, `post-error`, `dbg-*` có sẵn ở `collector/openclaw/handler.js`, và ca HT95-AC-6 trong cùng diff đã rút khuôn dòng `post` từ chính tệp ấy (dòng 370-373). Bên ghi dòng nhịp dò (`collector/scripts/zalo-heartbeat.sh`) chỉ có ở commit 32946a18b chưa gộp; đổi khuôn thì regex `/^\S+ beat /` trật mà mọi ca vẫn xanh. `handler.js` dòng 235 còn ghi `post-error (spool cũng lỗi) …`, không có trong «mười bốn loại dòng đã biết».

### 5. Phép soát ngoài 24 ô (_acceptance/che-ten-nguon-trong-chu-bai/rang/luat-do.mjs:129, medium, nguồn: measurement)

`loiKhac` chỉ khẳng định tên cấy ở các cột khác vắng mặt trong `sau`; luật không soi `truoc` và không đòi số cột tối thiểu. `cayCotKhac` (`nap.mjs` dòng 734) bọc từng UPDATE bằng `try … catch`, nên nếu mọi UPDATE hỏng thì `cot = {}` và E1 vẫn đạt. Theo `.acceptance-runs/che-ten-nguon-trong-chu-bai/gom.json`, trong 14 cột đã cấy chỉ `street_number` và `unit_number` (hai cột được miễn) hiện tên giả ở cây không che; 12 cột còn lại không hiện ở cả `truoc` lẫn `sau`. `seller_name` hiện «S97» ngay ở cây không che vì đi qua `maskSourceNames` chứ không qua `cheChu`.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
