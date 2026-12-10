# GT9 bài ảnh thành tin S03 — áp thật trên DB máy thu (bước A, B và đo lại sạch)

> Ghép vào `_acceptance/bai-anh-thanh-tin-s03/ap-may-thu.md` ở lượt ghim GT9 kế (bước C). Lệch điều kiện (3) của giám sát («ghi vào
> ap-may-thu.md»): sửa tệp trong thư mục hồ sơ kéo hồ sơ vào diện soát trước-gộp, mà bằng chứng ghim ở `cab6039de` đã cũ theo
> `paths` (main sau đó đổi `pipeline/transform-zalo.mjs`, `pipeline/sync-cloud.mjs`, `AGENTS.md`, `docs/ROADMAP.md`). Ghi ở đây để
> không phải ghim lại GT9 chỉ vì một trang tài liệu; giám sát chọn lối này ngày 2026-12-10.

Tệp này nối tiếp hồ sơ áp `_acceptance/bai-anh-thanh-tin-s03/ap-may-thu.md` (phần 1–5: lệnh áp, số chạy thử, sao lưu, cách lùi,
lệnh kiểm). Số chạy thử nhắc dưới đây là số ở phần 2 của hồ sơ ấy.

## Bước A — 2026-12-08 19:33–19:42Z

Từ `main` `d990555ff`, dưới s4 và khoá `apify-daily.state.lock`. Sao lưu `~/onehub-backups/db/20261208T193356Z` (manifest khớp).
Áp hai lần rc=0, rc=0 (lần hai chỉ NOTICE). Kiểm phần 5 của hồ sơ: `false|-|0|0|0`. Tin S03, S05, S06 trước bằng sau. Trước bước B, sổ và
view kiểm lại vẫn `false|-|0|0|0`.

## Bước B — 2026-12-08 23:12–23:17Z, lần đo nhiễm

Từ `main` `4c8d0fc94`, dưới s4 và khoá nạp. Sao lưu `~/onehub-backups/db/20261208T230314Z` (82/82 tệp khớp băm). UPDATE in
`t|2026-12-09`; `transform-zalo` rc=0, 4′09″. Phần 5 của hồ sơ: `true|2026-12-09|2|0|0` (2 bài loại vì nhãn xung đột).

| Thước | Thật | Chạy thử |
|---|---|---|
| tin ảnh mới mỗi ngày | 0 (công tắc bật từ 09/12 giờ VN, mới khoảng 6 giờ bài, 2 bài có nhãn) | 54 · 70 · 77 · 88 |
| tin ảnh sống | 0 | 1.198 |
| accepted | 0 | 10.507 |
| tin chữ đổi | 0 — 11.951 → 11.955, mất 0, cột đổi 0 | 0 |
| ô giá đổi quá 2% | `offer_price_rank` 1.240 ô trên 1.046 dòng, 902 dòng mới · `project_area_band` 0 · `project_source_baseline` 1 | 0 · 0 · 0 |

Lần đo này nhiễm: `transform-chotot` (S06) chạy cùng lúc từ khoảng 23:12Z. Ở `offer_price_rank`, 1.039 trên 1.046 dòng đổi và 898 trên
902 dòng mới là tin S06; ô lệch ở `project_source_baseline` là số tin S06 của một nhóm tăng 30 → 31. Tin ảnh bằng 0 nên kho tin
khi bật giống hệt khi tắt.

Phán của giám sát (2026-12-08 khoảng 23:20Z), nguyên văn:

