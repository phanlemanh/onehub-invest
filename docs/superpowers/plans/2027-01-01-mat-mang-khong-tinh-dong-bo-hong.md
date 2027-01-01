# HT115 mất mạng không tính đồng bộ hỏng: kế hoạch thi công

> **Người thi công:** REQUIRED SUB-SKILL: superpowers:executing-plans, một phiên làm lần lượt (Việc 2, 3, 4 cùng sửa một tệp), một phiên mới đọc soát trọn nhánh ở Việc 6. Bước đánh dấu `- [ ]`.

Mạnh duyệt phạm vi 30/12. Hạng T3: kế hoạch này chờ Mạnh duyệt ở Cổng 1.5 rồi mới viết mã.

**Mục tiêu:** đồng bộ cloud đạt lại thì cảnh báo hết đỏ ngay và lượt đầu chỉ gửi phần đổi; cổng soát sau khi ghi tự thử lại khi cloud lỗi nhất thời.

**Cách làm:** `mgmtExec` gắn dấu vào lỗi mạng và lỗi máy chủ; mọi chỗ sau đó đọc dấu, không đoán từ chữ. Cờ chép trọn và phép thử lại dựa trên dấu ấy. Thước đọc câu «chưa gửi gì» ở dòng hỏng rồi đếm theo đợt. Không migration, không DDL, không đổi lịch.

**Công cụ:** Node .mjs, `node --test`, `pg`, cụm PostGIS dùng một lần (`db/db-thu.sh --chay-trong`), bộ dựng hai DB `pipeline/tests/cum-cloud.mjs`.

**Thiết kế:** `docs/superpowers/specs/2026-12-29-mat-mang-khong-tinh-dong-bo-hong-design.md` · **Hợp đồng:** `_acceptance/mat-mang-khong-tinh-dong-bo-hong/contract.md` (11 tiêu chí), `evals.yaml` (14 phép đo).

## Người dùng thấy gì khác

| Người dùng thấy gì khác | Đụng đâu | Phục vụ tiêu chí |
|---|---|---|
| Người trực thấy cảnh báo hết đỏ ngay khi đồng bộ đạt lại; mạng chập chờn từ ba đợt trong 24 giờ thì vẫn đỏ | `scripts/check-freshness.mjs` | AC-1, AC-2, AC-11 (đếm theo đợt) |
| Sau khi mất mạng, dữ liệu mới lên cloud sau khoảng 80 giây thay vì 15 phút | `pipeline/sync-cloud.mjs` | AC-3 (không để cờ oan) |
| Dòng hỏng nói vì sao không tới được cloud và chưa gửi gì | `mgmtExec` | AC-8 (lý do hỏng) |
| Cloud chớp lỗi lúc soát thì lượt vẫn xong; lộ dữ liệu cấm thì luôn bị nêu tên | cổng soát | AC-4 đến AC-7 (thử lại, vi phạm thắng) |

## Ràng buộc chung

- Mốc so: `2b1218f640eb20e842344041611040a43405e9c5`, ghi ở `probes/khoang.txt`, đổi mỗi lần lấy main.
- Không đổi: `buildSwapSql`, `buildDeltaSwapSql`, `chonKieu`, `daLuiChac`, trọn `so-bam-cloud.mjs`, mọi câu SQL của cổng soát và thứ tự của chúng, `LEAK_GATE_TRAN_S = 45`, ngưỡng hai lượt liền, hồ sơ HT85. Chỉ sửa tệp trong danh sách ở thiết kế §7.
- Không sửa chữ ca đã ký nào. Ca mới mang tên `HT115-AC-<n>/<tên>`.
- Test chạm DB chỉ chạy trên M5 hoặc khi giữ khoá `s4`. Trên Mac mini chỉ chạy ba tệp thuần: `scripts/cloud-sync-hong.test.mjs`, `pipeline/sync-cloud.test.mjs`, hai probe `.mjs`.
- Không nạp `sync-cloud.mjs` từ lệnh gõ tay để thử. Không test nào gọi cloud thật; probe bỏ mọi khoá cloud khỏi môi trường.
- Không in tên nguồn, khoá, địa chỉ máy chủ.

## Đọc mã mới thấy, khác thiết kế

