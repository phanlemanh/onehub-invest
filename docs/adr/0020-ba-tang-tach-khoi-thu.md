# ADR-0020: Kiến trúc ba tầng; khối thu thành kho riêng sau khi đầu ra được chuẩn hoá

Ngày: 2026-12-15 · Trạng thái: **accepted** (Mạnh chốt sáu câu trong ngày 15/12 ở phiên «Refactor onehub-invest repo», giờ UTC:
khoảng 01:48Z «Chỉ bất động sản trước»; khoảng 02:04Z «Chốt, ghi vào»; khoảng 02:18Z «Theo khuyến nghị») · Liên quan: ADR-0003
(tách kho thu, 17/10), ADR-0007 (SPL), ADR-0012 (agent trong kho chính), ROADMAP §3 mục 61 (thang tự chủ) và mục 77 · Việc:
chưa có mã · tên ngắn «quy hoạch nền dữ liệu».

## Bối cảnh

Lời nền của Mạnh (10/12): khối thu độc lập; dữ liệu từ thu tới phân loại, làm giàu chạy tự động; một hệ API cho các kênh; hai
cổng Invest và Ops; agent giữ vai chính trong vận hành và đường ống.

Lời của Mạnh về khối thu (15/12): «thu biến đổi thường xuyên còn các hạng mục còn lại ít thay đổi. Chỉ cần output đầu ra của
thu chuẩn hoá thì nên tách biệt.»

Hiện trạng đo trên `main` tại `e6915e95a` (15/12):

- Khối thu chưa gom về một chỗ: sáu tệp thu và chín tệp nạp nằm trong `pipeline/`; bảy lệnh chạy hằng ngày, bốn lệnh nối bước
  thu với bước chế biến trong cùng một tệp.
- Bước sau chạy vì nó đứng sau trong một tệp lệnh. Không có sổ lượt chạy trong cơ sở dữ liệu.
- Gọi model chưa qua một cửa: bốn tệp chạy thật trong đường ống gọi model ngoài bộ chạy của `agent/`.
- Hợp đồng dữ liệu giữa khối thu và đường ống (`collector/docs/DATA-CONTRACT.md`) là tài liệu cho người đọc; chưa có bản máy
  kiểm, chưa có test hợp đồng; việc kiểm `schemaVersion` rải ở 62 tệp.
- Test của cổng nhập mã đường ống ở 187 chỗ trong 85 tệp. Lúc chạy thật, nhập mã chéo giữa các khối chỉ có 20 chỗ.

## Quyết định

1. **Ba tầng, ba phần khung cắt ngang.** Phạm vi là dữ liệu bất động sản.

   ```
   SẢN PHẨM      API dữ liệu  ·  cổng Invest  ·  cổng Ops
                      ▲ hợp đồng đọc: bảng và view tính sẵn
   ĐƯỜNG ỐNG     nạp → chuẩn hoá → phân loại → làm giàu → khớp căn → chỉ số
                      ▲ snapshot + manifest
   THU           khung thu + bộ nối nguồn S01–S17

   cắt ngang:    điều phối  ·  cửa agent  ·  sổ nguồn
   ```

   - **Điều phối** là luật xác định: sổ lượt chạy và hàng việc nằm trong cơ sở dữ liệu đang có (luật 11). Agent không xếp lịch.
   - **Cửa agent** là đường duy nhất để gọi model: chọn model theo loại việc, trần tiền, sổ lời gọi, nấc tự chủ. Agent phát biểu
     kèm căn cứ; phát biểu vào lớp chờ hay tự áp do luật và nấc quyết (luật 7, mục 61).
   - **Sổ nguồn** giữ cả quyền dùng của từng nguồn (được lên cổng, được ra API, chỉ hiệu chuẩn) thành dữ liệu.

2. **Luật ranh giới đích** (hôm nay chưa rào; rào máy bật ở chế độ chỉ đo trước):

   | Tầng | Được dùng | Không được |
   |---|---|---|
   | Thu | khung thu, sổ nguồn (chỉ đọc) | nhập mã của đường ống; ghi bảng của đường ống |
   | Đường ống | snapshot + manifest, cửa agent | nhập mã của sản phẩm |
   | Sản phẩm | hợp đồng đọc | nhập mã của đường ống; đọc bảng nạp thô; ghi bảng của đường ống |
   | Agent | cửa agent | gọi model ngoài cửa; ghi thẳng bảng chính |

   Hai dòng Sản phẩm và Agent lấy từ bảng Mạnh chốt (chữ «nền» của bảng gốc viết thành «đường ống» cho khớp ba tầng); hai dòng
   Thu và Đường ống suy từ quyết định 3.

