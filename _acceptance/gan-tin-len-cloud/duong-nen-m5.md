# Đường nền S1 — soát trên M5

Luật máy (GS 29/11): đường nền S1 không chạy trên Mac mini; GS xếp soát trên M5.

- Lượt: `c2de21101-20261201T144909` · sha `c2de21101b404473743c72c33ba4d766d53d6fb4` (trước khi viết mã của vòng).
- Kết quả (GS chuyển 01/12): **ĐẠT** — app 1305 đạt / 0 hỏng · pipeline 1240 / 0 · agent 421 / 0 · data-api xanh.
- Một ca đỏ ở `scripts/`: `chep-db-sang-m5.test.mjs` — lỗi nền của main trên M5, không thuộc vòng này (GS phán không tính).
