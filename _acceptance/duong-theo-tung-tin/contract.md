---
schema_version: 1
feature: Tin S03 mới tự hiện trên cổng Invest và API trong khoảng 10 phút kể từ lúc bài vào máy, cả ngày lẫn đêm
slug: duong-theo-tung-tin
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-25-duong-theo-tung-tin-design.md
---

# Acceptance Contract: duong-theo-tung-tin

## Context

Mạnh chốt 24/12 18:39: đích 10 phút của tin S03 tính tới lúc tin hiện trên cổng và API; thời gian làm giàu báo riêng. Lời ấy thay câu giao cũ của PL22 (p50 ≤ 10,
p95 ≤ 30 phút tính từ lúc đăng). Điểm đầu là lúc bài vào máy, đúng cột mà BT22 thước vòng phút dùng.

**Số nào đổi:** thời gian từ lúc bài vào máy tới lúc tin hiện, p50 từ 48 phút xuống không quá 10, p90 từ 92 xuống không quá 30 (559 tin vào máy 22–24/12).
Lệnh đo trên máy thu: `node scripts/thuoc-dang-den-invest.mjs --so-ngay 7`.

**Duyệt phạm vi chưa phải lời bật.** Gộp mã không đổi lịch chạy, không đẩy thêm gì lên cloud. Bật thật cần HT85 bật lại đồng bộ tăng dần đã bật và chạy ổn, và
cần lời riêng của Mạnh kèm số đo.

«Lượt nhanh» dưới đây là một vòng: nạp bài mới, dựng tin, bổ sung trường, đẩy các tin vừa đổi lên cloud.

## Criteria

- AC-1 (cross-layer): Given bản chép DB máy thu lùi về một mốc, When thả lại bài thật theo từng khoảng 5 phút, 15 phút và 2 giờ rồi chạy lượt nhanh sau mỗi khoảng, Then mọi tin S03, phát biểu trường, nơi gắn toà và căn, dải diện
  tích bằng đúng kết quả của một lượt đọc lại toàn bộ trên cùng dữ liệu, chỉ trừ cột nhật ký xuất xứ không lên cloud; kể cả khi bài mới nhập vào tin đã có, làm hai tin nhập một, hay đổi giá, ở cả hai trạng thái của công tắc gom tin hai tầng.
- AC-2 (cross-layer): Given kết quả đọc của từng bài đã được nhớ, When chữ bài, tên người đăng, thẻ địa chỉ nhóm, danh bạ khu vực, công tắc đọc bài, hay bản luật đọc đổi, Then lượt kế đọc lại đúng các bài bị chạm và ra kết quả như AC-1; phần nhớ trống, hỏng, hay của
  bản luật khác thì lượt ấy đọc lại toàn bộ và in lý do, không dùng kết quả cũ.
- AC-3 (cross-layer): Given bản chép DB máy thu trên M5 với hơn 550.000 bài, When chạy lượt nhanh có 200 bài mới, Then từ lúc bắt đầu nạp tới lúc tin sẵn sàng lên cloud không quá 90 giây, và gấp đôi số bài cũ thì thời gian tăng không quá một nửa; in tải máy cạnh số đo.
- AC-4 (cross-layer): Given một lượt nhanh vừa đổi một số tin, When đẩy lên một DB đóng vai cloud, Then đúng các tin ấy và dải diện tích của chúng tới nơi trong một giao dịch, từng dòng bằng dòng mà lượt đồng bộ thường sẽ gửi; tin mới qua điều kiện hiện của cổng và có trong
  danh sách của API; tin đã nghỉ hay bị nhập rời đi cùng lượt; không dòng nào khác đổi; không có gì đổi thì không gọi cloud.
- AC-5 (cross-layer): Given tin mang tên nguồn thật, tin chỉ đọc từ ảnh, cột cấm (ngày sinh, giới tính, mã tài khoản), hay một lượt làm mất quá nửa số tin, When đẩy riêng, Then mọi lớp soát của lượt đồng bộ thường chạy đủ và cho cùng phán quyết: che, bỏ hay dừng
  trước khi gửi; cấy từng thứ thì phép soát đỏ. Không lớp nào được nới cho đường này.
- AC-6 (cross-layer): Given lượt đồng bộ thường và lượt đẩy riêng cùng muốn chạy, When chúng gặp nhau ở bất kỳ thời điểm nào, Then không bao giờ ghi chồng; lượt đẩy riêng nhường và lượt nhanh kế tự gửi phần còn thiếu; đẩy hỏng hay đứt giữa chừng không làm lượt thường
  hỏng theo; sau khi cả hai xong, cloud bằng máy thu và sổ băm đúng, nên lượt thường kế không gửi lại các tin ấy.
- AC-7: Given lượt đêm 00:00 đang chạy bước model đọc bài khoảng hai giờ, hay một lượt nhanh khác chưa xong, When tới giờ lượt nhanh, Then bước model đọc không chặn lượt nhanh; hai lượt nhanh không chồng nhau; lượt bị bỏ thì in một dòng và bài của nó vào lượt kế, không bài nào mất hay nạp hai lần.
- AC-8 (cross-layer): Given công tắc của đường này, When chưa bật, Then mọi lượt chạy và mọi thứ gửi cloud như hôm nay; bật bị từ chối khi đồng bộ tăng dần chưa bật; tắt bằng một lệnh thì lượt kế về cách cũ và cloud vẫn đúng; mỗi đêm một lượt đọc lại toàn bộ so với kết quả của
  các lượt nhanh, khác thì sửa theo lượt toàn bộ, in số tin khác và mở cảnh báo.
