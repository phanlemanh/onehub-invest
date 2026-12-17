# Kết quả áp — PL35 va-nhap-ghep-luu-dang-tra-loi (12/12)

Chạy theo `ap.md`. PR #759 gộp vào `main` `2178931d` lúc 2026-12-12T06:04:32Z (giờ do phiên giám sát báo). Mọi số dưới đây: nguồn
«U1 đo trên DB máy thu» trừ dòng sao lưu (GS làm); giờ là UTC. Không có lệnh ghi cloud.

Kết quả: **gọi 117 · ghi 115**, trên sàn 108; ô màn có nháp **232 → 347/349**, đạt ngưỡng ≥ 340. Không dừng, không chạy lại, không lùi.

## Trình tự

| Bước | Giờ (UTC) | Kết quả |
|---|---|---|
| 1. Sao lưu trước | mốc `20261212T060450Z` | GS làm. `truoc-va-nhap-ghep-20261212T060450Z.csv` 375 dòng dữ liệu, 143 `trong = t` (117 gắn được + 26 trùng) — khớp kỳ vọng §1; `.ai-calls-max-id` = 124825. U1 đếm lại trước áp: khớp. |
| Khoá `s4` | 06:05:39 → 06:13:26 | U1 xin `--uoc-phut 20`, slug `va-nhap-ghep-luu-dang-tra-loi`; nhả ngay sau kiểm sau. |
| 3. Áp | 06:06:03 → 06:13:15 | Từ `~/dev/onehub-invest`, `git log -1` = `2178931dbc06de934f86ea3beef5f6a9d439b4af`; đúng lệnh §3 với `TS` trên. |
| 4. Kiểm sau | 06:13 | Bảng dưới. |

## Lệnh áp in ra

```
label-nhap-ghep: lát hai-khu-ghep · 349 bài · gọi 117 · ghi 115
bỏ: có nhãn người 0 · đã có nháp 232 · nhóm không khớp khu 0 · ô bỏ vì câu trích không có trong bài 0 · lỗi gọi 2
dạng trả lời: object 115 · khong-ngoac 2
lỗi gọi cuối: label-nhap-ghep: trả lời của model không phải object JSON (dạng: khong-ngoac)
```

Lệnh thoát 1 vì có 2 lỗi gọi. Hai lỗi là trả lời không có ngoặc JSON — không phải hết tiền, không phải lỗi khoá. Sổ dạng trả lời:
`~/onehub-backups/db/dang-va-nhap-ghep-20261212T060450Z.jsonl` (118 dòng, chỉ ở máy thu).

## Số thật cạnh số chạy thử

| Ô | Chạy thử (`evidence/chan-doan.md`, trần 8000, 01/12) | Máy thu sau áp (12/12) | Ghi chú |
|---|---:|---:|---|
| Lời gọi | 117 | 117 | khớp |
| Dạng `object` | 117 | 115 | 2 `khong-ngoac` — model không tất định; trong mức «lệch vài thẻ» của §2 |
| Ghi nháp | 117 | 115 | trên sàn dừng 108 |
| Ô màn có nháp (lát hai-khu-ghep, thẻ gắn được) | 232 → ≥ 340/349 | 232 → 347/349 | đạt |
| `ai_calls` mới (`viec = 'label-nhap-ghep'`, id > 124825) | = số «gọi» | 117 (115 ok · 2 không ok) | khớp |

## Lệnh kiểm sau (§4)

```
co_nhap|347|tong_gan_duoc|349
ai_calls|117|115|2
```

| Tiêu chí | Kết quả |
|---|---|
| Ghi ≥ 108 (ô màn ≥ 340/349) | Đạt — ghi 115, ô màn 347/349 |
| Không lỗi hết tiền hay lỗi khoá | Đạt — 2 lỗi đều là dạng trả lời `khong-ngoac` |
| Số `ai_calls` mới = số «gọi» | Đạt — 117 = 117 |

Còn lại 2 thẻ gắn được chưa có nháp (hai lời gọi `khong-ngoac`): không chạy lại theo lời giao của GS; người gắn nhãn điền tay hoặc lượt
nháp sau tự lấy (lệnh chỉ gọi thẻ còn trống).

Chưa đo: ô màn `/ops/labels` đọc trên trang — số trên dùng câu đếm §4, cùng định nghĩa ô màn trong `ap.md`.
