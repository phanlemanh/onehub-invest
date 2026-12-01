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

Số đọc ngay trước `pull` (14:41Z): tin S03 = 10.507 · Yêu cầu (parser NFKC) = 361.

## Số đo sau gộp (30/11)

- Sao lưu: `~/.local/share/onehub/sao-luu/pl46-truoc-20261130T1441Z.dump`, 36.964.119 byte, sha256
  `073ebec8b89829f25a54a9adb0d7aba9640b117e816a307c18d46d5e4b7bbb94` (bảng `sale_offer_records`; `public.sale_offers` là
  view trên bảng này). Khôi phục cần `pg_restore --data-only --disable-triggers` (khoá ngoại vòng).
- Checkout chính sang main `e46196049` lúc 14:44:07Z (GS). Lượt `zalo-import-daily` đầu tiên trên mã mới: bắt đầu 14:45Z,
  xong 14:57:39Z, mọi bước thoát 0 (`transform-zalo` 170 giây).
- `node scripts/do-chu-in-dam.mjs` (chỉ đọc), trước pull 14:41Z → sau lượt nạp 14:57:51Z:

| Chỉ số | Chạy thử (E7 r3, bản chép) | Trước áp | Sau áp | Đích | Kết |
|---|---|---|---|---|---|
| Tin S03 sống | +80 | 10.507 | 10.603 (+96) | +40–140 | đạt |
| Tin thuê có bài bán chữ kiểu | 7 → 0 | 7 | 0 | 0 | đạt |
| ORIGAMI hỏng | 1 → 0 | 1 | 0 | 0 | đạt |
| Bài chữ kiểu là Yêu cầu — parser NFKC | 322 | 361 | 361 | — | (dữ liệu thêm bài: 1.663 bài chữ kiểu so với 1.609 lúc chạy thử) |
| Bài chữ kiểu là Yêu cầu — đầu ra transform | 322 | — | 361 (đo 30/11 20:21Z, `--kiem` trên bản chép) | ±2% của parser (361) | đạt (lệch 0) |

**Vế Yêu cầu: đo ở lượt s4 kế, chưa có số.** Lời GS 30/11: không xin s4 riêng; đầu lượt s4 kế của dãy P3 (VH1) chạy
`do-chu-in-dam.mjs --kiem` trên bản chép DB (~6′) và ghi số hai đường đếm vào sổ này bằng một PR docs nối. Lý do không đo
chỉ đọc được: đầu ra Yêu cầu của transform không được lưu trên DB máy thu (không có bảng `inquiry_records`). Phép đối chiếu
hai đường đã đạt trên bản chép ở E7 vòng 3 (322 ↔ 322).

Đề xuất hàng (nối hàng YC0 «Transform S03 và S05 ghi mỗi Yêu cầu vào bảng inquiry_records» của lộ trình): đầu ra Yêu cầu
của transform không được lưu trên DB máy thu (không có bảng `inquiry_records`) nên không đo chỉ đọc được.

### Vế Yêu cầu — đo 30/11 20:21Z (đầu lượt s4 của dãy P3)

`cd pipeline && bash ../db/db-thu.sh oneinvest_suite_pl46_that --chay node scripts/do-chu-in-dam.mjs --kiem` trên main
`e46196049` (+ tài liệu): **KẾT: đạt**. Bài chữ kiểu là Yêu cầu: transform 361 ↔ parser NFKC 361. Cùng lượt: tin S03
10.520 → 10.606, tin thuê có bài bán chữ kiểu 7 → 0, ORIGAMI 1 → 0, tin rò 66 → 65, «giá tốt» thuê rò 7 → 7, `offer_id` tin
bài thường đổi 1, ô G rỗng (361 bài chữ kiểu đọc NFKC là câu tìm, không bài nào nằm trong tin sống của lượt trước). Hai lượt
transform-zalo + 420: 382 giây. Lượt «trước» chạy luật chữ gốc trên bản chép nên lặp lại trạng thái trước áp.
