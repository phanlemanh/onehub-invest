# Review findings: hop-dong-thu-ban-may-kiem (round 1)

## Trong hợp đồng

- **Dòng `manifest.files` thiếu `name` hay `name` sai kiểu làm bộ kiểm ném TypeError thay vì kết luận HỎNG** — `collector/contract/kiem.mjs:154` · medium · AC: AC-4
  Nhóm 1 đã đẩy lệch «thiếu trường bắt buộc 'name'», nhưng nhóm 2 vẫn duyệt cùng dòng đó và gọi `join(duongNguon, f.name)`. Đã chạy thử trên bản giả S10: - Xoá `files[0].name`: CLI in vết `TypeError [ERR_INVALID_ARG_TYPE]`, không in dòng LỆCH hay KẾT QUẢ nào. - `name: 5`: ném cùng lỗi. - `name: "."`: ném `EISDIR` ở `readFileSync`.  Điều này trái AC-1 (luôn in đúng một kết luận) và AC-4 (thiếu hay sai kiểu trường của tệp thì từ chối, gọi đúng tên trường). `name` cũng không bị chặn `..`, nên manifest có thể khiến lệnh đọc tệp ngoài thư mục snapshot. `probes/ma-tran.mjs` không có ô nào bỏ hay làm sai kiểu `files[].name`, `sha256`, `bytes`, nên E4 vẫn xanh.  Cần bỏ qua ở nhóm 2 các dòng có `name` không phải chuỗi hợp lệ, vì đã báo lệch ở nhóm 1.
- **S09 `can-thap-tang`: bộ một-trong-hai chỉ xét có mặt, nên meta toàn null hay sai kiểu vẫn ĐẠT** — `collector/contract/kiem.mjs:261` · medium · AC: AC-5
  `haiHai.find((bo) => bo.every((t) => it.meta?.[t] !== undefined))` không xét null và không xét kiểu. Kind này khai `metaBatBuoc: []`, nên `xetTruong("meta", bang, k.kieuMeta)` không duyệt trường nào. Các kiểu đã khai ở `KIEU_TRUONG["s09-danh-ba"]["can-thap-tang"].meta` (`duAnId`, `khuId` là string; `soCanNhan` là number) vì thế không bao giờ được áp.  Đã chạy thử: item có `meta = {duAnId:null, khuId:null, tienTo:null, tongNguon:null, soCanNhan:"x"}` cho «KẾT QUẢ: ĐẠT».  Điều này trái AC-5 và câu mới trong DATA-CONTRACT: «Trường bắt buộc phải có mặt, đúng kiểu, và chỉ được null khi bảng KIEU_TRUONG cho phép». `ma-tran.mjs` chỉ cấy `meta = {}` cho nhánh này nên không bắt được. Cần chạy `xetTruong` trên các trường của bộ đã khớp.
- **Khuôn khai mà bộ kiểm không thực thi: `error` không được kiểm, kiểu `iso` nhận cả chuỗi không phải ISO** — `collector/contract/hop-dong.mjs:532` · low · AC: AC-4
  Hai chỗ bảng hứa mà mã không làm, đều đã chạy thử: 1. `HOP_DONG.manifest.tuYChon = { error: "string" }` (dòng 275) không được đọc ở đâu cả. Manifest có `error: 5` vẫn ĐẠT. 2. Ghi chú `KIEU_HOP_LE` nói `iso` là «ISO 8601 có Z», nhưng `khopKieu` chỉ dùng `Date.parse`. `fetchedAt: "1"` và `startedAt: "Dec 21 2026"` đều ĐẠT.  Mốc giờ sai khuôn còn làm sai các phép so chuỗi `slice(0, 10)` của `ngoaiKhuon` và `conMien`. Ví dụ bản của nguồn đã ngừng mà manifest thiếu cả `finishedAt` lẫn `startedAt` có mốc rỗng, luôn nhỏ hơn `ngayCuoi`, nên được BỎ QUA thay vì HỎNG (đã chạy thử với `s07-danh-muc`).
