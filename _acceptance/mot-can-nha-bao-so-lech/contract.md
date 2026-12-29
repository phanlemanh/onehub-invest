---
schema_version: 1
feature: Người vận hành mở khối «Một Căn Nhà» trên /ops/quality và thấy nhãn «Lệch tự soát» kèm tên phép soát ở đúng chỉ số có số tự kiểm lệch nhau, ở cả tab Tổng lẫn các tab khu vực; chỉ số khớp thì không có nhãn
slug: mot-can-nha-bao-so-lech
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-22
design_doc: docs/superpowers/specs/2026-12-21-mot-can-nha-bao-so-lech-design.md
lo_trinh_ma: DO4
---

# Acceptance Contract: mot-can-nha-bao-so-lech

## Context

Hàng DO4 (`docs/plan/lo-trinh.json`), đứng trên DO2. Mạnh ký DO2 21/12 và chọn «mở hợp đồng mới» cho Ngoài-3, Ngoài-7: dòng số tự
soát lệch không hiện ở đâu trên `/ops/quality`. Bên đọc đã chở `status`, `ten_soat`; vòng này chỉ vẽ ra. Không đổi pipeline.

**Dòng số** = một dòng `do2-*` của ngày đo mới nhất; có tám: gắn đúng (Căn, Trục, Toà), Tách nhầm, Gộp nhầm, trễ ngừng rao (S03,
S05, S06). **Lệch** = dòng có `status = 'fail'`. **Nhãn lệch** = badge vàng «Lệch tự soát».

Source input: docs/plan/lo-trinh.json DO4; _acceptance/do-mot-can-nha/review-findings.md

## Criteria

- AC-1 (cross-layer): Given lượt đo thật của pipeline ghi dòng số lệch vì mất ô, When mở khối ở tab Tổng, Then nhãn lệch và tên
  phép soát hiện ở đúng chỉ số của mỗi dòng lệch: ô Tuần này của đúng mức hay đúng nguồn, hay cạnh số cặp của Tách nhầm, Gộp nhầm; dòng trễ ngừng rao của một nguồn còn hiện nhãn ở hàng
  nguồn ấy của bảng «Rời chào và tồn đọng theo nguồn». Từng dòng trong tám dòng số lệch một mình thì chỉ chỉ số ấy có nhãn.
- AC-2: Given mọi dòng số là `pass` hay `skip`, hay có dòng vắng, When mở khối ở cả năm tab, Then không có nhãn lệch nào. Given một
  dòng lệch, When bỏ nhãn lệch khỏi HTML, Then phần còn lại giống hệt HTML của cùng số liệu ở trạng thái không lệch (`pass` khi có số, `skip` khi chưa soát): số, «chưa soát»,
  đường soát vẫn hiện như cũ.
- AC-3: Given `ten_soat` là `lat-lech`, `chua-gan-mat`, một mã lạ, hay vắng, When mở khối, Then tên phép soát lần lượt là «Tổng các
  ô theo khu vực khác số chung», «Thiếu ô «Chưa gắn»», nguyên mã lạ, và chỉ có nhãn không kèm chữ; không ca nào có «undefined» hay
  làm hỏng khối.
- AC-4: Given từng dòng trong tám dòng số lệch một mình, When mở bốn tab Thị trường, Phường/xã, Dự án, Toà, Then nhãn lệch và tên phép
  soát hiện ở đầu đúng cột lấy số từ dòng ấy, kèm tên phần lệch (Căn, Trục, Toà, hay mã nguồn) khi cột gộp nhiều dòng; nhiều phần lệch cùng lúc thì mỗi phần đi với tên phép soát của chính nó; các cột khác
  không có nhãn. Bảng phụ theo trục của tab Toà mang cùng nhãn ở cột Mẫu soát.
- AC-5: Given khối ở ba trạng thái ST-do4-khop, -lech-tong, -lech-khu-vuc, When nhìn ở 1280 px sáng, tối và 390 px (chín ô), Then chữ khớp bảng
  trạng thái của đặc tả, nhãn đứng sát chỉ số của nó, không chữ đè, trang không cuộn ngang.

## Coverage

- Trục dòng số: Căn · Trục · Toà · Tách nhầm · Gộp nhầm · S03 · S05 · S06 (AC-1, AC-4) [thước CE: tám dòng `do2-*` thật ngày 21/12 trên DB máy thu]
- Trục tình trạng dòng: pass, skip, vắng (AC-2) · lệch có tên (AC-1, AC-3) · lệch tên lạ, thiếu tên (AC-3) [thước CE: `soatDong` của `pipeline/do-mot-can-nha.mjs`, chỉ sinh `lat-lech` và `chua-gan-mat`]
- Trục khung nhìn: Tổng (AC-1) · Thị trường, Phường/xã, Dự án, Toà (AC-4) [thước CE: `LAT_DO`]
- Trục số của tuần: có số, chưa soát (AC-2)
- Bỏ: trang trên máy chủ và máy thu dùng cùng mã và cùng bảng — không tách ca.

