---
schema_version: 1
feature: Bài S03 mới được model đọc ngay trong lượt nạp 15 phút, thay vì chờ tới lượt đêm
slug: doc-gop-lien-tuc-lo-nho
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: draft
design_doc: docs/superpowers/specs/2026-12-23-doc-gop-lien-tuc-lo-nho-design.md
approved_by:
approved_at:
---

# Acceptance Contract: doc-gop-lien-tuc-lo-nho

## Context

Hàng TT2, mốc MSD2 vòng phút. Model đọc gộp bài S03 chỉ chạy ở lượt 00:00, nên từ lúc bài vào máy tới lúc có nhãn mất p50 596–669 phút,
p90 953–988 phút (đo 23/12 trên bản chép DB, bài vào máy 17–22/12). Đây là chặng dài nhất của vòng phút. Hàng này chen một lô đọc nhỏ vào lượt nạp 15 phút
sẵn có, giữa bước nạp và bước `transform`, để tin nhận nhãn ngay trong lượt ấy.

Việc này từng xếp lại theo lời Mạnh 04/12 («TT2: xếp lại»). Duyệt hợp đồng này là mở lại nó (Hỏi-1). Trần chung 20 USD/ngày và 500 USD/tháng Mạnh duyệt
23/12 («Duyệt trần chung»); chỗ chặn trần chung do HT87 dựng.

Điều kiện: HT87 phải ở `main` trước khi chấm E5, và migration 183 của nó phải áp xong trên máy thu trước lệnh bật công tắc.

Source input: `docs/plan/lo-trinh.json` hàng TT2; `docs/plan/muc-tieu-tu-dong-hoa-1512.md` §9.

## Criteria

### AC-1 — Công tắc mặc định tắt
Given DB không có dòng công tắc, rồi có dòng bật, rồi có dòng tắt mới hơn,
When lượt nạp nhanh chạy,
Then chỉ khi dòng mới nhất là bật thì bước đọc mới chọn bài và gọi model; tắt hoặc không có dòng thì bước in một dòng «tắt», không gọi lời nào,
không đòi khoá API, và thứ tự cùng mã thoát của các bước còn lại đúng như trước hàng này. Lệnh bật hay tắt thiếu lý do thì thoát 2 và không ghi gì.
Lượt 00:00 không chạy bước này.

### AC-2 — Nhãn có trước `transform` của cùng lượt
Given công tắc bật và lượt nạp vừa nạp bài mới,
When lượt nạp nhanh chạy tiếp,
Then bước đọc bắt đầu sau khi mọi bài của lượt đã vào bảng và kết thúc trước khi `transform-zalo` bắt đầu; nhãn vừa ghi được bước dựng tin từ bài ảnh
và bước định vị cấp dự án đọc thấy ngay ở lần chạy `transform` ấy. Bước đọc đỏ, treo hay lui đều không làm mất `transform` và các bước sau.

### AC-3 — Mỗi nhóm bài trùng chỉ gọi model một lần
Given bài hôm nay và hôm qua gồm: bài mới; bài cùng tin, cùng chữ khác link, hay cùng băm chữ với bài đã có nhãn; bài tới sau có mã nhỏ hơn bài đã đọc;
hai nhóm đã đọc nhập làm một sau `transform`; bài đã đọc rồi sửa chữ; bài thử; sự kiện hệ thống,
When chạy lô ban ngày hai lần liền rồi chạy lượt đêm cho cùng ngày bài,
Then mỗi nhóm được gọi đúng một lần cho cả ba lần chạy; bài thử và sự kiện không gọi; nhóm mà nhãn cũ không còn khớp chữ của bài nào thì được gọi lại đúng một lần.

### AC-4 — Lô có trần thời gian, không giữ `transform`
Given nhiều bài hơn sức đọc của một lô, và một lời gọi treo không trả lời,
When chạy bước đọc,
Then không lời nào phát sau 240 giây, không quá 4 lời cùng lúc, bài cũ đọc trước; phần dư được đọc ở lượt sau, không bài nào mất; bước luôn kết thúc trong
300 giây kể cả khi có lời treo, không để lại tiến trình con, và nhãn đã ghi trước lúc bị cắt vẫn còn.

### AC-5 — Tiền không vượt trần, chạm trần không mất bài
Given tiền bước đọc ban ngày đã chi trong ngày sát trần riêng 10 USD, hoặc lớp trần chung của HT87 báo hết trần, hoặc lớp ấy không xét được trần,
When chạy bước đọc,
Then tiền bước ban ngày chi trong ngày không vượt 10 USD, và mọi lời của bước đi qua lớp trần chung nên cộng cả lượt đêm cũng không vượt trần chung; hết trần nào
thì ngừng gọi, in một dòng `JOB WARN` nêu trần ấy và số bài còn lại, thoát 0, và lượt 00:00 kế tiếp đọc đúng các bài còn lại; không xét được trần thì không gọi lời nào và
thoát 7 kèm `JOB FAIL`. Lượt đêm chi nhiều không làm bước ban ngày ngừng chừng nào trần chung còn. TT2 không đổi trần của lượt đêm.

