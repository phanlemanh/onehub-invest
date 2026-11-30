# PL46 — hồ sơ áp và đo sau gộp (đi kèm chữ ký Cổng Bằng chứng)

Chữ ký Cổng Bằng chứng kèm luôn lời áp lên DB máy thu đúng những gì hồ sơ này ghi (AGENTS.md «Ai quyết gì»). Ký trước, gộp
main sau. DV5 (đã ký, cùng sửa `pipeline/transform-zalo.mjs`) vào main trước PL46: sau chữ ký, nhánh PL46 gộp main rồi ghim
lại (GS xếp trên M5) — số dưới đây phải đo lại sau lượt ghim ấy nếu lệch.

| Mục | Nội dung |
|---|---|
| Lệnh áp | Không có lượt áp riêng (hợp đồng mục Notes). Sau khi PR gộp: `git -C ~/dev/onehub-invest pull --ff-only origin main`. Lượt `scripts/zalo-import-daily.sh` kế tiếp do launchd chạy (job 15′ 07–22 giờ VN, hoặc lượt 00:00) gọi `transform-zalo` với luật NFKC — luật có hiệu lực từ lượt đó. |
| Số chạy thử | E7 vòng 3 trên bản chép DB máy thu (`do-chu-in-dam.mjs --kiem`, báo của GS 30/11): tin S03 sống **+80**; tin thuê có bài bán chữ kiểu **7 → 0**; tin ORIGAMI Treo-9 chỉ còn bài thuê; bài chữ kiểu là Yêu cầu **322 ↔ 322** (transform ↔ parser NFKC); ô G **0** (in căn cứ); `offer_id` tin bài thường đổi ≤ 5; tin rò PL42 và «giá tốt» thuê rò không tăng; SLT-DC-7 7.349 nhóm lệch 0. |
| Sao lưu trước | Ngay trước `pull --ff-only`: `docker exec one-invest-db pg_dump -U oneinvest -d oneinvest -t sale_offers -t sale_offer_records --data-only -Fc > ~/.local/share/onehub/sao-luu/pl46-truoc-$(date -u +%Y%m%dT%H%MZ).dump` (bản chép tại máy thu, không rời máy — có định danh người bán tầng C và có thể chứa tên nhóm). |
| Cách lùi | `git revert` commit gộp PL46 trên main qua PR, `pull --ff-only`; lượt `zalo-import-daily` kế tiếp dựng lại tin S03 theo luật cũ (transform dựng lại toàn bộ tin S03 từ `stg_zalo_posts`, đo ở E7: hai lượt 369 giây). Chỉ khi cần trả ngay: `pg_restore --data-only --clean` bản sao lưu trên cho hai bảng, rồi chạy 420 (xếp hạng giá). |
| Lệnh kiểm sau | Sau lượt nạp đầu tiên: `cd ~/dev/onehub-invest/pipeline && node scripts/do-chu-in-dam.mjs` (không `--kiem`, chỉ đọc) in «tin S03 · bài chữ kiểu · tin thuê có bài bán chữ kiểu · ORIGAMI hỏng · bài chữ kiểu là Yêu cầu (luật PL46)». Đạt khi: tin thuê có bài bán chữ kiểu = 0, ORIGAMI hỏng = 0, Yêu cầu trong ±2% của số chạy thử (322), tin S03 tăng 40–140 so với số đọc ngay trước `pull`. Lệch → dừng và báo, không tự sửa cho khớp. |

Số đọc ngay trước `pull` (điền khi áp): tin S03 = ___ · Yêu cầu = ___.
