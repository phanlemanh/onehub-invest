# HT64 sync không kẹt vì dải — thiết kế

Hàng HT64 (`docs/plan/lo-trinh.json`, đợt `sync-dai-1112`), hạng T3 vì chạm `pipeline/sync-cloud.mjs`. Cổng Đáng: lời Mạnh 11/12
«Sync cloud, mở hàng sửa bền: mở, xếp sau HT50, xét lại cả luật chặn cả loại ở Cổng Phạm vi». Thứ tự gộp: sau HT50, trước PL35.

## 1. Sự cố 11/12 và ba chỗ hỏng

Lượt nạp S03 lúc 04:03Z chạy bước dải diện tích suy ra (`pipeline/lib/dien-tich-suy-ra.mjs`, GC2).

1. Hàm `oChan` thấy phần còn lại của loại thuê dài hạn trúng 173/217 = 79,7 %, dưới 80 %. Nó chặn **cả loại**, rút 29.122 phát
   biểu (lý do «dtsr: hết nhóm»).
2. View `offer_area_band` (migration 158) co từ 2.948 xuống 460 dòng.
3. Rào chống tụt của sync (`shrinkVerdict`, `SHRINK_MIN` 0,5) hiểu lượt co là «máy thu dựng dở» và dừng **mọi** lượt sync từ 04:33Z
   tới 07:04Z, tổng 8 lượt, trong khi 25 bảng khác đều lành.
4. Gỡ nhanh lúc 07:04Z theo lời Mạnh: sao lưu, rồi xoá có lọc 2.488 dòng trên cloud. Sync xanh lại lúc 07:35Z.

Ba chỗ hỏng, ứng với ba vế giao của GS:

- **(i) Rào tụt không phân biệt co hợp lệ với dựng dở.** Cơ chế miễn trừ đã có sẵn, nhưng `SHRINK_AUDIT` hiện rỗng: một bảng được
  co dưới ngưỡng khi có dòng `ops_audit` giải thích đúng số dòng còn lại (PL2 AC-10). Bước dải không ghi dòng audit nào.
- **(ii) Luật chặn lật qua lại quanh ngưỡng.** Trong 153 lượt nạp S03 có dòng dải (`pipeline/logs/s03-nap-15phut.log`), cả loại thuê
  bị chặn ở 27 lượt, và trạng thái chặn đổi 3 lần.
  - Bật ở lượt 2 (164/207 = 79,2 %).
  - Tắt ở lượt 14.
  - Bật lại ở lượt 139 (04:03Z hôm nay), kéo theo lần rút 29.122 phát biểu.
  - Tỉ lệ phần còn lại mỗi lần bị chặn: 164/207 · 173/217 · 173/218 · 174/218, đều trong khoảng 79–80 %.
- **(iii) Luật «dưới 80 % thì chặn cả loại» bị kéo bởi một ô không đủ mẫu để phán.** Bảng thử ngược đo 11/12 lúc 14:42 giờ VN (chỉ
  đọc, DB máy thu):

| Loại · mức | Trúng / thử | Tỉ lệ | Đủ 30 tin thử? | Ô bị chặn hôm nay |
|---|---|---|---|---|
| thuê · trục | 0/2 | 0 % | không | có (theo cả loại) |
| thuê · toà | 149/192 | 77,6 % | có | có (theo ô) |
| thuê · phân khu | 174/216 | 80,6 % | có | có (theo cả loại) |
| bán · trục | 411/456 | 90,1 % | có | không |
| bán · toà | 971/1.137 | 85,4 % | có | không |
| bán · phân khu | 500/570 | 87,7 % | có | không |

Bỏ ô toà ra, phần còn lại của loại thuê là phân khu 174/216 cộng trục 0/2, tức 174/218 = 79,8 %. Cả loại bị chặn chỉ vì ô trục có hai
tin thử. Riêng ô phân khu vẫn đạt 80,6 %.

## 2. Thiết kế

### (i) Bước dải ghi sổ, rào tụt đọc sổ

