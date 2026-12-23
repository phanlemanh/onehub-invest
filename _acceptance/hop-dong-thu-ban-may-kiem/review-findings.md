# Review findings: hop-dong-thu-ban-may-kiem (round 3)

## Trong hợp đồng

- **cheTen bỏ qua mọi tên dạng sNN-…, nên tên thật trong thư mục S16 đời trước vẫn lọt ra dòng lỗi của kiem-kho** — `collector/contract/kiem.mjs:57` · medium · AC: AC-10
  cheTen có `if (!ten || KHOA_SNN(ten)) continue;`, dựa trên giả định ghi ở dòng 53 rằng khoá sNN-<việc> không chứa tên thật. Giả định này sai với kho hiện có: thư mục S16 đời trước (8 bản) có dạng «s16-<tên thật>» và không nằm trong danh sách CHO_PHEP của probes/kho.mjs. Tên này có trong TEN_KIN hay sổ nguồn vẫn bị bỏ qua khi che.  Đã tái hiện bằng kho giả và sổ giả, dùng đúng tên thư mục ấy, đặt manifest.json chmod 000 rồi chạy `node --test --test-name-pattern='^\(1b\)' contract-kho.test.mjs`. Ca (1b) in nguyên «Error: EACCES: permission denied, open '…/vn__s16-<tên thật>__…/manifest.json'», dù ca đã đi qua lớp bọc che(). Điều này trái AC-10 («không in tên thật của nguồn, kể cả trong dòng lỗi»).  Phép đo AC-10 không bắt được vì banHong chỉ cấy bản của tám khoá trong HOP_DONG.nguon, không cấy thư mục nguồn ngoài bảng.  Cách sửa: chỉ miễn che cho các khoá sNN- đã khai trong HOP_DONG.nguon hay khongThu, không miễn theo khuôn tên.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **S03 post: bảng cấm null ở `senderId`, `senderName`, `conversationId`, trong khi collector API cố ý ghi null khi tin thiếu dữ kiện**
    Người dùng thấy gì: Một tin nhắn nhóm thiếu thông tin người gửi có thể làm cả bản thu hợp lệ bị báo hỏng.
    Căn cứ: Chưa lượt chạy nào dùng phép kiểm này và không mất dữ liệu, nhưng nên ghi vào danh sách phải xử lý trước khi gắn vào lượt thu.
    file: `collector/contract/hop-dong.mjs`
    severity: medium
    Đề xuất: known-limits

- **S09 `quy-can`: một lời gọi hỏng ghi `payload` null kèm `meta.loi`, đúng DATA-CONTRACT, nhưng bộ kiểm báo HỎNG cả bản thu**
    Người dùng thấy gì: Chỉ cần một dự án lấy dữ liệu không được, cả lượt thu quỹ căn sẽ bị báo hỏng dù phần còn lại vẫn tốt.
    Căn cứ: Hôm nay phép kiểm chỉ chạy tay nên chưa chặn gì, nhưng phải xử lý trước khi gắn vào lượt thu.
    file: `collector/contract/kiem.mjs`
    severity: medium
    Đề xuất: known-limits

- **Kênh số người bán S06 (v5): bảng đòi `payload.list_id` là chuỗi, nhưng bộ ghi thứ hai `pipeline/bu-seller-v5.mjs` ghi số**
    Người dùng thấy gì: Các bản tải bù số người bán, dù hợp lệ, sẽ bị phép kiểm báo hỏng.
    Căn cứ: Không mất hay lộ dữ liệu và chưa có gì bị chặn vì phép kiểm chỉ chạy tay, nhưng nên sửa trước khi dựa vào kết quả kiểm cho kênh này.
    file: `collector/contract/hop-dong.mjs`
    severity: medium
    Đề xuất: known-limits

- **S09: bảng máy kiểm lệch DATA-CONTRACT ở `can-cao-tang`, `quy-can` và `can-thap-tang`; bản ghi viết đúng văn bản bị từ chối**
    Người dùng thấy gì: Người làm bộ thu theo đúng tài liệu hợp đồng vẫn có thể bị phép kiểm báo hỏng, vì tài liệu và phép kiểm nói khác nhau.
    Căn cứ: Dữ liệu đang có trong kho không bị ảnh hưởng; sửa sau được, nhưng cần thống nhất hai bản trước khi gắn vào lượt thu.
    file: `collector/contract/hop-dong.mjs`
    severity: medium
    Đề xuất: known-limits

- **Ghi chú ở S06 nói `region` không được khai, nhưng ngay dưới đó bảng khai `region` là bắt buộc**
    Người dùng thấy gì: Người bảo trì đọc ghi chú có thể bỏ nhầm một mục đang bắt buộc hoặc tưởng phép kiểm sai.
    Căn cứ: Kết quả kiểm hôm nay không đổi và làm rõ ghi chú sau này rất rẻ.
    file: `collector/contract/hop-dong.mjs`
    severity: low
    Đề xuất: known-limits

- **Bản HỎNG vì tệp items sai băm hay không đọc được vẫn in «ĐẠT [item] snapshot 0 item (hợp lệ về hình dạng)»**
    Người dùng thấy gì: Khi tệp dữ liệu bị hỏng, màn kết quả vẫn có một dòng nói bản thu rỗng và hợp lệ, trái với kết luận hỏng ở cuối.
    Căn cứ: Kết luận cuối vẫn đúng nên người đọc trọn kết quả không bị lừa, chỉ người lọc từng dòng mới hiểu nhầm.
    file: `collector/contract/kiem.mjs`
    severity: low
    Đề xuất: known-limits

