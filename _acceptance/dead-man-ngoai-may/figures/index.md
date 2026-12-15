# Điểm quyết định — dead-man-ngoai-may (Cổng Phạm vi)

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-3 ngưỡng facts 90′ hay 60′ | 2 nhánh rẽ | `nguong-facts.html` |
| Hỏi-1 token mở issue ở kho riêng tư | 3 nhánh rẽ | `duong-issue.html` |
| Hỏi-2 thứ tự token | 2 nhánh rẽ — cùng hình với Hỏi-1 (bước sau gộp) | `duong-issue.html` |
| Lệch câu giao: route mới thay coverage | dưới ngưỡng: 1 bước, 1 lối sống | — |

## Đề bài `nguong-facts.html`
- Loại: dòng thời gian (timeline) 7 ngày 28/11–05/12, trục tuổi facts theo phút.
- Nút: các khoảng giữa hai lần đẩy (p50 39,0′, max lành 78,7′, hai khoảng 60–79′ ngày 04/12 — mốc đẩy thật), vạch 60′ và vạch 90′.
- Nhãn: «60′: 2 issue giả (máy vẫn sống)» · «90′: 0 issue» · hộp phụ «23/11 ngừng đẩy 565′ — cả hai vạch đều báo».
- Hộp chú «thời gian tới người: 60′ → ≤ 105′; 90′ → ≤ 135′ (lịch 30′ + GitHub trễ 15′)».
- AC: AC-4, AC-5, AC-7.

## Đề bài `duong-issue.html`
- Loại: sơ đồ kiến trúc ba làn: máy thu (chết) · cloud (Vercel + Supabase) · GitHub (kho công khai, kho riêng tư onehub-coord).
- Nút: push-ops-facts → ops_heartbeat; route `/api/v1/ops/dead-man` (token ops:dead-man); workflow dead-man.yml (*/30, công tắc DEAD_MAN_BAT); issue nhãn canh-bao ở onehub-coord.
- Ba nhánh của Hỏi-1: A «token Issues một kho» (khuyến nghị) · B «workflow đặt trong onehub-coord — tính phút Actions» · C «repository_dispatch qua VH1b — quyền Contents, chờ VH1b».
- Dải dưới «sau gộp, Mạnh làm» (Hỏi-2): 1 cấp token đọc → secret · 2 token Issues → secret · 3 bật DEAD_MAN_BAT.
- AC: AC-1, AC-2, AC-8, AC-9.
