# Review findings: luot-chay-tren-ops (round 2)

## Trong hợp đồng

- **Khi app chạy bằng `next dev`, tên thô của sổ (lịch, tác vụ, bước) vẫn xuống trình duyệt qua kênh gỡ lỗi RSC, trái AC-5** — `app/src/components/ops/collections/luot-chay-vung.tsx:10` · medium · AC: AC-5
  `Doc` là server component và await thẳng `docSoLuotChayAnToan(pool, …)`. Bên trong, `docDong` (app/src/lib/luot-chay-doc.ts:47 và 49) await `client.query` trả về dòng thô có `schedule`, `job`, `failed_step`, `last_step`. Ở chế độ dev, React Flight tuần tự hoá cả GIÁ TRỊ của promise I/O được await trong lượt dựng vào dữ liệu gỡ lỗi. Next 16.4.6 bật sẵn `reactDebugChannel` và đẩy dữ liệu ấy xuống trình duyệt qua WebSocket `/_next/hmr?id=<__next_r>`.  Đã tái hiện bằng một app Next 16.4.6 tối giản, dùng nguyên tệp `luot-chay-doc.ts` của nhánh và một client pg giả nằm trong node_modules, trả một dòng mang tên «TENTHO-…». HTML có 0 lần, nhưng luồng `/_next/hmr` có đủ `TENTHO-lich`, `TENTHO-job`, `TENTHO-buoc` (6 lần). Chưa chạy lại với DB thật.  Vì sao đáng kể: cấu hình chạy app của kho (.claude/launch.json, cổng 3456) dùng `npm run dev`, và E11 cũng chạy `next dev`. Tên thật của nguồn trong sổ (đúng thứ danh mục phải ghi băm) vì vậy tới trình duyệt của mọi người mở trang, kể cả vai viewer. AC-5 hứa «không chỗ nào trong HTML hay dữ liệu kèm theo chứa tên thô lấy từ sổ».  Ca LCO-AC-5 không thấy lỗi này: nó chỉ quét HTML do react-dom dựng và `JSON.stringify(so)`, không quét luồng Flight. Bản build production không có kênh này. Hướng sửa: đọc và đổi nhãn ngoài phạm vi theo dõi của lượt dựng, hoặc đổi tên thô thành nhãn hay mã ngay trong câu SQL, hoặc tắt `experimental.reactDebugChannel` rồi quét lại cả HTML lẫn luồng Flight ở chế độ dev.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hai tệp lib mới chứa nhãn Ops nằm ngoài phạm vi quét nhãn ON12 (SCAN_FILES)**
  Người dùng thấy gì: Hiện người dùng chưa gặp gì. Về sau nếu ai thêm tên bước hay tác vụ bằng chữ không đúng quy ước hoặc tiếng Anh, bộ kiểm tự động sẽ không báo và chữ ấy hiện trên trang Thu thập.
  Căn cứ: Hậu quả nhẹ, chỉ là chữ hiển thị, không mất hay lộ dữ liệu, chưa có chữ nào sai và bổ sung sau rất rẻ.
  file: `app/tests/ops-nhan/visible-strings.ts`
  severity: low
  Đề xuất: known-limits

- **Câu lỗi gốc của DB xuống bảng điều khiển trình duyệt ở chế độ dev, trái lời «câu lỗi của DB ở lại nhật ký máy chủ»**
  Người dùng thấy gì: Khi đọc sổ bị lỗi và app đang chạy ở chế độ phát triển, người mở trang có thể thấy câu lỗi kỹ thuật của cơ sở dữ liệu trong bảng gỡ lỗi của trình duyệt; trên màn vẫn chỉ hiện hộp lỗi bình thường.
  Căn cứ: Chỉ xảy ra khi có lỗi và ở chế độ phát triển, người thường không thấy, câu lỗi trong bằng chứng chỉ nêu tên cột chứ không phải dữ liệu người dùng.
  file: `app/src/lib/luot-chay-doc.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» thay cho QUAN HỆ): ca LCO-AC-7 nói «cảnh báo kèm giờ nạp cuối» nhưng giờ ấy luôn có sẵn ở chú thích cuối bảng**
  Người dùng thấy gì: Hiện người dùng không gặp gì. Nếu về sau cảnh báo sổ ngừng cập nhật bị mất giờ nạp cuối, bộ kiểm tự động sẽ không báo; giờ ấy vẫn còn ở chú thích cuối bảng.
  Căn cứ: Hậu quả nhẹ vì người dùng vẫn thấy giờ ở chỗ khác trên cùng vùng, không mất hay lộ dữ liệu, siết phép kiểm sau rất rẻ.
  file: `app/tests/luot-chay.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên cả LỚP, chỉ đo một điểm): «các vùng khác của trang vẫn hiện» chỉ được kiểm bằng một chuỗi, mà chuỗi ấy đến từ thẻ số đầu trang**
  Người dùng thấy gì: Hiện chưa thấy vùng nào của trang bị mất. Nếu về sau một lỗi làm các vùng khác biến mất khi vùng lượt chạy trống hoặc lỗi, bộ kiểm tự động sẽ không phát hiện.
  Căn cứ: Chưa có lỗi nhìn thấy được, rủi ro chỉ là bắt chậm một lỗi hiển thị về sau, không mất hay lộ dữ liệu, bổ sung phép kiểm rẻ.
  file: `app/tests/luot-chay.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt»): kiểm nút «Thử lại» bằng chuỗi vốn đã nằm trong câu mô tả của hộp lỗi**
  Người dùng thấy gì: Hiện người dùng không gặp gì. Nếu về sau nút «Thử lại» trong hộp lỗi bị bỏ mất, bộ kiểm tự động sẽ không báo và người dùng phải tự tải lại trang.
  Căn cứ: Người dùng tự gỡ được bằng cách tải lại trang, không mất dữ liệu, lời hứa này hiện còn được giữ bằng lượt bấm tay, siết phép kiểm rất rẻ.
  file: `app/tests/luot-chay.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP, thiếu ma trận toàn phần): ca LCO-AC-6 chỉ có sáu bản sửa, hai nhánh báo lệch chưa bao giờ được làm đỏ**
  Người dùng thấy gì: Người dùng chưa gặp gì. Nếu phần so danh mục hỏng ở vài kiểu lệch chưa được thử, một lịch hay bước đổi tên về sau có thể hiện là chưa có nhãn mà không ai được báo trước.
  Căn cứ: Hậu quả nhẹ và thấy được ngay trên màn, không mất hay lộ dữ liệu, thêm vài ca thử sau rất rẻ.
  file: `app/tests/luot-chay-thuan.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP, thiếu phần tử): bộ quét chữ hiển thị của cổng Ops chỉ thêm ba tệp component, bỏ hai tệp lib chứa nhãn của vùng mới**
  Người dùng thấy gì: Hiện chưa có chữ sai nào. Về sau tên tác vụ hay câu trạng thái dùng từ không đúng quy ước có thể lên trang Thu thập mà bộ kiểm tự động không báo.
  Căn cứ: Chỉ ảnh hưởng cách dùng chữ, không mất hay lộ dữ liệu, chưa có vi phạm nào và bổ sung sau rất rẻ.
  file: `app/tests/ops-nhan/visible-strings.ts`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/8 lỗi rơi vào file không bộ đo nào phủ (app/tests/ops-nhan/visible-strings.ts) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
