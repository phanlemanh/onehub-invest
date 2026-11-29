---
schema_version: 1
slug: phan-khu-senique-toa-treo
feature: Danh bạ có nút phân khu The Senique dưới Ocean Park 1 dựng từ phân khu S08 khai, ba toà S1, S2, SP (9 căn) nằm dưới nút đó, và các toà S08, S09 còn treo thẳng dưới dự án ở Ocean Park 1 và Grand Park được xếp vào phân khu hoặc ghi lý do giữ
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh   # Cổng Đáng 2026-11-19T00:55:10Z, nguyên văn «Làm cả ba» (DA41, DA47, DF9; sổ luật đợt dot0-cam-mau, GS chuyển 30/11)
decided_at: 2026-11-19T00:55:10Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: DA47
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng DA47 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/sau-soat-s03-1911.md#6b2ffa5d717b660a7cc8fdae18fd2f08d9de63b7` — chưa có trang: mã DA47
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Danh bạ có nút phân khu The Senique dưới Ocean Park 1 dựng từ phân khu S08 khai, ba toà S1, S2, SP (9 căn) nằm dưới nút đó, và các toà S08, S09 còn treo thẳng dưới dự án ở Ocean Park 1 và Grand Park được xếp vào phân khu hoặc ghi lý do giữ

Vì sao: Soát 19/11 (dãy P2): hai toà «S1», «S2» ở Ocean Park 1 là của S08, S08 khai thuộc The Senique I/II, không phải bản trùng phân khu nên không gộp; ở năm khu có S16 còn 14 toà S08/S09 treo thẳng dưới dự án (Ocean Park 1 bảy, Grand Park bảy).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên DB máy thu, đo trên view nút vùng hiệu lực: ba toà S1, S2, SP về nút The Senique; số toà S08, S09 treo thẳng dưới dự án ở hai khu giảm từ số đo lại ở S1 (soát 19/11: 14 toà, gồm ba toà Senique), mỗi toà còn treo có lý do; 0 toà khác đổi nút; dựng lại không sinh nút trùng» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên DB máy thu, đo trên view nút vùng hiệu lực: ba toà S1, S2, SP về nút The Senique; số toà S08, S09 treo thẳng dưới dự án ở hai khu giảm từ số đo lại ở S1 (soát 19/11: 14 toà, gồm ba toà Senique), mỗi toà còn treo có lý do; 0 toà khác đổi nút; dựng lại không sinh nút trùng
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên DB máy thu, đo trên view nút vùng hiệu lực: ba toà S1, S2, SP về nút The Senique; số toà S08, S09 treo thẳng dưới dự án ở hai khu giảm từ số đo lại ở S1 (soát 19/11: 14 toà, gồm ba toà Senique), mỗi toà còn treo có lý do; 0 toà khác đổi nút; dựng lại không sinh nút trùng» khi hết timebox
- Timebox: …

## Đo 29/11 (DB máy thu, chỉ đọc, view `v_toa_nut_vung`)

Toà treo thẳng dưới dự án: 15 (soát 19/11 ghi 14).

- Ocean Park 1, 7 toà:
  - S1, S2, SP (9 căn): dự án S08 «The Senique Hà Nội (OCP1)», phân khu khai The Senique I, II, Premier;
  - U38, U38A, Z34: dự án S08 «Masteri Lakeside (OCP1)», phân khu S08 khai bằng chính tên toà;
  - Techno Park Tower: toà S09, 0 căn, ứng viên trùng toà S16 «TECHNOPARK» ở nút 399.
- Grand Park, 8 toà S08 (B, C, D, E1, E2, TB, TC, TD): dự án S08 «Masteri Centre Point», phân khu khai «Riviera». TB đúc 29/11.
- Chưa có nút The Senique, chưa có nút Riviera.

GS hoãn 29/11 22:3xZ — chồng và ngược DA38: luật Mạnh 17/11 Q-A, mục 39 Hỏi-2 đặt các toà này dưới dự án con. Đề xuất gộp phần
Senique vào DA38, đóng DA47 khi DA38 xong.
