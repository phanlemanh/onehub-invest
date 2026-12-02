## Trong hợp đồng

- **phai-lui CLI sập RangeError trên log hook thật: Math.max trải mảng ~300k phần tử**
  file: `collector/openclaw/tests/ma-album/phai-lui.mjs:88`
  severity: medium
  AC: AC-8
  source: bugs
  detail: Bước 6 của phanLui tính `Math.max(0, ...bai.map(tachT).filter(Number.isFinite))`. `bai` lấy mọi dòng có "post 202" của toàn bộ log hook: CLI đọc nguyên tệp ~/.openclaw/logs/oneinvest-zalo-pipe.log, không cắt theo cửa sổ thời gian. Trên Mac mini tệp này hiện có 394.483 dòng, trong đó 303.909 dòng "post 202". Đã thử trong node: trải mảng 303.910 phần tử vào Math.max ném `RangeError: Maximum call stack size exceeded`. Hệ quả: lệnh phán lùi thật sau khi khởi động lại gateway (AC-8/E8) chết trong ngoại lệ không bắt và thoát mã 1, không ra mã nào trong bộ 0/2/3 (chua-ro/lui-bat-lai/dung-goi-Manh). Lỗi chỉ lộ khi chạy thật vì dieu-kien-lui.test.mjs dựng log nhỏ. Hướng sửa: dùng vòng lặp hoặc reduce, hoặc chỉ xét dòng có thời điểm >= batLuc trước khi lấy max. Lý do vào hợp đồng: lệnh phán lùi của AC-8 sập trên log thật nên không ra được phán quyết.

- **Hình dạng 3+4: E9 đo "diff -r rỗng sau khôi phục" bằng cách so một bản chép với chính nó, phép đo không thể đỏ**
  file: `collector/openclaw/tests/ma-album/dien-tap-lui.sh:90`
  severity: high
  AC: AC-9
  source: measurement
  detail: Dòng 49 chép sao lưu `cp -R "$CHO" "$T/sao-luu-extension"` ngay sau khi đã cài bản mới vào $CHO, nên "sao lưu" chính là bản mới, không phải trạng thái trước khi cài. Dòng 85 "khôi phục" bằng cách chép lại đúng bản đó, rồi dòng 90 chạy `diff -r "$CHO" "$T/sao-luu-extension"`. So một thư mục với bản cp -R của chính nó luôn rỗng, nên assert không bao giờ đỏ (không có đối chứng dương). Lời hứa của AC-9 là quan hệ: sau khi lùi, cây trở về đúng trạng thái trước khi cài, phủ dist, handler và openclaw.plugin.json. Lần chạy "lần 2 sau khôi phục" cũng chạy lại chính bản mới, không diễn tập lùi về bản cũ. Handler cũng không có trong diff. Lý do vào hợp đồng: AC-9 đòi diff -r rỗng với sao lưu trước khi cài, phép đo hiện không chứng minh được điều đó.

- **Hình dạng 4: E1 coi group-gating là đạt dù test đỏ (else chỉ in WARN rồi in E1 PASS)**
  file: `collector/openclaw/tests/ma-album/chay-extension.sh:44`
  severity: high
  AC: AC-1
  source: measurement
  detail: evals.yaml E1 hứa "monitor.group-gating.test.ts xanh". Ở dòng 36-44, khi `npx vitest run src/monitor.group-gating.test.ts` thất bại vì bất kỳ lý do gì, kể cả hồi quy thật do bản vá, nhánh else chỉ echo WARN, rồi script vẫn in "E1 PASS" và thoát 0. Script không ghim thông điệp lỗi kiểu "thiếu exports channel-test-helpers" để chỉ bỏ qua đúng lỗi môi trường, nên phần này của E1 không có cách nào ra đỏ. Lý do vào hợp đồng: AC-1 đòi nhóm requireMention hook chạy 1 lần, agent 0 lần; phép đo bỏ qua khi đỏ.

