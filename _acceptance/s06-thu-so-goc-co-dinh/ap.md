# Tờ áp — s06-thu-so-goc-co-dinh (ghép state bộ thu số S06 lên gốc cố định)

Chạy trên Mac mini (máy thu). Lệch số thì dừng và báo GS, không tự sửa cho khớp. Không bước nào chạm DB, cloud, plist hay dịch vụ
nền; không chép, dời, đổi tên hay xoá bản thu thô cũ và hai tệp state cũ.

## Thứ tự bốn bước (phán GS 05/12)

Thứ tự: PR vào main → zt chép state → báo GS → GS kéo main.

1. PR vào main (GS gộp).
2. zt chép state: ghép hai tệp state cũ thành `~/.oneinvest/thu-so-s06/state.json` bằng công cụ, trong một quãng yên — SAU lượt thu
   số 08:00 VN và TRƯỚC lượt kế (11:30 VN). Không làm sớm hơn: lượt bản cũ sẽ ghi thêm vào state cũ sau khi chép.
3. zt báo GS (qua LL) bảng số của lượt ghi thật.
4. GS kéo main vào checkout chính. Lượt lịch kế (11:30 VN) chạy bản mới, đọc state ở gốc mới.

Bước 2 và bước 4 cùng nằm trong một quãng yên giữa hai lượt lịch.

## Lệnh áp

Bước 2, từ một worktree đã có main sau gộp (không chạy trong checkout chính trước bước 4):

```bash
ZV=~/dev/onehub-invest-zcode; CHINH=~/dev/onehub-invest
node pipeline/gom-state-thu-so-s06.mjs --cu "$ZV/state/thu-so-s06/state.json" --moi "$CHINH/state/thu-so-s06/state.json"          # chạy thử, đọc bảng số
node pipeline/gom-state-thu-so-s06.mjs --cu "$ZV/state/thu-so-s06/state.json" --moi "$CHINH/state/thu-so-s06/state.json" --ghi    # ghi thật
```

Đích đã có thì công cụ thoát 3 và không ghi: dừng, báo GS, KHÔNG xoá đích để chạy lại.

## Số chạy thử

Máy thu 05/12/2026 13:26 (zt) và LL đo lại cùng ngày, chỉ đọc: state cũ 15.194 mục, state mới 94 mục, khoá chung 0, sau ghép
15.288 mục, có số 13.884 (bằng số có số trong stg của S06). Theo trạng thái: co-so 13.884, het-han 1.220, khong-nut 68, timeout
63, chan-captcha 27, loi-trang 21, chan-429 5. sha256 hai nguồn trước = sau.

Lượt ghi thật sẽ khác ở phía nguồn mới: state ở checkout chính tăng mỗi lượt lịch (khoảng 25 mục mỗi lượt ở nấc 25). Ngưỡng dừng:
khoá chung khác 0, hoặc có số sau ghép khác số có số trong stg quá 25, hoặc sha256 nguồn trước khác sau.

## Sao lưu trước

Không cần sao lưu riêng: công cụ không sửa nguồn (sha256 trước = sau, AC-2, AC-3) và đích là tệp MỚI ở thư mục mới. Trước bước 2
ghi lại sha256 hai nguồn (công cụ in sẵn) vào sổ áp; đó là mốc đối chiếu khi lùi.

## Cách lùi

- Lùi bước 2 (chưa kéo main): xoá đúng tệp đích `~/.oneinvest/thu-so-s06/state.json` vừa tạo — cần lời riêng của Mạnh vì là xoá dữ
  liệu; hai nguồn cũ còn nguyên nên không mất gì.
- Lùi bước 4 (đã kéo main, lượt mới lỗi): GS revert PR trên GitHub rồi kéo main; bộ thu đọc lại state ở checkout chính như trước
  (state ấy không bị đụng). Các lượt đã chạy ở gốc mới để lại state và bản thu ở gốc mới — đã nạp stg, không mất số.

## Lệnh kiểm sau

1. Ngay sau bước 2: `node _acceptance/s06-thu-so-goc-co-dinh/probes/do.mjs --raw` — ba chỗ dữ liệu cũ «mất 0 · đổi 0», «RAW OK».
2. Lượt lịch kế sau bước 4: dòng đầu log `[thu-so-s06] state: … · bản thu: …` trỏ `~/.oneinvest/thu-so-s06`; dòng `[nấc]` có mặt;
   wrapper ghi mã 0; `[đối chiếu] state … · stg … · lệch 0`.
3. Báo GS số thật cạnh số chạy thử.
