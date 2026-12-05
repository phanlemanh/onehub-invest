# Review findings — bang-noi-ma-du-an, vòng 5 (S4-r5)

Soát bởi một tác tử chỉ đọc, ngữ cảnh mới, trên M5 (làn tay theo phán của GS 05/12): diff vùng vật 52d931cd2..cb5331105, hợp
đồng, sổ S4-r4. Tái hiện trên DB lượt `oneinvest_suite_da3_review` dựng TEMPLATE oneinvest_may_thu, đã xoá; không ghi
oneinvest_may_thu, oneinvest hay tệp kho. Bản vòng 4 giữ ở `.acceptance-runs/bang-noi-ma-du-an/lan-tay/review-findings-r4.md`.

## Trong hợp đồng

1. **AC-5: áp lại sau khi đã áp một lần, đảo đủ mọi luật vẫn để bí danh sống** — mức vừa, ĐÃ TÁI HIỆN.
   - Chỗ: `pipeline/noi-du-an-nguon.mjs` ~228–233 (điều kiện `a.first_seen >= r.decided_at` trong `daoLuat`) cùng `apThe`
     ~150–175. Hồi quy do bản sửa d-…-71 (khuôn cũ nghỉ mọi bí danh sống khớp (mã, nút)).
   - Cơ chế: lượt 2 ghi lại mọi dòng nối dưới luật mới, nhưng bí danh đã đúng nút không ghi lại nên `first_seen` vẫn là giờ lượt
     1; `daoLuat` của luật lượt 2 bỏ qua chúng, luật lượt 1 không còn dòng nào trỏ tới.
   - Tái hiện (CLI `noi-du-an-nguon.mjs`, mỗi lệnh một giao dịch): áp S07 lượt 1 (luật #7–#10) → đảo #9 (T) → áp lượt 2 (luật
     #11–#14) → đảo đủ #7, #8, #10–#14. Bí danh `du_an/` S07 sống: trước áp 0 → sau lượt 1 347 → sau đảo #9 90 → sau lượt 2 347
     → sau đảo đủ **90** (26 K2 + 64 K3), dòng nối 0 noi / 6.074 chua_noi; băm bí danh còn hiệu lực `3ca2ee15…` ≠ trước áp
     `e3a7ba67…`.
   - Chiều đỏ không bắt được: mọi ca BN-AC-5 chạy trong một giao dịch (`trongGiaoDich`), nên `decided_at` = `first_seen`.
   - Hướng sửa: nhận bí danh của lượt theo «không có bí danh sống khớp trước lượt áp đầu tiên của DA3» hoặc ghi id bí danh vào
     luật; thêm ca hai giao dịch.
2. **E9 đỏ do thước: phép so đếm thiếu ca «nhiều nút tại K4» của bộ đo S1** — mức vừa (thước, không phải mã hàng).
   - Chỗ: `app/probes/da3-dau-cuoi.test.tsx` ~63–64 chỉ cộng `s1.bong.K4` vào «không khớp».
   - Bản ghi: S07 mã 6367 (vn-hanoi, xã vn-hanoi-viet-hung). S1 xếp «nhiều nút» tại K4 với nút 673 (931 m, khác xã) và nút 676
     (317 m, cùng xã), trùng từ 0,5. DA3 không có K4 (Out of scope) nên ra `khong-khop` — đúng hợp đồng. Bản ghi nhiều nút còn
     lại (mã 5140, tại T, nút 329 và 346) khớp hai phía.
   - Hướng sửa: cộng «nhiều nút tại K4» của S1 vào «không khớp»; đổi số AC-9 («bộ đo: 5.717 + K4 2») cho dữ liệu hiện tại
     (thẻ S07 hôm nay: K2 26, K3 64, T 257) hoặc ghi sổ lý do.
3. Probe E7 chiều đỏ phần 1 chỉ băm `registry_aliases` mà chính probe vừa cấy (hằng đúng, phép so phụ — đúng sổ d-…-74). Thấp.

## Đã kiểm, không thấy lỗi

Trigger `danh_ba_chi_them` (chỉ đặt `retired_at` một lần); luật khớp (chặn cùng tỉnh trước mọi căn cứ, ≥ 2 nút ra
`nhieu-nut`, K1 không bắn vì `mst: null`); nối có sẵn (`cuaHangKhac`, `daoLuat` từ chối luật S08/S09 và luật ngoài DA3); không
migration trong diff; bên đọc Ops (`doc.ts`, `registry-view.tsx`: tập S07/S16, S09 theo DA42, S10 không cộng); mọi probe chỉ
dựng DB `oneinvest_suite_da3_*` và dừng khi URL không phải `oneinvest_suite_*`.

## Ngoài hợp đồng — người quyết ở Gate 2

- **Probe dau-cuoi.sh ghi đè tệp evidence của hồ sơ khi chạy eval**
  Người dùng thấy gì: Mỗi lượt chấm E9 làm đổi `evidence/dau-cuoi.md` và `evidence/the-S07.md` trong cây hồ sơ, kể cả tệp là đầu vào của panel E10, nên cây bẩn sau lượt và băm đầu vào của hội đồng có thể đổi mà không ai chấm lại.
  Căn cứ: `_acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh` chép hai tệp vào `evidence/` khi nội dung khác; lượt E9 vòng 5 đổi the-S07.md (K2 11→26, T 274→257); phiên chấm giữ bản lượt ngoài git và trả hai tệp về bản cũ.
  file: `_acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh`
  severity: low
  Đề xuất: known-limits
