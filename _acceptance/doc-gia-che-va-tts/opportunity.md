---
schema_version: 1
slug: doc-gia-che-va-tts
feature: Bộ đọc S03 nhận giá che dạng thập phân («3.5xx», «9.xx tỷ») thành số sàn và nhận giá sau nhãn thanh toán «TTS:» là giá chào
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: park        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh gõ ở phiên P3 «P3: VH4: build; VHZ4: build; GCH1: dừng; GT10: dừng; DA3: vòng 5; CG19: ego lite; HT50+HT57: duyệt Cổng Phạm vi», vế «GT10: dừng»
decided_at: 2026-12-05T11:13:32Z    # ISO UTC — giờ máy lúc P3 nhận lời
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GT10
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Hàng GT10 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`): bài S03 viết giá che («3.5xx», «9.xx tỷ») hay giá sau nhãn
«TTS:» nên bộ đọc để trống ô giá. Số đo và đọc mẫu ngày 03/12: `discovery/ghi-chu-s1-0312.md`.

## Ngưỡng chết / ngưỡng UAT

Không đo được — hàng xếp lại trước S1, chưa có hợp đồng.

## Quyết định

Xếp lại theo khuyến nghị của lượt đọc mẫu 03/12 (b4cb86775): tối đa 66 tin mới trên nền 10.228; phần B sai 33 trong 125 bài (26 %,
giá gán nhầm chung cho bài nhiều căn); phần A2 cho số sàn thấp hơn giá thật tới gần 1 tỷ, có thể làm tin trông rẻ giả ở xếp «giá
tốt». Nếu mở lại: chỉ làm A1 và chặn bài nhiều căn. Mở lại là một quyết định riêng ở Cổng Đáng.
