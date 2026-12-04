---
verdict: findings
p0: 1
p1: 2
p2: 5
---
# Gap-probe: s03-liet-ke-snapshot-mot-lenh

Phản biện ngữ cảnh sạch 04/12 (tác tử đọc, chỉ đọc hồ sơ, probe và khối mã liên quan). Mỗi mục kèm cách xử.

## P0 · contract.md · Không eval nào chứng nhịp nạp hết TIMEOUT; vòng nạp vẫn sinh tiến trình con cho mọi thư mục
AC-2 cũ chỉ ghim ≤5 s cho khối liệt kê. Ngay sau đó vòng nạp cắt mốc bằng `basename | sed` cho mọi phần tử, kể cả đã nạp. LL đo
trên máy thu: 5.000 thư mục 14,9 s, tức khoảng 125 s cho 42.008. — fixed (đo) + trả ZV: AC-2 nay đo trọn phần trước nạp, trần
10 s (`--that`, TRUOC-NAP-CHAM); MỞ LẠI claudedp-0412-6 đổi dòng đó thành `TS=${SNAP##*__}` ở hai script (đo 0,18 s / 5.000).

## P1 · scripts/thu-duoi-s06.test.mjs · Ca «gọi ĐÚNG MỘT lần ở cuối» không kiểm vị trí «ở cuối»
Đặt khối transform trước vòng nạp vẫn xanh. — fixed (đo) + trả ZV: `--cay-s06` thêm phép cấy dời khối lên trước vòng thu, đòi ca
lượt lành đỏ (CAY2-KHONG-DO, đỏ ở de61127f7); MỞ LẠI claudedp-0412-5 thêm assert dòng transform đứng sau dòng import cuối.

## P1 · probes/do.mjs · Thứ tự sort phụ thuộc locale, probe không ghim
— fixed: `--mau` so ở locale phiên chấm và ở `LC_ALL=C`; `--that` so cũ ↔ mới ở `LC_ALL=C` (launchd không đặt LANG) và in bản mới
ở locale phiên chấm để đối chiếu.

## P2 · scripts/zalo-import-daily.sh · Danh sách rỗng sinh một cảnh báo rỗng
— không phải lỗi: đo lại, bản cũ (`while read -r d` đọc một dòng rỗng) cũng in đúng một cảnh báo rỗng; `--mau` thêm ca cây rỗng,
đòi ba bản trùng nhau. Mục bỏ dòng rỗng đã giao ZV được rút (BÁO claudedp-0412-8).

## P2 · scripts/thu-duoi-s06.test.mjs · Ca «RC khác 0 giữ nguyên» chỉ dùng RC=1
— ngoài phạm vi, ghi ở Coverage: script không có nhánh nào đặt RC khác 0 và 1 trước bước (c); dòng `[ "$RC" = "0" ] && RC=1` không
chạm RC khác 0.

## P2 · probes/do.mjs · Thời gian bản mới gồm `find`, bản cũ chạy trước làm ấm cache
— fixed: bản mới chạy trước bản cũ; trần đo trọn phần trước nạp (gồm `find`) — đúng chi phí nhịp thật phải trả.

## P2 · probes/do.mjs · Chỉ so khối liệt kê, dòng ngoài khối không đối chiếu
— một phần: probe trích dòng cắt mốc của vòng nạp từ chính script ở HEAD (P0); phần còn lại của vòng nạp nằm trong Out of scope và
do ba tệp test của kho (E1) giữ.

## P2 · probes/do.mjs · Tên có khoảng trắng, phiên bản awk
— fixed một phần: probe in đường và phiên bản awk (`awk:`); tên có khoảng trắng ngoài phạm vi (Coverage): bộ thu không đặt tên như
vậy và vòng cũ cũng tách theo khoảng trắng.