- **Dòng manifest.files thiếu hoặc sai kiểu 'name' làm bộ kiểm ném lỗi máy thay vì báo HỎNG** — `collector/contract/kiem.mjs:154` · medium · AC: AC-4
  Nhóm 1 (dòng 141-146) ghi lệch «thiếu trường 'name'» vào mảng `lech`, nhưng nhóm 2 vẫn gọi `join(duongNguon, f.name)` với cùng dòng đó. Đã chạy trên bản giả S10: bỏ `files[0].name` thì ném ERR_INVALID_ARG_TYPE (Received undefined); `name: 5` ném cùng lỗi; `name: "."` (hoặc bất kỳ tên nào trỏ vào thư mục) ném EISDIR ở readFileSync. Hậu quả: CLI in vết lỗi Node, không có dòng LỆCH hay «KẾT QUẢ: HỎNG», mọi lệch đã gom bị mất. Hàm `kiemSnapshot` ném thẳng vào người gọi, nên lượt quét trọn kho dừng giữa chừng. Trái AC-1 và AC-4 (thiếu hay sai kiểu trường của tệp phải bị từ chối và gọi đúng tên trường). Ma trận E4 không thấy vì chỉ cấy bytes lệch, băm lệch và đổi name sang một tên tệp khác; không ô nào bỏ hay làm sai kiểu trường của dòng tệp. Sửa: bỏ qua dòng có name không phải chuỗi ở nhóm 2 (đã gọi tên ở nhóm 1) và kiểm đường dẫn là tệp thường.
- **S09 can-thap-tang: meta toàn null hay sai kiểu vẫn ĐẠT vì kiểu đã khai không bao giờ được xét** — `collector/contract/kiem.mjs:261` · medium · AC: AC-5
  `metaBatBuoc["can-thap-tang"]` là [] nên `xetTruong("meta", bang, k.kieuMeta)` lặp trên mảng rỗng. Nhánh một-trong-hai chỉ so `it.meta?.[t] !== undefined`, nên null và sai kiểu đều qua. Bảng KIEU_TRUONG khai rõ duAnId, khuId là string, soCanNhan là number, nhưng khai đó là mã chết. Đã chạy: meta `{duAnId:null, khuId:null, tienTo:null, tongNguon:null, soCanNhan:null}` ra ĐẠT; meta `{duAnId:{}, khuId:[], tienTo:1, tongNguon:"x", soCanNhan:"x"}` cũng ra ĐẠT. Trên kho thật cả 8.306 bản ghi loại này có duAnId, khuId là string và soCanNhan là number, nên siết lại không làm đỏ bản nào. Trái AC-5 và câu trong DATA-CONTRACT.md «Trường bắt buộc phải có mặt, đúng kiểu, và chỉ được null khi bảng KIEU_TRUONG cho phép». Ma trận E5 không thấy vì nó sinh ô từ `khuon.meta` (rỗng) và chỉ cấy `meta = {}` cho bộ một-trong-hai. Sửa: khai ba trường chung vào metaBatBuoc, và xét null, kiểu cho các trường của bộ khớp.
- **seller: chỉ phone và phoneStatus được kiểm giá trị; accountRef null, seenAt rác, «available» mà không có số vẫn ĐẠT** — `collector/contract/kiem.mjs:211` · medium · AC: AC-5
  Vòng lặp ở dòng 211 chỉ so `=== undefined` cho năm trường seller bắt buộc; sau đó chỉ phone (khi khác null) và phoneStatus được xét giá trị. Đã chạy với bản giả S06 v5: `accountRef: null, seenAt: "rac", displayName: 5` ra ĐẠT. `phoneStatus: "available"` kèm `phone: null` cũng ra ĐẠT, dù DATA-CONTRACT định nghĩa available là «đã có số». Đây là kênh chỉ tồn tại để lấy số người bán, nên hỏng im lặng ở đúng trường định danh và trường số sẽ không bị bắt. Trái AC-5 («bỏ hay làm sai trường của seller» thì từ chối và gọi đúng tên trường). Ma trận E5 chỉ cấy sai khuôn cho phone và phoneStatus nên không thấy.
- **Kiểu 'iso' nhận chuỗi không phải ISO 8601** — `collector/contract/hop-dong.mjs:532` · low · AC: AC-4
  Chú thích ở dòng 523 khai «iso (ISO 8601 có Z)» nhưng khopKieu chỉ kiểm `!Number.isNaN(Date.parse(x))`, mà V8 phân tích rất lỏng. Đã chạy: manifest có `startedAt: "1"` và `startedAt: "hom qua 1"` đều ra ĐẠT. Áp cho startedAt, finishedAt và fetchedAt của mọi bản ghi. Hậu quả nối tiếp: `ngoaiKhuon` và `conMien` so chuỗi `slice(0, 10)` với ngày dạng YYYY-MM-DD, nên mốc không phải ISO cho kết quả miễn trừ sai. Test (3) và ma trận chỉ cấy chuỗi không có chữ số nên không thấy. Sửa: thêm regex ISO có Z trước Date.parse.
- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): ma trận AC-4 không có ô nào cho trường của dòng tệp `files[]`** — `_acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs:92` · high · AC: AC-4
  AC-4 hứa «thiếu hay sai kiểu trường của manifest, tệp, bản ghi». Bảng khai `HOP_DONG.manifest.filesMoiDong` (name, sha256, bytes). Ma trận duyệt `Object.keys(HOP_DONG.manifest.batBuoc)` ở dòng 85 nhưng không duyệt `filesMoiDong`. Phần tệp chỉ có ba ca giá trị lệch (dòng 92-94: bytes +1, băm lệch, tên tệp không tồn tại), không ca nào bỏ trường hay đặt sai kiểu. contract.test.mjs (6d) chỉ thử `files: {}` và `[null]`.  Đã phá thử trên bản chép: vô hiệu hẳn vòng xét `filesMoiDong` ở kiem.mjs:141-146, ma trận vẫn in «1802 ô cấy lỗi, lọt 0» và «BT3-AC-4 đạt», contract.test.mjs vẫn 27 xanh.  Chỗ trống này đang che lỗi thật. Bỏ `files[0].name`, hoặc đặt `name: 7`, thì `kiemSnapshot` ném TypeError «The "path" argument must be of type string» tại `join(duongNguon, f.name)` (kiem.mjs:154), không trả HỎNG kèm tên trường.
- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): bộ meta một-trong-hai của S09 can-thap-tang chỉ có một ca `meta = {}`** — `_acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs:112` · high · AC: AC-5
  AC-5 và E5 tuyên «mỗi trường bị bỏ, đặt null, đặt sai kiểu». Vòng cấy ở dòng 97 và 99 chỉ duyệt `meta` do `khuonCua` trả về. Với `can-thap-tang`, danh sách ấy là `[]` (hop-dong.mjs:443), các trường đòi nằm ở `metaMotTrongHai` (hai bộ, 6 và 5 trường). Ma trận chỉ cấy đúng một ca cho chúng, `i.meta = {}` ở dòng 112. Không ca nào bỏ lẻ từng trường, đặt null hay đặt sai kiểu. Ca (3h) trong contract-kho.test.mjs cũng chỉ cấy `meta = {}`.  Kết quả «1329 ô, lọt 0» che một lỗ thật. Đã chạy bộ kiểm trên bản giả v15: `duAnId: null, khuId: null` ra «KẾT QUẢ: ĐẠT»; `duAnId: 5, soCanNhan: "x"` cũng ĐẠT. Lý do: kiem.mjs:261 chỉ xét `!== undefined`, còn kiểu khai ở KIEU_TRUONG (duAnId, khuId là string, soCanNhan là number) không được dùng cho loại này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **S16: mọi bản ghi do bộ thu trong kho ghi ra sẽ bị báo HỎNG vì `item.source` khác tên thư mục**
  Người dùng thấy gì: Lần thu thuộc tính đầu tiên có dữ liệu ở nguồn S16 có thể bị báo hỏng toàn bộ dù dữ liệu vẫn nạp được. Người chạy lệnh kiểm sẽ tưởng bản thu lỗi.
  Căn cứ: Chưa mất dữ liệu vì lệnh kiểm chưa gắn vào lượt thu hay lượt nạp, nhưng phải thống nhất với bên thu trước khi dùng lệnh này để chặn.
  file: `collector/contract/kiem.mjs`
  severity: high
  Đề xuất: new-contract

- **S01 `listing`: bảng cấm `deferredState` null, trong khi bộ thu cố ý ghi null cho căn đã rời hoặc trống**
  Người dùng thấy gì: Một lượt thu hợp lệ ở nguồn S01 có căn đã gỡ hoặc trang trống có thể bị báo hỏng oan.
  Căn cứ: Chỉ là báo đỏ nhầm khi chạy tay, không mất hay lộ dữ liệu, và nới sau rất rẻ; nên xử lý trước khi lệnh được dùng để chặn lượt thu.
  file: `collector/contract/hop-dong.mjs`
  severity: high
  Đề xuất: known-limits

- **S09 `quy-can`: bảng đòi `meta.duong`, `meta.status` mà bộ thu trong kho không ghi**
  Người dùng thấy gì: Lượt thu quỹ căn S09 chạy bằng bộ thu hiện có trong kho có thể bị báo hỏng ở mọi bản ghi.
  Căn cứ: Bộ thu và hợp đồng đang lệch nhau nên cần bên thu cùng quyết; hiện chưa chặn lượt nào.
  file: `collector/contract/hop-dong.mjs`
  severity: medium
  Đề xuất: new-contract

- **S10: bảng thiếu `schemaVersion` 11 mà DATA-CONTRACT đã khai cho chính nguồn này**
  Người dùng thấy gì: Nếu nguồn S10 ghi bản thu theo số phiên bản mà tài liệu đã công bố, lệnh kiểm có thể báo hỏng vì không nhận số đó.
  Căn cứ: Kho chưa có bản nào mang số này và lệnh chưa chặn lượt nào; bổ sung sau rất rẻ.
  file: `collector/contract/hop-dong.mjs`
  severity: low
  Đề xuất: known-limits

