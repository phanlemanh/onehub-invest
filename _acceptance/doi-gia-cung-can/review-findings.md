## Trong hợp đồng

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): chiều đỏ E1 coi mọi lần thoát khác 0 là bắt được đột biến** — `_acceptance/doi-gia-cung-can/probes/cong-tac.sh:39` · medium · AC: AC-1
  Dòng 39 bỏ qua mã thoát của `dbu $DA chup "$RA/sa.json"`. Dòng 40–41 viết `if node $D so-sanh s1 sa bang ...; then <thước mù>; else grep "ĐỎ" a.txt | sed ...; fi`. Nhánh else không kiểm grep có khớp hay không. Nếu chup lỗi và không ghi ra sa.json, so-sanh ném ENOENT rồi thoát 1, stdout rỗng, grep không in gì, RC giữ nguyên. Probe vẫn tính là bắt được đột biến. Mã dòng công tắc mà hợp đồng đòi ghim (AC-1) lại do sed chèn từ biến $CU/$MOI của chính probe, không đến từ đầu ra của phép so. Vậy thông điệp không được ghim thật, và ca hỏng (crash) cũng được tính là xanh.
- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): chiều đỏ E5 không kiểm «ba dòng» mà nhận mọi lần dem-ls thoát 1** — `_acceptance/doi-gia-cung-can/probes/lich-su-db.sh:41` · medium · AC: AC-5
  Dòng 41–42 viết `if dbu $DO dem-ls ... --mong 2 >"$TEP"; then <thước mù>; else echo "thoát 1 (mong)" >>"$TEP"; grep "ĐỎ: số dòng" "$TEP" | sed ...; fi`. dem-ls thoát 1 vì nhiều lý do khác nhau: bản nhân không nằm trong đúng một tin, giá tin khác giá bài mới nhất, thiếu dòng có khoá bài, hoặc node ném lỗi. Nhánh else không đòi grep khớp và không so số dòng với 3. Dù vậy, tệp bằng chứng `.acceptance-runs/...` vẫn bị đóng dấu «thoát 1 (mong)». Hợp đồng AC-5 hứa «bỏ SET LOCAL thì số dòng thành ba, thông điệp ghim số dòng», nhưng giá trị 3 không được assert ở đâu cả. chi-so.sh dòng 24–25 có cùng khuôn (grep "ĐỎ: còn" không bắt buộc). Ở đó rủi ro nhẹ hơn vì bước số nền ngay trước đã đòi gop_duoc nằm trong 100–200.
- **Hình dạng 4 (âm tính một mình, không đối chứng dương): kiểm «căn B5 nhờ lịch sử có hai mốc giá khác nhau» trong E9 không bao giờ đỏ được** — `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs:402` · medium · AC: AC-9
  Câu b5 (dòng 402–409) chỉ lấy căn B5 có `EXISTS (... originating_system_history_key IS NOT NULL)`, tức có ít nhất một dòng lịch sử có khoá bài. Mọi dòng có khoá đều do ghiLichSuGia ghi, với change_type 'price_change' và previous ≠ next (lich-su-gia.mjs chỉ push khi `it.priceVnd !== truoc`). Phép `count(DISTINCT v)` trên unnest(new_value, previous_value) vì thế luôn ≥ 2 với mọi căn lọt điều kiện EXISTS. Phép `b5Sai = kq.b5.filter(r => Number(r.moc) < 2)` (dòng 417) là hằng đúng. Probe cũng không có chiều đỏ nào cho ô B5: --pha chỉ có xoa/them dòng price_change. Lời hứa AC-9 «mọi căn B5 nhờ lịch sử giá có hai mốc giá khác nhau» đang được đo bằng một phép không thể đỏ.
- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): test hàm gom và lịch sử giá dùng chữ bài viết tay, trái với lời khai «rút từ bài thật» trong evals** — `pipeline/scripts/gom-tin-doi-gia.test.mjs:3` · low · AC: AC-2
  evals.yaml dòng 5 khai «Test đơn vị chạy trên fixture rút từ bài thật của bản chép DB máy thu ...; không fixture viết tay đúng khuôn bên đọc». E2 (dòng 29) khai «bài rút từ bài thật». Nhưng gom-tin-doi-gia.test.mjs (dòng 3: «Chữ viết ngắn theo dạng bài thật») và lich-su-gia.test.mjs đều dựng mọi ô từ chuỗi viết tay ở dạng lý tưởng cho bộ đọc, ví dụ `"Bán căn Origami S1.06 2pn 69m2 giá {gia}"` (O_LOP, BASE, O_THIEU, TRUC) và `G = (ty) => \`Bán căn Origami S1.06 2pn 69m2 giá ${ty} tỷ\``. Chữ có đi qua docBaiS03, nhưng đầu vào không rút từ bài thật. Các ô lớp mã (toa-so-dai «S1006», toa-hoac-ma-tin «mã VH1234», toa «toà S10») được viết sao cho maMoi/lopMa xếp đúng lớp. Ma trận AC-2 và AC-3 vì thế không chứng minh được rằng bài thật cùng lớp đi đúng ô. Chỉ E8 trên bản chép đo phần này ở mức tổng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lượt GT6 bật tắt trigger 059 cho cả giao dịch, nên các lần đổi price_vnd không nằm trong chuỗi theo bài thì mất lịch sử**
  Người dùng thấy gì: Khi bộ đọc đổi cách đọc giá của cùng một bài, giá của tin đổi nhưng lịch sử giá không ghi lại lần đổi đó. Người xem chuỗi giá có thể thiếu một mốc.
  Căn cứ: Chỉ mất một mốc lịch sử ở ca hiếm (đổi luật đọc hay bài không có ngày), giá hiện hành vẫn đúng; sửa được sau mà không mất dữ liệu gốc vì bài thật vẫn còn.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dòng new_listing của tin mới ghi giá bài MỚI NHẤT tại first_seen, mâu thuẫn với chuỗi price_change bắt đầu từ giá bài đầu**
  Người dùng thấy gì: Với tin mới đã đổi giá, lịch sử có thể hiện dòng rao lần đầu bằng giá mới nhất rồi lại ghi đổi từ giá cũ sang giá mới. Chuỗi giá của căn đó đọc lên tự mâu thuẫn.
  Căn cứ: Làm lịch sử giá của một số căn nhìn sai thứ tự, và các màn đọc chuỗi giá sau này sẽ hiện sai; dữ liệu giá hiện hành vẫn đúng và sửa sau không mất gì.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: new-contract

- **Tệp lùi đặt tên lệch khuôn đang có trong db/migrations/lui/**
  Người dùng thấy gì: Tệp lùi đặt tên khác quy ước cũ nên dễ nhầm với migration tiến cùng số. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ là chuyện đặt tên, không ảnh hưởng dữ liệu hay người dùng; đổi tên sau rất rẻ.
  file: `db/migrations/lui/176_doi_gia_cung_can.sql`
  severity: low
  Đề xuất: known-limits

- **Tin sinh ra đã có đổi giá: dòng new_listing ghi giá mới nhất, không ghi giá đầu**
  Người dùng thấy gì: Tin mới ghép từ nhiều bài khác giá có thể hiện rao lần đầu bằng giá mới rồi lại ghi đổi giá từ giá cũ. Lịch sử giá của căn đó tự mâu thuẫn.
  Căn cứ: Sai lịch sử ở một số căn nhưng giá hiện hành đúng, không mất dữ liệu; sửa sau chạy lại là xong.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: new-contract

- **ON CONFLICT DO NOTHING giữ dòng lịch sử cũ khi chuỗi giá đổi, trigger lại bị tắt nên lần đổi price_vnd thật không được ghi**
  Người dùng thấy gì: Khi một bài cũ đến muộn hoặc bộ đọc đọc lại ra giá khác, lịch sử giá có thể giữ cặp giá cũ và lệch với giá hiện hành. Chuỗi đổi giá hiện ra không khớp hoàn toàn.
  Căn cứ: Chỉ lệch ở ca bài đến muộn hay đọc lại, giá hiện hành vẫn đúng; không mất dữ liệu gốc nên dựng lại được.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/9 lỗi rơi vào file không bộ đo nào phủ (_acceptance/doi-gia-cung-can/probes/cong-tac.sh, _acceptance/doi-gia-cung-can/probes/lich-su-db.sh, _acceptance/doi-gia-cung-can/probes/gt6-db.mjs, pipeline/scripts/gom-tin-doi-gia.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
