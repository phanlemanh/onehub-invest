# PB41 đường tìm dự án cho Inventory — chặng A: đưa phần đã có lên vnre.io

Sau chặng này Inventory đọc trọn được danh sách dự án qua `vnre.io`: mã, tên, phường, số toà, thông tin công khai. **Chưa có** tỉnh,
tên khác, số căn, trạng thái và phần đổi; những thứ đó là chặng B, sau khi PB41 gộp.

Mỗi dòng gõ là một lời riêng của Mạnh. Phiên Claude chỉ làm đúng bước vừa được gõ.

| Bước | Việc | Ai làm | Dòng gõ |
|---|---|---|---|
| A1 | Đặt khoá danh bạ cho bản thật và bản mẫu | Mạnh bấm trên Vercel | không cần gõ, bấm là lời |
| A2 | Đẩy riêng phần data-api ra kho công khai, Vercel tự dựng lại | phiên Claude | `Cho đẩy data-api lên vnre.io, chỉ phần data-api` |
| A2b | Kiểm và chụp danh sách mã dự án | Mạnh chạy một khối lệnh (khoá thật chỉ Mạnh giữ) | — |
| A3 | Nâng DB bản mẫu | phiên Claude | `Cho nâng DB bản mẫu sandbox.vnre.io` |
| A4 | Cấp khoá thật cho Inventory | Mạnh bấm trên Ops | bấm là lời |
| A5 | Cấp khoá thử cho Inventory | phiên Claude hoặc Mạnh | `Cho cấp khoá thử bản mẫu cho Inventory` |

Đường ngắn nhất tới bản thật là **A1 → A2 → A2b → A4**. A3 và A5 chỉ thuộc bản mẫu.

> **Không chạy trọn `/sync-public`.** Lệnh ấy đẩy cả phần app. Ngày 15/12 Mạnh đã chọn «Chỉ đẩy data-api», và lý do còn nguyên: kho
> app công khai đang giữ bản thay thế cho ba tệp trong `app/src/lib` (quản trị kênh nhóm, `ops-queries`, `collections-queries`), mà
> `tools/public-overlay` trên main chỉ có `db.ts`. Chạy trọn sẽ ghi đè ba bản thay thế bằng mã thật, và đẩy thêm mã ReUI Pro mà Mạnh đang hoãn quyết.

## A1 — Khoá danh bạ trên Vercel

Thiếu khoá thì `/v1/projects` và `/v1/properties` trả 503. Đặt trước A2, vì biến chỉ có hiệu lực ở lần dựng kế.

1. Trên Mac mini, chép khoá máy thu vào bộ nhớ tạm (không hiện ra màn):

   ```bash
   (. ~/.oneinvest/danh-ba.env && printf %s "$DANH_BA_HMAC_KEY" | pbcopy)
   ```

2. Vercel → `vnre-data-api` → Settings → Environment Variables → thêm `DANH_BA_HMAC_KEY`, môi trường **Production**, dán giá trị.
3. Vercel → `vnre-data-api-sandbox` → cùng tên biến, giá trị là khoá mẫu công khai `vnre-sample-directory-key`. Không dán khoá máy thu.
4. Vercel → `vnre-data-api` → Deployments: ghi lại mã của dòng «Current». Đó là chỗ lùi của A2.
5. Xoá bộ nhớ tạm:

   ```bash
   printf '' | pbcopy
   ```

**Kiểm sau:** hai project đều hiện tên `DANH_BA_HMAC_KEY` ở Production. Khoá dán đúng hay sai thì A2b kiểm. **Lùi:** xoá biến.

## A2 — Đẩy data-api

Cùng cách lượt 15/12: một commit ảnh chụp đặt lên đầu kho công khai, không đẩy ép, không đụng kho app. Phiên Claude chạy hai khối.

Khối 1 dựng ảnh chụp, chưa đẩy gì:

```bash
PUB=https://github.com/phanlemanh/vnre-data-api.git
git fetch -q origin main && MAIN=$(git rev-parse 'FETCH_HEAD^{commit}') && CAY=$(git rev-parse "$MAIN:data-api") \
  && git fetch -q "$PUB" main && CHA=$(git rev-parse FETCH_HEAD) \
  && ANH=$(git commit-tree "$CAY" -p "$CHA" -m "VNRE Data API 0.2.0 — $(date -u +%Y-%m-%d)") \
  && git update-ref refs/sync-public/day-pb41a "$ANH" \
  && echo "main $MAIN · cây data-api $CAY · cha $CHA · ảnh chụp $ANH" && git diff --stat "$CHA" "$ANH" | tail -1
```

So trước khi đẩy: cây data-api là `f084d64b3…` và 28 tệp đổi như lượt soát dưới. **Khác thì dừng và soát lại**, vì main đã có việc khác.

Khối 2 đẩy:

```bash
git push https://github.com/phanlemanh/vnre-data-api.git refs/sync-public/day-pb41a:refs/heads/main
```

