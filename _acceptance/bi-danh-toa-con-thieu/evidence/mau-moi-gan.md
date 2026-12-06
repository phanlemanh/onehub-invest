# DA75 — mẫu 30 tin mới gắn toà (E4, AC-4) — bản không chữ bài

Sinh 2026-11-30 bằng `node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc --mau 30 --ra .acceptance-runs/bi-danh-toa-con-thieu/mau-moi-gan.md` trên DB máy thu (chỉ đọc), hạt giống `da75-mau-1`, ba nhóm × 10.

Bản đầy đủ có đoạn chữ bài ±30 ký tự chỉ ở local máy thu (GS phán 30/11: chữ bài S03 chỉ hiện ở `/ops/**`, kho công khai không chứa):

- `.acceptance-runs/bi-danh-toa-con-thieu/mau-moi-gan.md` sha256 `e6bdb4d2cdfc21e1c92f827dea9345829b92d97ef511aebfbae5d4932a1b1a05`
- `.acceptance-runs/bi-danh-toa-con-thieu/the-cham-mau.html` (thẻ chấm) sha256 `bf341654daa6143e07080dda0f19705174ddd424f8fa638d3ecdcf9165ad9e7d`

Căn cứ là `rule_id` của phát biểu thắng theo thứ tự nguồn PL20 (`ghep-toa-cot`: ô tên toà khớp thẳng · `ghep-toa-cot-chuan`: ô tên toà sau chuẩn hoá · `ghep-toa-chu-model`: chữ bài và model cùng đọc ra toà). Cột «Mạnh chấm» điền theo lời Mạnh trong chat.

| # | Nhóm | Mã tin | Dự án | Toà gắn | Căn cứ | Mạnh chấm |
|---|---|---|---|---|---|---|
| 1 | A1–A3 (Lumière Evergreen) | `offer_5b3b838b53b00c62` | vinhomes-smart-city | A3 | `ghep-toa-cot` | đúng |
| 2 | A1–A3 (Lumière Evergreen) | `offer_d2a5def987b22e0f` | vinhomes-smart-city | A3 | `ghep-toa-cot` | đúng |
| 3 | A1–A3 (Lumière Evergreen) | `offer_5302c1cd82afa11c` | vinhomes-smart-city | A2 | `ghep-toa-cot` | đúng |
| 4 | A1–A3 (Lumière Evergreen) | `offer_7483542e8b53bd83` | vinhomes-smart-city | A2 | `ghep-toa-cot` | đúng |
| 5 | A1–A3 (Lumière Evergreen) | `offer_8383ea8fee9563bc` | vinhomes-smart-city | A1 | `ghep-toa-cot` | đúng |
| 6 | A1–A3 (Lumière Evergreen) | `offer_367fd30431d74c25` | vinhomes-smart-city | A2 | `ghep-toa-cot` | đúng |
| 7 | A1–A3 (Lumière Evergreen) | `offer_e6dc37629a583e0f` | vinhomes-smart-city | A3 | `ghep-toa-cot` | đúng |
| 8 | A1–A3 (Lumière Evergreen) | `offer_abeed361b8cf76c1` | vinhomes-smart-city | A3 | `ghep-toa-cot` | đúng |
| 9 | A1–A3 (Lumière Evergreen) | `offer_2b2d2694ce1724f4` | vinhomes-smart-city | A2 | `ghep-toa-cot` | đúng |
| 10 | A1–A3 (Lumière Evergreen) | `offer_338d1287ce599c0f` | vinhomes-smart-city | A3 | `ghep-toa-cot` | đúng |
| 11 | OP1 · dự án con | `offer_dc92895e7c4694c2` | vinhomes-ocean-park-1 | H1 | `ghep-toa-cot` | đúng |
| 12 | OP1 · dự án con | `offer_fde6e5d65c518aab` | vinhomes-ocean-park-1 | M3 | `ghep-toa-chu-model` | đúng |
| 13 | OP1 · dự án con | `offer_adb1fcac58472218` | vinhomes-ocean-park-1 | M3 | `ghep-toa-chu-model` | đúng |
| 14 | OP1 · dự án con | `offer_0c8b907086b785aa` | vinhomes-ocean-park-1 | H2 | `ghep-toa-cot` | đúng |
| 15 | OP1 · dự án con | `offer_1fd38c32599ae0ec` | vinhomes-ocean-park-1 | M1 | `ghep-toa-cot` | đúng |
| 16 | OP1 · dự án con | `offer_157827b02c52762b` | vinhomes-ocean-park-1 | H1 | `ghep-toa-cot` | đúng |
| 17 | OP1 · dự án con | `offer_377a397c1c912e45` | vinhomes-ocean-park-1 | H3 | `ghep-toa-cot` | đúng |
| 18 | OP1 · dự án con | `offer_7a5182553bb8d6ea` | vinhomes-ocean-park-1 | H2 | `ghep-toa-cot` | đúng |
| 19 | OP1 · dự án con | `offer_8b1ce7d3b01d46de` | vinhomes-ocean-park-1 | H3 | `ghep-toa-cot` | đúng |
| 20 | OP1 · dự án con | `offer_4e2b4666146ae815` | vinhomes-ocean-park-1 | H2 | `ghep-toa-cot` | đúng |
| 21 | Smart City | `offer_604f3c72bcdd0a0a` | vinhomes-smart-city | S1.05 | `ghep-toa-cot-chuan` | đúng |
| 22 | Smart City | `offer_8c4cd7cad207bd07` | vinhomes-smart-city | GS1 | `ghep-toa-cot` | đúng |
| 23 | Smart City | `offer_2b11045ac39ff1f1` | vinhomes-smart-city | SA5 | `ghep-toa-cot` | đúng |
| 24 | Smart City | `offer_5c916e8ab7d77518` | vinhomes-smart-city | S1.06 | `ghep-toa-cot-chuan` | đúng |
| 25 | Smart City | `offer_c0d50f3ab4f9bd32` | vinhomes-smart-city | SA5 | `ghep-toa-cot` | đúng |
| 26 | Smart City | `offer_f6f7f41c7a94b383` | vinhomes-smart-city | SA2 | `ghep-toa-cot` | đúng |
| 27 | Smart City | `offer_b725bf59f8af869a` | vinhomes-smart-city | S1.05 | `ghep-toa-cot-chuan` | đúng |
| 28 | Smart City | `offer_a1af182b3c0baea4` | vinhomes-smart-city | TC2 | `ghep-toa-cot` | đúng |
| 29 | Smart City | `offer_93d0558871b39a1e` | vinhomes-smart-city | TC1 | `ghep-toa-cot` | đúng |
| 30 | Smart City | `offer_c08213d8473dd6ee` | vinhomes-smart-city | GS6 | `ghep-toa-cot` | đúng |

