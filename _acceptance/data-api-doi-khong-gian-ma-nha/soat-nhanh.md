# Soát toàn nhánh trên M5 — PB37 đổi không gian tên mã nhà

Nguồn số: JSON `soat-m5 ket-qua <sha>`, không chép tay.

| Lượt | Sha | Bắt đầu | app | pipeline | agent | data-api | scripts |
|---|---|---|---|---|---|---|---|
| ae4b2f4a7-20261214T111159 | ae4b2f4a73b25e186671ccacfb5b3728fdfcc6f7 | 2026-12-14T11:11:59+0700 | 1461/2 | 1475/1 | 427/0 | 133/0 | 853/46 |
| d1dac33c4-20261214T114841 | d1dac33c4b5fad5e51b8da3688293fc529ced945 | 2026-12-14T11:48:41+0700 | 1473/0 | 1476/0 | 427/0 | 133/0 | 855/44 |

(đạt/đỏ). Lượt đầu có 5 ca đỏ mới do vòng (top-level await dưới tsx cjs; DT-AC-7; CN-1; S4V-AC-5), sửa ở d1dac33c4. Lượt hai: đỏ
của scripts trùng đúng 44 ca đỏ sẵn ở `duong-nen.md`, không ca đỏ mới nào.
