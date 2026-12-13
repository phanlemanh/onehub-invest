# PB30 tài liệu tham chiếu chính sách — báo cáo chấm vòng 3 (M5 chấm-1)

Đầu chấm: 584f11ba1767c9c3bed38bdd5a3f8c18bdfe4b2a (đã lấy main bc04c7ba). Lượt chấm wf_5e1d7ee2-3b1, 02:33Z → 03:15Z.

Verdict: **BLOCKED** — không eval nào đỏ.

- E1–E13: PASS cả mười ba eval máy (E11 exit 0; E12 mọi test data-api xanh; E13 «ĐẠT phạm vi»).
- E14 (hội đồng ba lăng kính): đề xuất PASS, chờ người chốt. Lỗi E14 vòng 2 (X-Contact-Limit «có ở mọi lời gọi») đã sửa.
- Suite xanh: app (tsc + lint), pipeline_that, ui_lint_rules, portal_static.
- Không phải PASS vì bốn suite không có kết quả và một suite đỏ do môi trường:
  - agent: chạm trần 30′ — bàn đo: ba lô ghi tạm quá hạn trong dữ liệu chép, mỗi lời gọi xet_han_ghi_tam ~606 s. Số đo
    vòng 2: 5535 s chưa xong, 171 ca xanh, 0 đỏ do mã.
  - pipeline_a, pipeline_b, DC-AC-1: không dựng được DB vì Colima trên M5 dừng lúc 03:14:20Z (SIGINT từ ngoài lượt chấm).
  - app_ui: đỏ 2 ca DTD-2, DTD-3 «Connection terminated unexpectedly» — mất DB giữa chừng, cùng lúc Colima dừng.
- Ngoài hợp đồng: 6 mục, đều mức thấp (2 known-limits, 2 wont-fix, 2 trong khối đo). Xem review-findings.md.

Chạy lại khi bản chép được làm mới và Colima chạy: suite agent, app_ui, pipeline_a, pipeline_b, DC-AC-1.