1. **Hai ca đã ký của PL22 ghim đúng chữ** `leaks = await Promise.race([leakGate(exec), cat]);` và đòi `leakGate(exec)` có đúng một lần trong thân lượt. Vì vậy danh sách vi phạm chung không truyền bằng tham số thứ hai như thiết kế viết, mà đi kèm chính `exec` (Việc 3). Kết quả người dùng thấy không đổi.
2. **Một chỗ mất cờ mà thiết kế chưa thấy.** Lượt A bị giết trước lúc gửi, chỉ để lại dấu «đang chạy». Lượt B không tới được cloud ngay câu đầu: mã hôm nay xoá dấu ấy nhưng bù bằng cờ. Bỏ cờ mà vẫn xoá dấu thì lượt C không biết A đã chết. Sửa: lượt B chưa ghi dấu của mình thì không xoá dấu (Việc 2).
3. **Nhật ký thêm ba ngày, chạy bằng bản nháp của phép đếm:** 29/12 đỏ 07:40–11:58, 05–07/12 không đổi, ngày xen kẽ đỏ từ phút 81, đúng hợp đồng. Ngày 30/12 lúc 11:16 có thêm một lượt đứt, thành hai đợt trong 24 giờ: cao nhất trọn nhật ký, chưa tới mức ba. Luật hôm nay đã đỏ tám phút vì lượt ấy.
4. Tệp test chạm DB tên `*-pg.test.mjs` không nằm trong `npm test`, nên không cần sửa `pipeline/test-nua.json`.
5. Lỗi mạng ở pha gửi giữ nguyên chữ như hôm nay; câu «chưa gửi gì» chỉ có ở hai pha trước khi gửi.

## Một điều kiện đổi, chờ Mạnh ở Cổng 1.5

Hợp đồng Mạnh duyệt 30/12 có một câu về thứ tự. Giám sát đồng ý đề nghị đổi ngày 01/01; chỉ có hiệu lực khi Mạnh nhận.

| Câu cũ | Câu mới |
|---|---|
| Viết mã sau PL22, NB2, HT107 **và lượt đẩy đầu của NG5**; không làm song song với HT113 vì cùng sửa một tệp. | Viết mã sau PL22, NB2, HT107. **Không chờ lượt đẩy đầu của NG5, và không gộp cùng ngày với lượt ấy**; không làm song song với HT113 vì cùng sửa một tệp. |

Vì sao đổi: PL22, NB2, HT107 đã vào main, còn NG5 danh bạ người lên cloud chưa đẩy lần nào. Lượt đồng bộ 21:22 ngày 01/01 vẫn in «công tắc đang tắt», và bật nó cần lời riêng của Mạnh. Tách ngày gộp để nếu cổng soát đỏ thì biết ngay do hàng nào. Mạnh giữ câu cũ thì HT115 chờ. Mạnh nhận thì sửa câu ấy trong hợp đồng và một dòng sổ quyết định ở commit đầu tiên, trước mọi mã. Không tiêu chí nào đổi.

HT113 đồng bộ cloud không chờ vô hạn còn ở bước phạm vi, chưa có mã, nên không chồng tệp. HT113 viết mã sau khi HT115 gộp.

## Dễ sai mà ít ai thử

| Tình huống | Phải ra | Việc |
|---|---|---|
| Lượt trước bị giết, lượt này không tới được cloud ngay câu đầu | lượt sau nữa chép trọn, nêu `truoc-gui` | 2 |
| Cloud trả 200 nhưng thân là trang lỗi, không phải JSON | không phải «không tới được cloud»: đếm và để cờ như hôm nay | 2 |
| Mạng đứt đúng câu hỏi mã lượt rồi có lại ngay | chính lượt ấy chép trọn, đúng luật HT85, không đổi | 2 |
| Tăng dần đang tắt mà mất mạng | không mở đợt, chỉ luật hai lượt liền | 1 |
| Lỗi 500 mà thân có mã `42501` ở cổng soát sau khi ghi | hỏng ngay, không thử lại, để cờ | 4 |

## Các việc