> GS phán GT9 bước B: GIỮ công tắc bật, không lùi lúc này. Lý do: bước B ra 0 tin ảnh nên nội dung tin rao bật giống hệt tắt. Phần
> lệch ô giá đến từ S06 chạy chồng (1.039/1.046 dòng đổi, 898/902 dòng mới, ô baseline S06 n 30→31). Lùi theo phần 4 không đảo được
> phần đó, chỉ tốn s4 và một lượt transform. Luật «ô giá >2% → lùi» nhắm ảnh hưởng của B, mà lượt đo này bị nhiễm nên không phán được.
> Điều kiện: (1) Trong lượt đo này, quy 7 dòng đổi và 4 dòng mới không phải S06 về nguồn: phải đều là tin chữ S03 (bài thu sau
> 19:00Z), 0 dòng nào từ đường ảnh. Có dòng từ đường ảnh thì báo ngay. (2) Đo lại sạch ở lượt transform S03 kế mà không chồng S06
> (soát pgrep transform-chotot trước). Đo: tin ảnh/ngày, tin ảnh sống, accepted, ô giá >2% chỉ tính phần do tin ảnh gây ra (xếp hạng
> có và không có tin ảnh, trong giao dịch rồi ROLLBACK). Ô >2% do tin ảnh ≠ 0 thì lùi theo phần 4 của hồ sơ (GS cho trước, dưới s4) rồi báo.
> (3) Ghi lần đo nhiễm và phán này vào ap-may-thu.md cùng lần ghi số đo lại sạch. Bước C vẫn chưa cho.

Điều kiện (1), đo ngay sau phán: `s03_image_offer_ids` = 0 và sổ không trỏ tin nào, nên 0 trên 11 dòng S03 đến từ đường ảnh. Bốn
dòng mới đều là tin chữ S03: hai tin bán từ bài thu 20:03–20:04Z; hai tin thuê từ bài thu 17:06–17:27Z, tức trước 19:00Z, được lượt
B đưa vào tin sống. Bảy dòng đổi là tin chữ S03 cũ, giá không đổi; hạng đổi vì nhóm so lớn thêm (một nhóm n 5 → 7, hai dòng ở
nhóm lớn có S06).

## Bước B — đo lại sạch 2026-12-10 04:58Z

Dưới s4 và khoá nạp, sau khi soát không có `transform-zalo` hay `transform-chotot` nào chạy. Đo trên DB máy thu bằng mã `main`
đang chạy: mọi ghi nằm trong một giao dịch rồi ROLLBACK. Xếp hạng giá (`xepHangGia`) chạy hai lần trong giao dịch: một lần với
tin ảnh, một lần sau khi bỏ 242 tin ảnh (cùng các dòng ảnh, `media` 297, trỏ tới chúng). Ô so là ô có ở cả hai lần.

| Thước | Thật | Chạy thử |
|---|---|---|
| công tắc | `true`, từ 2026-12-09 | — |
| tin ảnh theo ngày đăng (giờ VN) | 09/12: 238 · 10/12 (tới 11:58 giờ VN): 4 | 54 · 70 · 77 · 88 (khoảng 60–95) |
| tin ảnh sống | 242 (view 242) | 1.198 trên 17 ngày |
| sổ: accepted / tổng | 1.715 / 2.833 | 10.507 trên 17 ngày |
| sổ: rejected theo lý do | trung-tin-chu 392 · nhan-xung-dot 255 · khong-phai-tin-rao 182 · thieu-gia 120 · thieu-loai 66 · nhieu-can 56 · nghi-bang-tinh 42 · khoang-gia-rong 5 | xem phần 2 |
| ô giá đổi quá 2% chỉ do tin ảnh | **0** — `offer_price_rank` 0/791.116 ô (thêm 242 dòng, đều là tin ảnh; mất 0) · `project_area_band` 0/1.572 · `project_source_baseline` 0/3.725 | 0 · 0 · 0 |

Ô giá do tin ảnh bằng 0 nên không lùi; công tắc giữ bật. Lệch so chạy thử: ngày 09/12 ra 238 tin ảnh, gấp khoảng 2,5 lần mức trên
của khoảng 60–95. Số bài nhận thành tin trong khoảng một ngày rưỡi (1.715) cũng gấp khoảng 2,8 lần mức trung bình mỗi ngày của lượt
chạy thử (10.507 trên 17 ngày, khoảng 620 mỗi ngày), nên lượng bài S03 có nhãn mỗi ngày đã lớn hơn lúc đo thử. Khoảng 60–95 là tiêu
chí của hợp đồng; hồ sơ này không đổi nó.

Bước C chưa có lời cho.
