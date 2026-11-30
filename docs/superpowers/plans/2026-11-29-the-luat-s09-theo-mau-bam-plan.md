# Kế hoạch thi công DA66 `the-luat-s09-theo-mau-bam` (S2)

Hợp đồng: `_acceptance/the-luat-s09-theo-mau-bam/contract.md` (Mạnh duyệt 29/11 05:06Z, nhận Hỏi-1..3). T2, không Cổng 1.5.
Vùng tệp (GS 29/11): CLI và lib nối dự án S09. Không chạm `pipeline/lib/khop-du-an.mjs` và tệp DA3.

| Bước | Tệp | Việc | AC / eval |
|---|---|---|---|
| 1 | `pipeline/lib/s09-danh-ba-can.mjs` | `phanLopDuAn` nhận `capDuyet: Map<"du>node", rule_id>` thay `luatDuyet`; thêm `khoaCapS09`, `bamCapS09` (khuôn băm cũ: sắp xếp, nối `\n`, sha256) | AC-1 / E1 |
| 2 | `pipeline/lib/s09-danh-ba-can.test.mjs` | ma trận 4 luật × 3 cặp viết trước + chiều đỏ (luật boolean) | E1 |
| 3 | `pipeline/lib/s09-dung.mjs` | tách `docDauVaoDuAnS09`, `phanLopDauVaoS09`, `theLuatS09` (chỉ đọc), `docLuatS09` (tập phủ theo băm, cảnh báo thẻ lệch); `buocS09DanhBa` ghi `rule_id` theo cặp, thẻ chỉ mang cặp chưa phủ, thẻ luật pending khác thẻ hiện tại → `deferred` | AC-2, AC-4 / E2, E4 |
| 4 | `pipeline/noi-du-an-s09-luat.mjs` (mới) | `--the` (READ ONLY, dòng cuối `băm:`), `--ap --bam --nguoi`, `--dao <rule_id> --nguoi`; giao dịch riêng hay SAVEPOINT như S08 | AC-3 / E3 |
| 5 | `pipeline/scripts/noi-du-an-s09-luat.itest.mjs` (mới), ca `TL66-2` trong `danh-ba-s09-toa.itest.mjs` | DB thử riêng lượt dựng từ db/migrations; luật sinh bằng `apTheLuatS09` (round-trip) | E2, E3, E4 |
| 6 | `_acceptance/the-luat-s09-theo-mau-bam/probes/that.mjs`, `probes/ban-chep.mjs` | DB máy thu READ ONLY; bản chép (từ chối DB `oneinvest`) | E5, E6 |

Không chạy suite có DB trên Mac mini (s4 do dãy khác giữ): chỉ chạy test thuần (`node --test pipeline/lib/s09-danh-ba-can.test.mjs`)
và `node --check`; itest, E5, E6 do GS soát trên M5 / máy thu theo lịch.