### AC-6 — Không chạy chồng lượt đọc khác
Given lượt đêm hoặc lệnh bù tay đang giữ khoá đọc gộp,
When bước đọc của lượt nạp nhanh khởi động, rồi chạy lại sau khi khoá nhả,
Then lần đầu bước lui: không gọi lời nào, không in `JOB FAIL`, thoát 0; lần sau đọc bình thường. Lượt đêm và lệnh bù gặp khoá bận vẫn thoát 6 như trước.

### AC-7 — Lỗi được báo đúng mức
Given lần lượt: lô một bài mà JSON hỏng; vài lời lỗi trong lô có lời đạt; từ 5 lời trở lên đều lỗi gọi; hết tiền; khoá sai; thiếu khoá; không xét được trần chung,
When chạy bước đọc rồi cho bộ cảnh báo job đọc nhật ký của lượt,
Then hai ca đầu thoát 0 kèm một dòng `JOB WARN` có số, không mở cảnh báo; ca thứ ba là lỗi model, không bị tính là hỏng chuỗi nạp; bốn ca cuối có dòng `JOB FAIL`
gọi tên nguyên nhân và được xếp vào loại cần người. Bài JSON hỏng không bị gọi lại trong ngày; lượt đêm gọi lại một lần.

### AC-8 — Lệnh đo độ trễ và tiền
Given DB có bài, nhãn và tiền của nhiều ngày,
When chạy lệnh đo,
Then mỗi ngày vào máy (giờ VN) in: số nhóm đã đọc và chưa đọc, p50 và p90 «vào máy → đọc xong» cho cả ngày, cho bài vào 07–22h và cho bài vào 22–07h; mỗi ngày chi in
số lời và số USD, tách bước ban ngày và lượt đêm; ngày trọn có p90 của bài vào 07–22h trên 30 phút, hoặc tiền bước ban ngày trên 10 USD, thì ghi «đỏ» và lệnh thoát 1;
p90 cả ngày và p90 22–07h chỉ in, không phán (Hỏi-4); ngày dở không phán. Đầu ra không có mã bài,
chữ bài, tên nhóm hay tên người. Lệnh chỉ đọc.

### AC-9 — Không làm hỏng cái đang chạy
Given cây sau khi sửa,
When chạy các suite của kho và bộ test của chuỗi nạp S03, đọc gộp đêm, cảnh báo job,
Then tất cả thoát 0; các test cũ chỉ đổi ở chỗ thêm bước mới vào danh sách bước của lượt nhanh.

## Coverage

Trục và thước (số đếm ở bảng phủ ca, design §5):

- Bài: nhóm mới · nhóm đã đọc · đại diện đổi · hai nhóm nhập một · sửa chữ · sự kiện · bài thử · ngày bài hôm qua. [AC-3; thước: ba khoá của `khuTrung` và luật chọn của `phamViNgay`]
- Lô: vừa · dư giờ · có lời treo · rỗng. [AC-1, AC-4; thước: mô phỏng 7 ngày]
- Tiền: trong trần · chạm trần riêng · hết trần chung · không xét được trần chung · lượt đêm đã chi nhiều. [AC-5]
- Khoá: rỗi · bận. [AC-6; thước: `KHOA_LUOT` của HT6]
- Kết cục lời gọi: đạt · JSON hỏng · lỗi gọi · hết tiền · khoá sai · thiếu khoá · không xét được trần. [AC-7; thước: các lớp lỗi của `loi-nha-cung-cap`]
- Công tắc: không dòng · bật · tắt. [AC-1]
- Lượt nạp: nhanh · 00:00. [AC-1, AC-9]
- Giờ vào máy: 07–22h · 22–07h. [AC-8; bài 22–07h báo riêng, xem Hỏi-4]
- Ảnh lúc đọc: có đủ · tải hỏng. [ngoài AC: 44.101 ảnh của 16–22/12, 0 ảnh tới sau khi gói bài đóng, 111 ảnh tải hỏng (0,25%) và lượt đêm cũng không có; `discovery/do-bo-sung-2312.txt`]

Core → AC-1…AC-9. Later: nạp cả đêm; nhiều hơn 4 lời cùng lúc. Never: dịch vụ chạy mãi cho riêng việc này.

## Đường đo

