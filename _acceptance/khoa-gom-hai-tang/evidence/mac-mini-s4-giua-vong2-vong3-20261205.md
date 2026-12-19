# GT5 E9, E10 trên Mac mini dưới s4 — phép đo GIỮA vòng 2 và vòng 3 (04–05/12)

Không thuộc vòng chấm nào. Vòng 2 đã có verdict REJECT [E5] ＠b51f6ebb (chấm-1 trên M5, nhánh `cham/m5-khoa-gom-hai-tang-v2`
＠394e525c3, đã gộp về nhánh này). Đây là các lượt máy thu của E9, E10 (eval buộc máy thu) chạy giữa hai vòng; vòng 3 dùng lại
dòng xanh nếu từ sha đo tới sha chấm không tệp nào trong `paths` của E9, E10 đổi, đổi thì đo lại dưới s4 (phán GS 05/12).
Lệnh chạy nguyên văn theo evals.yaml, BỎ tiền tố `GT5_NGUON=oneinvest_may_thu` (DB đó chỉ có ở M5); bọc `giu-nhip.mjs`, phiên U1.

| Lượt | Eval | sha | Bắt đầu – kết thúc (UTC) | Giây | Mã | Ghi |
|---|---|---|---|---:|---:|---|
| 1 | E9 | 76d1f6a0b | 2026-12-04T21:17:27Z – 21:37:45Z | 1218 | 1 | đỏ ở bước quét tên nguồn payload (mọi chỗ khớp là mã S16); sửa ở b51f6ebb, sổ `d-20261204T222717Z-36`; chi tiết `mac-mini-s4-vong2-20261204.md` |
| 1 | E10 | 76d1f6a0b | 2026-12-04T21:37:45Z – 22:23:05Z | 2720 | 0 | xanh |
| 2 | E9 | b51f6ebb3 | 2026-12-05T01:01:03Z – 01:23:09Z | 1326 | 1 | «ĐỎ: báo cáo thuoc-ket-qua.json lệch số tính lại từ nhãn thô» — báo cáo ghi trước hai commit đổi khoá đã duyệt (84c73d751, 76e59ac99) |
| 2 | E10 | b51f6ebb3 | 2026-12-05T01:23:09Z – 02:07:14Z | 2645 | 0 | xanh — dòng dùng lại cho vòng 3 |
| 3 | E9 | 680dce439 | 2026-12-05T10:22:14Z – 10:41:07Z | 1133 | 0 | xanh, sau khi ghi lại báo cáo bằng `--ra` (sổ `d-20261205T102158Z-37`, Treo cho Mạnh) — dòng dùng lại cho vòng 3 |

Nguồn số: `.acceptance-runs/khoa-gom-hai-tang/mac-mini-s4-vong2{,-lan2,-lan3}/ket-qua.jsonl` (gitignored, máy thu).

## E9 lượt 3 — đầu ra nguyên văn
```
quét payload: 354 bản chữ · tên nguồn thật 0
mẫu 120 tin · nhãn đồng thuận 85 (cùng căn 62, khác căn 23) · ngoài đơn vị 23 · bất đồng 12 (10.0%)
gộp nhầm: trước 23/85 = 27.1% [18.8%; 37.3%] → sau 2/85 = 2.4% [0.7%; 8.2%]
tách nhầm (cặp audit nhãn cùng căn 6): trước 6 → sau 6
đạt: báo cáo khớp số tính lại từ nhãn thô
đạt: n 85 ≥ 60
đạt: bất đồng 10.0% ≤ 20%
đạt: gộp nhầm sau 2.4% < 5%
đạt: tách nhầm không tăng (6 → 6)
== chiều đỏ 1: sửa một số trong bản sao báo cáo
đạt: báo cáo sửa số bị bắt
== chiều đỏ 2: bớt một nhãn
đạt: bớt một nhãn bị bắt
== chiều đỏ 3: cấy tên nguồn vào bản sao payload
đạt: tên nguồn cấy bị bắt ở T01-a
XANH: thuoc
```

## E10 lượt 2 — đuôi đầu ra
```
đạt (đột biến bị bắt): thành phần tin khác đường chuẩn, offer_id lệch: offer_006d1aa5028dadcb, offer_007496a67da69699, offer_00de0d9258db7013, offer_0105e9f78505f9e2, offer_011871e884346905
snapshot sau: tệp cũ đổi hoặc mất 0 · tệp mới (bộ thu ghi trong lúc đo) 283
đạt: không tệp snapshot cũ nào đổi (576256 tệp)
XANH: chay-thu
```
