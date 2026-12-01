---
schema_version: 1
feature: Ở S06, người đăng tin và người mang số của cùng một tài khoản là một Người trong danh bạ, gộp có vết và đảo được
slug: gop-nguoi-dang-va-nguoi-mang-so-s06
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [db, pipeline]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: docs/superpowers/specs/2026-12-01-gop-nguoi-dang-va-nguoi-mang-so-s06-design.md
---

# Acceptance Contract: gop-nguoi-dang-va-nguoi-mang-so-s06

## Context

Hàng NG0, đợt `danh-ba-moi-gioi-2811`, mốc MSB — đầu đường găng danh bạ môi giới (ROADMAP §3 mục 66, Cổng Đáng Mạnh 28/11 06:51Z).
Ở S06, mỗi tài khoản sinh hai Người: người đăng (có tin, không số) và người mang số (có số, 0 tin). Luật gộp HD13 không phủ vì
`NGUON_GOP` loại S06 và công tắc gộp chưa bật (đo S1 trong design doc). Hàng mở luật HD13 cho S06 với công tắc theo từng nguồn.
Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given DB của riêng lượt có tin S06 viết tay (tài khoản một–một với số, có vai), công tắc gộp bật cho S06, When
  chạy `dungNguoi`, Then người mang số chuyển `merged` với `merged_into` = người đăng, có đúng một sự kiện `gop` lý do `sdt-mot-mot S06`,
  vai người đăng giữ nguyên, bí danh `sdt` vẫn trên người bị gộp và người đăng đọc được số qua chuỗi gộp.
- AC-2 (cross-layer): Given công tắc theo nguồn, When bật chỉ S06 (`--cong-tac-gop bat --nguon S06`), Then cặp S06 gộp, cặp S03/S05 vẫn
  chỉ đếm vào `gop_cho`; dòng công tắc không có `nguon` (đời HD13) vẫn áp mọi nguồn; tắt S06 sau đó thì không gộp mới, người đã gộp giữ;
  công tắc S06 tắt thì không sinh thẻ duyệt nhiều–nhiều S06 nào (bộ dựng đêm sau khi gộp PR không ghi gì mới cho S06 trước lượt áp).
- AC-3 (cross-layer): Given một số S06 dùng chung cho nhiều tài khoản, When dựng, Then không gộp tự động, cặp ấy thành thẻ duyệt
  nhiều–nhiều như luật HD17, và không tài khoản nào nhận số của tài khoản khác; số đã gộp một–một ở lượt trước mà lượt sau xuất hiện ở
  tài khoản thứ hai thì không gộp thêm và ra thẻ duyệt.
- AC-4 (cross-layer): Given đã gộp một lượt, When chạy lại `dungNguoi`, Then lượt hai gộp 0, số Người, bí danh, vai, sự kiện không đổi.
- AC-5 (cross-layer): Given một người mang số S06 đã gộp, When `dung-nguoi --tach <party_key> --ly-do`, Then người về `split`, có sự
  kiện `tach`, bí danh và vai không mất, và lượt dựng sau không tự gộp lại người đã tách.
- AC-6 (cross-layer): Given số S06 trùng người của S03 hay S05, When dựng, Then không gộp khác nguồn.
- AC-7 (cross-layer): Given thước HD13 (`do-danh-ba-sdt` N1, `nap-lai-nguoi`), When đo, Then thước phủ S06 và phép đếm SQL độc lập «môi giới mang SĐT
  qua chuỗi gộp» khớp số của bộ dựng trên cùng fixture; đột biến bỏ S06 khỏi `NGUON_GOP` làm thước đỏ có thông điệp ghim.
