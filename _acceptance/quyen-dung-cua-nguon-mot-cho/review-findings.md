# Review findings: quyen-dung-cua-nguon-mot-cho (round 2)

## Trong hợp đồng

- **DUONG_DOC khai cặp «listings» thuộc nhóm «loc» nhưng số tổng hợp suy từ tin vẫn ra cổng và API khi sổ đã tắt, còn --check vẫn xanh** — `pipeline/lib/quyen-nguon.mjs:135` · medium · AC: AC-9
  Chú thích dòng 129 định nghĩa nhóm «loc» là «đọc sổ lúc chạy, tắt trong sổ là dữ liệu ngừng ra». Bảng chỉ kê hai đường: VISIBLE của app và /v1/listings. Các đường công khai khác đọc cùng tin rao mà không hỏi sổ: - S01: `data-api/src/routes/markets.ts` (DEM_TIN và submarkets) và `data-api/src/routes/coverage.ts` đếm thẳng `FROM listings`, là bảng chỉ có S01. - S03, S05, S06: `pipeline/sql/500_asset_stats.sql` gộp `sale_offers` không có điều kiện `source` nào vào `market_asset_stats`. Bảng này ra công khai ở `/v1/price-stats` của data-api và ở trang `/yield` của cổng Invest (`app/src/lib/queries.ts:762-764`).  Đã chạy thật: đặt S01.listings = [portal] và S03, S05, S06.listings = [internal] trong bộ nhớ rồi gọi `kiemDuongDoc` thì trả `[]`, không lỗi nào. Nghĩa là tắt quyền tin rao thì CI xanh, nhưng số tin và trung vị giá tính từ tin của nguồn ấy vẫn ra ngoài. Tin của nguồn `listings: [internal]` hay chưa khai, nếu có trong `sale_offers`, cũng vào các số này.  Việc này trái đoạn mới của luật 5 («Mã đọc quyền từ sổ») và mục đích của DUONG_DOC là không để đường nào hở im lặng. AGENTS.md và ROADMAP mục 84 chỉ kê đường lên cloud và view danh bạ là chưa đọc sổ, không nhắc các đường này. Bộ quét cũng không thấy vì chúng không chứa mã nguồn. Cần khai các đường này vào nhóm «chua-loc», hoặc ghi rõ là ngoài phạm vi.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép đo chiều đỏ của hồ sơ đã ký data-api-lien-he-nguoi-ban-trong-tin hỏng vì đổi mã route; sổ quyết định chưa kê hồ sơ này**
    Người dùng thấy gì: Người dùng chưa thấy gì khác, nhưng phép kiểm tự động canh việc không lộ liên hệ người bán của nguồn bị chặn và không vượt hạn mức xem liên hệ hiện không chạy được, nên lỗi sau này ở đó có thể lọt mà không ai biết.
    Căn cứ: Chưa lộ dữ liệu nào và sửa rẻ, nhưng đây là lớp canh dữ liệu liên hệ cá nhân nên cần được ghi rõ để người ký biết và cập nhật sớm.
    file: `data-api/src/routes/listings.ts`
    severity: medium
    Đề xuất: known-limits

- **Danh sách miễn của bộ quét chép tên nguồn thật của S05 và S06 kèm mã vào một tệp mới trong kho công khai**
    Người dùng thấy gì: Kho mã công khai có thêm một chỗ ghép mã nguồn với tên thật của hai nguồn, ai đọc kho cũng suy ra được.
    Căn cứ: Tên này đã có sẵn ở nơi khác trong kho nên không phải lần lộ đầu, người dùng app không bị ảnh hưởng, và có thể dọn cùng đợt dọn tên nguồn.
    file: `scripts/quet-quyen-nguon.mien.json`
    severity: low
    Đề xuất: known-limits

- **Phép đo chiều đỏ E9 của hồ sơ đã ký PB18 (liên hệ người bán) không cấy lỗi được nữa vì listings.ts đổi chữ, và sổ quyết định của BT11 không ghi chỗ này**
    Người dùng thấy gì: Phép kiểm chứng minh rằng liên hệ người bán của nguồn bị chặn không lọt ra và hạn mức xem liên hệ được giữ hiện không chạy được, nên hai lời hứa đó tạm thời không còn được canh tự động.
    Căn cứ: Hành vi cho người dùng chưa đổi và sửa rẻ, nhưng liên quan dữ liệu liên hệ cá nhân nên người ký cần biết có hồ sơ đã ký bị ảnh hưởng.
    file: `_acceptance/data-api-lien-he-nguoi-ban-trong-tin/probes/pha.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính không đối chứng dương): phép kiểm «không mời đổi ghim» vẫn xanh khi nút đổi ghim đã hiện**
    Người dùng thấy gì: Nếu sau này bảng quyền ở trang quản trị lỡ hiện nút đổi ghim cột, phép kiểm tự động sẽ không phát hiện.
    Căn cứ: Chỉ là chi tiết giao diện của một bảng chỉ đọc cho quản trị viên, không đụng dữ liệu, tải lại trang là hết và sửa rẻ.
    file: `app/tests/quyen-nguon.test.tsx`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP, chỉ có điểm-case): E11 báo «mọi dòng ROADMAP đều trỏ về sổ» nhưng chỉ xét khối có đúng hai cụm chữ**
    Người dùng thấy gì: Phép kiểm tài liệu lộ trình chỉ nhận ra vài cách diễn đạt, nên một dòng cũ nói quyền nguồn bằng chữ khác có thể còn sót và khiến người đọc hiểu nhầm.
    Căn cứ: Chỉ ảnh hưởng tài liệu nội bộ, không đổi dữ liệu hiện cho người dùng, và rà tay được khi cần.
    file: `_acceptance/quyen-dung-cua-nguon-mot-cho/rang/soat-ten.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP, chỉ có điểm-case): đối chứng «mã trước vòng nêu đủ Q1–Q8» chỉ đòi mỗi tệp có ít nhất một chỗ**
    Người dùng thấy gì: Phép kiểm chứng minh bộ quét bắt đủ các chỗ ghi cứng cũ còn lỏng, nên một kiểu ghi cứng quyền nguồn có thể lọt mà không bị báo.
    Căn cứ: Người dùng không thấy khác biệt hôm nay và không lộ dữ liệu; làm chặt phép kiểm sau này tốn ít công.
    file: `scripts/quet-quyen-nguon.test.mjs`
    severity: medium
    Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/7 lỗi rơi vào file không bộ đo nào phủ (scripts/quet-quyen-nguon.mien.json, _acceptance/data-api-lien-he-nguoi-ban-trong-tin/probes/pha.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

