---
schema_version: 1
feature: Trần chung tiền model 20 USD mỗi ngày, 500 USD mỗi tháng cho mọi việc, cùng bảng giá model đúng đơn vị
slug: tran-chung-tien-model
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, ui, config]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-23
design_doc: docs/superpowers/specs/2026-12-23-tran-chung-tien-model-design.md
---

# Acceptance Contract: tran-chung-tien-model

## Context

Hai hàng một hồ sơ: HT87 trần chung tiền model và PL31b giá model Gateway. Mạnh duyệt 23/12 lúc 17:30 giờ Việt Nam, «Duyệt trần chung»: 20 USD
mỗi ngày, 500 USD mỗi tháng cho mọi việc dùng model, chạy cả ngày. Hôm nay kho chỉ có trần theo lượt hay theo việc; bảng giá model trống nên
trang «Cuộc gọi AI» ghi «chưa có giá».

Hồ sơ này dựng một lớp mà mọi lời gọi model phải xin tiền trước khi gửi, cộng mọi việc theo ngày và tháng, và dừng khi chạm trần.

Con số trên màn, đo trên bản chép DB máy thu 23/12: chi phí 30 ngày ở `/ops/ai-calls` từ «chưa có giá» thành khoảng 164 USD; số nhóm chưa có giá
về 0; thêm hai số «Hôm nay» và «Tháng này». Lệnh đo nền: `rang/do-nen.mjs`.

Source input: lời giao của giám sát 23/12; lời duyệt trần chung của Mạnh 23/12 10:30Z.

## Bảng phủ ca (bản chép DB máy thu 23/12, 176.015 lời gọi, chỉ đọc)

| Ca của một lời gọi | Số lời thật | Tính tiền | Ai đọc đầu ra này phía sau | AC |
|---|---:|---|---|---|
| Có đủ token, model có giá trong tệp cấu hình | 165.337 | token × giá | trần, trang Cuộc gọi AI, báo cáo ngày | AC-4, AC-6 |
| Gateway báo tiền của lời | chưa đếm được, sổ cũ không ghi | số Gateway báo | như trên | AC-4 |
| Đọc gộp hỏng vì ví cạn, không token | 9.020 | 0 USD | trần | AC-4 |
| Lỗi HTTP khác, không token | 61 (cùng nằm ở dòng model không có giá) | 0 USD | trần | AC-4 |
| Quá giờ, đứt mạng, kể cả khi lần gửi lại sau đó thành công hay lỗi | 0, ca dựng | mức giữ, cho từng lần gửi | trần | AC-4 |
| Có trả lời, thiếu token | 0, ca dựng | mức giữ | trần | AC-4 |
| Tiến trình chết, chốt không ghi được | 0, ca dựng | mức giữ | trần | AC-4 |
| Lời nhắc trên 100.000 token | 0 (lớn nhất 12.255) | giá bậc trên, gấp năm | trần | AC-6 |
| Model chạy tại máy | 1.536 | 0 USD | trang | AC-6 |
| Model không có giá trong bảng | 122 (hai model thử ngày 01/11) | không gọi | người vận hành đọc lỗi | AC-5 |
| DB hay bảng `ai_spend` không tới được | 0, ca dựng | không gọi | như trên | AC-5 |
| Hai việc gọi cùng phút | 26 phút trong 30 ngày | cộng chung, có khoá | trần | AC-2 |

Bốn ô có số lời thật, không tính ô trùng, cộng lại đúng 176.015: 165.337 + 9.020 + 1.536 + 122.

## Criteria

- AC-1 (một lớp): Given mọi đường trong kho gọi nhà cung cấp model thật, When trần ngày đặt bằng 0 và chạy từng đường với máy chủ giả, Then máy chủ
  giả nhận 0 yêu cầu ở mọi đường, mỗi đường báo lỗi có tên «hết trần chung»; và phép soát mã không thấy chỗ nào gọi nhà cung cấp ngoài lớp này. Danh sách đường gọi ghim ở `rang/duong-goi.json`; thêm đường mới không qua lớp thì phép soát đỏ.
- AC-2 (trần ngày và tháng): Given tổng đã chi gần 20 USD trong ngày hay gần 500 USD trong tháng, When bốn lời song song ở mỗi trong hai tiến
  trình cùng xin tiền, có lời quá giờ phải gửi lại, Then tổng đã chốt cộng mức giữ không lúc nào vượt trần, lời bị từ chối không được gửi; sang ngày mới hay tháng mới theo
  giờ Việt Nam thì gọi lại được.
- AC-3 (thứ tự dừng): Given ba nhóm việc cùng tiêu tiền trong một ngày tới khi chạm trần, When tổng tăng dần, Then đọc lần hai và phân xử bị từ
  chối trước, việc khác kế tiếp, đọc lần một sau cùng. Mức tối đa một ngày: đọc lần hai và phân xử 8 USD; việc khác cộng đọc lần
  hai 10 USD; đọc lần một dùng được tới đủ 20 USD. Trần tháng dừng cùng thứ tự.
- AC-4 (lời không biết tiền): Given bảy ca đầu của bảng phủ, When lời gọi kết thúc theo từng ca, Then tiền tính vào trần đúng cột «Tính tiền»; và
  trên 2.000 lời đọc gộp thật, số token vào ước lúc giữ chỗ không lời nào thấp hơn token vào thật.
- AC-5 (đóng khi ngờ): Given DB không nối được, bảng `ai_spend` chưa có, model không có giá, hay lệnh chạy ngoài máy thu, When một lượt xin gọi
  model thật, Then không yêu cầu nào được gửi, lượt dừng ngay ở lời đầu với mã thoát 7 và lỗi gọi đúng tên nguyên nhân, không thêm dòng `ai_calls`.
