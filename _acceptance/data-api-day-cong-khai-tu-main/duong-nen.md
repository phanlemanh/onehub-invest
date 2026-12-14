---
slug: data-api-day-cong-khai-tu-main
at: 2026-12-14T08:57:53Z
sha: eb330d4cc5f3227129d3a0e4b14d211866ccafe6
nen: do
cong_cu: xanh
suite: do
luoi: do
engine: bo-qua
---

# Đường nền hạ tầng — PB39 đẩy công khai chỉ từ main

Máy: M5 (soat-m5, lệnh `soat-m5 soat eb330d4cc5f3227129d3a0e4b14d211866ccafe6 scripts data-api`). Mã lượt `eb330d4cc-20261214T154950`. Bắt đầu 2026-12-14T15:49:50+0700, xong 2026-12-14T15:57:53+0700. Sha `eb330d4cc5f3227129d3a0e4b14d211866ccafe6` là đỉnh nhánh `feat/pb36-doi-ten-vnre-data-api` lúc cắt nhánh PB39, cây trước mọi tệp của vòng. Chọn hai job `scripts` (nơi đặt tệp test mới) và `data-api` (cây được đẩy); vòng không chạm app, pipeline, agent. Nguồn số: JSON `soat-m5 ket-qua`, không chép tay.

| Job | Đạt | Đỏ | Bỏ qua | Giây |
|---|---|---|---|---|
| scripts | 856 | 43 | 18 | 290 |
| data-api | 132 | 0 | 7 | 182 |

Chân công cụ: node, bash, git, tar, rsync có trên máy. Chân lưới: `scripts/pre-merge-check.sh . --base <merge-base với origin/main> --no-t1-escape` tại `83b834db6` (cây nền + hồ sơ S1 của vòng). Chân engine: không đo trong lượt này (đường nền chạy tay trên M5 thay `duong-nen.mjs`, vì suite chạm DB không chạy trên Mac mini khi không giữ khoá s4).

## Dòng đỏ

