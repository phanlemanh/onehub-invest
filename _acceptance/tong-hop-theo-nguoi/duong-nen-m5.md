# Đường nền S1 — soát trên M5

Luật máy (GS 29/11): đường nền S1 không chạy trên Mac mini; GS xếp soát trên M5. `duong-nen.md` cạnh tệp này ghi lại kết quả
theo khuôn của kit (viết tay từ kết quả GS chuyển, không do `duong-nen.mjs` sinh).

- Lượt: `457e9aaab-20261201T182832` · sha `457e9aaabddc9f666b6d063dc0fdad35a598e3a7` (trước khi viết mã của vòng; chỉ có hồ sơ S1).
- Kết quả (GS chuyển 01/12): pipeline 1240/1332 · agent 421/432 · data-api — đều xanh.
- Hai ca đỏ, **nền đã biết, không do NG1** (GS phán không tính):
  - app `CS-AC-2`: ca chập chờn đã biết — test CG7 ghi bản đột biến vào `app/src`; CG7b (#643) đang sửa.
  - scripts `chep-db-sang-m5.test.mjs`: lỗi nền của main trên M5 (cùng ca ở đường nền VT1).
