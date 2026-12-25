---
schema_version: 2
feature_slug: tin-hieu-lan-thu
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0f54ca9156c06b1e6af3efcdaca58888cf344103
human_signoff: Mạnh 2026-12-22
---

# Evidence Report: tin-hieu-lan-thu

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-2 | script | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-4 | script | PASS |
| E7 | AC-5 | script | PASS |
| E8 | AC-6 | script | PASS |
| E9 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-tin-hieu-lan-thu-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc7_test
  verified_at: 2026-12-21T19:04:26.047Z
  output: |
    ✔ ZC7: lô tin mới — server ghi mốc lần thu với tinMoi đúng, mocCoTin = mốc lượt đó (4.364833ms)
    ✔ ZC7: hai nguồn ghi riêng theo agent_id; agent_id lạ không ghi (1.352083ms)
    ✔ hai nguồn ghi riêng, không đè nhau (1.049208ms)
    ℹ tests 16
    ℹ pass 16
    ℹ fail 0

- eval: E2
  run_id: minted-tin-hieu-lan-thu-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc7_dau_cuoi
  verified_at: 2026-12-21T19:04:27.344Z
  output: |
    đạt: lô có 2 tin mới: tệp S03 có tinMoi 2, mocCoTin bằng moc
    đạt: gửi lại đúng lô ấy (toàn tin trùng): mốc lần kiểm nhích hẳn lên, số tin và giờ có tin giữ nguyên
    đạt: một nhịp tim lúc mọi tài khoản nối, không bài mới: mốc lần kiểm nhích lên
    đạt: nhịp ấy giữ nguyên số tin và giờ của lần có tin gần nhất
    đạt: nhịp ấy không thêm tin vào bộ đệm, không ghi bản thu nào
    đạt: một nhịp tim lúc mất nối: mốc đứng yên, script vẫn thoát 0
    đạt: nối một phần (1 trên 2 tài khoản): mốc đứng yên, script vẫn thoát 0
    đạt: máy chủ thu tắt: log nhịp có đúng một dòng «beat lan-thu 000», mốc đứng yên, script vẫn thoát 0
    đạt: lô có tin của bộ gửi lạ: được nhận, không ghi tệp tín hiệu nào
    đạt: lô vừa có tin mới vừa có tin trùng: tinMoi 1, tinTrung 1
    đạt: tệp khuôn lạ: ghi mới, bản cũ giữ ở .hong, đúng một dòng log
    đạt: chỉ một tệp tín hiệu, không sót tệp tạm
    DAU-CUOI OK

- eval: E3
  run_id: minted-tin-hieu-lan-thu-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc7_dot_bien
  verified_at: 2026-12-21T19:08:06.220Z
  output: |
    bản thật: 16/16 xanh, phép đầu-cuối xanh
    BẮT lo-rong-bi-tu-choi: đỏ đúng ca «beat lượt-rỗng (messages rỗng)»
    BẮT chi-ghi-khi-co-tin: đỏ đúng ca «(toàn tin trùng): mốc lần kiểm nhích hẳn lên»
    BẮT lo-khong-tin-xoa-so-cu: đỏ đúng ca «chỉ nhích moc»
    BẮT lo-khong-tin-xoa-gio-cu: đỏ đúng ca «chỉ nhích moc»
    BẮT lay-nham-nguon: đỏ đúng ca «hai nguồn ghi riêng theo agent_id»
    BẮT beat-ca-khi-mat-noi: đỏ đúng ca «nhịp tim DOWN»
    BẮT khong-gui-beat: đỏ đúng ca «beat UP đúng khuôn»
    BẮT beat-hong-lam-hong-nhip: đỏ đúng ca «collector tắt»
    BẮT tra-bang-doi-tuong-thuong: đỏ đúng ca «agent_id constructor/__proto__»
    BẮT tep-hong-khong-giu: đỏ đúng ca «GIỮ dấu vết .hong»
    BẮT ma-khac-202-im-lang: đỏ đúng ca «collector trả 401»
    BẮT bo-qua-tin-trung: đỏ đúng ca «tinMoi 1, tinTrung 1»
    BẮT noi-mot-phan-van-beat: đỏ đúng ca «nối một phần»
    BẮT loi-mang-im-lang: đỏ đúng ca «máy chủ thu tắt»
    BẮT hong-khong-log: đỏ đúng ca «tệp khuôn lạ»
    BẮT in-khoa-vao-log: đỏ đúng ca «collector trả 401»
    DOT-BIEN OK (16 bản phá)

- eval: E4
  run_id: minted-tin-hieu-lan-thu-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc7_test
  verified_at: 2026-12-21T19:04:26.047Z
  output: |
    ✔ ZC7: beat lượt-rỗng (messages rỗng) — 202, ghi mốc mới tinMoi 0, không buffer gì (1.245625ms)
    ✔ ZC7 mở lại: agent_id constructor/__proto__ → 202 nhưng KHÔNG sinh tệp rác trong stateDir (0.983584ms)
    ✔ chưa từng ghi → đọc trả null; tệp khuôn lạ → null (không nổ) (1.2385ms)
    ✔ mở lại 1712-6: tệp hỏng/khuôn lạ → null và GIỮ dấu vết .hong (lượt ghi kế không xoá im lặng) (0.744ms)