- AC-8: Given bản chép DB máy thu (không ghi `oneinvest`), When bật công tắc S06 và dựng trong giao dịch rồi ROLLBACK, Then probe in số
  số gộp bằng số cặp một–một đủ điều kiện đếm độc lập TRƯỚC giao dịch, số môi giới S06 mang SĐT sau bằng số cặp môi giới đủ điều kiện
  (cận trên 5.274 lúc đo S1) và khớp đếm độc lập sau, số Người 0 tin giảm đúng bằng số gộp, 12 cặp số dùng chung không gộp, gop_cho
  S03/S05 giữ nguyên; tệp `ap-may-thu.md` có đủ năm mục (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau).
- AC-9 (cross-layer): Given đã bật S06 và gộp, When lùi hàng loạt (`dung-nguoi --lui-gop-nguon S06 --ly-do`: ghi công tắc tắt S06 rồi
  tách mọi người còn `merged` mà sự kiện gộp mang lý do `sdt-mot-mot S06`), Then số người tách bằng số gộp, mỗi người có sự kiện `tach`,
  bí danh và vai của mọi người bằng trước gộp (băm), người đăng không đổi, người S03/S05 không bị chạm; người đã tách ở trạng thái
  `split` (đã khai của HD13) và lượt dựng sau không gộp lại.

## Coverage

Bảng phủ ca đếm trên DB máy thu 01/12 (luật phủ ca mục 66):

| Chiều | Giá trị | Số | Ai đọc phía sau | AC |
|---|---|---|---|---|
| Dáng cặp S06 | một–một | 13.697 (môi giới 5.274) | NG1 tổng hợp, /ops/people | AC-1, AC-8 |
| | một số nhiều tài khoản | 2 số / 12 cặp | thẻ duyệt HD17 | AC-3 |
| | một tài khoản nhiều số | 0 | — | AC-3 (đối chứng) |
| Công tắc | tắt · bật chung (đời HD13) · bật S06 · tắt S06 sau bật | — | bộ dựng đêm | AC-2 |
| Số trùng nguồn khác | S03 15 số · S05 0 | ngoài phạm vi (gộp khác nguồn) | — | AC-6 |
| Tài khoản không có số trực tiếp | 24.127 | ngoài phạm vi (không số để gộp) | — | — |
| Lượt lặp và tách | lượt hai · tách một người · lùi hàng loạt | — | vận hành | AC-4, AC-5, AC-9 |
| Theo thời gian | số đã gộp một–một rồi thành dùng chung ở lượt sau | 0 hôm nay (chưa gộp lần nào) | thẻ duyệt HD17 | AC-3 |
| Thẻ duyệt S06 theo công tắc | tắt · bật | 2 số / 12 cặp khi bật | thẻ duyệt HD17 | AC-2, AC-3 |
| Thước | N1, nap-lai-nguoi, đếm độc lập | — | Cổng Bằng chứng, NG1 | AC-7, AC-8 |

## Đường đo

- «Số môi giới có SĐT gắn vào chính mình từ 2 lên số đo sau gộp (trần trên khoảng 5.003)»: AC-8, đếm qua chuỗi gộp; hôm nay 0, cận
  trên 5.274 (số «5.003» của 28/11 là số cặp đã có người mang số lúc ấy, tăng theo lượt dựng).
- «Số người 0 tin giảm tương ứng»: AC-8 (14.401 → khoảng 704 lúc đo S1).
- «Phép đếm SQL độc lập khớp»: AC-7, AC-8 (`probes/dem-doc-lap.sql`).
- «S1 đo nguyên nhân HD13 không phủ cặp này»: design doc mục Đo S1.
- Số trên màn: hàng nền; ô «Sẵn sàng gọi» trên /ops/people đổi ở NG3 (màn chưa đọc chuỗi gộp — design doc).

## Out of scope

- Gộp khác nguồn (S06 với S03/S05), như OOS-1 của HD13.
- Bật gộp cho S03/S05 (công tắc theo nguồn giữ chúng tắt).
- Màn /ops/people đọc theo chuỗi gộp (NG1–NG3).
- Lượt áp lên DB máy thu: đi cùng chữ ký Cổng Bằng chứng theo hồ sơ áp, sau khi PR gộp, từ `main`.

## Known limits

## Notes
