# Review findings — cloud-sync-tang-dan-va-tran, S4 vòng 1

Cây: 03871cf024a61faca52bf69f95c65af4e83b309d (merge-base main 2ec3d4db9). Hai tác tử soát (lỗi; đo đúng lời hứa), mỗi mục đã tự
phản bác. Mục đánh ✔ là M5.MSA đọc lại mã và xác nhận.

## Trong hợp đồng — đủ để REJECT

| # | AC | Mức | Chỗ | Lỗi |
|---|---|---|---|---|
| 1 ✔ | AC-2 | high | pipeline/sync-cloud.mjs `keoCon` (`f.src === cha` bỏ qua) + xoá trong `buildDeltaSwapSql` | Khoá ngoại tự trỏ `asset_nodes.parent_id` (NO ACTION) bị bỏ: sửa một nút cha có nút con → lượt tăng dần DELETE cha khi con trên cloud còn trỏ → 23503, giao dịch lùi, sổ không đổi, MỌI lượt sau lặp lỗi, cloud đứng tới lượt trọn 03:00. Test AC-2 không có ca tự trỏ. |
| 2 ✔ | AC-6 | high | `buildSwapSql` (đường trọn) | Thân tráo trọn là nhiều câu rời (DELETE/INSERT từng bảng); `statement_timeout` tính từng câu → tổng vượt trần vẫn COMMIT. Chính ca chiều đỏ `ngoai(6)` của test chứng điều này. AC-6 hứa «kể cả nhiều câu… lùi trọn» cho trần lượt trọn 1.500 s; E6 chỉ thử lượt tăng dần. |
| 3 ✔ | AC-1 (E1) | high, đo | sync-cloud-tang-dan-pg.test.mjs `lechHaiPhia` | So «mọi bảng FILL từng dòng (băm)» thực chỉ so TẬP KHOÁ hai phía + một cột `sale_offers.last_seen` của 3 tin. Tráo chèn sai/bỏ cột ở bảng khác vẫn xanh. |
| 4 | AC-3 (E3) | high, đo | che-nguoi-ban.test.mjs:59, config `ht10_che` | Ca so JS ↔ `maskedSourceExpr` trên Postgres (gồm chiều đỏ SQL) skip khi thiếu `DATABASE_URL`; lệnh `ht10_che` không đặt biến. (Lượt chấm này có đặt `DATABASE_URL`=oneinvest_may_thu nên ca chạy — lỗ ở khai lệnh.) |
| 5 ✔ | AC-7 (E7) | medium | sync-cloud.mjs `shrinkVerdict(local count, cloud count)` | Hứa «số khoá xoá > 50 % số dòng sổ của một bảng → dừng»; mã so tổng số dòng hai phía. 4 tin nghỉ + 4 tin mới: xoá 67 % mà không dừng; ca thử không phân biệt hai cách. |
| 6 | AC-6 (E6) | medium, đo | test ca (b), (c) | «staging của lượt bị dọn» chỉ đếm ở ca (a) (quá trần ở pha đọc, staging chưa nạp — luôn 0). Bỏ `cleanup()` ở nhánh `tran` sau stage/tráo vẫn xanh. |
| 7 | AC-11 | medium | scripts/do-nhip-cloud-sync.mjs:27, :67 | Thời lượng tính tới dòng `sync xong` (sau ghi sổ + leak gate ≤ 45 s) rồi so với trần 100 s tính tới COMMIT → lượt trong trần vẫn báo đỏ; p50 khoảng cách gộp cả lượt trọn (AC-11 nói lượt tăng dần). |
| 8 | AC-4 | low–medium | sync-cloud.mjs:1228 | «Có SQLSTATE 5 ký tự = Postgres đã lùi» sai với 08xxx, 57P01/02, XX000 (pooler) → đứt sau COMMIT mà có mã thì sổ không đánh dấu hỏng; dòng A→B→A không bao giờ gửi lại. |
| 9 | AC-6 | low | leak gate, `CLOUD_SYNC_TRAN_TRON_GIAY` | Không ca nào thử trần leak gate 45 s hay trần trọn; ca đối chứng dương dùng 2 câu, không «cùng K câu». |
| 10 | AC-10, AC-3 | low, đo | `runDoToc`; `--doi-chieu` | E10 chỉ đỏ khi quá giờ, không nêu pha, không có ca tính lại offer_price_rank trên dữ liệu thật; `--doi-chieu` không kiểm số tin (DB rỗng → «0 lệch», thoát 0). |

