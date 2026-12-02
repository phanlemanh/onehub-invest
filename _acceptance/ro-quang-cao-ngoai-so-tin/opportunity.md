---
schema_version: 1
slug: ro-quang-cao-ngoai-so-tin
feature: "Bài S03 là khách tìm nhà, rổ hàng (từ ba cụm giá) hay bảng giá quảng cáo theo khoảng nhận nhãn trước khi gom: bài tìm về Yêu cầu, rổ và quảng cáo không thành tin rao một căn, không tính vào số tin trên cổng Invest và được đếm riêng trên Ops"
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision: 
decided_by: 
decided_at: 
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GT8
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GT8 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt dinh-vi-gom-tin-s03-1011, mã GT8
Mốc: Một căn là một dòng: bài đăng lại và đổi giá của cùng người bán không thành dòng mới trên Căn giá tốt — chưa có ngày.

Bài S03 là khách tìm nhà, rổ hàng (từ ba cụm giá) hay bảng giá quảng cáo theo khoảng nhận nhãn trước khi gom: bài tìm về Yêu cầu, rổ và quảng cáo không thành tin rao một căn, không tính vào số tin trên cổng Invest và được đếm riêng trên Ops

Vì sao: Audit 10/11: 13% bản chữ là rổ, 5% là bài tìm (hai model lớn và Haiku cùng đồng ý), luật hiện coi tất cả là tin rao một căn; tin 514 bài là bảng giá quảng cáo. Mạnh chốt 10/11 (ROADMAP §3 mục 41): rổ và quảng cáo chưa tách được thì ẩn khỏi số tin trên cổng.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên 200 bản chữ có nhãn đồng thuận của audit 10/11, nhãn tìm, rổ, quảng cáo khớp từ 95%; 0 tin mang nhãn rổ hay quảng cáo trong danh sách Bán, Cho thuê và số tin công khai; số rổ, quảng cáo theo ngày hiện ở Ops» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên 200 bản chữ có nhãn đồng thuận của audit 10/11, nhãn tìm, rổ, quảng cáo khớp từ 95%; 0 tin mang nhãn rổ hay quảng cáo trong danh sách Bán, Cho thuê và số tin công khai; số rổ, quảng cáo theo ngày hiện ở Ops
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên 200 bản chữ có nhãn đồng thuận của audit 10/11, nhãn tìm, rổ, quảng cáo khớp từ 95%; 0 tin mang nhãn rổ hay quảng cáo trong danh sách Bán, Cho thuê và số tin công khai; số rổ, quảng cáo theo ngày hiện ở Ops» khi hết timebox
- Timebox: …
