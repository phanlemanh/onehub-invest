---
schema_version: 1
feature: Đồng bộ tăng dần được thử ở từng cột của năm bảng danh bạ, và có lệnh chỉ đọc so từng dòng năm bảng ấy giữa cloud và máy thu
slug: thu-tung-cot-nam-bang-danh-ba
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, ci]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-28
design_doc: docs/superpowers/specs/2026-12-27-thu-tung-cot-nam-bang-danh-ba-design.md
---

# Acceptance Contract: thu-tung-cot-nam-bang-danh-ba

## Context

Hàng HT109 «thử từng cột năm bảng danh bạ», giám sát giao tối 27/12. HT85 «bật lại đồng bộ tăng dần» ký cùng ngày với giới hạn Ngoài-4: năm bảng danh bạ không có khoá
phía máy thu nên bài thử từng cột bỏ qua chúng. Nếu một cột ở đó đổi mà lượt tăng dần không gửi, dữ liệu trên cloud cũ tới lượt chép trọn 03:00 mà không ai biết.

Mã đã viết trước hợp đồng này, theo lời giao: hai commit trên nhánh, chạy đạt trên M5 lúc 20:18 ngày 27/12. Phản biện hồ sơ tối cùng ngày chỉ ra lệnh so không thấy
dòng bị bỏ sót; phần vá (AC-4) và sáu ca thử thêm viết sau đó, theo bốn yêu cầu của giám sát. Hợp đồng ghi điều phải đúng; lượt chấm chạy lại từ đầu.

Source input: lời giao của giám sát 27/12; hàng HT109 ở `docs/plan/lo-trinh.json`; `_acceptance/bat-lai-dong-bo-tang-dan/contract.md`, Ngoài-4.

## Criteria

- **AC-1** (mọi cột) (cross-layer) Given hai DB của cụm dùng một lần đã bằng nhau sau một lượt chép trọn, When sửa lần lượt từng cột của năm bảng, mỗi cột đủ các kiểu đổi mà nó cho phép
  (sang giá trị khác, trống thành có, có thành trống; cột khoá thì đổi khoá) rồi chạy một lượt tăng dần, Then lượt ấy gửi và xoá đúng những dòng đã sửa, và hai phía bằng nhau theo hai phép so viết riêng.
  Số cột đã thử bằng số cột đọc từ lược đồ (63 lúc viết); thêm cột mà bộ thử chưa biết giá trị thì đỏ.
- **AC-2** (bài thử bắt được lỗi) (cross-layer) Given bản đồng bộ bị sửa để bỏ một cột khỏi phần so, When sửa cột ấy, Then cả hai phép so nêu đúng tên bảng và cột, lần lượt cho mọi cột không phải khoá (58 lúc viết).
- **AC-3** (thêm, xoá, đổi chéo) (cross-layer) Given năm bảng đã bằng nhau, When thêm một dòng, xoá một dòng, cho một tin nghỉ, đổi tin mà nơi gắn không đổi, đổi chéo hai giá trị duy nhất,
  hay dòng mới dùng lại giá trị của dòng vừa xoá, Then lượt tăng dần chạy xong, gửi và xoá đúng số dòng, hai phía bằng nhau.
- **AC-4** (lệnh so nói đúng) (cross-layer) Given một lượt vừa xong, When chạy phép so sau khi trên cloud có một dòng bị sửa, một dòng mất, một dòng thừa, Then nó nêu đúng bảng, cột và số dòng của từng chỗ, thoát 1.
  Dòng máy thu khác sổ (đổi sau lượt, hay bị lượt bỏ sót) thì một lần đo không phân biệt được: lệnh nhớ lại,
  và nếu lượt kế vẫn không gửi nó thì lần đo sau nói «bỏ sót», gọi tên bảng, thoát 1. Dòng đổi thật giữa hai lần đo, kể cả đổi hai lần hay đổi lại, không bị nói là bỏ sót.
  Chưa có lần đo ở lượt trước (lần đầu, mất tệp nhớ, đo lại trong cùng một lượt) thì nói «chưa kết luận được», thoát 4. Có lượt đồng bộ đang chạy hay chen vào thì nói «không kết luận», thoát 3, không nói khớp.
- **AC-5** (lệnh so không gây hại) (cross-layer) Given lệnh so, When gõ thiếu `--chay`, khi một phía ghi được, hay khi lệnh so, `sync-cloud.mjs`, `pipeline/lib` có sửa chưa commit, Then nó từ chối, thoát 2, và ở hai ca đầu cuối không gửi câu nào lên cloud.
  Mọi câu nó gửi lên cloud mở bằng `BEGIN READ ONLY`. Đầu ra không có giá trị ô, khoá dòng hay khoá truy cập.
- **AC-6** (chạy ở mọi PR, không xanh giả) (cross-layer) Given `npm test` của pipeline trên CI GitHub và hai nửa `test:a`, `test:b`, When chạy, Then bộ thử chạy đủ ca, không ca nào bị bỏ qua, và cụm DB sau đó có đúng các DB và role như trước.
  CI mà bộ thử không nhận ra cụm dùng một lần thì đỏ. `npm test` trên cụm DB dùng chung của máy thì bộ thử tự bỏ qua, không gửi câu nào.

## Coverage