- nen suite: DO SAN executors.suite (job scripts M5) ma 1 — 43 ca đỏ sẵn, cùng họ với đường nền PB37; danh sách bên dưới
- nen luoi: 1 vi pham co san — VIOLATION [data-api-doi-ten-vnre]: verdict PASS but human_signoff is empty (Gate 2 pending)
- EC-AC-6 dãy bước: lành → sáu bước (pl34-lich-dem-sau-buoc AC-1), enrich cuối, trong agent/, LIMIT 50; ENRICH_LIMIT ghi đè; nạp hỏng thì không enrich
- PL34-AC-2 ma trận bốn tổ hợp doc-gop-hang-ngay hỏng: một dòng JOB FAIL, enrich-run vẫn chạy, mã bước hỏng đầu
- AC-2 apify-facebook-daily
- AC-3 ma trận năm job × hai trạng thái DB
- JST-AC-8 bước truoc-lan-claude: đứng trước mọi bước transform, giây đo thật
- nap-argmax: vượt ARG_MAX vẫn liệt kê đủ, đúng thứ tự mốc; bỏ .partial và mốc sai
- apify-facebook-daily.sh: 6 số / 9 số / '-1' nạp đúng thứ tự; __TEST, __e2e bỏ có log
- apify-facebook-daily.sh: state 6 số cũ không cản snapshot mili-giây mới
- apify-facebook-daily.sh: dir '.<id>.partial' ẩn bỏ không nạp, snapshot thường vẫn nạp
- zalo-import-daily.sh: 6 số / 9 số / '-1' nạp đúng thứ tự; __TEST, __e2e bỏ có log
- zalo-import-daily.sh: state 6 số cũ không cản snapshot mili-giây mới
- zalo-import-daily.sh: dir '.<id>.partial' ẩn bỏ không nạp, snapshot thường vẫn nạp
- NN-1 lượt nhanh lành: nạp → transform → media → refresh, BỎ đọc gộp + enrich, mã 0, state tiến, nhả khoá
- NN-2 lượt 00:00 (không cờ) giữ nguyên: đủ sáu bước, S03_LUOT_NHANH=0, mã 0
- NN-5 lượt nhanh gặp khoá của PID đã chết: dọn khoá rồi chạy lượt bình thường
- NN-6 lượt nhanh: transform hỏng → mã ≠0 + JOB FAIL, refresh vẫn chạy, vẫn KHÔNG đọc gộp + enrich
- NN-7 lượt nhanh: nạp hỏng → mã 1, state giữ, không bước sau nào chạy
- NN-8 hai lượt nhanh chồng nhau: lượt sau bỏ lượt (mã 0, không bước nào), lượt trước chạy trọn; lượt kế sau đó chạy bình thường
- ZL-AC-2 nhánh ZCode sửa phần nạp → tệp test job Zalo hiện tại thoát 0
- SN-AC-1 lượt nhanh: ba bước transform có lock_timeout, bước nạp và lượt 00:00 không (kèm chiều đỏ)
- SN-AC-2 bỏ lượt khi đụng khoá: ma trận 2 lượt × 3 kết cục, đếm liền 0→1, 6→7, 7→8 thoát 75, đặt lại (kèm chiều đỏ)
- ZJ-AC-1 mọi bước lành → mã 0, đúng thứ tự sáu bước (NH-AC-10, pl34-lich-dem-sau-buoc AC-1), không JOB FAIL
- NH-AC-10 zalo-import-daily: transform-media hỏng → ≠0, dòng ghim, bước sau vẫn chạy
- ZJ-AC-3 nạp hỏng (lỗi thường · DB chưa lên) → mã 1, không transform/refresh, không JOB FAIL, state giữ mốc cũ
- PL34-AC-1 thứ tự: doc-gop-hang-ngay đứng giữa refresh-bait-gap và enrich-run; bỏ dòng hay dời sau enrich-run thì đỏ
- PL34-AC-1 không mới: state đã ở snapshot mới nhất → mã 0, không nạp, năm bước sau vẫn chạy kể cả doc-gop-hang-ngay
- replay state 0: gốc 21/11 tên muộn nạp TRƯỚC, cả 5 snapshot bù phase cuối; state = mốc lớn nhất
- lượt thường (LAST có mốc): thứ tự tên nguyên bản, KHÔNG đi nhánh replay
- 1711-4 (1): phần nạp chạm trần (SECONDS ≥ TRAN_NAP) → dừng chuỗi giữ state, thoát 124
- 1711-4 lần 4 (a): trần tổng cắt giữa chuỗi vẫn TIẾN state (ghi tăng dần) — hai lượt không nạp lại cùng đoạn
- 1911-2 bổ sung (MỞ LẠI): thoát khi khoá đã ĐỔI CHỦ (pid file là PID khác) → trap KHÔNG xoá khoá của người khác
- AC-1 (a) vòng tin: TRAN_NAP=0 → TIMEOUT nêu snapshot, 124, state giữ, không transform
- AC-9 khứ hồi: lượt cắt ở vòng tin (thoát trước truoc-lan-claude) → bộ đo chấm lượt mới «ĐẠT (cắt trần)»
- AC-9 chiều đỏ: bộ đo bỏ hai luật phần nạp → đỏ ghim «AC-9 chấm nhầm lượt cũ» ở cả hai vòng
- AC-2 (a) cắt bởi trần nạp sau snapshot đầu → lượt sau nạp nốt, state tới snapshot cuối
- AC-2 (a) chiều đỏ: bản sao đánh dấu snapshot bị cắt là đã nạp → đỏ ghim «AC-2 lượt sau bỏ sót snapshot»
- AC-2 (b) cắt bởi trần tổng giữa lúc nạp T1 → state dưới T1, lượt sau lấy khoá ngay, nạp lại T1 rồi T2
- AC-2 (b) chiều đỏ: bản sao ghi state trước khi nạp → đỏ ghim «AC-2 state vượt snapshot chưa nạp xong»
- AC-4 (c) 00:00 lỗi nạp: script thoát thì nhóm của lượt không còn đồng hồ
- AC-2 apify-facebook-daily: mọi bước lành → 0, nhật ký lời gọi khớp dãy viết trước
- AC-2 apify-facebook-daily: transform-fb hỏng → ≠0, dòng ghim, bước sau vẫn chạy
- AC-2 apify-facebook-daily: refresh-bait-gap hỏng → ≠0, dòng ghim, bước sau vẫn chạy
- AC-2 apify-facebook-daily: xep-hang-gia hỏng → ≠0, dòng ghim, bước sau vẫn chạy
- AC-3 apify-facebook-daily · lành
- AC-3 ma trận đủ 10 ca

## Dòng vàng

- nen luoi: 1 vi pham cua chinh vong (khong tinh) — VIOLATION [data-api-day-cong-khai-tu-main]: hồ sơ có bằng chứng nhưng status chưa arm cổng — status=draft (hồ sơ đang ở Cổng Phạm vi)
