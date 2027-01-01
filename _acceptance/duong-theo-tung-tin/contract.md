---
schema_version: 1
feature: Tin S03 mới tự hiện trên cổng Invest và API trong khoảng 10 phút kể từ lúc bài vào máy, cả ngày lẫn đêm
slug: duong-theo-tung-tin
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-25
design_doc: docs/superpowers/specs/2026-12-25-duong-theo-tung-tin-design.md
---

# Acceptance Contract: duong-theo-tung-tin

## Context

Mạnh chốt 24/12 18:39: đích 10 phút của tin S03 tính tới lúc tin hiện trên cổng và API; thời gian làm giàu báo riêng. Lời ấy thay câu giao cũ của PL22 (p50 ≤ 10,
p95 ≤ 30 phút tính từ lúc đăng). Điểm đầu là lúc bài vào máy, đúng cột mà BT22 thước vòng phút dùng.

**Số nào đổi:** thời gian từ lúc bài vào máy tới lúc tin hiện, p50 từ 48 phút xuống không quá 10, p90 từ 92 xuống không quá 30 (559 tin vào máy 22–24/12).
Lệnh đo trên máy thu: `node scripts/thuoc-dang-den-invest.mjs --so-ngay 7`.
Số «từ» đo lại ngay trước khi viết mã, sau khi HT85 và HT98 đã vào main: phần hai hàng ấy rút được ghi cho chúng, không ghi cho PL22.

**Duyệt phạm vi chưa phải lời bật.** Gộp mã không đổi lịch chạy, không đẩy thêm gì lên cloud. Bật thật cần HT85 bật lại đồng bộ tăng dần đã bật và chạy ổn, và
cần lời riêng của Mạnh kèm số đo.

«Lượt nhanh» dưới đây là một vòng: nạp bài mới, dựng tin, bổ sung trường, đẩy các tin vừa đổi lên cloud.

## Criteria

- AC-1 (cross-layer): Given bản chép DB máy thu lùi về một mốc, When thả lại bài thật theo từng khoảng 5 phút, 15 phút và 2 giờ rồi chạy lượt nhanh sau mỗi khoảng, Then mọi tin S03, phát biểu trường, nơi gắn toà và căn, dải diện
  tích, lịch sử giá bằng đúng kết quả của mã trước vòng này trên cùng dữ liệu, chỉ trừ cột nhật ký xuất xứ và giờ ghi; kể cả khi bài mới nhập vào tin đã có, nối hai tin làm một, đổi giá hay làm tin nghỉ, ở cả hai trạng thái của công tắc gom
  tin hai tầng; tin không đổi thì không bị ghi lại.
- AC-2: Given mọi bài S03 thật trên bản chép, When dò phường hiện hành trên danh sách tên chuẩn hoá một lần, Then từng bài cho đúng kết quả của mã trước vòng, 0 bài lệch; đổi thẻ địa chỉ nhóm, danh bạ khu vực, công tắc hay bản luật đọc thì lượt kế áp cho mọi bài bị chạm, như hôm nay.
- AC-3 (cross-layer): Given bản chép DB máy thu trên M5 với hơn 550.000 bài, When chạy lượt nhanh có khoảng 200 bài mới, Then từ lúc bắt đầu nạp tới lúc tin sẵn sàng lên cloud không quá 120 giây (hôm nay khoảng 270; HT98 dò xã cũ nhanh hơn lo khoảng 83 trong số ấy và vào trước, không tính cho hàng này), cả lượt gồm đẩy và soát sau ghi không quá 180
  giây với DB đóng vai cloud; in từng bước và tải máy cạnh số đo. Trên máy thu, đo ở lượt áp đầu, trần 240 giây cho cả lượt; vượt thì không bật.
- AC-4 (cross-layer): Given một lượt nhanh vừa đổi một số tin, When đẩy lên một DB đóng vai cloud, Then đúng các tin ấy, dải diện tích và nơi gắn danh bạ của chúng tới nơi trong một giao dịch, từng dòng bằng dòng mà lượt đồng bộ thường sẽ gửi; tin mới qua điều kiện
  hiện của cổng và có trong danh sách của API; tin đã nghỉ hay bị nhập rời đi cùng lượt; không dòng nào khác đổi; không có gì đổi thì không gọi cloud. Tin trỏ tới khu vực, hay nơi gắn trỏ tới toà, mà cloud chưa có thì riêng phần ấy hoãn tới lượt đồng bộ thường và
  được in ra, các tin khác vẫn lên.
- AC-5 (cross-layer): Given tin mang tên nguồn thật, tin chỉ đọc từ ảnh, cột cấm (ngày sinh, giới tính, mã tài khoản), hay một lượt làm mất quá nửa số tin, When đẩy riêng, Then mọi lớp soát của lượt đồng bộ thường chạy đủ và cho cùng phán quyết: che, bỏ hay dừng
  trước khi gửi; cấy từng thứ thì phép soát đỏ. Ngoài ra một lượt đẩy riêng phải rút quá 100 tin thì không gửi gì, in số và để lượt đồng bộ thường quyết. Không lớp nào được nới cho đường này.