- **Trục cột**: mọi cột của năm bảng, đọc từ lược đồ cloud đã áp, không gõ tay (AC-1, AC-2). [CE: `pg_attribute` của năm bảng, 18 + 6 + 13 + 6 + 20 = 63]
- **Trục kiểu đổi ô**: giá trị khác · trống thành có · có thành trống · đổi khoá (AC-1). [CE: phân hoạch của trống/có, cộng cột khoá]
- **Trục kiểu đổi dòng**: thêm · xoá · rời vì tin nghỉ · tin cha đổi · đổi chéo giá trị duy nhất · dùng lại giá trị vừa xoá (AC-3). [CE: ràng buộc duy nhất ngoài khoá chính và khoá ngoại, đọc từ lược đồ: đúng hai, đều duy nhất, không khoá ngoại]
- **Trục lệch trên cloud**: khác nội dung · thiếu dòng · thừa dòng · dòng đổi bị bỏ sót · không lệch (AC-4). [CE: phân hoạch của sổ, máy thu, cloud: ba phía, bằng hay khác]
- **Trục nơi chạy**: cụm của db-thu · CI GitHub · CI không nhận ra cụm · cụm dùng chung (AC-6). [CE: bốn đường gọi test của pipeline hôm nay]
- **Ai đọc phía sau**: người trực và giám sát đọc đầu ra lệnh so ở ba lượt đầu sau khi bật HT85; không phần mềm nào đọc nó.

## Out of scope

- Chạy lệnh so trên cloud thật: thuộc bước bật của HT85, Mạnh đã cho bật lúc 20:59 ngày 27/12. Kết quả ba lần so ghi ở hồ sơ HT85; thời gian lệnh so trên dữ liệu thật chưa đo.
- Sửa `pipeline/sync-cloud.mjs`, lược đồ hay dữ liệu. Bài thử lộ lỗi thì mở hàng sửa riêng.
- Đưa lệnh so vào lịch chạy hằng ngày: chỉ chạy tay, có khoá máy thu.
- Đưa ba bộ thử đồng bộ cũ (HT47, HT10, HT85) vào CI.
- Câu dựng năm view ở máy thu: bộ thử thay thân view bằng bảng để sửa được từng cột, nên không chứng câu dựng view đúng.

- Một ca báo «bỏ sót» oan: dòng đổi, đổi về, rồi đổi lại đúng giá trị cũ giữa hai lần đo mà không lượt nào bắt được. Người trực đối chiếu tay dòng ấy trước khi kết luận.
- Kiểu cột khác nhau giữa hai phía mà cùng tên: bộ thử so tên cột, không so kiểu.

## Notes

- Hàng nền, miễn số trên màn (ghi ở hàng lộ trình). Không có bước áp: gộp xong là xong.
- Phần nhớ của lệnh so nằm ở `~/.local/share/onehub/so-nam-bang/khac-so.json` trên máy thu, quyền 600, chỉ gồm số khuôn, mã lượt, tên bảng, băm khoá, băm dòng, băm sổ và băm mã lượt.
- Phép đo E5 (chốt từ chối) chỉ chạy ở Mac mini dưới khoá máy, không ở M5: nó commit bản chép kho một lần để có cây sạch, mà hook git-secrets của công ty trên M5
  chặn commit ấy vì chuỗi nối DB local mặc định đã có sẵn trong kho. Không né hook. Mọi phép đo khác chạy được ở M5.
- Giới hạn thấy khi lấy `main` 30/12: đường đẩy riêng tin S03 của PL22 cũng đổi mã lượt trong sổ. Hai lần so mà ở giữa chỉ có lượt đẩy riêng thì lệnh so có thể
  báo «bỏ sót» oan. Công tắc của đường ấy chưa bật; hàng HT123 sửa, phải vào `main` trước khi hỏi bật nấc `day`.
- Sau lượt chấm 1 (30/12): lệnh so bị soát ra lỗi nói «khớp» khi một bảng chưa từng có mốc (AC-4), và nói vậy khi dòng bị bỏ sót lại đổi tiếp. Cả hai nay là «chưa kết luận», thoát 4.
  Phép đo E1, E3, E9 siết thêm, `paths` thêm hai thư viện; chữ của sáu tiêu chí không đổi. Sáu lần so của HT85 không bị ảnh hưởng: từ lần thứ hai, cả năm bảng đều
  có 0 dòng khác sổ lúc đo.
- Sau lượt chấm 2 (30/12): lệnh so báo «bỏ sót» oan khi giữa hai lần đo có nhiều lượt, dòng đổi, đổi về, rồi đổi lại, và lượt nào cũng gửi đúng. Nay lệnh nhớ cả mã lượt đã ghi dòng sổ nên không báo nữa.
  Dòng thêm chưa có trong sổ thì không mang mã lượt: đúng một lượt ở giữa thì vẫn nói «bỏ sót», nhiều lượt thì nói «chưa kết luận», thoát 4, gọi tên bảng. Tệp nhớ của bản cũ bị coi như không có.
  Soát độc lập sau đó thấy thêm bốn chỗ, đã sửa: có lượt chép trọn ở giữa thì sổ mất dấu vết mà lệnh vẫn nói không dòng nào bị bỏ sót (nay thoát 4); từ điển che đổi sau lượt thì báo lệch oan (nay thoát 3);
  không thấy lượt đang đọc khi công tắc là chép trọn (nay hỏi khoá đồng bộ, thoát 3); mọi dòng của một bảng khác sổ thì báo lệch (nay thoát 4). Phép đo E4, E9 siết thêm các ca này; chữ của sáu tiêu chí không đổi.
- Giới hạn: lệnh so chỉ soi được dòng bị bỏ sót khi đo hai lần trong cùng khoảng giữa hai lượt chép trọn. Lượt chép trọn chạy mỗi đêm và sau lượt hỏng, nên đo mỗi ngày một lần thì thường ra «chưa kết luận».
- Dưới mục tiêu 8 tiêu chí của kit: một kết quả, không gộp được với hàng nào cùng nhóm.