| # | Việc | Phép đo | Cần DB | Ước | independent |
|---|---|---|---|---|---|
| 1 | Thước đếm theo đợt | E1, E2, E11 | không | ~40 phút | true |
| 2 | Dấu lỗi, dòng hỏng, cờ trước khi gửi | E3, E8 | M5 | ~40 phút | false |
| 3 | Giữ vi phạm đã thấy | E5 (phần trước khi gửi) | M5 | ~20 phút | false |
| 4 | Cổng soát thử lại, không được trả lời kịp, đường riêng PL22 | E1b, E4, E5, E6, E7 | M5 | ~60 phút | false |
| 5 | Phép đo phạm vi, tài liệu, hồ sơ áp | E9a, E10 | không | ~30 phút | false |
| 6 | Đọc soát, PR nháp, chấm | mọi phép đo | M5 | 3–5 giờ, phần lớn là máy chạy | false |

Các số giờ là ước, chưa đo. Phép dài nhất là E9b (trần khai 180 phút) và E9c (90 phút). Việc 2, 3, 4 cần một lượt M5 ngắn mỗi việc; xin giám sát khe trước khi chạy.

---

### Việc 1: thước đếm theo đợt

**Tệp:** sửa `scripts/check-freshness.mjs` (hằng ở dòng 81, `dungLuot`, `demTangDanHong`, `xetCloudSync`, `dongCloudSync`, chú thích đầu tệp); ca mới trong `scripts/cloud-sync-hong.test.mjs`; tạo `scripts/fixtures/dong-bo-tang-dan/cloud-sync-2912.txt`, `cloud-sync-0507.txt`, `cloud-sync-khong-toi.txt`; tạo `probes/khoang.txt`, `probes/thuan.sh`.

**Giao diện:**
- Nhận từ Việc 2 (chữ cố định): dòng hỏng kết bằng `chưa gửi gì`.
- Tạo: `demDotDut(luot, now = new Date()) → { soLuot, soDot }`; lượt có thêm `khongToi: true`; `CLOUD_SYNC_MAC_DINH.dotDut = 3`; kết quả `xetCloudSync` thêm `dotDut: { soLuot, soDot }` chỉ khi `soLuot > 0`.

- [ ] **Bước 1: fixture.** Rút từ nhật ký máy thu (chỉ đọc) đúng năm loại dòng thước đọc: dấu mở job, `sync bắt đầu`, `kiểu đặt`/`kiểu lượt`/`đổi kiểu`, `SYNC FAIL`, `JOB STEP … sync-cloud`. Thân lỗi `mgmt <mã>: …` cắt còn mã. Ba đoạn: 29/12 05:00–20:25, 05/12 17:00 tới 07/12 01:00, và mọi lượt trong 24 giờ quanh từng lượt không tới được cloud tới 29/12. Soát tên nguồn trước khi commit.
- [ ] **Bước 2: ca đỏ.** `HT115-AC-1` phát lại hai đoạn từng phút; `HT115-AC-2` mười một ca; `HT115-AC-11` ngày xen kẽ cộng bảng mười một ca. Giá trị lấy nguyên từ `expected` của E1, E2, E11. Câu kiểm chính:

```js
assert.deepEqual(khoangDo(that, doan2912), [["07:40", "11:58"]]);
assert.deepEqual(that.demDotDut(that.dungLuot(muoiBonLuotRoiDat), NOW), { soLuot: 14, soDot: 1 });
assert.equal(phutDoDau(that, ngayXenKe), 81);
assert.match(that.dongCloudSync(haiDot), /^Đồng bộ cloud: ổn — .*; 2 lượt không tới được cloud trước khi gửi trong 24 giờ, 2 đợt$/);
```

- [ ] **Bước 3:** `node --test --test-name-pattern='^HT115-' scripts/cloud-sync-hong.test.mjs` → đỏ vì chưa có `demDotDut`.
- [ ] **Bước 4: viết mã.** Lượt là `khongToi` khi dòng `SYNC FAIL` ở pha `catalog` hay `gate` kết bằng `chưa gửi gì`, hoặc là dòng cũ `SYNC FAIL [catalog] <giờ>: fetch failed` trọn dòng. `demTangDanHong` thêm vế `!l.khongToi`. `demDotDut` đi theo thứ tự lượt đã kết thúc tới `now`: chỉ `ma === 0` cắt đợt; chỉ đếm lượt `tang-dan` có `khongToi` kết thúc trong 24 giờ; đợt được tính khi có ít nhất một lượt như thế. Hai chuỗi ` && l.pha !== "stage"` và ` || tangDanHong >= CLOUD_SYNC_MAC_DINH.tangDanHong` phải còn đúng một lần.
- [ ] **Bước 5: chiều đỏ.** Bằng `napDotBien` có sẵn: bỏ mức đợt; đếm lượt thay đợt; miễn cả pha danh mục; miễn mọi dòng có `fetch failed`; miễn luật hai lượt liền.
- [ ] **Bước 6:** `probes/thuan.sh HT115-AC-<1|2|8|11>` theo khuôn `probes/db.sh` của HT85: danh sách tên ca viết trước, thiếu ca hay có ca bỏ qua thì đỏ. Chạy trọn `node --test scripts/cloud-sync-hong.test.mjs` → 0 đỏ. Commit.