3. **Điểm cắt của khối thu là «sau snapshot, trước nạp».** Đầu ra của khối thu là snapshot bất biến kèm manifest. Bước nạp vào
   cơ sở dữ liệu thuộc đường ống. Bảng phân làn trong `AGENTS.md` sửa theo khi làm chặng 2, không sớm hơn.

4. **Khối thu thành kho riêng, sau khi đầu ra được chuẩn hoá.** Bốn việc làm trước khi dời:

   1. Chốt điểm cắt (quyết định 3).
   2. Hợp đồng thu thành bản máy kiểm được, có test ở hai phía: bên thu chỉ ghi thứ hợp lệ, bên đường ống đọc được mọi phiên bản
      hợp lệ.
   3. Hợp đồng chỉ thêm, không sửa nghĩa cũ. Bên thu ra phiên bản mới mà đường ống chưa phải đổi ngay.
   4. Cắt đôi lệnh chạy hằng ngày: khối thu dừng ở «đã ghi snapshot»; đường ống tự chạy khi thấy snapshot mới.

   Sau đó mới dời `collector/`, sáu tệp thu đang ở `pipeline/` và lịch thu sang kho riêng, giữ lịch sử. Xong khi một thay đổi
   của khối thu đi từ nhánh tới máy thu mà không qua cổng của kho sản phẩm, và bộ kiểm hợp đồng ở hai kho cùng xanh trên
   snapshot thật của mọi nguồn đang thu.

5. **Kho chính giữ công khai tới khi CI chạy được trên máy nhà, rồi về riêng tư.** Trong lúc chờ, tài liệu chiến lược không đẩy
   lên kho này. ROADMAP §2.1 và §3 mục 3 ghi «private» là chữ cũ: kho công khai trên GitHub từ cuối tháng 10.

6. **Thứ tự.** Hai chặng: (1) ghi quyết định (ADR này, ROADMAP §3 mục 77); (2) ba mối nối là sổ lượt chạy, cửa agent, sổ nguồn,
   cùng bốn việc chuẩn hoá ở quyết định 4, kết bằng việc dời khối thu. Chặng 2 vào lộ trình sau khi đường găng hiện tại khép,
   qua cắt lượt; phần chỉ thêm tài liệu và rào chỉ đo được làm sớm hơn.

**Sáu số của chặng 2** (đo trước, đo sau, cùng lệnh):

| Số | Hôm nay | Đích |
|---|---|---|
| Lượt chạy tra được bằng truy vấn (nguồn, bước, kết quả, thời lượng) | 0% | 100% lượt của nguồn đã chuyển |
| Tệp chạy thật gọi model ngoài cửa agent | 4 | 0 |
| Tệp thu nằm ngoài khối thu | 6 | 0 |
| Nhập mã thật giữa các khối trái bảng luật | 20 | 0, bảng luật chốt trước |
| Hợp đồng thu có bản máy kiểm và test ở cả hai phía | chưa có | có, cho mọi nguồn đang thu |
| Lệnh hằng ngày nối bước thu với bước chế biến trong cùng một tệp | 4 | 0 |

## Lời này KHÔNG phủ

Mỗi việc cần lời riêng của Mạnh lúc làm:

- Tạo kho thu mới, và kho đó công khai hay riêng tư.
- Đổi lịch chạy trên máy thu (plist launchd) và mọi khởi động lại dịch vụ nền.
- Sửa bảng phân làn trong `AGENTS.md`.
- Đổi chế độ kho chính sang riêng tư; dựng máy chạy CI.
- Cắt việc của chặng 2 vào `docs/plan/lo-trinh.json`.

Không luật an toàn nào đổi: luật 1 (snapshot bất biến), luật 6 (tầng A), luật 7, luật 8 giữ nguyên. Không nấc tự chủ nào được
nâng.

## Lối đã bỏ

- **Tách khối thu ngay, trước khi chuẩn hoá đầu ra.** Hợp đồng dữ liệu còn đổi khoảng mỗi tuần một lần và chưa có bản máy
  kiểm; tách lúc này là mỗi lần đổi phải sửa hai kho đúng thứ tự. Khối thu từng tách theo ADR-0003 (17/10) rồi gộp lại ngày
  22/10, lý do gộp không được ghi.
