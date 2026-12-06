---
slug: s03-liet-ke-snapshot-mot-lenh
at: 2026-12-04T18:20:40Z
sha: 73d009f85782d89c83cac6784ea4121f2320e424
nen: do
cong_cu: bo-qua
suite: do
luoi: bo-qua
engine: bo-qua
---

## Dòng đỏ

- nen suite: DO SAN scripts ma 1

## Dòng vàng

- không có

## Ghi chú (LL ghi tay theo phán của GS 04/12)

- Chỉ chạy chân suite, job `scripts`, trên M5 qua khe soát (`soat-m5 soat <sha> scripts`), mã lượt 73d009f85-20261205T011544,
  18:15:44Z → 18:20:40Z (287 s). Hạng 2: tải M5 lúc gửi 6,10 / 8,43 / 12,88 (1 · 5 · 15 phút), đo 18:15:37Z.
- Kết quả trên main 73d009f85 (gốc của nhánh): 826 ca · 798 pass · 1 fail · 18 bỏ qua. Ca đỏ sẵn: `scripts/chep-db-sang-m5.test.mjs`
  — không thuộc sáu tệp hồ sơ đổi, không thuộc ba tệp test của E1; đỏ ở tệp này lúc chấm S4 là đỏ của nền, không phải của vật.
- Ca đỏ: `✖ scripts/chep-db-sang-m5.test.mjs` (đỏ cả tệp, 33 ms). Dòng lỗi đầu (log soát M5):
  `SystemError [ERR_SYSTEM_ERROR]: A system error occurred: uv_os_get_passwd returned ENOENT` tại
  `scripts/chep-db-sang-m5.mjs:29` (`os.userInfo()`): khe soát chạy test trong container với uid không có trong /etc/passwd.
- CI main 73d009f85 xanh (`ci-test` run 47352519537, có job scripts) → đỏ riêng M5, không phải lỗi của main hay của hàng (GS phán
  04/12; GS mở việc hạ tầng riêng cho ca phụ thuộc máy này).
- Không chạy trên Mac mini (GT0 tối 04/12); ba chân công cụ, lưới, engine bỏ qua: hàng chỉ đổi sáu tệp scripts/, không suite
  nào chạm DB.