### Việc 2: dấu lỗi, dòng hỏng, cờ trước khi gửi

**Tệp:** sửa `pipeline/sync-cloud.mjs` (`PhaseError`, `mgmtExec`, `hongDeLaiCo`, chỗ bắt lỗi của `syncOnce`, chỗ bắt lỗi pha danh mục trong `chayLuot`); `pipeline/tests/cum-cloud.mjs` (máy chủ giả); ca thuần trong `pipeline/sync-cloud.test.mjs`; tạo `pipeline/sync-cloud-khong-toi-pg.test.mjs`, `probes/db.sh`.

**Giao diện, Việc 3 và 4 dùng:**
- Lỗi từ `mgmtExec` mang `khongToi: "<MÃ>"` (mã của `cause.code` khi khớp `^[A-Z][A-Z0-9_]+$`, không thì `"không rõ"`) khi `fetch` ném hay thân trả lời đứt giữa chừng; mang `loiMayChu: <số>` khi 429 hay 5xx mà thân không có SQLSTATE. Thân không phải JSON thì không dấu.
- `loiTruocGui(pha, e) → PhaseError`: có `khongToi` thì chữ là `fetch failed — không tới được cloud (<MÃ>), chưa gửi gì` và giữ `khongToi`; không thì như hôm nay.
- `mayChuGia(kieu) → { url, fetchImpl, dong() }` trong `cum-cloud.mjs`, `kieu`: `tu-choi`, `het-gio`, `chung-chi`, `cat-giua`, nghe ở `127.0.0.1`. Đã thử trên Node 24 của máy này: bốn mã ra là `ECONNREFUSED`, `UND_ERR_HEADERS_TIMEOUT`, `CERT_HAS_EXPIRED`, `UND_ERR_SOCKET`. Chứng chỉ hết hạn sinh lúc chạy bằng `/usr/bin/openssl ca -startdate -enddate`, không để khoá trong kho.

- [ ] **Bước 1: ca đỏ thuần** `HT115-AC-8`: bốn kiểu trên cộng tên miền `.invalid` (`ENOTFOUND`) đi qua `mgmtExec` và `runMain`; đầu ra có đúng mã, có `chưa gửi gì`, 0 địa chỉ IP, 0 tên máy chủ, 0 khoá thử; thân 200 là HTML thì không có `chưa gửi gì`. Đưa nhật ký cũ và mới cho bốn bộ đọc (lệnh đo nhịp, thước 24 giờ, kho cảnh báo, đuôi nhật ký vận hành): số lượt, pha, kết luận trùng nhau.
- [ ] **Bước 2: ca đỏ trên DB** `HT115-AC-3`: tám ca bốn kiểu × hai pha, 14 lượt liền, cờ có sẵn, cột cấm, 429, lỗi không dấu, bị giết, dòng bị xoá tay, như `expected` của E3. Thêm ca `giet-roi-dut`: lượt bị giết để lại dấu, lượt kế không tới được cloud ngay câu đầu, lượt sau phải là `tron` với `lượt trước hỏng ở pha truoc-gui`.
- [ ] **Bước 3: viết mã.** `hongDeLaiCo` trả `false` khi `e.khongToi`. Sau `danhDauChay` thành công thì `khoa.dau = true`; chỗ bắt lỗi của `syncOnce` bỏ `boDauChay` khi `e.khongToi && !khoa.dau`. Không đổi câu nào khác ở pha danh mục.
- [ ] **Bước 4:** `node --test pipeline/sync-cloud.test.mjs` xanh trên Mac mini; `probes/db.sh HT115-AC-3` xanh trên M5. Chiều đỏ: bỏ cờ cho cả pha danh mục; xoá cờ cũ; luôn xoá dấu «đang chạy». Commit.