## Ngoài hợp đồng

- (medium) Không đường tự chuyển sang lượt trọn khi khối đổi > trần: sau `qua-tran` sổ không đổi, lượt kế tính lại đúng khối ấy → cloud đứng tới 03:00. `keoCon` kéo con của bảng giữ-chỗ `areas` (không bị xoá) là thừa, khuếch đại khối đổi. Chưa đo khối đổi thật sau lượt S06.
- (low) scripts/cloud-sync.sh ghi dấu bước phụ sau `push-ops-facts` (~90 s sau khi bắt đầu) → nhịp launchd 900 s thì bước phụ chỉ chạy mỗi 30′, trái chú thích «mỗi 15′».
- (low) sync-cloud.mjs:1118 dừng mọi lượt tăng dần khi một cột giờ chung có > 1 giá trị (vd `500_asset_stats.sql` chạy tay không BEGIN/COMMIT).

Đã soát không thấy lỗi: che người bán JS khớp SQL; sổ chỉ ghi sau tráo; rào anon/PII/kiemBangDay/S16 chạy ở lượt tăng dần; AC-2 chiều đỏ đảo thứ tự có thật; AC-4 ca đứt sau gửi; AC-5, AC-8, AC-9 có chiều đỏ; E11 dùng log thật.

---

# Vòng 2 — dd3fb5565

## Trong hợp đồng

| # | AC | Mức | Chỗ | Lỗi |
|---|---|---|---|---|
| 1 | AC-5 | high (suite) | pipeline/sync-cloud.mjs:1137 | Lượt trọn ném «bảng … không có khoá chính — không so được với sổ» khi một bảng cloud thiếu khoá chính; suite app_ui đỏ hai ca E4c (`app/tests/tin-rao-cong-khai.test.tsx`, cloud giả dựng `LIKE … INCLUDING DEFAULTS`). Trước HT10 lượt trọn không cần khoá. |
| 2 | AC-6 | medium (đo) | sync-cloud-tang-dan-pg.test.mjs ca (d) | Giờ ngủ cấy trước `END $chk$;` — khối có từ vòng 1 — nên mã vòng 1 (tráo trọn nhiều câu rời) vẫn xanh; thiếu chiều đỏ cho lượt trọn. |
| 3 | AC-6 | low | sync-cloud.mjs:1231, `buildSwapSql` | Thân tráo trọn một câu nên chặn ở 300 s (`SWAP_TIMEOUT_S`) dù trần trọn 1.500 s; thông điệp nêu sai nguyên nhân. |

## Ngoài hợp đồng

- (low) Chặn tụt theo sổ không có sàn bảng nhỏ, không lối audit.
- (low) Đổi nút gốc kéo cả cây con và bảng con; khối gửi có thể vượt trần 100 s.

Mục vòng 1: #1, #3–#8 đã sửa có chiều đỏ; #2 sửa trong mã, thiếu chiều đỏ (mục 2 trên); #9 để Cổng Bằng chứng; #10 sửa một phần.

---

# Đính chính của M5.MSA (2026-12-02T17:15:38Z) — không đổi verdict hai vòng

- Giờ `ts` của mọi dòng finding và round-tally trong run-log.jsonl (vòng 1: 08:05:00Z, vòng 2: 10:05:00Z; 17 dòng) do M5.MSA tự đặt, không
  lấy từ đồng hồ. Vòng 2 còn ghi muộn hơn chính commit của nó (09:57:29Z). Giờ đúng: theo giờ commit 8ae3e689e và a8cdc9774.
- `ts` của các dòng lệnh và `verified_at` trong báo cáo là giờ BẮT ĐẦU lệnh, không phải giờ xong.
- `verified_by: fresh-context verification subagent` là chữ của khuôn. Thực tế: lệnh máy chạy bằng script trên M5, phiên M5.MSA đọc
  kết quả và viết báo cáo; chỉ phần soát mã là tác tử con.
- Vòng 1: failed_evals liệt năm eval chưa hề chạy (kết luận từ soát mã, đã nêu trong báo cáo).
- Chưa chạy E4c trên cây nền; «hồi quy của HT10» suy từ câu ném lỗi không có ở 2ec3d4db9.