- AC-9: Given một ngày có tin lên cloud bằng cả hai đường, When chạy thước `thuoc-dang-den-invest`, Then giờ hiện của mỗi tin lấy theo đường nào đưa tin lên trước, chỉ tính lượt đã xong; điểm đầu bằng đúng điểm đầu của BT22 từng tin; phán theo thước ở Hỏi-3; thời gian làm giàu in riêng,
  không cộng vào; thước của S06 không đổi.
- AC-10: Given vòng xong, When đọc `ap.md`, Then có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; nói rõ hai bước cần lời riêng của Mạnh (đổi lịch nạp, bật đẩy riêng lên cloud), số phải đo ở lượt bật đầu và mức dừng của từng số; ba lượt nhanh hỏng liền thì có cảnh báo.

## Lời đã ký đổi theo hàng này

| Hồ sơ | Lời cũ | Lời mới |
|---|---|---|
| TT1 thước đăng đến Invest | S03 đạt khi p50 ≤ 15, p90 ≤ 60 phút | theo Hỏi-3: p50 ≤ 10, p90 ≤ 30 |
| s03-len-nhanh-nac-1 | nạp nhanh 15 phút một lần, 7–22 giờ | theo Hỏi-2: 5 phút một lần, cả ngày đêm |
| HT10, HT85 | mỗi lượt đồng bộ thường là đường duy nhất ghi tin lên cloud | thêm đường đẩy riêng, cùng khoá, cùng sổ băm, cùng lớp soát |

## Coverage

- Trục bài mới làm gì với tin: mở tin mới | nhập vào tin đã có | đổi giá | nối hai tin làm một | làm tin nghỉ | không thành tin [thước CE: hai lần thả lại bài thật 24/12, bảng phủ ca §3]
- Trục diện tích của tin: có m² | chỉ có dải suy ra | thiếu cả hai [thước CE: 1.172 tin hiện được và 842 tin thiếu trường của tuần 18–24/12, bảng phủ ca §2]
- Trục lúc bài vào máy: 7–22 giờ | 22–24 giờ | trong lượt đêm 00:00 | sau lượt đêm tới 7 giờ [thước CE: số bài theo giờ của cả tuần, bảng phủ ca §2]
- Trục thứ làm cũ kết quả đọc: chữ bài | người đăng | thẻ nhóm | danh bạ | công tắc | bản luật | phần nhớ hỏng [thước CE: mọi đầu vào của hàm dựng tin, bảng phủ ca §4]
- Trục lượt gặp nhau: một mình | gặp đồng bộ tăng dần | gặp chép trọn 03:00 | gặp lượt đêm | hai lượt nhanh | đẩy đứt giữa chừng [thước CE: mọi bên giữ khoá nạp và khoá cloud, bảng phủ ca §5]
- Trục nội dung cấm: tên nguồn | tin chỉ đọc từ ảnh | cột cấm | mất quá nửa số tin [thước CE: các lớp soát của lượt đồng bộ, bảng phủ ca §6]

## Đường đo

- p50, p90 từ lúc bài vào máy tới lúc hiện: `scripts/thuoc-dang-den-invest.mjs` trên máy thu, bảy ngày trọn sau khi bật; AC-9 bảo đảm số ấy đọc đúng cả hai đường.
- Thời gian làm giàu, báo riêng: `scripts/thuoc-vong-phut/thuoc-vong-phut.mjs`, không đổi.

## Out of scope

- OOS-1: Đổi hẹn giờ đồng bộ thường từ 15 xuống 2 phút. Đường này không cần.
- OOS-2: Bật HT85 bật lại đồng bộ tăng dần: lời riêng của Mạnh ở hàng ấy.
- OOS-3: Model đọc bài liên tục (TT2, đã xếp lại) và mọi phần làm giàu.
- OOS-4: Ảnh của tin. Bước đưa ảnh lên cổng chưa có lịch chạy tự động, nên tin mới có thể hiện trước khi có ảnh.
- OOS-5: Tin chỉ đọc từ ảnh: giữ ở máy thu theo luật đang có, 408 trên 2.422 tin mới của tuần 18–24/12.
- OOS-6: 842 tin chữ thiếu loại hình, giá, diện tích hay phường: chúng không hiện vì thiếu trường, không phải vì chậm.
- OOS-7: Tin S05, S06; hạng giá «giá tốt» của tin mới, vẫn lên theo lượt đồng bộ thường.
- OOS-8: Thời gian trước khi bài vào máy: người đăng bấm gửi tới lúc máy nhận.

## Notes

- Việc nối: tệp gọi lượt nạp và lịch chạy là làn ZCode; hàng này giao lệnh, bước đổi lịch đi qua đầu mối liên làn.
- Số giây trên thẻ đo ở M5 dưới tải 4–8 trên 18 nhân; máy thu chậm hơn khoảng một phần tư, đối chiếu ở design §2.