Kết quả: 30/30 đúng — ĐẠT (≥ 27/30). Mạnh chấm trong chat phiên P1 ngày 2026-11-30, nguyên văn «E4: đúng cả».

## Mẫu dựng lại trước vòng chấm 3 (04/12) — băm đổi, tiêu chí không đổi

Ghi để người chấm và Mạnh thấy; băm và kết quả chấm ở trên giữ nguyên, không thay.

- Băm 30/11 (bản Mạnh chấm ở bảng trên): `e6bdb4d2cdfc21e1c92f827dea9345829b92d97ef511aebfbae5d4932a1b1a05`.
- Ngày 04/12 lúc 15:57Z, P1 dựng lại bằng cùng lệnh và cùng hạt giống `da75-mau-1`, trên DB máy thu, chỉ đọc, giữ khoá s4, mã d5fc83b. Bản này
  ghi ra `.acceptance-runs/bi-danh-toa-con-thieu/mau-moi-gan-r3.md` (chỉ ở máy thu), sha256
  `c07eb74d3db17eba0cb4cc2adce433936204a0b50c528a8f919d187038fcbe57`.
- Vì sao băm khác: dữ liệu trôi theo các lượt nạp S03 từ 30/11. 25/30 tin trùng mẫu cũ, cả 25 cùng toà gắn; 0 tin đổi toà. Năm tin
  rời mẫu: `offer_2b2d2694ce1724f4` (A2), `offer_5b3b838b53b00c62` (A3), `offer_c08213d8473dd6ee` (GS6), `offer_4e2b4666146ae815` (H2),
  `offer_dc92895e7c4694c2` (H1). Năm tin mới vào, chưa ai chấm: `offer_66104a346d75195d` (A1), `offer_83cedc130f8a42e9` (A2),
  `offer_fb6bde6dabedc939` (SA2), `offer_1cafd18481cbc76a` (M2), `offer_b9eead2fed2d612e` (H2).
- GS phán 04/12: mẫu của vòng 3 là mẫu người chấm M5.PB23 dựng trên bản chép `oneinvest_may_thu` 04/12 12:35Z, cùng hạt giống; mẫu r3
  ở máy thu chỉ là số đối chiếu.