**Kiểm sau** (không cần khoá). Dòng đầu phải khác 0 khi bản mới đã lên; hôm nay là 0:

```bash
curl -s https://vnre.io/openapi.json | grep -c '"/v1/projects"'
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://vnre.io/health
```

**Đã làm 21/12** (Mạnh gõ «Cho đẩy data-api lên vnre.io, chỉ phần data-api», rồi «đã đặt xong» cho A1): kho công khai `2aca8a988` → `7403a153d`,
cây `f084d64b3`. Hai project dựng xong từ `7403a153d`: bản thật `dpl_52iSWzaP3D8L4z2Rqi7gaG7gwRcw`, bản mẫu `dpl_2mtjnvjJzWozZkM9RmFS3GnKp2Gk`. `/health` 200, `/docs` 200,
`/openapi.json` có `/v1/projects`, gọi không khoá trả 401. Bản trước để lùi: thật `dpl_Emm5NB9VozwXkkw53Xv7xRDta2ra`, mẫu
`dpl_5Nk6UYCMicYauTgMyLza6KGevETp`.

**Lùi:** Vercel → Deployments → bản đã ghi ở A1 → «Promote to Production». Kho công khai không cần lùi.

**Biết trước:** bản mẫu dùng chung kho nên cũng dựng lại. Từ lúc ấy tới khi A3 xong, hai đường danh bạ của `sandbox.vnre.io` trả 503;
các đường khác không đổi.

## A2b — Kiểm và chụp mã (ngay sau A2)

458 trong 706 dự án chỉ có mặt nhờ còn tin rao, nên mã giao ra hôm nay có thể vắng ngày mai. Tệp chụp này giúp sổ của chặng B giữ chúng.

Mạnh chạy trong một tab terminal trên Mac mini, dán khoá thật khi được hỏi (chữ không hiện ra):

```bash
bash ~/dev/onehub-invest/.claude/worktrees/pb41-tim-du-an-7b900a/_acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh
```

Đạt khi có ba dòng `ĐẠT` và dòng `đã ghi 706 mã`:

- `đọc trọn`: số mã khác nhau bằng tổng.
- `số dự án`: 706 ±1%. Tờ áp cũ của DN8 ghi 564; số ấy đã cũ. Lệch vì tin vừa đổi thì báo số thật, không sửa đích cho khớp.
- `khoá danh bạ khớp máy thu`: `400 SOURCE_CODE_NOT_ACCEPTED`. Trả `200` là khoá dán ở A1 sai.

Cùng lệnh ấy đo luôn các đường toà bằng `do-danh-ba-cloud.mjs`: đạt khi các đường đều `200`, dòng cuối là `XONG`.

**Đã làm 21/12, 15:13 UTC** (Mạnh chạy): 706 mã khác nhau trên tổng 706; khoá danh bạ khớp máy thu (`400 SOURCE_CODE_NOT_ACCEPTED`); các đường
toà trả 200. Tệp chụp: `~/.local/share/onehub/pb41/ma-da-giao-20261221T151340Z.json`.

## A3 — Nâng DB bản mẫu

Lệnh dựng có sẵn không làm được: DB đã mang dấu mẫu thì nó không ghi lại. Xoá DB dựng mới thì mất khoá thử đã cấp. Vì vậy có lệnh
nâng riêng: đổi tiền tố mã nhà ở hai dòng mẫu, thêm bảy view danh bạ và bảng sổ dự án (ba dòng mẫu, để chặng B khỏi nâng
lần nữa), trong một giao dịch, giữ nguyên bốn bảng khách.

**Đã chạy thử, đạt** trên M5 ngày 21/12, commit `3da077f` (nâng, chạy lại, lùi, chặn DB lạ, lùi khi lệch), trên cụm dùng một lần, không chạm cổng 5433:

```bash
bash db/db-thu.sh oneinvest_suite_pb41a --chay-trong node _acceptance/data-api-du-an-cho-inventory/chang-a/thu-nang-db.mjs
```

Sau lời của Mạnh, phiên Claude chạy ba lệnh, lệnh đầu chỉ đọc:

```bash
(set -a; . ~/.config/onehub/neon-ban-mau.env; set +a; node _acceptance/data-api-du-an-cho-inventory/chang-a/nang-db-ban-mau.mjs)
```

```bash
(set -a; . ~/.config/onehub/neon-ban-mau.env; set +a; node _acceptance/data-api-du-an-cho-inventory/chang-a/nang-db-ban-mau.mjs --ghi)
```

```bash
(set -a; . ~/.config/onehub/neon-ban-mau.env; set +a; bash data-api/scripts/kiem-ban-mau.sh https://sandbox.vnre.io; curl -s -H "Authorization: Bearer $VNRE_TEST_KEY" https://sandbox.vnre.io/v1/projects)
```