## Đường đo

Ngưỡng SỐNG của `opportunity.md`, từng vế:
- «dòng fail có ten_soat → nhãn và tên phép soát ở đúng chỉ số ấy» → AC-1, AC-3, AC-4.
- «mọi dòng pass hay skip → không có nhãn» và «số vẫn hiện như cũ» → AC-2.
- Trên dữ liệu thật sau khi gộp: mở `/ops/quality` trên máy thu, số nhãn lệch trong khối bằng số dòng `do2-*` có `status = 'fail'` của
  ngày đo mới nhất (21/12: 0). Chưa lượt thật nào lệch nên chiều có nhãn chỉ chứng bằng lệch do cấy.

## Out of scope

- Sửa nguyên nhân làm số lệch, hay thêm phép soát mới. Cột «Gắn đúng» theo khu vực hôm nay không được phép nào soát; vẫn vậy.
- Báo lệch ra ngoài trang (tổng quan `/ops`, kênh cảnh báo), và đưa dòng `do2-*` vào bảng kiểm chung.
- Nhãn ở cột Tuần trước: số tuần trước được tính lại mỗi lượt đo từ dữ liệu gốc, không lấy từ dòng cũ, và không phép nào soát nó.
- Khối «Hằng ngày» (DO1) và «Làm giàu» (DO3) cùng trang không đổi.

## Notes

- Không migration, không ghi dữ liệu; gộp xong là có trên cả hai cổng Ops, không có bước áp tay.
- Tệp mã trùng với hồ sơ DO2 đã ký (`mot-can-nha*.tsx`, `quality-mot-can-nha.ts`): gộp vòng này làm bằng chứng DO2 cũ, phải ghim lại DO2 trong
  cùng PR; ba phép nhìn của DO2 (E3, E11, E16) không chạy được trong làn ghim.
- Ngoài-1 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Người vận hành không thấy gì khác trên màn. Về sau nếu cách đo số thay đổi, một phần bằng chứng nghiệm thu có thể vẫn được coi là còn mới dù đã cũ. — `_acceptance/mot-can-nha-bao-so-lech/evals.yaml`
- Ngoài-2 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Người vận hành trang Ops không bị ảnh hưởng. Người chạy nghiệm thu, nếu dừng công cụ xem màn theo một cách nhất định, có thể để lại máy chủ thử và cơ sở dữ liệu tạm chạy ngầm, làm lượt kiểm sau phải chờ hoặc hỏng. — `_acceptance/mot-can-nha-bao-so-lech/rang/nhin.sh`
- Ngoài-3 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Màn hình người vận hành thấy không đổi. Rủi ro là sau này sửa cách đo mà hồ sơ nghiệm thu cũ vẫn được coi là còn hiệu lực. — `_acceptance/mot-can-nha-bao-so-lech/evals.yaml`
- Ngoài-4 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Hôm nay người dùng không bị gì. Nhưng nếu sau này một phép kiểm bị đổi tên hay xoá, bộ nghiệm thu vẫn báo đạt, và lỗi ở nhãn lệch có thể lọt tới người vận hành mà không ai biết. — `_acceptance/mot-can-nha-bao-so-lech/rang/chay.sh`
- Ngoài-5 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Ở các tab khu vực, nếu một số bị lệch mà không rõ tên phép soát, người vận hành thấy nhãn lệch kèm tên phần như «Căn». Trường hợp này, và trường hợp tên phép soát lạ ở cột gộp nhiều phần, chưa được kiểm tự động. — `app/tests/mot-can-nha-lech.test.tsx`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - Ngoài-1: danh sách tệp canh của E1, E2 thiếu dữ liệu mẫu của DO2 và bước đo pipeline; cách đo đổi thì bằng chứng cũ vẫn có thể được coi là còn mới.
  - Ngoài-2: dừng công cụ nhìn màn bằng lệnh kill thường có thể để lại máy chủ thử và DB dùng một lần chạy ngầm trên máy chấm, phải dọn tay.
  - Ngoài-3: cùng lỗi với Ngoài-1: danh sách tệp canh của E1, E2 thiếu tệp mà ca thử chạy thật.
  - Ngoài-4: lệnh chấm vẫn báo đạt khi không ca thử nào khớp tên; ca bị đổi tên hay xoá thì không ai biết.
  - Ngoài-5: ở các tab khu vực, dòng lệch thiếu tên phép soát hoặc mang tên lạ ở cột gộp nhiều phần chưa có ca thử.
