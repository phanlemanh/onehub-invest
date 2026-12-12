# Kết quả áp — HT64 sync-khong-ket-vi-dai (12/12)

Chạy theo `ho-so-ap.md`. PR #756 gộp ở đầu nhánh `a61d0805` → `main` `420f28ea` lúc 2026-12-12T02:13:29Z; sao lưu, gộp và kiểm sau do
phiên giám sát (GS) làm. Mọi số dưới đây: nguồn «GS đo trên DB máy thu»; giờ là UTC. Phần chạm cloud: không có lệnh ghi cloud — bảng
cloud đổi qua lượt sync thường lệ.

Tiêu chí kiểm sau đạt 3/4; tiêu chí «số trên màn lệch số chạy thử không quá 10 %» **không đạt** (có dải +12,5 %). Mạnh chọn giữ (mục cuối).

## Trình tự

| Bước | Giờ (UTC) | Kết quả |
|---|---|---|
| 3. Sao lưu trước gộp | mốc `20261212T021316Z` | `field_assertions` dtsr 77.682 dòng (khớp đếm DB); sổ `dtsr:dai` 0 dòng (đúng dự kiến, chưa có dòng trước áp). Lệnh §3 của hồ sơ hỏng «Peer authentication» qua socket; GS chạy cùng câu `\copy` qua `-h 127.0.0.1` kèm `PGPASSWORD`. |
| 1. Gộp | 02:13:29 | #756 `a61d0805` → `main` `420f28ea`, CI 9/9 xanh. |
| 1. Áp | 02:19:31 | Lượt nạp S03 đầu sau gộp tự áp; dòng sổ `dtsr:dai` đầu tiên lúc 02:19:31. `field_assertions` dtsr 77.682 → 77.700. |
| 5. Đếm màn (`--dem-man`) | 02:20 | Bảng dưới. |
| 5. `--kiem-phat` | — | Thoát 0; một ô chặn `rent_lt:toa` 153/201 (chạy thử 145/185). |
| 5. Lượt sync kế | 02:33:21 | Xanh; bảng `offer_area_band` trên cloud 465 → 2.996 (03:02: 3.001). Không dừng ở `offer_area_band`. |

## Số thật cạnh số chạy thử

| Tin thuê S03 trên màn | Chạy thử (bản chép 09/12, đo 11/12) | Máy thu sau áp (12/12 02:20) | Lệch |
|---|---:|---:|---:|
| Có m² | 659 | 698 | +5,9 % |
| Có dải | 1.512 | 1.701 | **+12,5 %** (vượt ngưỡng 10 %) |
| Tổng | 2.171 | 2.399 | +10,5 % |
| Tỉ lệ có dải / tổng | 69,6 % | 70,9 % | — |

GS đọc lệch là do DB máy thu mới hơn bản chép ba ngày (tỉ lệ có dải trên tổng gần như giữ nguyên); điều này **chưa được chứng minh**.

## Lệnh kiểm sau

| Tiêu chí (`ho-so-ap.md` §5) | Kết quả |
|---|---|
| Có ít nhất một dòng sổ `dtsr:dai` mới sau giờ gộp | Đạt — dòng đầu 02:19:31 |
| `--kiem-phat` thoát 0 | Đạt |
| Số trên màn lệch số chạy thử không quá 10 % | **Không đạt** — có dải +12,5 %, tổng +10,5 % |
| Lượt sync kế xong, không dừng ở `offer_area_band` | Đạt — 02:33:21 xanh |

Chưa đo: con số hiển thị trên cổng Invest cloud.

## Quyết định sau áp

GS hỏi «giữ hay lùi khi số tin thuê S03 có dải lệch 12,5 % so với chạy thử». Mạnh gõ ở phiên giám sát 12/12 khoảng 05:00Z (GS ghi sổ lúc
05:00Z; giờ gõ chính xác không ghi được), nguyên văn: «Giữ HT64». Dòng sổ quyết định `stage: sau-ap` trong `decisions.jsonl`.