**Đạt khi:** lệnh ghi in `đã nâng: toà mã cũ 0, mã mới 1 · view danh bạ 7/7`; lệnh kiểm in sáu dòng `ĐẠT`; lời gọi cuối trả đúng một
dự án mẫu `900001`. **Lùi:** cùng lệnh với `--lui`.

**Đã làm 21/12, khoảng 22:10 UTC** (Mạnh bấm «Cho nâng»): lệnh đọc in `toà mã cũ 1, mã mới 0 · view danh bạ 0/7 · khoá 1`; lệnh ghi in
`đã nâng: toà mã cũ 0, mã mới 1 · view danh bạ 7/7 · khoá 1` (khoá thử đã cấp còn nguyên); lệnh kiểm in sáu dòng `ĐẠT`; `/v1/projects`
trả đúng một dự án `900001`; `/v1/properties?project=900001` trả 200, một toà mang mã nhà dạng mới `urn:vnre:upi:…`.

## A4, A5 — Khoá cho Inventory

Hồ sơ trong kho không ghi khoá nào cấp cho Inventory: khoá thật duy nhất được ghi (16/12) là của một khách nội bộ, khoá thử duy nhất là
của VNRE. Phiên không đọc cloud nên **Mạnh xem lại trên Ops → Khách API** trước khi cấp.

- **A4, khoá thật:** Ops → Khách API → «Thêm khách» → tên `Inventory`. Bấm lưu là khoá được cấp và chỉ hiện một lần. Rồi «Sửa thoả thuận»: để
  riêng lớp **L0**, tin có liên hệ **0**. Hai đường Inventory cần (dự án, nhà) đều ở L0; mặc định mở cả tin rao và số người bán.
- **A5, khoá thử:** Ops chưa có nút. Lệnh ở `docs/ops/cap-khoa-doi-tac.md` mục 2b; thêm `--layers L0 --quota-lien-he 0`.

**A5 đã làm 21/12, khoảng 22:20 UTC** (Mạnh gõ «Cho cấp khoá thử bản mẫu cho Inventory»): trên DB bản mẫu, khách `Inventory` loại đối
tác, lớp L0, 5.000 lượt mỗi ngày, tin có liên hệ 0, hết hạn 31/01/2027; mã khoá `1756605c-9162-4121-9399-b5408aac54ba`. Khoá thô ghi vào
một tệp chỉ owner đọc trên Mac mini, ngoài kho, không qua chat hay kênh. Kiểm bằng chính khoá ấy: `sandbox.vnre.io/v1/me` 200 (`test`,
`["L0"]`); `/v1/projects`, `/v1/properties?project=900001`, `/v1/markets` 200; `/v1/listings` 403 `LAYER_NOT_GRANTED`; gọi `vnre.io` 401.

Trả lời trên issue 822 là việc riêng, cũng cần lời của Mạnh. Khi trả lời phải dặn: **chưa được xoá dự án khi thấy vắng mặt**.

**Đã trả lời 21/12** (Mạnh gõ «Cho trả lời issue 822», duyệt bản nháp bằng «Đăng»): bình luận
https://github.com/phanlemanh/onehub-invest/issues/822#issuecomment-7929516948 — phần đã chạy, lời dặn không xoá dự án vắng mặt, phần
bản 0.3.0, đoạn điều khoản, khoá gửi riêng. Issue để mở tới khi 0.3.0 chạy trên `vnre.io`.

## Lượt soát phần sẽ công bố — 21/12, main `69343d2d6`

| Soát | data-api | app |
|---|---|---|
| Số điện thoại, khoá, mật khẩu theo mẫu của `/sync-public` | 2 dòng, đều là số bịa trong test | 40 dòng: số bịa trong test, và chuỗi số trong địa chỉ ảnh, hình vẽ |
| Tên nguồn thật | bằng đúng bản đang công khai, 0 cụm mới | có, ở nhiều tệp |
| Bản thay thế trước khi công bố | không cần | **thiếu ba** (xem khung trên) |
| Kết luận | **đẩy được** | **không đẩy** |

- Phần data-api khác bản công khai 28 tệp, đến từ ba hàng đã ký và gộp: DN4 danh bạ lên cloud, DN8 sửa đồng bộ danh bạ, PB37 đổi không gian
  tên mã nhà. Không PR nào đang mở chạm data-api.
- **Phiên bản giữ 0.2.0.** Trang nhật ký công khai ghi rằng thêm đường, thêm trường có thể vào trong cùng phiên bản. Mã nhà đổi tiền tố là
  thay đổi phá tương thích, nhưng `/v1/properties` của bản thật trả 503 ở lần đo 16/12, trước khi danh bạ lên cloud (19/12), và mã dạng cũ
  chỉ có ở dữ liệu mẫu. Cả hai sẽ ghi vào mục 0.3.0 của PB41. Muốn ghi ngay thì sửa một dòng chữ, nhưng phải qua một PR (bộ test trên main mất 20–28
  phút mỗi lượt) và ghim lại hồ sơ liên quan; không đáng để chặn A2.