- Thước: bài vào máy lúc 07–22h → đọc xong, p90 ≤ 30′ là sống, trên 60′ là chết · số từ: `node pipeline/doc-gop-do-tre.mjs` trên DB máy thu · bảo đảm bởi: AC-8
- Thước: tiền bước đọc ban ngày ≤ 10 USD mỗi ngày · số từ: cùng lệnh, cột USD ban ngày theo ngày chi · bảo đảm bởi: AC-5, AC-8
- Thước: 0 lần báo hỏng giả trong 7 ngày sau khi bật · số từ: mọi dòng `JOB FAIL` của bước `doc-gop-lien-tuc` trong nhật ký lượt nạp, đối chiếu từng dòng · bảo đảm bởi: AC-7
- Thước: độ dài lượt nạp nhanh · số từ: `discovery/do-bo-sung-2312.mjs`, mục 2 · bảo đảm bởi: đã có sẵn: dòng thời gian từng bước trong nhật ký
- Thước: chặng «model đọc» của vòng phút · số từ: `node scripts/thuoc-vong-phut/thuoc-vong-phut.mjs` · bảo đảm bởi: đã có sẵn: BT22

## Đường găng: số trên màn (đo trên máy thu sau khi bật)

Hàng xong khi các số dưới đổi trên dữ liệu thật, không xong ở «gộp». Đo ở ngày trọn đầu tiên sau khi bật.

| Số | Hôm nay | Dự kiến | Đích |
|---|---|---|---|
| Vào máy → đọc xong, p90 bài vào 07–22h | chưa tách; cả ngày 953–988′ | khoảng 14′ (mô phỏng) | ≤ 30′ |
| Vào máy → đọc xong, p90 cả ngày | 953–988′ | khoảng 15′; ngày nhiều bài đêm như 22/12 khoảng 64′ (mô phỏng) | chỉ in |
| Vào máy → đọc xong, p50 cả ngày | 596–669′ | khoảng 10′ (mô phỏng) | — |
| Chặng «model đọc» của BT22, p50 | 870–990′ (09–15/12) | dưới 5′ (ước) | 2′ là ngân sách của bản mục tiêu |
| Tiền đọc gộp mỗi ngày, cả ngày lẫn đêm | 4,69–5,82 USD | khoảng 5,6 USD (mô phỏng) | bước ban ngày ≤ 10 USD |
| Độ dài lượt nạp nhanh, p50 / p90 | 495 / 668 s | khoảng 590 / 860 s | ≤ 900 s |
| Số lượt quá 15 phút, trên 101 lượt | 3 | 5–7 (ước) | không tăng quá 10 |

Cả vòng phút sau hàng này ước còn 35–60 phút, vẫn trên đích p50 10 phút: chặng lên cloud 22–45 phút là chỗ kế tiếp, không thuộc hàng này.

## Áp lên máy thu (chữ ký Cổng Bằng chứng phủ đúng các mục dưới)

Gộp PR chưa gọi model lời nào. Riêng luật «nhóm đã đọc» của lượt đêm có hiệu lực ngay khi gộp; nó chỉ bỏ bớt lời gọi.

1. **Lệnh áp:** sau khi PR gộp và checkout chính đã kéo về, `node pipeline/doc-gop-cong-tac.mjs --bat --ly-do "<lời duyệt, giờ>"` trong khoảng 07:00–21:00 VN.
2. **Số chạy thử:** ngay trước đó, `doc-gop-s03.ts lien-tuc --thu` in số bài cần gọi và USD ước, không gọi model. Quá 700 bài hoặc quá 1 USD thì dừng và báo, không bật.
3. **Sao lưu trước:** việc này chỉ thêm dòng vào `silver_labels`, `ai_calls`, `ops_audit` và thay dòng nhãn JSON hỏng; ghi số dòng và tổng USD của `run_id` đọc gộp trước khi bật.
4. **Cách lùi:** `node pipeline/doc-gop-cong-tac.mjs --tat --ly-do "…"`; lượt nạp kế chạy như cũ. Tiền đã chi không lấy lại được.
5. **Lệnh kiểm sau:** `node pipeline/doc-gop-do-tre.mjs` sau 2 giờ và sau ngày trọn đầu tiên, đặt cạnh số dự kiến ở bảng trên.

## Out of scope

- Nạp S03 từ 22h tới 7h: cần thêm mốc giờ trong plist đang chạy (Hỏi-4).
- Chỗ chặn trần chung mọi việc dùng model: HT87.
- Rút ngắn `transform`, rút ngắn chặng lên cloud, sửa lượt nạp quá 15 phút.
- Đổi model, đổi prompt, đổi luật khử trùng, đổi trần của lượt đêm (HT87 đang đổi nó).
- Đọc lại kho bài cũ; đọc liên tục cho nguồn khác S03.

## Notes

- Số «dự kiến» là mô phỏng trên bài thật của 7 ngày, giả định lượt nạp chạy đúng giờ. Ngày 22/12 có ba lần nhịp nạp giãn thành 30 phút.
- Tin chỉ cần chữ, không cần nhãn, lên chậm thêm khoảng 92 giây (p50) tới 192 giây (p90) vì chờ bước đọc (Hỏi-2). Lượt quá 15 phút làm mất nhịp nạp kế.