- AC-6 (giá đúng): Given bảng giá theo USD của ba model và các khoá model đang có trong sổ, When cộng tiền tháng 12 của đọc gộp từ `ai_calls`, Then
  lệch không quá 1% so với `silver_labels.cost_usd` cùng tập lời; lời trên 100.000 token tính giá bậc trên; tệp cấu hình đổi giá mà bảng chưa đổi
  thì lấy giá cao hơn và in cảnh báo; chạy lệnh đồng bộ giá thì hết lệch.
- AC-7 (đêm đọc không gãy): Given mọi lời gọi thật của tháng 12 tới 23/12, When phát lại qua lớp trần theo đúng thứ tự, Then không lời nào bị từ
  chối; bước đọc đêm bỏ trần riêng 20 USD; khi chạm trần chung, nó dừng với mã 3 và số bài còn lại như hôm nay, lượt sau đọc nốt.
- AC-8 (báo): Given tổng ngày hay tháng tới 80% trần, hay có lời bị từ chối vì trần, When bộ đẩy cảnh báo chạy, Then mở đúng một việc cảnh báo
  nêu số đã chi, trần và nhóm việc đã dừng; dưới 80% thì không mở; sang kỳ mới thì tự đóng.
- AC-9 (cross-layer) (màn): Given máy thu có tiền đã ghi, When người vận hành mở `/ops/ai-calls`, Then thấy «Hôm nay … / 20 USD», «Tháng này … / 500
  USD» đúng bằng tổng của `ai_spend`, cột chi phí bằng USD, 0 nhóm chưa có giá; cổng Ops trên máy chủ hiện cùng số từ bản tin máy thu.
- AC-10 (áp và lùi): Given bản chép DB máy thu, When áp migration 183 hai lần rồi lùi, Then tiền tháng hiện tại được nạp lại từ `ai_calls` đúng
  một lần, nội dung `ai_calls` không đổi một dòng nào, và lùi xong lược đồ bằng trước khi áp.

## Coverage

- Trục nơi gọi: chín tệp gọi nhà cung cấp dưới `agent/` · lệnh ngoài `agent/` đi qua cửa BT9 [thước CE: quét mã 23/12, `generateText`,
  `messages.create`, `createGateway`]
- Trục kết cục của lời gọi: 12 ca của bảng phủ [thước CE: đếm trên `ai_calls`, cộng ca hỏng dựng tay]
- Trục kỳ: ngày · tháng · ranh giới ngày và tháng theo giờ Việt Nam
- Trục đồng thời: một lời · bốn lời một tiến trình · hai tiến trình
- Trục nơi chạy: máy thu · M5 và DB dùng một lần · máy chủ

## Out of scope

- Mã đọc lần hai và phân xử: chưa có, nhóm của chúng khai sẵn; phép đo dùng việc giả. Model trọng tài cần lời riêng (BT25).
- Chạy đọc cả ngày: hồ sơ này chỉ mở trần, không thêm job hay đổi lịch.
- Gọi model thật từ M5: bị từ chối; muốn mở thì cần hạn mức riêng và một hồ sơ khác.
- Đối chiếu tự động với hoá đơn Anthropic và Vercel.
- Đổi trần theo lượt hay theo việc đang có, ngoài trần 20 USD của bước đọc đêm.

## Notes

- Cỡ 10 tiêu chí, trong mục tiêu của kit, cho cả hai hàng.
- Đọc `ai_spend` lên cloud: chỉ số tổng trong khối `aiCalls` có sẵn của bản tin máy thu; không DDL và không bảng mới trên cloud.
- Từ lúc gộp tới lúc áp migration 183, mọi lời gọi model trên máy thu bị từ chối. Vì vậy chỉ gộp khi áp được trong cùng ngày, trước lượt đọc 00:00.
- Ba mức 8, 10, 20 USD ở AC-3 theo đề xuất kèm lời duyệt trần, giám sát đã chốt 23/12; đổi bằng một tệp cấu hình, không phải viết lại mã.
- Việc áp lên DB máy thu đi theo chữ ký Cổng Bằng chứng; hồ sơ áp (lệnh, số chạy thử, sao lưu, lùi, kiểm sau) viết ở bước chấm.
- Chưa chạy đường nền ở S1.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-24:
  - Ngoài-2: lần gửi lại bị trần từ chối thì sổ cuộc gọi không có dòng cho yêu cầu đã gửi, và người vận hành chỉ thấy báo hết trần, không thấy lỗi gốc của nhà cung cấp.
  - Ngoài-3: hết trần chung thì bước rút mẫu soát báo nhầm là chạm trần 0,05 USD của bước, và thẻ soát tạo hôm ấy thiếu kết quả đọc, không tự bù.
  - Ngoài-4: phép kiểm chặn gọi model ngoài máy thu ở mức lệnh chưa đủ chặt để tự lộ khi phần chặn hỏng theo hướng chặn mọi trường hợp; đối chứng có ở mức thấp hơn.
  - Ngoài-5: mô tả của E4 kê ca «chặn lệnh chốt» mà lệnh của E4 không chạy; ca ấy chỉ được kiểm ở phép đo khác.
  - Ngoài-6: phép kiểm «lượt đo chất lượng đọc dừng vì hết trần thì không ghi là đạt» vẫn xanh khi bỏ điều kiện mới, nên hỏng về sau sẽ không ai được báo.