- **Hình dạng 5+4: E7 hứa "tám ca hỏng đều thoát ≠ 0" và "bản đúng qua tiền kiểm" nhưng không dựng ca nào; kiểm 3 bị gán cứng đỏ**
  file: `collector/openclaw/tests/ma-album/tien-kiem.test.mjs:85`
  severity: high
  AC: AC-7
  source: measurement
  detail: evals.yaml E7 kê ma trận tám ca hỏng (validate đỏ, thiếu marker, bộ canh chưa vá, băm cấu hình đổi, lấy tin cũ hoặc đường gửi mới, phiên agent dở, transcript tăng, dist lệch), cộng ca đối chứng dương "bản đúng qua". tien-kiem.test.mjs chỉ có MỘT test chạy trên trạng thái máy thật, không có ca nào cấy lỗi để đếm 8 assert cho 8 phần tử. Ở dòng 85, khi MAS3_CANH_DA_VA chưa bật thì code gọi `inRa(false, "3. ...")` vô điều kiện, nên test luôn assert.fail dù đầu vào thế nào. Kết quả đỏ không chứng minh bộ phát hiện bắt được gì (âm tính một mình, không có đối chứng dương), trong khi expected của eval ghi "exit 0". Lý do vào hợp đồng: AC-7 đòi tiền kiểm đạt khi đủ điều kiện và thoát khác 0 khi thiếu từng điều; test không chứng minh cả hai phía.

- **Hình dạng 4: E3a "mục albumMeta KHÔNG thành ảnh" kiểm bằng `every(m => !m.albumMeta)`, assert này đúng sẵn theo cách dựng**
  file: `collector/openclaw/tests/ma-album/handler-album.test.mjs:103`
  severity: high
  AC: AC-3
  source: measurement
  detail: handler.js dựng mediaFacts bằng `.map((m) => ({ path, url, type }))`, nên không phần tử nào có thể mang khoá albumMeta. Giả sử bỏ bộ lọc `m.mediaPath || m.mediaUrl`, mục album thành ảnh rỗng {path:null,url:null,type:null} mà `msg.media.every((m) => !m.albumMeta)` vẫn xanh. Cần ghim số mục (ví dụ msg.media.length === 1) hoặc thêm ca đối chứng mà mục đó phải đỏ. Dòng 115 của E3b dùng cùng assert vô hiệu này. Lý do vào hợp đồng: AC-3 đòi mục albumMeta không tính thành ảnh; assert không bắt được lỗi.

- **Hình dạng 3: E3b hứa "body giống hệt bản trước vá" nhưng chỉ kiểm khoá albumMeta vắng mặt**
  file: `collector/openclaw/tests/ma-album/handler-album.test.mjs:114`
  severity: medium
  AC: AC-3
  source: measurement
  detail: Lời hứa should-NOT-fire của AC-3 là quan hệ bằng nhau giữa body của handler sau vá và body ở base khi sự kiện không có albumMeta. Test chỉ assert `"albumMeta" in msg === false` và every(!m.albumMeta). Test không chạy handler.js của base (a4d90ce) trên cùng sự kiện để deepEqual body (bỏ các trường thời gian), nên thay đổi khác lên body như media hay senderId không bị bắt. Lý do vào hợp đồng: AC-3 đòi body giống hệt bản trước vá khi không có albumMeta; test chỉ kiểm một khoá.

- **Hình dạng 3: E8h "log đổi inode vẫn đọc đủ" so hai phán quyết mà dòng thêm không ảnh hưởng tới kết quả**
  file: `collector/openclaw/tests/ma-album/dieu-kien-lui.test.mjs:80`
  severity: medium
  AC: AC-8
  source: measurement
  detail: Lời hứa của AC-8 là lệnh CLI đọc lại log theo đường dẫn, nên sau khi xoay inode vẫn đọc đủ nội dung mới. E8h chỉ gọi hàm thuần phanLui hai lần với hai chuỗi; không có tệp, không xoay inode, không đi qua CLI. Cả a và b đều ra "lui-bat-lai" chỉ vì dòng đầu "listener closed" nằm trong 15′ đầu. Dòng "thêm sau xoay" không đổi được kết quả, nên `assert.equal(a.phan, b.phan)` xanh kể cả khi CLI giữ file handle cũ. Lý do vào hợp đồng: AC-8 đòi lệnh vẫn đọc đủ khi log đổi inode; test không kiểm điều đó.