- eval: E5
  run_id: minted-tin-hieu-lan-thu-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc7_test
  verified_at: 2026-12-21T19:04:26.047Z
  output: |
    ✔ ZC7 mở lại: beat UP đúng khuôn tới collector, thoát 0 (242.092459ms)
    ✔ ZC7 mở lại: nhịp tim DOWN (mất nối) → KHÔNG beat, vẫn thoát 0 (133.540958ms)
    ✔ ZC7 mở lại: collector trả 401 → log có MỘT dòng 'beat lan-thu 401' (không in khoá), nhịp tim vẫn thoát 0 (130.988458ms)
    ✔ ZC7 mở lại: collector tắt → beat hỏng im lặng, nhịp tim vẫn thoát 0 với log nhịp bình thường (128.44075ms)

- eval: E6
  run_id: minted-tin-hieu-lan-thu-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc7_nhip_cu
  verified_at: 2026-12-21T19:08:24.824Z
  output: |
    PASS CO-LAP (19 lượt, 3 log thật: phần có trước giữ băm, 0 dòng của lượt)
    PASS KHUON-DO (đỏ đúng: tệp trạng thái lệch khuôn VHZ2 đọc)
    NGHIEM THU PASS 26/26

- eval: E7
  run_id: minted-tin-hieu-lan-thu-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc7_dau_cuoi
  verified_at: 2026-12-21T19:04:27.344Z
  output: |
    đạt: sáu trường của ví dụ trong DATA-CONTRACT trùng tệp thật (schemaVersion, nguon, moc, tinMoi, tinTrung, mocCoTin)
    đạt: DATA-CONTRACT ghi đúng schemaVersion 2 và tên tệp

- eval: E8
  run_id: minted-tin-hieu-lan-thu-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc7_pham_vi
  verified_at: 2026-12-21T19:07:44.606Z
  output: |
    đạt: mọi tệp đổi nằm trong ranh giới
    đạt: đủ tám tệp mã và tài liệu của việc
    đạt: mã mới không chạm bảng stg hay DB
    đạt: địa chỉ gọi mặc định chỉ là máy này (http://127.0.0.1:9210)
    đạt: mã mới không gọi lệnh gửi tin hay lệnh nhóm nào của gateway
    đạt: config chỉ thêm 6 dòng lệnh zc7_*
    đạt: tự kiểm: 6 tệp giả ngoài ranh giới đều bị từ chối
    PHAM-VI OK

- eval: E9
  run_id: minted-tin-hieu-lan-thu-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc7_collector
  verified_at: 2026-12-21T19:07:34.206Z
  output: |
    ℹ tests 321
    ℹ pass 321
    ℹ fail 0
    ℹ skipped 0

## Known limits

- Ca lệnh hỏi trạng thái gateway bị treo không có phép đo riêng cho vế «không gửi lời gọi»; đọc mã thì nó đi vào nhánh mất nối, nhánh ấy đã đo.
- Vế «khuôn bản thu thô không đổi» của AC-5 chứng gián tiếp: tệp khai khuôn không nằm trong tệp đổi (E8).
- E8 dò lệnh gửi tin bằng bốn mẫu chữ, không chứng mọi cách gọi; người chấm đọc diff và chỉ thấy một lời gọi mạng mới, tới máy chủ thu trên chính máy này.
- Tên một ca test vẫn viết «im lặng» cho lúc máy chủ thu tắt; hành vi đúng (một dòng log) đo ở E2.
- Hai nguồn không đè nhau được đo ở hàm ghi tệp và ở máy chủ mức «có tệp», chưa so nội dung hai tệp sau khi cả hai cùng gửi vào một máy chủ.

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh trên cả hai bản; chiều đỏ là mười sáu bản phá của E3.

### Baseline khong do

Không đo ở làn gốc: mã nguồn trước vòng này không có tệp tín hiệu nào để so.

## Variance

none — mỗi lệnh chạy một lần ở vòng này

## Iterations

Round 1: chín eval đạt, nhưng lượt soát mã tìm ra năm điểm; trả ZV sửa rồi gộp lại.
Round 2: chín eval đạt trên bản sửa; người chấm chỉ ra bốn vế chưa có phép đo, hồ sơ thêm năm phép đầu-cuối và bốn bản phá.
Round 3: chín eval đạt trên commit cuối; điểm còn lại ghi ở Known limits.

### Re-pin lần 1 — 2026-12-25, do lấy main a37af9331, gỡ xung đột ở cấu hình nghiệm thu và hợp đồng dữ liệu
run_id: repin-20261225T025703Z-20304
sha: 0f54ca9156c06b1e6af3efcdaca58888cf344103 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · giữ theo phần đổi từ e7a83e4 (paths không giao phần đổi, không chạy lại): E1←minted-tin-hieu-lan-thu-E1-r3, E2←minted-tin-hieu-lan-thu-E2-r3, E3←minted-tin-hieu-lan-thu-E3-r3, E4←minted-tin-hieu-lan-thu-E4-r3, E5←minted-tin-hieu-lan-thu-E5-r3, E6←minted-tin-hieu-lan-thu-E6-r3, E8←minted-tin-hieu-lan-thu-E8-r3, E9←minted-tin-hieu-lan-thu-E9-r3 · chạy lại theo phần đổi: E7 (vùng bị chạm: collector/docs/DATA-CONTRACT.md)
