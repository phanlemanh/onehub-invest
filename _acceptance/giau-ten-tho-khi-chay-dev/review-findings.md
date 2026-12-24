# Review findings: giau-ten-tho-khi-chay-dev (round 1)

## Trong hợp đồng

- **Hình dạng 4 (âm tính không có đối chứng dương): lượt «lenh-may-chu» không chứng minh được gì về lệnh máy chủ** — `_acceptance/giau-ten-tho-khi-chay-dev/rang/luot.mjs:30` · high · AC: AC-2
  Lượt này được tính là phủ đường «gọi lệnh máy chủ layCanCungTieuChi» (AC-1, AC-2, hợp đồng tính nó trong 19 lượt). Cả hai đối chứng của nó đều do trang /ops/deals lúc mở đầu cung cấp, không do lệnh máy chủ.  (1) Tên giả: `mo()` ở luong.mjs gom khung WebSocket từ lúc mở thẻ, không tách trước và sau cú bấm. `ketLuanPhatTrien` chỉ hỏi `noiLot(t).length`. Bản gom có sẵn .acceptance-runs/giau-ten-tho-khi-chay-dev/phat-trien.json (lượt chạy 24/12 17:02) cho thấy ở mã trước vòng, lượt này chỉ có MỘT khung mang tên giả: khung số 5 trên 16. Lượt «can-gia-tot», mở đúng trang ấy mà không bấm, cũng lọt đúng ở khung số 5 (trên 8). Từ khung 6 trở đi và ở cả 5 lời đáp không có tên giả nào. Vậy đường lệnh máy chủ ở mã trước vòng không lọt, và lượt này đáng ra phải RỖNG hoặc khai `mien`, nhưng phép đo báo «trước vòng lọt» rồi «sau vòng sạch».  (2) Dấu riêng: `dau: "Dấu cùng tiêu chí"` là tên người bán của tin re2 (nap.mjs dòng 56). Tin này nằm sẵn trong danh sách của /ops/deals: chữ màn của lượt «can-gia-tot», không bấm gì, cũng chứa dấu này ở cả hai bản. `man.includes(l.dau)` vì thế đạt dù tab «Căn cùng tiêu chí» rỗng.  Lượt «chuyen-trang» (dòng 28) cũng gom chung khung của /ops/registry với trang đích. Ở đó có khung lọt sau khi chuyển (khung 13), nhưng luật không đòi điều này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E8 không khai bảng ca chung và nguồn hạt giống tên trong paths, nên bằng chứng AC-7 không bị coi là cũ khi chúng đổi**
    Người dùng thấy gì: Về sau nếu danh sách ca che tên thay đổi, hồ sơ nghiệm thu vẫn có thể coi bằng chứng cũ là còn mới. Bộ kiểm chung của app vẫn chạy lại phần này.
    Căn cứ: Người dùng không thấy gì khác và không lộ dữ liệu ngay, vì đã có lớp kiểm chung chạy lại, nên ghi nhận hạn chế là đủ.
    file: `_acceptance/giau-ten-tho-khi-chay-dev/evals.yaml`
    severity: low
    Đề xuất: known-limits

- **Đối chứng đỏ của bản sản xuất báo nhầm «phép đo rỗng» (mã 3) khi có rò thật ở lượt khác lượt đầu**
    Người dùng thấy gì: Khi có tên bị lộ thật ở bản sản xuất, phép kiểm vẫn báo trượt nhưng có thể nói nhầm rằng công cụ đo bị hỏng, khiến người đọc mất thời gian tìm sai chỗ.
    Căn cứ: Không che mất vụ lộ nào và người dùng cuối không bị ảnh hưởng; chỉ lời giải thích bị sai trong một tình huống hiếm.
    file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luong.mjs`
    severity: medium
    Đề xuất: wont-fix

- **Lời đáp không đọc được thân (`hut`) chỉ in ra, không làm lệnh đo trượt**
    Người dùng thấy gì: Nếu một lần đo sau này không đọc được vài phản hồi của trang, phép kiểm vẫn báo sạch dù chưa xem hết dữ liệu gửi xuống.
    Căn cứ: Các lần đo hiện tại không thiếu phản hồi nào nên kết quả lần này không bị ảnh hưởng; chỉ cần nhớ giới hạn khi đo lại.
    file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luong.mjs`
    severity: low
    Đề xuất: known-limits

- **Phép so lỗi console bỏ sót lỗi mới: chỉ so số lượng và vứt lỗi của các lần mở lại**
    Người dùng thấy gì: Nếu thay đổi này hay lần sau làm trang phát sinh một lỗi mới ở lần mở lại hoặc thay chỗ một lỗi cũ, phép kiểm có thể không báo.
    Căn cứ: Chưa thấy lỗi nào trên số đo hiện có và chỉ liên quan bản chạy khi phát triển, không lộ hay mất dữ liệu.
    file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 3 (đo số lượng trong khi lời hứa là quan hệ): «0 lỗi console mới» chỉ là hiệu hai số đếm**
    Người dùng thấy gì: Một lỗi mới thế chỗ một lỗi cũ trên trang sẽ không bị phép kiểm phát hiện, dù báo cáo ghi là không có lỗi mới.
    Căn cứ: Chỉ xảy ra khi số lỗi cũ và mới bù nhau, chưa thấy trên số đo hiện có, và không lộ hay mất dữ liệu.
    file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): lời đáp không đọc được thân vẫn được kết luận «sạch»**
    Người dùng thấy gì: Phép kiểm có thể báo không lộ tên ngay cả khi chưa đọc được nội dung trang gửi xuống, nếu sự cố đó xảy ra ở lần đo sau.
    Căn cứ: Lần đo hiện tại đọc đủ nên chưa che mất điều gì; rủi ro chỉ ở các lần đo sau.
    file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luong.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 3 (đo chuỗi có mặt thay cho quan hệ khoá với giá trị): so lời đáp bản sản xuất không thấy giá trị đổi chỗ**
    Người dùng thấy gì: Nếu dữ liệu bản sản xuất bị đổi chỗ giữa các dòng mà phần hiển thị ban đầu không đổi, phép so trước và sau có thể không nhận ra.
    Căn cứ: Khác biệt hiện ngay trên trang vẫn bị bắt, chỉ còn một khe hẹp và chưa thấy trường hợp thật nào.
    file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca HT94-AC-6 của trang một người thay toàn bộ DB bằng dòng giả**
    Người dùng thấy gì: Phần số điện thoại ở trang hồ sơ một người mới chỉ được thử bằng dữ liệu dựng tay, nên nếu hiển thị sai với dữ liệu thật thì có thể chưa bị phát hiện.
    Căn cứ: Chưa thấy lỗi hiển thị nào và không có dấu hiệu lộ dữ liệu; đây là thiếu độ phủ của phép thử, bổ sung sau được.
    file: `app/tests/giau-ten-tho-dev.test.tsx`
    severity: low
    Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