### Việc 3: giữ vi phạm đã thấy

**Tệp:** sửa `pipeline/sync-cloud.mjs` (`leakGate`, `dongNguoiLeaks`, `piiColumnLeaks`, `anonReadable`, `gatePii`, `gateAnon`); ca trong `pipeline/sync-cloud-khong-toi-pg.test.mjs`.

**Giao diện, Việc 4 dùng:** `kemViPham(exec) → exec'` là hàm gọi lại `exec` y nguyên `(sql, opts)` và mang `exec'.viPham = []`. `thay(exec, leaks, ...v)` ghi `v` vào `leaks` và vào `exec.viPham` nếu có. Mỗi hàm soát ghi bằng `thay` đúng chỗ hôm nay gọi `leaks.push` cho vi phạm của chính nó; chỗ gộp kết quả của hàm con giữ `leaks.push(...)`, nên mỗi tên có một lần ở cả hai danh sách. Gọi bằng `exec` trần thì kết quả như hôm nay.

- [ ] **Bước 1: ca đỏ** `HT115-AC-5/truoc-gui-cot-cam-roi-dut` và `/truoc-gui-dong-may-thu-roi-dut`: `SYNC FAIL [gate]` có `LEAK GATE FAIL (trước khi gửi)` và tên, không có `chưa gửi gì`, có cờ, lượt kế `tron`.
- [ ] **Bước 2: viết mã.** `gatePii(exec)`, `gateAnon(exec)` giữ nguyên chữ ký và lời gọi; bên trong bọc `kemViPham`, bắt lỗi thì xét `viPham` trước: khác rỗng thì ném lỗi vi phạm, rỗng thì ném `loiTruocGui("gate", e)`.
- [ ] **Bước 3:** hai ca xanh; `probes/db.sh` chạy thêm `pipeline/sync-cloud-danh-ba-nguoi.test.mjs` xanh nguyên văn. Chiều đỏ: chỉ sửa `leakGate`, để nguyên `piiColumnLeaks`. Commit.

### Việc 4: cổng soát thử lại

**Tệp:** sửa `pipeline/sync-cloud.mjs` (mục «6. leak gate» của `chayLuot`, `hongDeLaiCo`, nhánh `vao.rieng` của `syncOnce`); ca trong `pipeline/sync-cloud-khong-toi-pg.test.mjs`.

**Giao diện:** hằng `SOAT_LAI_CHO_S = [2, 4]`; `PhaseError` mang `chuaSoat: true` khi cổng soát không được trả lời kịp; `hongDeLaiCo` trả `false` khi `e.chuaSoat`; nhánh `rieng` chỉ gọi `ghiHong` khi `!e.chuaSoat`. `moc.choSoat(giay)` là lối thử để ca chạy nhanh.

Luật của một lượt soát, theo đúng thứ tự:

| Câu soát kết thúc bằng | Làm gì |
|---|---|
| `viPham` khác rỗng, dù có lỗi, quá hạn hay trần cắt | hỏng ngay: `LEAK GATE FAIL (sau tráo): <tên>`, để cờ, không thử lại |
| sạch | xong |
| `khongToi` hay `loiMayChu`, còn lần thử | in `  WARN cổng soát lần <k>/3 không được trả lời (<mã>), thử lại sau <s> s`, chờ, chạy lại trọn bộ |
| như trên, hết ba lần | `đã ghi, chưa soát được: <lý do>`, `chuaSoat` |
| trần 45 giây, hay mã `57014` | như trên, không thử lại |
| lỗi khác (có SQLSTATE, hay không dấu) | như hôm nay: hỏng, để cờ |

Khung buộc phải giữ vì hai ca PL22 ghim chữ; `exec` ở đây là tham số che biến ngoài:

```js
const motLanSoat = async (exec, cat) => {
  let leaks;
  leaks = await Promise.race([leakGate(exec), cat]);
  return leaks;
};
```

`cat` là một hẹn giờ 45 giây cho cả ba lần; lúc chờ cũng đua với `cat`. Lý do khi `khongToi`: `fetch failed — không tới được cloud (<MÃ>)`, không có `chưa gửi gì`.

