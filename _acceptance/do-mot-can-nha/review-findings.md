# Review findings: do-mot-can-nha (round 3)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test DO2 không nằm trong npm test, test:a hay test:b của pipeline nên CI không chạy ca nào**
  Người dùng thấy gì: Các ca kiểm DO2 chỉ chạy khi người gọi tay. Nếu sau này ai đó sửa nhầm phần đo, hệ thống tự kiểm vẫn báo xanh.
  Căn cứ: Số liệu trên màn không sai ngay hôm nay, chỉ là lưới an toàn về sau thiếu một ô; người dùng không thấy hậu quả trực tiếp.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Chép tay bộ che SĐT từ agent mà không có test ghim hai bản khớp**
  Người dùng thấy gì: Hai nơi cùng che số điện thoại bằng hai bản luật chép riêng. Nếu một bản được vá mà bản kia không, số điện thoại dạng mới có thể lọt vào thẻ duyệt của người vận hành.
  Căn cứ: Chỉ lộ trên màn nội bộ cho người vận hành, hiện chưa có dạng nào lọt; rủi ro nằm ở tương lai khi sửa một bản.
  file: `pipeline/do-mot-can-nha.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dòng do2-* tự soát lệch (status = 'fail') không hiện trên /ops/quality**
  Người dùng thấy gì: Khi các ô chia theo lát cộng lại không khớp tổng, trang chất lượng vẫn vẽ số như bình thường và không báo gì. Người xem có thể tin một con số đang lệch.
  Căn cứ: Số sai nhưng trông đúng là loại lỗi người dùng không tự phát hiện được; khối anh em đã có cảnh báo nên bổ sung sau rẻ và nên làm trong một việc riêng.
  file: `app/src/components/ops/quality/mot-can-nha-bang.tsx`
  severity: medium
  Đề xuất: new-contract

- **In phần trăm và chênh khi mẫu dưới IT_MAU, trái mẫu của hai khối anh em cùng trang**
  Người dùng thấy gì: Khi chỉ có vài mẫu, trang vẫn hiện phần trăm và mức chênh như thể đáng tin, trong khi hai khối khác cùng trang đánh dấu «ít mẫu».
  Căn cứ: Gây hiểu nhầm nhẹ ở khối nội bộ, người xem thấy số mẫu n ngay cạnh nên tự cân nhắc được.
  file: `app/src/components/ops/quality/mot-can-nha-bang.tsx`
  severity: low
  Đề xuất: known-limits

- **Huy hiệu nháp hiện mã nội bộ «gan-can» trên màn Gắn nhãn**
  Người dùng thấy gì: Trên màn Gắn nhãn, huy hiệu hiện «Nháp máy · gan-can» với mã kỹ thuật thay vì chữ tiếng Việt.
  Căn cứ: Chỉ là chữ chưa đẹp trên màn nội bộ, không làm mất hay sai dữ liệu.
  file: `pipeline/do-mot-can-nha.mjs`
  severity: low
  Đề xuất: known-limits

- **JSDoc của khối GT4 nằm nhầm trên MotCanNhaKhoi**
  Người dùng thấy gì: Không ảnh hưởng người dùng; chỉ là một dòng ghi chú trong mã đứng nhầm vị trí.
  Căn cứ: Người dùng không thấy gì, sửa không đem lại giá trị đáng kể.
  file: `app/src/app/ops/quality/page.tsx`
  severity: low
  Đề xuất: wont-fix

- **Dòng do2-* tự soát lệch (status = 'fail', ten_soat) không hiện ở đâu trên /ops/quality**
  Người dùng thấy gì: Khi phép tự soát phát hiện số bị lệch, màn không báo gì và bảng kiểm chung cũng không hiện dòng đó, nên lỗi không có chỗ nào để thấy.
  Căn cứ: Số sai mà không ai biết là rủi ro thật cho người ra quyết định bằng số đó, nhưng chưa xảy ra trên dữ liệu hiện có và nên sửa trong một việc riêng.
  file: `app/src/components/ops/quality/mot-can-nha-bang.tsx`
  severity: medium
  Đề xuất: new-contract

- **Tin S03/S05 nghỉ 'het_trong_luot' do bộ đọc xếp lại loại bài vẫn bị đếm là «rời chào»**
  Người dùng thấy gì: Khi bộ đọc bài được sửa và loại nhiều bài cũ, màn có thể báo độ trễ ngừng rao tăng vọt dù không người bán nào gỡ tin.
  Căn cứ: Chỉ làm lệch một chỉ số theo dõi nội bộ trong tuần có thay đổi bộ đọc, người vận hành biết thời điểm sửa nên giải thích được.
  file: `pipeline/do-mot-can-nha.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khoá nguồn GT4 bị bộ chặn rò coi là chữ tự do: một người đăng tên «Nhâm» làm mất trọn số DO2 của ngày**
  Người dùng thấy gì: Nếu một người đăng tên đúng là «Nhâm» có tin trong mẫu, số Một Căn Nhà của cả ngày đó sẽ không được ghi và lặp lại mỗi đêm cho tới khi tin ấy rời mẫu.
  Căn cứ: Mất số theo ngày nhưng không rò dữ liệu, không ảnh hưởng thước khác, chỉ xảy ra với tên trùng hiếm.
  file: `pipeline/do-mot-can-nha.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình 5 (tuyên quét LỚP, không có ma trận viết trước): DO2-AC-7 dựng ma trận từ chính đầu ra, chỉ chặn mt.length >= 10**
  Người dùng thấy gì: Bộ kiểm không phát hiện được nếu một vài dòng số bị bỏ mất khỏi kết quả, nên có thể thiếu chỉ số mà vẫn báo đạt.
  Căn cứ: Chưa có số nào sai thật; rủi ro là bỏ sót lỗi trong tương lai, người dùng cuối không thấy ngay.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình 5 (tuyên quét LỚP, ô rỗng): lát của Gộp nhầm và rời chào S05/S06 được kiểm trên tập 0 phần tử**
  Người dùng thấy gì: Một số phép kiểm chia lát cho Gộp nhầm và rời chào chỉ chạy trên dữ liệu rỗng, nên chưa chứng minh được chúng chia đúng.
  Căn cứ: Không làm sai số hiện tại, chỉ để hở khả năng lỗi chia lát lọt qua kiểm tự động.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 5 (tuyên quét LỚP, chỉ có điểm-case): «đúng thứ tự md5 trong mỗi mức» chỉ kiểm mức căn**
  Người dùng thấy gì: Bộ kiểm chưa chứng minh được thứ tự chọn mẫu cho mức trục và toà; nếu chọn sai thứ tự, mẫu soát vẫn có số lượng đúng.
  Căn cứ: Chọn khác thứ tự chỉ làm mẫu soát khác đi chứ không làm số sai; nhẹ và tự phát hiện được khi xem mẫu.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 3 (assert khuôn chuỗi trong khi lời hứa là QUAN HỆ): trục và tầng của nháp AC-1 chỉ khớp regex, không đối với tin của thẻ**
  Người dùng thấy gì: Bộ kiểm chỉ xem trục và tầng nháp có dạng hợp lệ, chưa chứng minh chúng đúng là của tin trên thẻ.
  Căn cứ: Chưa có thẻ nào mang giá trị lẫn từ tin khác; chỉ là phép kiểm lỏng, người soát thấy nháp sai thì tự sửa được.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): ngày D-4 «chua-soat» của AC-10 được UPDATE tay theo điều kiện duong-do.sql đọc**
  Người dùng thấy gì: Phép đếm chuỗi ngày liên tiếp được thử trên dòng «chưa soát» dựng tay, nên nếu cách ghi thật đổi, phép đếm có thể sai mà không ai biết.
  Căn cứ: Ảnh hưởng chỉ đến việc tính ngày SỐNG của tính năng, không đến dữ liệu người dùng.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo CHỈ DẪN thay vì ĐẦU RA): «--thu không ghi» và mã thoát của lệnh chứng bằng regex trên mã nguồn main()**
  Người dùng thấy gì: Chế độ chạy thử chưa được chứng minh bằng cách chạy lệnh thật, nên nếu sau này lỡ ghi dữ liệu thì bộ kiểm không bắt được.
  Căn cứ: Hiện chế độ thử vẫn không ghi; rủi ro chỉ xuất hiện khi mã đổi về sau.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo CHỈ DẪN thay vì ĐẦU RA): ca «loader ném lỗi → Alert có nút Thử lại» chỉ grep page.tsx và region-error.tsx**
  Người dùng thấy gì: Chưa có phép kiểm chạy thật cho trường hợp tải số bị lỗi, nên thông báo lỗi kèm nút Thử lại chưa được chứng minh hiện đúng.
  Căn cứ: Nếu hỏng thì người xem thấy khối trống thay vì báo lỗi, tải lại trang là xong; không mất dữ liệu.
  file: `app/tests/mot-can-nha-quality.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): dòng do2-* của AC-8 dựng tay, khứ hồi E15 chỉ phủ ganDung.truc.nay**
  Người dùng thấy gì: Nếu phần ghi số đổi tên một ô số, màn Một Căn Nhà có thể hiện dấu «—» mà không bộ kiểm nào báo.
  Căn cứ: Chưa xảy ra; lỗi nếu có sẽ thấy ngay trên màn là ô trống, không làm sai dữ liệu.
  file: `app/tests/mot-can-nha-quality.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): DRAFT của AC-2 chép tay khuôn dungNhapDo2, khứ hồi E15 cũng không đọc nháp**
  Người dùng thấy gì: Nháp máy trên màn Gắn nhãn chưa được thử bằng nháp do pipeline thật ghi, nên nếu hai bên lệch khuôn thì ô nháp có thể trống.
  Căn cứ: Hậu quả nhẹ là ô nháp trống, người gắn nhãn tự điền được; đường thật đã được nhìn bằng mắt.
  file: `app/tests/mot-can-nha-quality.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): phát biểu luật V6 dựng tay thay vì gọi ghi_khong_thay_lai có sẵn trong DB thử**
  Người dùng thấy gì: Phép đo tin rời chào được thử trên dòng luật dựng tay, chưa trên dòng luật thật ghi ra, nên nếu khuôn đổi thì số rời chào có thể sai.
  Căn cứ: Luật ngừng rao còn chưa áp trên máy thu nên chưa ảnh hưởng số thật nào.
  file: `_acceptance/do-mot-can-nha/rang/fixture.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 5 + hình 4 (tuyên quét LỚP, âm tính không đối chứng): AC-4 «không chạm» bỏ field_assertions, asset_nodes và không có bản phá**
  Người dùng thấy gì: Lời hứa «không đụng vào dữ liệu danh bạ» chưa được chứng minh đầy đủ cho mọi bảng; hiện không có ghi nào thật.
  Căn cứ: Không có hậu quả đã xảy ra; chỉ là bằng chứng chưa phủ hết hai bảng.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 4 (assertion âm-tính-một-mình): detail và thẻ «không chứa» người đăng, tên nguồn thật, labeler mà không có đối chứng dương**
  Người dùng thấy gì: Chưa chứng minh được rằng bộ chặn thực sự bắt được tên người đăng hay tên nguồn thật nếu chúng lọt vào, dù hiện không thấy lọt.
  Căn cứ: Nếu bộ chặn hỏng thì tên nguồn có thể lộ trên màn nội bộ; chưa xảy ra, nhưng việc làm chắc nên đi cùng một đợt kiểm riêng.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo tên hàm thay vì ĐẦU RA): «bộ chặn là chanLo» chứng bằng chanLo.name của import trong chính test**
  Người dùng thấy gì: Một dòng kiểm trong bộ test luôn đúng nên không chứng minh được gì; người dùng không bị ảnh hưởng.
  Căn cứ: Không có hậu quả cho người dùng, và các ca khác đã chứng minh bộ chặn hoạt động.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình 4 (âm tính không đo được): E14 hứa stdout không có dãy 9 chữ số, nhưng do-that.sh che dãy số trước khi in và không soát gì**
  Người dùng thấy gì: Bằng chứng «lệnh không in số điện thoại» được làm sạch trước khi hiển thị, nên chưa tự chứng minh được điều đó.
  Căn cứ: Chỉ ảnh hưởng độ chặt của hồ sơ nghiệm thu, không ảnh hưởng người dùng; các ca khác đã kiểm không rò.
  file: `_acceptance/do-mot-can-nha/rang/do-that.sh`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

Không có.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