- AC-6 (cross-layer): Given lượt đồng bộ thường và lượt đẩy riêng cùng muốn chạy, When chúng gặp nhau ở bất kỳ thời điểm nào, Then không bao giờ ghi chồng; lượt đẩy riêng nhường, và lượt nhanh kế gửi đủ phần còn thiếu, cả tin mới lẫn tin phải rút, dù lượt kế không có bài
  mới; đẩy hỏng hay đứt giữa chừng không làm lượt thường hỏng theo; sau khi cả hai xong, cloud bằng máy thu và sổ băm đúng, nên lượt thường kế không gửi lại các tin ấy.
- AC-7 (cross-layer): Given lượt đêm 00:00 đang chạy bước model đọc bài khoảng hai giờ, một lượt nhanh khác chưa xong, hay các bước nhịp 15 phút (ảnh, giá mồi, hạng giá) đang chạy, When tới giờ lượt nhanh, Then bước model và các bước 15 phút không chặn lượt nhanh; hai
  lượt nhanh không chồng nhau; lượt bị bỏ thì in một dòng và bài của nó vào lượt kế; không bài nào mất hay nạp hai lần; không bước nào của lượt đêm sau bước model làm nghỉ hay ghi lùi tin của lượt nhanh.
- AC-8 (cross-layer): Given công tắc của đường này, When chưa bật, Then lịch chạy và mọi thứ gửi cloud như hôm nay; bật bị từ chối khi đồng bộ tăng dần chưa bật; tắt bằng một lệnh thì lượt kế về cách cũ và cloud vẫn đúng; mỗi đêm, sau khi đã nhận hết bài mới, một lượt ghi
  lại toàn bộ trên đúng các bài ấy, tin nào khác với kết quả lượt nhanh thì sửa theo lượt toàn bộ, in số tin khác và mở cảnh báo khi khác 0; có bài mới mà không lệch thì in 0.
- AC-9 (cross-layer): Given một ngày có tin lên cloud bằng cả hai đường, When chạy thước `thuoc-dang-den-invest`, Then giờ hiện của mỗi tin lấy theo đường nào đưa tin lên trước, theo nhật ký do chính bộ đẩy ghi, chỉ tính lượt đã xong; điểm đầu bằng đúng điểm đầu của BT22 từng
  tin; phán theo thước ở Hỏi-3; số tin đủ điều kiện mà quá 30 phút chưa hiện in cạnh p50, p90; thời gian làm giàu in riêng, không cộng vào; thước của S06 không đổi.
- AC-10: Given vòng xong, When đọc `ap.md`, Then có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; nói rõ hai bước cần lời riêng của Mạnh (đổi lịch nạp, bật đẩy riêng lên cloud), số phải đo ở lượt bật đầu và mức dừng của từng số; ba lượt nhanh hỏng liền, hay lượt nhanh dài quá 240 giây suốt một giờ, thì có cảnh báo.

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
- Trục thứ đổi ngoài bài mới: thẻ nhóm | danh bạ khu vực | công tắc gom tin | bản luật đọc | nhãn đọc gộp mới [thước CE: mọi đầu vào của bước dựng tin, bảng phủ ca §4]
- Trục lượt gặp nhau: một mình | gặp đồng bộ tăng dần | gặp chép trọn 03:00 | gặp lượt đêm | hai lượt nhanh | đẩy đứt giữa chừng [thước CE: mọi bên giữ khoá nạp và khoá cloud, bảng phủ ca §5]
- Trục dòng cha trên cloud: có đủ | khu vực chưa có | toà chưa có [thước CE: khoá ngoại của ba bảng trên cloud, bảng phủ ca §5]
- Trục nội dung cấm: tên nguồn | tin chỉ đọc từ ảnh | cột cấm | mất quá nửa số tin | rút quá 100 tin [thước CE: các lớp soát của lượt đồng bộ, bảng phủ ca §6]

## Đường đo

- p50, p90 từ lúc bài vào máy tới lúc hiện: `scripts/thuoc-dang-den-invest.mjs` trên máy thu, bảy ngày trọn sau khi bật; AC-9 bảo đảm số ấy đọc đúng cả hai đường.
- Thời gian làm giàu, báo riêng: `scripts/thuoc-vong-phut/thuoc-vong-phut.mjs`, không đổi.

## Out of scope

- OOS-9: Dò tên xã cũ nhanh hơn: tách thành HT98 dò xã cũ nhanh hơn, làm trước hàng này.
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
- Số giây trên thẻ đo ở M5 dưới tải 4–8 trên 18 nhân; máy thu chậm hơn khoảng một phần tư, đối chiếu nhật ký ở design §2.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-29:
  - Ngoài-1: Phép so hai cách nạp trên dữ liệu cấy không sinh được khoảng diện tích ước tính nào; phần ấy chỉ được so trên bản chép dữ liệu thật.
  - Ngoài-2: Sáu phép kiểm nối tin, nhập tin, tin nghỉ chỉ xác nhận có tin thay đổi, không xác nhận đúng việc mang tên ca đã xảy ra.
  - Ngoài-3: Một phép kiểm khoảng diện tích ước tính dùng bảng trung gian do chính nó dựng, không lấy từ bước ghi thật.