- **Bước dải ghi sổ.** Mỗi lượt `ghiDai` có `write` thêm một dòng `ops_audit`, sau khi giao dịch ghi đã commit, với
  `action = 'dtsr:dai'` và `detail = { remaining, chan, bang, run_id, luat }`:
  - `remaining` là số dòng của view `offer_area_band` đếm sau commit;
  - `chan` là các ô bị chặn, mỗi ô kèm lý do: `duoi-nguong`, `vung-dem` hay `ca-loai`;
  - `bang` là bảng thử ngược của lượt.
- **Rào tụt nhận sổ.** `SHRINK_AUDIT` khai `offer_area_band: 'dtsr:dai'`. `shrinkVerdict` cho bảng này qua khi dòng
  `dtsr:dai` MỚI NHẤT không quá 24 giờ (`SHRINK_AUDIT_HOURS` có sẵn) và `local ≥ 0,9 × remaining` của chính dòng ấy. Dòng cũ hơn không
  bao giờ thay được dòng mới nhất, nên một dòng cũ khai 460 không mở rào khi dòng mới khai 2.948.
  - Đây là sai lệch cho phép, không phải so bằng. View còn đổi giữa lúc bước dải ghi và lúc sync đọc (lượt nạp 15 phút một lần), nên
    so bằng sẽ chặn oan.
  - Máy thu dựng dở thì `local` thấp hơn hẳn số bước dải vừa khai, và rào vẫn dừng.
  - Bảng khác không đọc được dòng `dtsr:dai`.
- **Đường tăng dần.** Vế chặn «xoá quá 50 % dòng sổ» (khoảng dòng 1326) nhận cùng dòng sổ ấy cho `offer_area_band`.
- **Không đổi gì thêm.** Không migration, vì `ops_audit` đã có (018/091). Không đổi gì trên cloud, vì bảng cloud chỉ được tráo như cũ.

### (ii) Vùng đệm chống lật

- **Trạng thái lượt trước.** Đọc từ dòng `dtsr:dai` mới nhất (`detail.chan`). Không có dòng nào thì phán theo ngưỡng trần, như hôm
  nay.
- **Luật đệm.** Ô (hay cả loại) đang bị chặn chỉ mở lại khi tỉ lệ ≥ 80 % + h. Ô đang phát bị chặn khi tỉ lệ < 80 %.
- **Vẫn giữ luật đã ký.** Luật đệm chỉ chặt hơn ngưỡng đã ký, nên không bao giờ phát một ô dưới 80 %; phép kiểm `--kiem-phat` của GC2
  (E6) vẫn đúng.
- **Độ rộng h** là câu Hỏi-2.

### (iii) Xét lại luật chặn cả loại — ba phương án đo trên DB máy thu

| | Luật | Ô bị chặn hôm nay | Tin thuê dài hạn S03 trên danh sách công khai (có số + có dải) | Tỉ lệ trúng |
|---|---|---|---|---|
| **A** | Giữ nguyên: ô đủ mẫu < 80 % bị chặn; phần CÒN LẠI của loại (gồm cả ô dưới 30 tin thử) < 80 % thì chặn cả loại | thuê: cả ba mức | 714 + 0 = **714** | không phát dải thuê; phần còn lại 174/218 = 79,8 % |
| **B** | Bỏ vế «cả loại»: chỉ chặn ô đủ 30 tin thử mà < 80 % | thuê · toà | 714 + 1.700 = **2.414** | ô thuê đủ mẫu đang phát: phân khu 174/216 = 80,6 %; cả loại gộp mọi ô 323/410 = 78,8 % |
| **C** | Phán cả loại trên MỌI tin thử của loại, kể cả ô đã chặn (đúng cách lệnh `--thu-nguoc` của GC2 phán «theo loại») | thuê: cả ba mức | 714 + 0 = **714** | cả loại thuê 323/410 = 78,8 %, cách ngưỡng 1,2 điểm thay vì 0,2 |