- **Hình dạng 3: E4 hứa "kênh S03 ghi số kế tiếp, kênh khác giữ số cũ" nhưng chỉ assert phía S03**
  file: `collector/src/test/album-meta.test.ts:60`
  severity: low
  AC: AC-4
  source: measurement
  detail: Lời hứa là quan hệ giữa hai giá trị: schemaVersion của kênh S03 bằng KENH_TIN_SCHEMA_VERSION (6), và schemaVersion của kênh khác vẫn là SNAPSHOT_SCHEMA_VERSION cũ. Test chỉ assert manifest.schemaVersion === 6 cho snapshot zalo-agent. Không có snapshot của kênh khác nào được sinh ra để assert nó giữ số cũ, nên thay đổi nâng số cho mọi kênh vẫn xanh. Lý do vào hợp đồng: AC-4 đòi kênh khác giữ số cũ; test không kiểm phía này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Executor mas3_db bỏ khuôn db-thu.sh --chay: dựng bản chép đầy đủ DB chung, không bao giờ xoá, và test bỏ qua DATABASE_URL mà executor truyền**
  Người dùng thấy gì: Mỗi lượt chấm có thể để lại một bản chép DB thử trên máy, tốn chỗ và chạm khoá dùng chung, nhưng không ảnh hưởng dữ liệu thật hay tính năng.
  Căn cứ: Chỉ gây rác và lệch quy ước trên máy chấm, người vận hành tự dọn được, không mất hay lộ dữ liệu.
  file: `_acceptance/config.yaml`
  severity: medium
  Đề xuất: known-limits

- **itest nạp pg bằng đường dẫn tuyệt đối gắn cứng vào checkout chính của một máy**
  Người dùng thấy gì: Bài thử nạp dữ liệu chỉ chạy được trên máy này, sang máy khác hay môi trường CI sẽ hỏng, người dùng cuối không thấy gì.
  Căn cứ: Chỉ ảnh hưởng người chạy test, hỏng thì thấy ngay và sửa một dòng, không có hậu quả với người dùng.
  file: `pipeline/tests/album-meta-nap.itest.mjs`
  severity: low
  Đề xuất: wont-fix

- **DATA-CONTRACT tự mâu thuẫn về dải schemaVersion hợp lệ**
  Người dùng thấy gì: Tài liệu giao diện thu thập ghi hai dải số phiên bản khác nhau, người đọc có thể hiểu sai phiên bản nào được nhận.
  Căn cứ: Chỉ là chữ trong tài liệu, không đổi hành vi hệ thống, sửa sau rất rẻ.
  file: `collector/docs/DATA-CONTRACT.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2: E5 nạp từ RawItem viết tay đúng khuôn bộ nạp (meta.albumMeta), không lấy từ đầu ra của collector server**
  Người dùng thấy gì: Bài thử nạp không chứng minh được phía thu thập thật ghi mã album đúng chỗ bộ nạp đọc, nếu hai phía lệch thì mã album có thể rơi mà không ai biết.
  Căn cứ: Có phép thử riêng ở phía thu thập và bộ nạp cũng đo ảnh rơi sau triển khai, nên lệch sẽ lộ ra khi chạy thật và sửa không đắt.
  file: `pipeline/tests/album-meta-nap.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: ca "DB thiếu cột 077 thì in cảnh báo" chỉ assert có chữ "WARN", không ghim thông điệp**
  Người dùng thấy gì: Bài thử có thể xanh với một cảnh báo không liên quan khi DB chưa có cột mới, nên cảnh báo đúng có thể bị bỏ sót mà không ai hay.
  Căn cứ: Hậu quả nhẹ, chỉ là dòng cảnh báo, dữ liệu vẫn nạp được và sửa bằng một dòng kiểm.
  file: `pipeline/tests/album-meta-nap.itest.mjs`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).