- **Tách vì kho đã công khai.** Lý do này không đứng: tách khối thu chỉ đổi được chế độ của mã thu viết từ nay về sau, không
  đổi được phần còn lại của kho và lịch sử đã công khai. Lý do đứng được là nhịp đổi khác nhau (xem «Số đo»).
- **Tách hai cổng Invest và Ops thành hai ứng dụng.** Chưa có số đo nào đòi; `docs/architecture/portals.md` ghi «chỉ tách khi
  có từ hai vai thật».
- **Một gói hợp đồng chung cho mọi khối.** `data-api/` được đẩy nguyên ra kho công khai nên phải tự đứng; hợp đồng API sống
  trong `data-api/`.
- **Dựng lại nền trước rồi mới chuyển sản phẩm sang.** Đóng băng sản phẩm đang chạy; trái luật 11.

## Số đo

Ba mươi ngày, 15/11–15/12.

| Điều đo | Số | Đọc ra |
|---|---|---|
| Lượt vào `main` có đổi mã | 223 | |
| trong đó chạm khối thu | 33 | đường ống 117, cổng 85, `db/` 44, `data-api/` 36 |
| Commit trên các nhánh `zcode/*` chưa có trong `main` | 241, trên 51 nhánh | khối thu đổi nhanh ở nơi nó được làm |
| Nhánh `zcode/*` có tệp khớp nguyên vẹn với `main` | 0 trên 51; 33 nhánh không tệp nào khớp | việc thu vào kho chính chậm (thước thô) |
| Commit làn thu chạm mã thu mà không chạm phần sau | 145 trên 165 | mã thu ít dính phần sau |
| Lượt thu vào `main` kéo theo đường ống, `db/` | 19 và 6 trên 33 | chỗ dính nằm ở khâu tích hợp |
| Lượt đổi hợp đồng dữ liệu | 4 trong 30 ngày, 13 từ 22/10 | đầu ra chưa ổn định |

Thước «khớp» thô: việc thu thường được làm lại trên nhánh khác khi tích hợp, và `main` đổi tiếp sau đó, nên 33 là cận trên của
số nhánh chưa vào. Chưa kiểm: việc thu vào `main` chậm vì khâu soát, vì cổng, hay vì làm lại khi tích hợp.

```bash
# lượt vào main và tệp mỗi lượt đổi (rồi xếp tệp vào khối)
git log origin/main --first-parent --since=2026-11-15 --format=%H | while read h; do git diff --name-only $h^1 $h; done

# commit trên nhánh làn thu chưa có trong main
git log --remotes='origin/zcode/*' --not origin/main --since=2026-11-15 --no-merges --name-only

# lượt đổi hợp đồng dữ liệu
git log origin/main --format=%cs -- collector/docs/DATA-CONTRACT.md
```

## Hệ quả

- **ADR-0003** được nối lại ở phần tách kho thu, với điều kiện mới: tách sau khi đầu ra có bản máy kiểm.
- **ADR-0012** giữ: agent ở kho chính. Bộ chạy agent là phần khung (cửa agent); các việc agent cụ thể thuộc đường ống.
- **Làn thu hẹp lại sau khi tách.** Trong 30 ngày, 40 trên 205 commit có đổi mã của làn thu không đụng mã thu (nạp, lệnh hằng
  ngày, đường ống). Phần việc đó thuộc làn nào là nội dung của lần sửa bảng phân làn.
- **Khối thu vẫn phải biết «nguồn này có được thu không».** Hôm nay nó hỏi cơ sở dữ liệu; sau khi tách đây là điểm hợp đồng
  thứ hai, thiết kế ở chặng 2.
- **Cổng nghiệm thu và lộ trình** hiện suy trạng thái việc từ hồ sơ trong một kho. Việc của kho thu ghi ở đâu do giám sát xếp.
- **Hàng đang làm ăn khớp với chặng 2, không làm lại:** NB1–NB13 (người ở biên, nấc, lớp chờ) · PL31b (sổ cuộc gọi AI) · ZC29
  (dòng `JOB STEP` có giờ) · TV18 (lịch thu trên Ops).
- **Rủi ro lặp lại vòng 17/10 → 22/10** (tách rồi gộp). Thứ giữ là bốn việc ở quyết định 4: thiếu bản máy kiểm của hợp đồng
  thì không dời.
