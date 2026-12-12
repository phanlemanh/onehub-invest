# Chẩn đoán — nháp ghép PL35 hỏng «không phải object JSON»

Lát `hai-khu-ghep` trên DB máy thu, 01/12/2026: 117 thẻ chưa nháp, không trùng, chưa có nhãn người. Cả hai lượt ở chế độ `--thu`
(không ghi draft, không ghi `ai_calls`), model Haiku 5.5 đường anthropic. Hai tệp tóm cạnh đây không mang chữ bài hay chữ trả lời.

| Dạng | Trước (trần 600) | Sau (trần 8000) |
|---|---|---|
| tu-choi | 0 | 0 |
| object | 34 | 117 |
| cat-max-tokens | 82 | 0 |
| rong | 0 | 0 |
| mang | 0 | 0 |
| khong-ngoac | 1 | 0 |
| json-hong | 0 | 0 |
| loi-goi | 0 | 0 |
| tổng | 117 | 117 |

- **Gốc:** Haiku 5.5 bật thinking mặc định, `max_tokens` tính cả thinking. Trước: 82/117 lời gọi dừng ở `max_tokens` với đúng
  600 token ra (p50 = p95 = 600), JSON bị cắt giữa chừng. Sau: token ra p50 714, p95 1.119, lớn nhất 1.340 — trung vị đã vượt trần
  cũ. Không ca nào là mảng: giả thuyết «trả mảng khi nhiều căn» (18/11) bị loại.
- Ca `khong-ngoac` ở lượt trước là bài chỉ có đường dẫn ảnh (model xin dán chữ); lượt sau model trả object với các ô null.
- Tỉ lệ đọc được: 34/117 (29%) → 117/117 (100%). Mỗi lời gọi `object` là một thẻ được ghi nháp ở lượt áp (kể cả ô rỗng).
- Chi phí đo: mỗi lượt 362.946 token vào; ra 65.603 (trước) và 85.282 (sau) — lượt sau ≈ 0,079 USD (0,10 / 0,50 USD mỗi triệu).

## Lệnh đo

```bash
# Sau — chính lệnh đã vá, sha 9602a33a2 (dòng đầu dang-sau.jsonl)
cd pipeline && node --env-file=../.env label-nhap-ghep.mjs --lat hai-khu-ghep --thu --ghi-dang <tệp đầy đủ, ngoài kho>
node pipeline/scripts/label-nhap-ghep-chan-doan.mjs --tom <tệp đầy đủ> _acceptance/va-nhap-ghep-luu-dang-tra-loi/evidence/dang-sau.jsonl
# Trước — phép thử của phiên: tacTuAnthropic với client SDK bọc ép max_tokens = 600, nhapLat --thu, kết nối DB chỉ đọc;
# xếp dạng bằng dangTraLoi của lệnh qua --tom → dang-truoc.jsonl
# Thước AC-6
node pipeline/scripts/label-nhap-ghep-chan-doan.mjs --kiem _acceptance/va-nhap-ghep-luu-dang-tra-loi/evidence
```