- **Mất sổ nguồn: bản mới của thư mục sNN- ngoài bảng được báo «BỎ QUA (nguồn ngoài sổ nguồn)», dù sổ chưa hề được đọc**
    Người dùng thấy gì: Khi không đọc được sổ nguồn, một nguồn đã ngừng thu mà có bản mới lại bị bỏ qua với lý do sai là nguồn chưa đăng ký.
    Căn cứ: Chỉ xảy ra khi mất sổ nguồn và với thư mục đời cũ; không lộ dữ liệu, chạy lại khi sổ đọc được là ra đúng.
    file: `collector/contract/kiem.mjs`
    severity: low
    Đề xuất: known-limits

- **S10 v8 và S09 v15: trường meta có ở 100% bản ghi thật, có khai kiểu, nhưng bảng không đòi, nên thiếu vẫn ĐẠT**
    Người dùng thấy gì: Một số thông tin đi kèm bản ghi xưa nay luôn có, nếu bị mất hoặc sai thì phép kiểm vẫn báo đạt.
    Căn cứ: Không ảnh hưởng nội dung chính của bản ghi, và bổ sung sau rẻ.
    file: `collector/contract/hop-dong.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): phép so «trường có ở mọi bản ghi thật» bỏ trọn loại S01 v4 listing mà vẫn báo 0**
    Người dùng thấy gì: Bằng chứng báo không sót trường nào nhưng thực ra có một nhóm bản ghi chưa được so; hiện kiểm trọn thì vẫn không sót.
    Căn cứ: Sản phẩm hôm nay đúng, chỉ độ tin của bằng chứng yếu hơn lời ghi, nên cần cho người ký biết.
    file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/quet-tron.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 2 (fixture viết theo khuôn bên đọc, không rút từ bộ ghi): bản lành của S16, S01, S09 dựng từ chính bảng nên ĐẠT, còn bản ghi do bộ thu thật ghi ra thì HỎNG**
    Người dùng thấy gì: Phép thử bằng dữ liệu giả không phát hiện được chỗ bộ thu thật ghi khác khuôn, nên bản thu mới có thể bị báo hỏng.
    Căn cứ: Ba hậu quả cụ thể đã được ghi nhận, chưa lượt chạy nào dùng phép kiểm, và thử bằng bản ghi thật có thể làm khi gắn vào lượt thu.
    file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 6 (đo ref ghim cứng thay vì cây đang kiểm): phép «đúng sáu tệp» của AC-9 không thấy tệp đổi sau commit đã ghim**
    Người dùng thấy gì: Nếu sau này có thay đổi thêm ngoài phạm vi, bằng chứng vẫn báo chỉ đổi đúng phần đã khai.
    Căn cứ: Người dùng không thấy khác biệt nào hôm nay và thay đổi thêm vẫn lộ ra khi soát trước lúc gộp.
    file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/pham-vi.sh`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «không lượt thu, bước nạp hay cổng nào gọi bộ kiểm» chỉ quét sáu thư mục và một kiểu gọi**
    Người dùng thấy gì: Bằng chứng nói không nơi nào gọi phép kiểm, nhưng mới dò một phần các nơi có thể gọi.
    Căn cứ: Không có tác động tới người dùng hay dữ liệu khi chưa có lời gọi thật.
    file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/pham-vi.sh`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt thay vì quan hệ): AC-1 hứa «in đúng một kết luận» nhưng chỉ kiểm chuỗi KẾT QUẢ có mặt**
    Người dùng thấy gì: Nếu sau này phép kiểm in hai kết luận trái nhau thì bộ thử vẫn báo đạt.
    Căn cứ: Sản phẩm hôm nay đúng; đây là lưới bắt lỗi về sau, siết lại rẻ.
    file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/lenh.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «manifest sai kiểu» liệt kê tay, thiếu snapshotId, source, coverage**
    Người dùng thấy gì: Ba thông tin ở phiếu mô tả bản thu chưa được thử trường hợp sai dạng, nên nếu sau này phép kiểm bỏ sót thì không ai thấy.
    Căn cứ: Hôm nay phép kiểm vẫn hoạt động đúng, bổ sung ca thử sau rẻ.
    file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt thay vì đúng quan hệ): ô «city ngoài bảng» và «source» không tách được từng phép so của manifest**
    Người dùng thấy gì: Bộ thử không tách được vài phép so về thành phố và tên nguồn, nên mất một phép sẽ khó phát hiện.
    Căn cứ: Đã được chọn ghi giới hạn và phép kiểm hiện vẫn từ chối đúng.
    file: `_acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 3 (không ghim đúng thông điệp): ca (6d) nói thử «files có dòng null» nhưng xanh nhờ một lệch khác**
    Người dùng thấy gì: Một ca thử về danh sách tệp có dòng trống đang đạt vì lý do khác, chưa chứng minh đúng điều nó nói.
    Căn cứ: Đã được chọn ghi giới hạn và phép kiểm hiện vẫn từ chối đúng.
    file: `collector/contract/contract.test.mjs`
    severity: low
    Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