- **Cách đo.** Script chỉ đọc chạy `sqlThuNguoc` và `dungDai` của chính thư viện, với từng danh sách ô chặn, rồi đếm tin S03 thuê
  sống trên danh sách công khai.
  - Đếm theo vế `VISIBLE` của `app/src/lib/offers-public.ts`: giá 0,5 triệu–500 triệu, `last_seen` trong 30 ngày, có `area_id`,
    loại hình khác `unknown`.
  - Vế diện tích: có m², hoặc có dải và không mang nhãn ý định khác tin rao.
- **Đối chứng.** Không chặn gì cho 2.414. Phương án dùng cận trên Wilson 95 % bị loại: nó không chặn ô nào, kể cả ô toà thuê 77,6 %.
- **Vế «cả loại» của A chỉ còn bật được vì các ô dưới 30 tin thử.** Mọi ô đủ mẫu mà dưới 80 % đã bị chặn riêng, nên phần còn lại
  chỉ tụt dưới 80 % khi có ô quá nhỏ để phán, như hôm nay là ô trục 0/2. Vì thế A lật theo một hai tin của một ô nhỏ.
- **B bỏ hẳn vế ấy.** C đổi vế ấy thành phép phán trên toàn loại, gồm cả tin thử đã bị chặn ở ô của chúng.
- **Khuyến nghị: B cùng vùng đệm 2 điểm.**
  - Mọi ô đủ 30 tin thử đang phát đều ≥ 80 %. Bỏ vế cả loại chỉ bỏ phần phán dựa trên ô quá nhỏ. Ô dưới 30 tin thử (thuê · trục 0/2,
    1 tin) vẫn phát như luật hiện có cho mọi loại.
  - Thêm 1.700 tin thuê có dải trên danh sách công khai.
- **Giá của khuyến nghị.**
  - Gộp mọi mức, loại thuê chỉ trúng 78,8 %, tức dưới «theo loại ≥ 80 %» nếu đọc luật 02/12 theo nghĩa gộp. Việc này phải để Mạnh
    quyết.
  - Tin gắn toà của ô bị chặn lùi lên dải phân khu, mà độ trúng của dải phân khu với chính các tin ấy chưa được đo (giới hạn sẵn có
    của GC2).
  - Lần rơi kế sẽ rút lại cả nghìn tin. Lúc đó rào sổ (i) giữ sync chạy, và vùng đệm giữ trạng thái chặn tới khi đạt 82 %.
- **Muốn giữ chặt mà bớt lật:** chọn C. Số trên màn giữ 714; tỉ lệ cả loại cách ngưỡng 1,2 điểm, và vùng đệm vẫn áp.

### «Con số trên màn đổi»

- **Con số:** tin thuê dài hạn S03 trên danh sách công khai. Đo 11/12 lúc 14:42 giờ VN: 714, gồm 714 tin có số và 0 tin có dải.
- **Sau gộp và một lượt nạp S03:**
  - A: vẫn 714;
  - B: khoảng 2.414 (714 + 1.700 tin có dải; số tin thật đổi theo dữ liệu ngày áp);
  - C: vẫn 714.
- **Lệnh đo** (viết ở S3): `node pipeline/scripts/dien-tich-suy-ra.mjs --dem-man`.
  - Đếm trên máy thu, chỉ đọc, dùng cùng vế `VISIBLE` như cổng.
  - Cloud nhận đúng bảng ấy qua sync: dòng nhật ký sync in số dòng `offer_area_band` gửi lên.

## 3. Không làm

- Không đổi ngưỡng 80 %, nhóm ≥ 5 tin, dải p10–p90 hay mốc ≥ 30 tin thử của mỗi ô (Hỏi-1, 02/12).
- Không đổi vế diện tích của cổng (GC3) và không thêm nhãn nào trên màn.
- Không nới rào tụt của bảng khác, không đổi `SHRINK_MIN`.

## Đặc tả UX

Bỏ: việc không đổi mã giao diện (sổ quyết định, dòng «bỏ đặc-tả-UX»). Số tin trên danh sách là hệ quả của dữ liệu, được đo bằng lệnh.