- [ ] **Bước 1: ca đỏ** `HT115-AC-4`, `-5` (chín ca còn lại), `-6`, `-7`, `-1` (E1b), đúng `expected` của từng phép đo. Câu kiểm chính: số lần chạy bộ câu soát 3, 3, 1, 1 ở AC-6; không lỗi thì số lời gọi bằng mốc; thêm ca 500 mang `42501` chạy đúng một lần, có cờ.
- [ ] **Bước 2: viết mã** theo bảng trên.
- [ ] **Bước 3:** `probes/db.sh HT115-AC-<1|4|5|6|7>` xanh trên M5. Chiều đỏ: sáu bản sao nêu ở E4, E5, E6, E7.
- [ ] **Bước 4:** `probes/db.sh da-ky` → mười tệp đã ký 0 đỏ, 0 bỏ qua. Phải xanh nguyên văn: `HT85-AC-4/pha`, `PL22-AC-6/soat-sau-ghi`, `PL22-AC-5/ban-pha`, `PL22-AC-5/tinh`. Commit.

### Việc 5: phạm vi, tài liệu, hồ sơ áp

**Tệp:** tạo `probes/pham-vi.mjs`, `probes/tai-lieu.mjs`, `ap.md`; sửa `docs/ops/runtime-map.md` (ba dòng mới người trực sẽ gặp: «chưa gửi gì», «chưa soát được», «đợt»), `docs/ROADMAP.md` §2.

- [ ] **Bước 1:** `pham-vi.mjs` chỉ đọc chữ qua `git show`, không nạp `sync-cloud.mjs`; mười bản cấy đỏ có tên; cây tạm lấy thêm một commit main thì vẫn xanh.
- [ ] **Bước 2:** `ap.md` đủ năm mục. Lệnh áp là gộp vào main rồi giám sát kéo main về checkout chính **ngay sau khi một lượt đồng bộ vừa xong**; lịch đồng bộ vẫn chạy bình thường, không dừng; mã mới có hiệu lực ở lượt kế. Trước khi kéo, xác nhận nhật ký có dòng kết của lượt vừa xong và chưa có lượt mới mở; đẩy riêng tin S03 đang chạy thì chờ nó xong. Không kéo cùng ngày với lượt đẩy đầu của NG5. Sao lưu: không dữ liệu nào đổi, ghi mã lượt và cờ trong sổ trước khi gộp. Lùi: hoàn lại commit gộp; sổ và cloud không cần sửa. Kiểm sau: ba lượt đầu, xem kiểu lượt, mã thoát, dòng thước. `tai-lieu.mjs` đỏ khi xoá từng mục.
- [ ] **Bước 3:** hai probe xanh trên Mac mini; `product-map.mjs --check` khớp. Commit.

### Việc 6: đọc soát, PR nháp, chấm

- [ ] Một phiên mới đọc soát trọn nhánh, chú ý ba chỗ: vi phạm có thể bị che không, cờ có thể mất không, dòng hỏng có lộ địa chỉ không. Sửa lỗi thật tìm thấy.
- [ ] Soát tên nguồn, đẩy nhánh, mở PR nháp `fix(pipeline): HT115 mất mạng không tính đồng bộ hỏng (mat-mang-khong-tinh-dong-bo-hong)`, chờ CI.
- [ ] Đặt `status: implemented`, xin khoá `s4` trên M5, chấm trọn 14 phép đo. E9b cần bản chép DB máy thu còn mới trên M5.
- [ ] Thẻ Cổng Bằng chứng gửi Mạnh. Ghim lại hồ sơ khác làm theo lệ của kho ở lúc gộp.

## Điểm khó đảo và đường lùi

- Kéo main về máy thu là có hiệu lực ở lượt đồng bộ kế. Lùi bằng một commit hoàn lại; không dữ liệu nào phải sửa.
- Rủi ro lớn nhất là bỏ cờ nhầm: cloud lệch mà lượt kế không biết. Ba lớp vẫn giữ: so mã lượt, so số dòng từng bảng, lượt chép trọn 03:00 mỗi ngày.
- Lượt chấm đỏ thì sửa trong nhánh, chấm lại; trần ba vòng của kit.
