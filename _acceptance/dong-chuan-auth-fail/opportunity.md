---
schema_version: 1
slug: dong-chuan-auth-fail
feature: Bộ thu từng nguồn ghi một dòng chuẩn AUTH FAIL [S0x] khi xác thực hỏng (401, «đăng nhập thất bại») để bộ đẩy báo ngay, không chờ SLO
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh gõ ở phiên P3 «P3: VH4: build; VHZ4: build; GCH1: dừng; GT10: dừng; DA3: vòng 5; CG19: ego lite; HT50+HT57: duyệt Cổng Phạm vi», vế «VHZ4: build» — lối A theo khuyến nghị của ô, vế không sửa
decided_at: 2026-12-05T11:13:32Z     # ISO UTC — giờ máy lúc P3 nhận lời
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VHZ4
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VHZ4 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/van-hanh-on-dinh-1411.md#eb303dba3f2a1fe94c9b060c3c89011e9284103f` — chưa có trang: mã D7
Mốc: Phần sau của MSV1 — báo động S03: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Bộ thu từng nguồn ghi một dòng chuẩn AUTH FAIL [S0x] khi xác thực hỏng (401, «đăng nhập thất bại») để bộ đẩy báo ngay, không chờ SLO

Vì sao: S02 trả 401 từ 13/11 12:05Z (32 lần) mà SLO 35 ngày nên im lặng tới tháng 12 — cùng kiểu «đứt im lặng» với S03.

## Số đo S0 (04/12, chỉ đọc log job trên máy thu; không chạm DB)

**S02 đã xong phần chính trên main.** Bộ thu S02 in `AUTH FAIL [S02] <ISO>` khi token hỏng hay hết hạn (việc 1911-5, 1911-10 của ZCode).
`airdna-daily.log` có dòng ấy mỗi đêm 23–27/11. VH1 (`canh-bao-day-toi-nguoi`, đã ký) đọc đúng khuôn này từ log job và mở issue
`auth-fail-S02` (AC-6 của VH1). Phần «S02 đang 401 được báo ngay khi VH1 bật» chờ VH1 chạy thật, không cần mã mới ở hàng này.

**Bộ thu ngoài S02.** VH1 chỉ đọc log stderr của job launchd (30 tệp). Đếm dấu hỏng xác thực trong cả 30 tệp, ngoài S02: **0 dòng**.
Tức là chưa nguồn nào khác từng hỏng đăng nhập trong khoảng log còn giữ, nhưng nếu hỏng thì cũng không có dòng chuẩn để báo.

| Nguồn | Xác thực | Khi hỏng, bộ thu nay làm gì | Dòng `AUTH FAIL` | Job lịch |
|---|---|---|---|---|
| S02 | token ứng dụng | in `AUTH FAIL [S02]`, dừng lượt | có | airdna-daily |
| S08 | token tệp, đăng nhập tay | ném lỗi «token hết hạn?» | không | s08-danh-muc (tuần) |
| S10 | phiên trình duyệt đăng nhập | thoát 4 `MAT-PHIEN`, «cần Mạnh đăng nhập lại» | không | s10-bang-hang |
| S16 | cookie phiên trình duyệt | 401/403 hay phiên hỏng → thoát 4 `MAT-PHIEN`, «cần Mạnh đăng nhập lại» | không | chưa có job lịch riêng |
| S07 | không đăng nhập; thấy dấu đăng nhập thì coi là bị chặn | thoát 5 (403/429) | không cần | — |
| S01, S06, S09 | không đăng nhập | — | không cần | — |
| S03 | phiên gateway | thuộc VHZ2, VHZ3 (gateway) | ngoài hàng | — |
| S05 | tài khoản thu riêng (Playwright, 20/11) | bộ thu chưa có trên main | đợi bộ thu | — |

Ngoài nguồn: `cloud-sync.log` có 1 dòng `mgmt 401` (30/11, token quản trị cloud). Không phải bộ thu; ngoài hàng.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: khi một nguồn có đăng nhập hỏng xác thực, máy có in đúng một dòng chuẩn để VH1 báo ngay không?
- Kết quả nào là SỐNG: [đề xuất] S08, S10, S16 mỗi nguồn với ca giả hỏng xác thực (401, hết hạn token, mất phiên) in đúng 1 dòng
  `AUTH FAIL [S0x] <ISO>` vào log job; bộ đọc của VH1 mở đúng 1 issue mỗi mã; dòng không mang tên tài khoản, cookie hay token;
  bị chặn (403/429) vẫn ra dòng khác, không lẫn với hỏng xác thực.
- Kết quả nào là CHẾT: [đề xuất] hết timebox mà một trong ba nguồn còn hỏng xác thực im lặng (không dòng chuẩn), hoặc dòng lộ định danh
  tài khoản thu.
- Timebox: [đề xuất] 2026-12-20 (hạn hàng trong đợt).
- S02 tính là đã đạt ở mức mã; xác nhận thật khi VH1 bật.

## Lối làm

| Lối | Làm gì | Giá |
|---|---|---|
| **A (khuyên)** | Một hàm dùng chung in dòng `AUTH FAIL [S0x] <ISO>` (đã có cho S02), gọi ở ba chỗ hỏng xác thực của S08, S10, S16 | Mã nhỏ, làn ZCode viết; test đơn vị mỗi nguồn |
| B | Chỉ S10 (nguồn duy nhất có lịch chạy và đăng nhập trình duyệt) | Rẻ hơn, nhưng S08 hỏng token sẽ im tới SLO tuần |
| C | Xếp lại, chờ nguồn hỏng thật | 0 công; lặp lại đúng kiểu S02 im 21 ngày |

Ngoài phạm vi: đăng nhập lại (việc tài khoản của Mạnh), S03 gateway (VHZ2, VHZ3), S05 tới khi bộ thu lên main, token quản trị cloud.
Mã bộ thu là làn ZCode, giao qua liên lạc sau cổng; P3 giữ hợp đồng và phép đo.

## Quyết định

Cổng Đáng 05/12 11:13Z: Mạnh chọn build (vế «VHZ4: build»), lối A theo khuyến nghị trên ô. Ngưỡng đề xuất ở trên chảy vào hợp đồng
ở S1. Mã bộ thu là làn ZCode, giao qua liên lạc sau Cổng Phạm vi.