- **Phép so «trường payload bảng không khai» ở AC-3 bỏ qua trọn hai loại bản ghi (S01 v4 listing, S10 v4 project_tree) mà vẫn báo 0**
  Người dùng thấy gì: Phép đo báo đã soát mọi loại bản ghi nhưng thực ra bỏ sót hai loại. Dữ liệu hôm nay vẫn đúng, nhưng nếu bảng khuôn thiếu trường ở hai loại đó thì không ai được báo.
  Căn cứ: Không ảnh hưởng người dùng hôm nay và không mất dữ liệu, nhưng người ký cần biết con số 0 chưa được chứng minh trọn.
  file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/quet-tron.mjs`
  severity: medium
  Đề xuất: known-limits

- **Có kho nhưng không nối được sổ nguồn: ca (3m) đỏ với lý do sai thay vì bỏ qua có tên**
  Người dùng thấy gì: Khi cơ sở dữ liệu đang tắt trên máy có kho, bộ kiểm kho báo đỏ như thể kho mất dữ liệu.
  Căn cứ: Chỉ gây hiểu nhầm cho người vận hành, bật lại cơ sở dữ liệu rồi chạy lại là hết; sửa sau rất rẻ.
  file: `collector/contract/contract-kho.test.mjs`
  severity: low
  Đề xuất: known-limits

- **manifest.error khai kiểu 'string' ở tuYChon nhưng không bao giờ được kiểm**
  Người dùng thấy gì: Ghi chú lỗi của một lượt thu nếu bị ghi sai dạng thì lệnh kiểm vẫn cho đạt.
  Căn cứ: Hậu quả rất nhẹ vì đây chỉ là trường ghi chú không bắt buộc, không mất hay lộ dữ liệu, sửa sau rẻ.
  file: `collector/contract/hop-dong.mjs`
  severity: low
  Đề xuất: known-limits

- **kho.mjs đọc stdout của tiến trình con ở sự kiện 'exit' thay vì 'close', có thể mất phần cuối và đỏ oan**
  Người dùng thấy gì: Phép đo trên kho thật đôi khi có thể báo đỏ oan dù mọi thứ đúng; chưa lần nào xảy ra.
  Căn cứ: Chỉ ảnh hưởng người chạy phép đo, chạy lại là được, và không thể cho đạt nhầm một cách đáng kể.
  file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): phép so «mọi bản ghi thật» dừng sau 5 bản, bỏ trọn loại S01 v4 listing**
  Người dùng thấy gì: Phép đo dùng làm bằng chứng rằng bảng khuôn khai đủ trường không hề soát một số loại bản ghi. Kết quả hôm nay đúng, nhưng lần sau thiếu trường sẽ không được báo.
  Căn cứ: Không ảnh hưởng người dùng hôm nay và không mất dữ liệu; là điểm yếu của bằng chứng mà người ký nên biết.
  file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/quet-tron.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (ma trận không ghim số phần tử): ô AC-5 sinh từ chính bảng, bỏ khai trường meta thì ma trận co lại mà vẫn đạt**
  Người dùng thấy gì: Nếu sau này ai bớt yêu cầu trong bảng khuôn, bộ đo vẫn báo đạt và lệnh kiểm lặng lẽ dễ dãi hơn.
  Căn cứ: Là rủi ro cho lần sửa sau chứ chưa gây sai hôm nay, không mất hay lộ dữ liệu.
  file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «manifest sai kiểu» liệt kê tay 5 trên 9 trường**
  Người dùng thấy gì: Bộ đo chỉ thử sai dạng cho một phần các trường chung, nên nếu sau này bỏ kiểm một trường còn lại thì không ai được báo.
  Căn cứ: Hành vi hiện tại không sai theo finding này, chỉ thiếu lưới bảo vệ; bổ sung sau rẻ.
  file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 6 (đo ref ghim cứng thay vì cây đang kiểm): phép «đúng sáu tệp» của AC-9 chỉ so hai sha cố định**
  Người dùng thấy gì: Phép đo phạm vi chỉ nhìn một khoảng thay đổi cố định, nên sửa thêm sau đó vẫn được báo là đúng phạm vi.
  Căn cứ: Không ảnh hưởng người dùng; người duyệt thay đổi vẫn thấy được tệp sửa thêm khi xem phần gộp.
  file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): hai phép grep vắng mặt của AC-9 không có đối chứng dương**
  Người dùng thấy gì: Phép đo nói không nơi nào gọi lệnh kiểm và lệnh không ghi gì, nhưng chưa chứng minh được nó sẽ bắt ra nếu có.
  Căn cứ: Chưa thấy vi phạm thật nào, không mất hay lộ dữ liệu, siết phép đo sau rất rẻ.
  file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/pham-vi.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
