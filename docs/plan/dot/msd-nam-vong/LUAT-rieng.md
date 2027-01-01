## Luật riêng — Đợt MSD «Năm vòng» (msd-nam-vong)

Gốc đợt: ROADMAP §3 mục 78–80; bản mục tiêu `docs/plan/muc-tieu-tu-dong-hoa-1512.md`; bản rà `docs/plan/ra-sau-moc-msd-1712.md`
§2–§3 (đợt 1 của «Kế hoạch gom theo đợt»); trang tri thức `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md`. Kit Delivery Loop
3.10.0. Đợt chỉ gồm làn Claude; hàng làn thu (BT3, BT12, BT13, ZC7, ZC25, PL40…) đi qua phiên điều phối liên làn tới ZCode.

| Dãy | Hàng (thứ tự) | Mốc | Ghi chú |
|---|---|---|---|
| LL | HT68 → ZC29 → BT5 → BT6 → BT6b | MSD3, MSD5 | **Đường găng của đợt.** ZC29 là gốc sổ lượt chạy; BT5, BT6, BT6b cần cửa sổ 7 ngày log có giờ |
| P1 | HT27 → FR1 → HT7 | MSD5, MSD1 | ba hàng cùng chạm check-freshness, đi tuần tự trong một dãy |
| P2 | NK2 → HT11 → VH3 | MSD1, MSD5 | chuẩn «đủ» của nguồn kho, hết đỏ giả, Ops cloud hiện S03 «Đứt» |
| U1 | GT6 → VH7 → VH5 → VH18 | MSD3, MSD5 | GT6 soát lại kế hoạch trước S3 (GT5 gộp #802, công tắc `gom-tin:hai-tang` vẫn tắt) |
| N1 | NG5 | (MSB) | hàng mang theo của lộ trình cũ, không tính vào thước MSD; ghi cloud cần lời riêng của Mạnh |
| P4 | DO2 | MSD3 | thêm 20/12 theo lời Mạnh; chờ chữ build ở Cổng Đáng; thước lặp căn của vòng đêm |
| P5 | BT9 | MSD4 | thêm 20/12 theo lời Mạnh; chờ chữ build ở Cổng Đáng; số 2 của ADR-0020 (máy đo: 2 tệp) |
| P3 | NG7 | (MSB) | nghỉ theo thẻ khởi tạo |

**Cấu trúc lại 20/12** (Mạnh gõ «Báo GS tạm dừng để cấu trúc lại các dãy đảm bảo vừa giải quyết được mục đích, mục tiêu vẫn tiếp
tục các hạng mục trong lộ trình cũ»; căn cứ bản chốt mục đích, mục tiêu, deliverable của đợt). Hàng đang dở không dừng; chỉ
đổi dãy và thứ tự hàng kế. Không dùng pha `tam-dung` vì pha ấy chặn mọi lượt cấp khoá, kể cả khoá chấm của HT68 trên đường găng.

**Thước xong đợt** (đo trên dữ liệu thật máy thu, không đếm PR gộp):

| # | Thước | Hiện tại | Đích | Hàng |
|---|---|---|---|---|
| 1 | Lượt chạy tra được bằng truy vấn (số 1 của ADR-0020) | 0% | 100% lượt của 18 lịch có sổ, bảy ngày liền; sáu lịch được miễn, tên ở dưới | ZC29 → BT5 → BT6 → ZC36, ZC37, BT31 |
| 2 | Số nguồn có lượt chạy 7 ngày trên trang Thu thập của Ops | 0 | mọi nguồn đang thu | BT6b |
| 3 | Số nguồn báo sai trạng thái «tươi»; số nguồn kho chưa có thẻ «đủ» | chưa đếm | 0; 0 | FR1, NK2, HT11, HT7, VH3 |
| 4 | Đồng bộ cloud hỏng N lượt liền thì check-freshness đỏ và có issue | không | có, tự đóng khi xanh | HT27, VH18, VH5 |
| 5 | Số mã căn S03 cùng người mà nhiều tin | 47 (audit 09–10/11) | 0, hoặc mỗi ca còn lại có lý do | GT6 (đo sau khi bật công tắc) |
| 6 | Số cặp dòng S03 trên Căn giá tốt có bằng chứng cùng căn mà không có lý do để tách (thước khép MS4) | 126 dòng lặp (30/12: thuê 109, bán 17) | 0 cặp | GT21 |

**Sửa thước 1, thêm thước 6, 01/01** (Mạnh gõ ở phiên giám sát 09:08:31 giờ VN, nhận cả năm câu của thẻ ngày mốc; nguyên văn ở ROADMAP §3
mục 86).
- **Thước 1 (câu 5):** tổng 24 lịch. 18 lịch có sổ lượt chạy, tính cả phần ZC36, ZC37, BT31. Sáu lịch được miễn: nhịp S03 (`s03-nhip`) · canh S03
  (`s03-canh`) · dịch vụ nhận bài (`collector-api`) · gửi cảnh báo (`canh-bao-day`) · tự bật cơ sở dữ liệu (`colima-tu-len`) · áp lệnh từ Ops
  (`ops-apply`). Chúng chạy mỗi 1 tới 15 phút, chạy suốt, hoặc chỉ chạy khi cơ sở dữ liệu tắt; máy vẫn theo dõi cả sáu qua launchd.
- **Thước 6 (câu 3):** khép khi còn 0 cặp dòng S03 trên Căn giá tốt có bằng chứng cùng căn mà không có lý do để tách. Thế nào là bằng chứng, thế
  nào là lý do để tách: ghi chú mốc MS4 trong `docs/plan/lo-trinh.json`. Cặp có bằng chứng mà có lý do thì giữ hai dòng, in riêng cạnh số
  (30/12: thuê 15, bán 23). Kèm đọc tay để chắc máy không gom nhầm hai căn khác nhau. Ô «Gom cụm» và câu đếm dòng lặp ngày 30/11 thôi là
  thước khép mốc.

Ngoài đợt, chưa có hàng: chặng «lên cloud» 22–45′ của MSD2; MSD4 mới có BT9, MSD6 chưa có BT11. Hàng làn thu cho MSD1 (BT3, BT21, BT13) đi
qua điều phối liên làn.

### Trước S1 (mọi thợ)
1. Đọc hàng ở `docs/plan/lo-trinh.json` (câu giao, `bat_khi`, `vi_sao`, `vung`), ghi chú mốc MSD của hàng, `AGENTS.md`
   (luật bất biến, phân làn, «Gọi tên việc») và `.claude/rules/` khớp tệp. Không hỏi lại điều đã chốt ở ROADMAP §3.
2. Tên phiên `<dãy>.<mã> <tên ngắn> (<trạng thái>)`; tiêu đề PR `<type>(<scope>): <mã> <tên ngắn> (<slug>)`.
3. Tiếng Việt. Trình duyệt: skill `ego-browser`; không dùng Chrome extension.

### Máy, khoá, DB
- Test chạm DB :5433 chỉ khi giữ khoá `s4`; không thì DB lượt trên M5 (`scripts/ci-test-local.mjs`). Lệnh dài hơn 60′ khởi
  bằng `nohup setsid`, nhật ký ở `~/.local/share/onehub/cham/`.
- `may_phu` (chấm s4 trên M5) chưa bật trong đợt này (cần lời riêng của Mạnh).
- `ghim_lai_chi_dau_hang_gop` BẬT (bước 8 khoá 1, 20/12): đơn ghim lại chỉ được cấp cho dãy đứng đầu hàng gộp, ngay trước
  lượt gộp. Kit 3.10.0 còn lỗ «dãy vừa gộp» (CHANGELOG 3.7.0, Ngoài-12/16 của DP10): `xin ghim-lai` của dãy không giữ khoá
  merge và không có đơn merge bị từ chối «xin merge trước», kể cả khi muốn ghim lại chính hồ sơ vừa gộp. **Cách gỡ:** dãy
  `xin merge` trước, rồi `xin ghim-lai` (đơn được nhận; bên cấp cho qua hồ sơ đã gộp); ghim xong thì `rut merge` nếu không
  còn PR nào cần gộp. Vẫn kẹt thì `yeu-cau khac --chan` gọi tên lỗ này, giám sát cấp tay.
- **Hàng chạm ba phần khung của chặng 2** (BT5, BT6 = điều phối; BT9 = cửa agent): trước S1 đọc `docs/plan/BOI-CANH.md` §3 và trang tri
thức `onehub-invest-tri-thuc:wiki/chu-de/quy-hoach-nen-du-lieu.md`, ghi vào hợp đồng một dòng «đã đọc, áp thế nào»; chỉ dẫn tên trang,
không chép nội dung sang kho này. Vùng tệp khai bằng tên tệp, không khai cả thư mục dùng chung (`pipeline/scripts`, `pipeline/tests`,
`app/tests`). M5 có bốn khe chấm (phu, phu-2, phu-3, phu-4; kit nhận tối đa bốn); lệnh chờ khoá canh đủ bốn khe.

**Máy phụ M5 BẬT** (Mạnh duyệt 20/12 ở thẻ khởi tạo, nguyên văn «bật may_phu (chấm s4 trên M5): có, cả ghim lại, đường nền
  và s4»): đơn `ghim-lai`, `duong-nen`, `s4` có thể được cấp vào khe phụ; kit tự đẩy commit sang M5 và kéo kết quả về, thợ
  không đổi lệnh. Với đơn `s4` ở khe phụ, chỉ bộ suite và eval khai `chay_rieng: true` chạy trên M5; eval song song chạy trên
  Mac mini KHÔNG qua khoá `s4`. Vì vậy **mọi eval chạm DB** (`db-thu.sh`, `DATABASE_URL`, `psql`, `docker exec`,
  `suite-neu-doi`) **phải khai `chay_rieng: true`** trong `evals.yaml` từ S2; giám sát soát ở thẻ Cổng 1. Khe phụ hỏng thì
  lượt tự về Mac mini và chờ khoá như trước. Lượt chấm tay trên M5: hỏi giám sát trước, không chạy khi khe phụ có lượt.
  Commit kết quả của kit trên M5 không qua hook git-secrets (lệnh git tầng thấp): Mạnh chấp nhận 20/12 cho riêng đường này;
  thợ không tự commit trên M5 bằng cách nào khác.
- Cần migration mới → `yeu-cau khac --chan --noi-dung '{"tieu_de":"xin số migration","hang":"<mã>"}'`; không tự lấy số NNN.
- DB local dùng chung với ZCode và launchd: không TRUNCATE/DROP bảng ngoài hàng mình.
- SPL: nguồn gọi bằng mã S0x trong PR, commit, kênh. Tầng A không rời máy.

### Làn
- Tệp làn ZCode (khoá `bao_ve`) không sửa; lỗi tích hợp thật thì `yeu-cau cham-tep --tep …` nêu lý do. `docs/plan/lo-trinh.json`
  chỉ giám sát sửa.
- Lỗi của kit Delivery Loop → báo giám sát (`yeu-cau khac`), không tự sửa kit.

### Gộp
- Thợ không tự gộp trừ khi pha đợt ghi quyền tự merge. Điều kiện: `gh pr checks <số>` xanh TRỌN (kể cả check không bắt
  buộc) trên merge ref + `bash scripts/pre-merge-check.sh <cây> --base origin/main` sạch + (Mạnh ký HOẶC hồ sơ T2
  `machine-cleared`). T3 luôn phải Mạnh ký. Hàng có bước áp DB máy thu hay cloud: đọc hồ sơ áp trước khi gộp.
- Gộp bằng `gh pr merge --merge --match-head-commit <sha>`, rồi `git -C ~/dev/onehub-invest pull --ff-only origin main`.
- Hồ sơ cũ không ghim lại hàng loạt: chỉ ghim khi lưới trước-gộp của một PR gọi tên.

### Mặc-ký (`tro_ly_quyet_dinh.mac_ky`, bật 21/12, HT70)
- `khong_bao_gio` chỉ so VÙNG MÃ. Ký cổng, xoá dữ liệu, gửi tin nhóm, tiền không có vùng mã riêng, nên lưới của chúng là lời khai:
  câu ở bước thiết kế thuộc các việc ấy **luôn hỏi người**, và khai trung thực trong `can_cu` của dòng sổ: `kho_dao: true`; gửi
  tin hay đưa gì ra ngoài kho thêm `"ra_ngoai":true`; tiền thêm `"tien":true`. Không chắc thì khai `kho_dao: true`.
- Câu không khớp loại nào trong danh mục của kit thì để trống `loai_cau`, không gán đại.
- T3 luôn cần Mạnh ở Cổng Phạm vi. Hồ sơ có món mặc-ký mà chưa có chữ ký người ở Cổng Bằng chứng thì người bấm gộp.

### Chờ người
Thợ đứng chờ người thì tự ghi `node <thư mục đợt>/loi/dieu-phoi.mjs yeu-cau can-nguoi --chan --noi-dung '{"tieu_de":"<cần gì>"}'`.
Giám sát gom mọi quyết định cổng thành một bảng năm cột mỗi lần báo Mạnh.
