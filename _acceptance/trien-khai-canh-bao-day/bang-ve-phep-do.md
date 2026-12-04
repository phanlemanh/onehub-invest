# VH1b — bảng vế × phép đo (trước vòng chấm 3, GS phán 04/12)

Mỗi vế máy đo được của AC-1…AC-6 (129 vế) có một lần cấy lỗi trên bản chép tạm: thay đúng một chuỗi trong mã, chạy đúng ca của vế ấy,
ca phải ĐỎ. Bản chép không cấy chạy cả sáu khối ca phải XANH. Lệnh dựng lại bảng này:

```bash
node _acceptance/trien-khai-canh-bao-day/probes/cay-loi.mjs
```

Thoát 0 = mọi vế đỏ khi cấy và bản gốc xanh. Probe không sửa tệp nào trong kho, không chạm DB, GitHub hay launchd thật.
Lượt chạy dưới đây do P4 chạy trên Mac mini (máy viết mã, không phải người chấm); người chấm chạy lại để có số của mình.

Vế 4h lúc đầu không đỏ: bỏ phép kiểm `!p` thì JS vẫn ném lỗi kiểu, nên ca chỉ thấy «có ném». Đã siết ca đối chiếu để so cả câu
lỗi với `docGoiTin` của VH1, nên cấy 4h giờ đỏ.

Tự soát lần 1 (tác tử ngữ cảnh mới, chỉ đọc hợp đồng + evals + diff + test) chỉ ra tám vế chưa phân biệt; đã siết test và thêm
chín phép cấy tương ứng (2q, 2r, 3i, 3j, 4s, 5j, 5k, 5l, 5m):
- AC-4: bộ gói hợp lệ thiếu ba họ khoá `l5b-db`, `facts-cu`, `model-hong` → thêm vào ca đối chiếu.
- AC-2, AC-3: quyền token chỉ thử 0644 → thử thêm 0400, 0700 (và 0640 có kiểm mã thoát).
- AC-3: «một dòng log» chưa đếm → đếm đúng một dòng ở các ca token vắng, quyền sai, chủ khác, EISDIR.
- AC-2: đường token chỉ so mã với chính nó → ghim `~/.config/onehub/canh-bao-day.token`.
- AC-5: `concurrency` so bằng nguyên giá trị (kèm `cancel-in-progress: false`); mọi chữ `secrets` phải là `secrets.GITHUB_TOKEN`;
  thư mục đích của `xuat-workflow` có đúng hai tệp; chạy `cai.mjs` thật với `git` giả trên PATH, sổ git phải rỗng.

Tự soát lần 2 (tác tử ngữ cảnh mới khác, cùng câu hỏi) chỉ ra 13 vế nữa; đã siết và thêm 16 phép cấy (2s, 2t, 4t–4z, 4A–4F, 6g):
- AC-2: nhánh chứa chữ `main` (`feat/main-x`) phải bị từ chối; đường tệp trạng thái ghim bằng đường mặc định của bộ đẩy VH1.
- AC-4: `gh` giả nay lọc theo `--state` như gh thật, và ca so TRỌN chuỗi lời gọi (kể cả `issue list`, `label create`);
  ca «khoá có tiền tố chung» (`job-fail:s03` ≠ `job-fail:s03-nap`); mẫu luật `than` có dòng khoá ở giữa thân.
- AC-4: sáu mẫu biên (không thêm luật): khoá có đầu lạ, đuôi lạ, `auth-fail-S123`, `job-fail:ABC`, `v: "1"`, nguồn `S123`,
  thiếu khoá `nguon` — hai bộ đọc cùng từ chối, đường vào thật thoát 1 và 0 lời gọi gh.
- AC-4: đường vào thật (`GITHUB_EVENT_PATH`, sự kiện mang loại ở `action`) với gói hợp lệ phải tạo issue ở đúng kho `-R`.
- AC-6: dòng in nhịp và số phút nay là phép đo máy: probe đòi đầu ra E6 có `StartInterval=300 phut=<n>`; bỏ dòng in thì đỏ.

Tự soát lần 3 chỉ ra bốn nhóm; đã siết và thêm chín phép cấy (1k, 1l, 2u, 2v, 2w, 4G, 4H, 4I, 5n):
- AC-1, AC-2: chạy `cai.mjs ve` thật không tiêm (node tuyệt đối của tiến trình, `WorkingDirectory` và đường bọc theo gốc kho);
  `cai` không tiêm uid thì `bootout`/`bootstrap` ở `gui/<uid của tiến trình>`.
- AC-2: `go --xoa-token` vẫn gỡ job, xoá plist và trạng thái, giữ log, đúng một dòng nhắc thu hồi.
- AC-4: so trọn đối số của `label create`, `issue create`, `issue comment`, `issue close` với gói tin.
- AC-5: đích `xuat-workflow` là kho git thật trong thư mục tạm; sau lệnh chỉ mục rỗng, không commit, đúng hai tệp chưa theo dõi.

Tự soát lần 4 chỉ ra năm vế biên (mức thấp); đã siết và thêm tám phép cấy (1m, 2x, 2y, 4J–4N):
- AC-4: mẫu biên thiếu hẳn khoá `v`, `viec`, `trang_thai`, `khoa`; thân mở đầu bằng khoá dài hơn (`canh-bao-khoa: s03-nap`
  với khoá `s03` — dòng khoá phải trọn dòng).
- AC-2: nhánh `zcode/zv-main` và `main-cu` phải bị từ chối.
- AC-1: ca `ve` chạy thật đặt thư mục đang đứng là thư mục tạm, nên gốc mặc định phải theo vị trí `cai.mjs`.

Tự soát lần 5 chỉ ra hai chỗ; đã siết và thêm sáu phép cấy (3k, 4O–4S):
- AC-3: ca chủ khác và ca EISDIR nay soát sentinel trong log (trước chỉ soát bốn ca chạy bằng tiến trình con).
- AC-4: mẫu biên nguồn `XS01`, `S1a`; `event_type` `canh-bao-x`; khoá `job-fail:` rỗng và `job-fail:a:b`.

Tự soát lần 6 chỉ ra bốn vế; đã siết và thêm năm phép cấy (2z, 2A, 2B, 2C, 3l):
- AC-2: `cai` lần hai chạy trên tập nhãn launchctl lượt một để lại (job đang nạp), phải cài lại được và job vẫn nạp.
- AC-2: mọi đầu ra của `go` phải đi qua bộ ghi (test gom console; in thẳng là đỏ), nên stdout có đúng một dòng nhắc.
- AC-2: HEAD tách rời và git lỗi phải bị từ chối.
- AC-3: bọc nhận thêm tham số `node` (mặc định `process.execPath`, hành vi không đổi) để ca «không chạy được con» đo được: mã 1,
  một dòng lỗi, không lộ sentinel.

Tự soát lần 7 chỉ ra ba vế (mức thấp); đã siết và thêm năm phép cấy (2D, 3m–3p):
- AC-2, AC-3: «một dòng» đếm theo dòng thật (nối rồi tách theo `\n`), không theo số lần gọi bộ ghi.
- AC-3: vòng quyền 0644, 0640, 0400, 0700 soát sentinel ở từng quyền.

Tự soát lần 8 chỉ ra ba vế (mức thấp, đều là lối đi vòng bộ đo); đã siết và thêm ba phép cấy (2E, 2F, 5o):
- AC-2: test chặn cả `process.stdout.write`/`stderr.write` trong lời gọi `cai.chay` (không chỉ `console.*`).
- AC-2: mỗi ca từ chối không được nêu tên lý do của ca khác.
- AC-5: `xuat-workflow` chạy với `GIT_TRACE` trỏ tệp vết; mọi tiến trình git (kể cả đường tuyệt đối, lệnh chỉ đọc) để lại vết.

Tự soát lần 9 (tác tử ngữ cảnh mới, ưu tiên lỗi kỹ sư viết nhầm thật): **không còn vế sót** — 72 vế xét, 23 phép cấy tự chọn
đều đỏ. Nó nêu một chỗ hợp đồng không hứa (plist `cai` ghi chỉ đo gián tiếp); đã thêm luôn ca so plist `cai` ghi với bản `ve`
in (phép cấy 2G).

## Vế máy đo (cấy lỗi)

| Mã | AC | Vế | Cấy (tệp) | Ca đỏ khi cấy | Kết quả |
|---|---|---|---|---|---|
| 1a | AC-1 | plist qua plutil -lint | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1b | AC-1 | Label = com.oneinvest.canh-bao-day | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1c | AC-1 | StartInterval = 300 | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1d | AC-1 | RunAtLoad = true | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1e | AC-1 | ProgramArguments = [node, cai-boc.mjs] | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1f | AC-1 | WorkingDirectory = <ROOT> | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1g | AC-1 | hai đường log = pipeline/logs/canh-bao-day.log | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1h | AC-1 | EnvironmentVariables chỉ PATH + CANH_BAO_TOKEN_TEP | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1i | AC-1 | CANH_BAO_TOKEN_TEP là một đường | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1j | AC-1 | sentinel không có trong plist | `cai.mjs` | VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel | đỏ (bắt được) |
| 1k | AC-1 | node mặc định là đường tuyệt đối của tiến trình (chạy không tiêm) | `cai.mjs` | VH1b-AC-1 cai.mjs ve chạy thật (không tiêm): node tuyệt đối của tiến trình, WorkingDirectory = gốc kho, bọc = <gốc>/scripts/canh-bao-day/cai-boc.mjs | đỏ (bắt được) |
| 1l | AC-1 | gốc mặc định = gốc kho (WorkingDirectory, đường bọc) | `cai.mjs` | VH1b-AC-1 cai.mjs ve chạy thật (không tiêm): node tuyệt đối của tiến trình, WorkingDirectory = gốc kho, bọc = <gốc>/scripts/canh-bao-day/cai-boc.mjs | đỏ (bắt được) |
| 1m | AC-1 | gốc mặc định theo vị trí cai.mjs, không theo thư mục đang đứng | `cai.mjs` | VH1b-AC-1 cai.mjs ve chạy thật (không tiêm): node tuyệt đối của tiến trình, WorkingDirectory = gốc kho, bọc = <gốc>/scripts/canh-bao-day/cai-boc.mjs | đỏ (bắt được) |
| 2a | AC-2 | cai ghi plist 0600 | `cai.mjs` | VH1b-AC-2 cai: plist 0600, chuỗi plutil → bootout → bootstrap gui/<uid> | đỏ (bắt được) |
| 2b | AC-2 | chuỗi plutil -lint → bootout → bootstrap | `cai.mjs` | VH1b-AC-2 cai: plist 0600, chuỗi plutil → bootout → bootstrap gui/<uid> | đỏ (bắt được) |
| 2c | AC-2 | cai lần hai: cùng băm | `cai.mjs` | VH1b-AC-2 cai: plist 0600, chuỗi plutil → bootout → bootstrap gui/<uid> | đỏ (bắt được) |
| 2d | AC-2 | go gọi bootout | `cai.mjs` | VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi | đỏ (bắt được) |
| 2e | AC-2 | go: không còn plist | `cai.mjs` | VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi | đỏ (bắt được) |
| 2f | AC-2 | go: không còn tệp trạng thái | `cai.mjs` | VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi | đỏ (bắt được) |
| 2g | AC-2 | go: log còn nguyên | `cai.mjs` | VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi | đỏ (bắt được) |
| 2h | AC-2 | go: token còn nguyên băm | `cai.mjs` | VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi | đỏ (bắt được) |
| 2i | AC-2 | go: đúng một dòng nhắc thu hồi | `cai.mjs` | VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi | đỏ (bắt được) |
| 2j | AC-2 | go --xoa-token xoá tệp token | `cai.mjs` | VH1b-AC-2 go --xoa-token: xoá thêm tệp token | đỏ (bắt được) |
| 2k | AC-2 | từ chối khi gốc là worktree | `cai.mjs` | VH1b-AC-2 từ chối «worktree»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2l | AC-2 | từ chối khi nhánh khác main | `cai.mjs` | VH1b-AC-2 từ chối «nhánh»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2m | AC-2 | từ chối khi token vắng | `cai.mjs` | VH1b-AC-2 từ chối «token vắng»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2n | AC-2 | từ chối khi quyền token khác 0600 | `cai.mjs` | VH1b-AC-2 từ chối «quyền token»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2o | AC-2 | từ chối: không lời gọi launchctl | `cai.mjs` | VH1b-AC-2 cai: plist 0600, chuỗi plutil → bootout → bootstrap gui/<uid> | đỏ (bắt được) |
| 2q | AC-2 | từ chối khi quyền token khác 0600 (0400, 0700) | `cai.mjs` | VH1b-AC-2 từ chối «quyền token 0400»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2r | AC-2 | tệp token ở chỗ đã chốt | `cai.mjs` | VH1b-AC-2 tệp token ở chỗ đã chốt: ~/.config/onehub/canh-bao-day.token | đỏ (bắt được) |
| 2s | AC-2 | từ chối khi nhánh khác main (kể cả nhánh chứa chữ main) | `cai.mjs` | VH1b-AC-2 từ chối «nhánh chứa chữ main»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2t | AC-2 | go xoá đúng tệp trạng thái bộ đẩy VH1 ghi | `cai.mjs` | VH1b-AC-2 tệp trạng thái go xoá là tệp bộ đẩy VH1 ghi: <ROOT>/state/canh-bao-day.json | đỏ (bắt được) |
| 2u | AC-2 | bootstrap gui/<uid của tiến trình> (chạy không tiêm uid) | `cai.mjs` | VH1b-AC-2 cai không tiêm uid: bootout, bootstrap ở gui/<uid của tiến trình> | đỏ (bắt được) |
| 2v | AC-2 | go --xoa-token vẫn gỡ plist, trạng thái (xoá THÊM token) | `cai.mjs` | VH1b-AC-2 go --xoa-token: xoá thêm tệp token | đỏ (bắt được) |
| 2w | AC-2 | go --xoa-token vẫn nhắc thu hồi | `cai.mjs` | VH1b-AC-2 go --xoa-token: xoá thêm tệp token | đỏ (bắt được) |
| 2x | AC-2 | từ chối nhánh tận cùng bằng main | `cai.mjs` | VH1b-AC-2 từ chối «nhánh tận cùng bằng main»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2y | AC-2 | từ chối nhánh bắt đầu bằng main | `cai.mjs` | VH1b-AC-2 từ chối «nhánh bắt đầu bằng main»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2z | AC-2 | cai lần hai trên job đang nạp vẫn cài lại được | `cai.mjs` | VH1b-AC-2 cai lần hai: cùng băm, cùng chuỗi lời gọi | đỏ (bắt được) |
| 2A | AC-2 | go: dòng nhắc thu hồi chỉ qua bộ ghi (stdout đúng một dòng) | `cai.mjs` | VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi | đỏ (bắt được) |
| 2B | AC-2 | từ chối khi HEAD tách rời | `cai.mjs` | VH1b-AC-2 từ chối «HEAD tách rời»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2C | AC-2 | từ chối khi git lỗi | `cai.mjs` | VH1b-AC-2 từ chối «git lỗi»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2D | AC-2 | go: đúng một dòng nhắc (không \n trong lời gọi nhắc) | `cai.mjs` | VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi | đỏ (bắt được) |
| 2E | AC-2 | go: không in thẳng ra stdout ngoài bộ ghi | `cai.mjs` | VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi | đỏ (bắt được) |
| 2F | AC-2 | từ chối: mỗi ca một thông điệp riêng | `cai.mjs` | VH1b-AC-2 từ chối «worktree»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist | đỏ (bắt được) |
| 2G | AC-2 | plist cai ghi đúng bản ve in | `cai.mjs` | VH1b-AC-2 cai: plist 0600, chuỗi plutil → bootout → bootstrap gui/<uid> | đỏ (bắt được) |
| 2p | AC-2 | go: bootout không gỡ được thì thoát 1, plist còn | `cai.mjs` | VH1b-AC-2 go: bootout không gỡ được job (print vẫn thấy nhãn) → thoát 1, plist còn, không báo «đã gỡ» | đỏ (bắt được) |
| 3a | AC-3 | con nhận GH_TOKEN = giá trị tệp | `cai-boc.mjs` | VH1b-AC-3 bọc chuyển GH_TOKEN, argv (--goc X --trang-thai Y --thu) và mã thoát 0/3/4 | đỏ (bắt được) |
| 3b | AC-3 | argv con = đuôi argv của bọc | `cai-boc.mjs` | VH1b-AC-3 bọc chuyển GH_TOKEN, argv (--goc X --trang-thai Y --thu) và mã thoát 0/3/4 | đỏ (bắt được) |
| 3c | AC-3 | bọc trả đúng mã thoát của con | `cai-boc.mjs` | VH1b-AC-3 bọc chuyển GH_TOKEN, argv (--goc X --trang-thai Y --thu) và mã thoát 0/3/4 | đỏ (bắt được) |
| 3d | AC-3 | token vắng → thoát 5, không chạy con | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3e | AC-3 | quyền khác 0600 → thoát 5 | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3f | AC-3 | chủ khác → thoát 5 | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3g | AC-3 | đọc token lỗi → thoát 5 một dòng log | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3i | AC-3 | quyền khác 0600 (0400, 0700) → thoát 5 | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3j | AC-3 | token vắng → đúng một dòng log | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3k | AC-3 | sentinel không lọt vào log ca chủ khác | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3l | AC-3 | sentinel không lọt vào log khi không chạy được con | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3m | AC-3 | sentinel không lọt ở quyền 0400, 0700 | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3n | AC-3 | quyền sai: đúng một dòng log (không \n trong một lời gọi) | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3o | AC-3 | token vắng: đúng một dòng log (không \n trong một lời gọi) | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3p | AC-3 | chủ khác: đúng một dòng log | `cai-boc.mjs` | VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con | đỏ (bắt được) |
| 3h | AC-3 | sentinel không có trong stdout, stderr, log | `cai-boc.mjs` | VH1b-AC-3 bọc chuyển GH_TOKEN, argv (--goc X --trang-thai Y --thu) và mã thoát 0/3/4 | đỏ (bắt được) |
| 4a | AC-4 | có issue mở → bình luận | `cai-xu-ly.mjs` | mo × có issue mở → issue comment | đỏ (bắt được) |
| 4b | AC-4 | dong × có issue → đóng | `cai-xu-ly.mjs` | dong × có issue mở → issue comment + issue close | đỏ (bắt được) |
| 4c | AC-4 | không có issue: mo/nhac tạo issue | `cai-xu-ly.mjs` | mo × không có issue mở → label create + issue create | đỏ (bắt được) |
| 4d | AC-4 | không có issue: dong không làm gì | `cai-xu-ly.mjs` | dong × không có issue mở → không làm gì | đỏ (bắt được) |
| 4e | AC-4 | tạo nhãn trước khi tạo issue | `cai-xu-ly.mjs` | mo × không có issue mở → label create + issue create | đỏ (bắt được) |
| 4f | AC-4 | hai gói mo cùng khoá → 1 issue | `cai-xu-ly.mjs` | mo × có issue mở → issue comment | đỏ (bắt được) |
| 4g | AC-4 | luật: event_type khác canh-bao | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: event_type khác canh-bao | đỏ (bắt được) |
| 4h | AC-4 | luật: thiếu client_payload | `cai-xu-ly.mjs` | VH1b-AC-4 docGoiTin và bộ đọc workflow cùng kết quả từng ca | đỏ (bắt được) |
| 4i | AC-4 | luật: v khác 1 | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: v khác 1 | đỏ (bắt được) |
| 4j | AC-4 | luật: khoá lệch khuôn | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: khoá lệch khuôn | đỏ (bắt được) |
| 4k | AC-4 | luật: việc ngoài mo/nhac/dong | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: việc ngoài mo/nhac/dong | đỏ (bắt được) |
| 4l | AC-4 | luật: trạng thái ngoài do/hoi | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: trạng thái ngoài do/hoi | đỏ (bắt được) |
| 4m | AC-4 | luật: nguồn khác null và khác Sdd | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: nguồn khác null và khác Sdd | đỏ (bắt được) |
| 4n | AC-4 | luật: tieu_de không phải chuỗi | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: tieu_de không phải chuỗi | đỏ (bắt được) |
| 4o | AC-4 | luật: than không phải chuỗi | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: tieu_de không phải chuỗi | đỏ (bắt được) |
| 4p | AC-4 | luật: than không mở đầu bằng dòng khoá | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: than không mở đầu bằng dòng khoá | đỏ (bắt được) |
| 4q | AC-4 | gói lệch khuôn → thoát 1, 0 lời gọi gh | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: event_type khác canh-bao | đỏ (bắt được) |
| 4s | AC-4 | khoá hợp lệ l5b-db, facts-cu, model-hong qua được bộ đọc workflow | `cai-xu-ly.mjs` | VH1b-AC-4 docGoiTin và bộ đọc workflow cùng kết quả từng ca | đỏ (bắt được) |
| 4t | AC-4 | tra issue MỞ (--state open) | `cai-xu-ly.mjs` | mo × có issue mở → issue comment | đỏ (bắt được) |
| 4u | AC-4 | đúng lời gọi gh từng ô (không lời gọi thừa) | `cai-xu-ly.mjs` | mo × có issue mở → issue comment | đỏ (bắt được) |
| 4v | AC-4 | luật than: dòng khoá phải ở ĐẦU thân | `cai-xu-ly.mjs` | VH1b-AC-4 lệch khuôn: than không mở đầu bằng dòng khoá | đỏ (bắt được) |
| 4w | AC-4 | luật khoá: neo đầu khuôn | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: khoá có đầu lạ (neo đầu) → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4F | AC-4 | luật khoá: neo cuối khuôn | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: khoá có đuôi lạ (neo cuối) → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4G | AC-4 | issue create mang đúng tiêu đề gói | `cai-xu-ly.mjs` | mo × không có issue mở → label create + issue create | đỏ (bắt được) |
| 4H | AC-4 | bình luận mang đúng thân gói | `cai-xu-ly.mjs` | mo × có issue mở → issue comment | đỏ (bắt được) |
| 4I | AC-4 | issue create không đối số thừa | `cai-xu-ly.mjs` | mo × không có issue mở → label create + issue create | đỏ (bắt được) |
| 4J | AC-4 | luật than: dòng khoá trọn dòng (không nhận khoá dài hơn) | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: than mở đầu bằng khoá dài hơn (dòng khoá phải trọn dòng) → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4K | AC-4 | luật v: thiếu khoá v bị từ chối | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: thiếu khoá v → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4L | AC-4 | luật việc: thiếu khoá viec bị từ chối | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: thiếu khoá viec → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4M | AC-4 | luật trạng thái: thiếu khoá trang_thai bị từ chối | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: thiếu khoá trang_thai → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4N | AC-4 | luật khoá: thiếu khoá khoa bị từ chối | `cai-xu-ly.mjs` | VH1b-AC-4 docGoiTin và bộ đọc workflow cùng kết quả từng ca | đỏ (bắt được) |
| 4O | AC-4 | luật nguồn: neo đầu khuôn Sdd | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: nguồn có đầu lạ (neo đầu) → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4P | AC-4 | luật nguồn: hai CHỮ SỐ sau S | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: nguồn có chữ thay số → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4Q | AC-4 | luật event_type: đúng canh-bao | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: event_type có đuôi lạ → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4R | AC-4 | luật khoá: job-fail không rỗng | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: khoá job-fail rỗng → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4S | AC-4 | luật khoá: job-fail không dấu hai chấm | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: khoá job-fail có dấu hai chấm → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4x | AC-4 | luật khoá: auth-fail-S đúng hai chữ số | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: khoá auth-fail ba chữ số → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4y | AC-4 | luật khoá: job-fail chữ thường | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: khoá job-fail chữ hoa → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4z | AC-4 | luật v: đúng số 1 (không ép kiểu) | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: v là chuỗi "1" → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4A | AC-4 | luật nguồn: Sdd đúng hai chữ số | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: nguồn ba chữ số → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4B | AC-4 | luật nguồn: thiếu khoá nguon bị từ chối | `cai-xu-ly.mjs` | VH1b-AC-4 biên luật: thiếu khoá nguon → đường vào thoát 1, 0 lời gọi gh | đỏ (bắt được) |
| 4C | AC-4 | đường vào thật đọc loại ở action của sự kiện | `cai-xu-ly.mjs` | VH1b-AC-4 đường vào thật: sự kiện repository_dispatch hợp lệ (loại ở action) → tạo issue ở đúng kho | đỏ (bắt được) |
| 4D | AC-4 | đường vào thật gọi xuLy với gh của kho | `cai-xu-ly.mjs` | VH1b-AC-4 đường vào thật: sự kiện repository_dispatch hợp lệ (loại ở action) → tạo issue ở đúng kho | đỏ (bắt được) |
| 4E | AC-4 | một issue mỗi khoá: khớp nguyên khoá, không tiền tố | `cai-xu-ly.mjs` | issue mở của khoá có tiền tố chung không được dùng: job-fail:s03 không nhận issue job-fail:s03-nap | đỏ (bắt được) |
| 4r | AC-4 | docGoiTin VH1 và bộ đọc workflow cùng kết quả | `cai-xu-ly.mjs` | mo × có issue mở → issue comment | đỏ (bắt được) |
| 5a | AC-5 | chỉ kích bởi repository_dispatch | `cai-workflow.yml` | VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ | đỏ (bắt được) |
| 5b | AC-5 | loại canh-bao | `cai-workflow.yml` | VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ | đỏ (bắt được) |
| 5c | AC-5 | permissions issues: write | `cai-workflow.yml` | VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ | đỏ (bắt được) |
| 5d | AC-5 | permissions contents: read | `cai-workflow.yml` | VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ | đỏ (bắt được) |
| 5e | AC-5 | concurrency theo client_payload.khoa | `cai-workflow.yml` | VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ | đỏ (bắt được) |
| 5f | AC-5 | không secrets.* ngoài GITHUB_TOKEN | `cai-workflow.yml` | VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ | đỏ (bắt được) |
| 5g | AC-5 | không pull_request_target | `cai-workflow.yml` | VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ | đỏ (bắt được) |
| 5h | AC-5 | xuat-workflow chép đúng hai tệp, băm bằng nguồn | `cai.mjs` | VH1b-AC-5 xuat-workflow chép đúng hai tệp cùng băm, không gọi git | đỏ (bắt được) |
| 5i | AC-5 | xuat-workflow không gọi git | `cai.mjs` | VH1b-AC-5 xuat-workflow chép đúng hai tệp cùng băm, không gọi git | đỏ (bắt được) |
| 5j | AC-5 | concurrency đúng nhóm theo khoá (không thêm run_id) | `cai-workflow.yml` | VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ | đỏ (bắt được) |
| 5k | AC-5 | không lấy secret kiểu toJSON(secrets) | `cai-workflow.yml` | VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ | đỏ (bắt được) |
| 5l | AC-5 | xuat-workflow chép đúng hai tệp (không tệp thứ ba) | `cai.mjs` | VH1b-AC-5 xuat-workflow chép đúng hai tệp cùng băm, không gọi git | đỏ (bắt được) |
| 5m | AC-5 | xuat-workflow không gọi git kể cả đi thẳng | `cai.mjs` | VH1b-AC-5 xuat-workflow chạy thật: không tiến trình git nào (git giả trên PATH ghi sổ) | đỏ (bắt được) |
| 5n | AC-5 | xuat-workflow không gọi git đi vòng (đường tuyệt đối) | `cai.mjs` | VH1b-AC-5 xuat-workflow chạy thật: không tiến trình git nào (git giả trên PATH ghi sổ) | đỏ (bắt được) |
| 5o | AC-5 | xuat-workflow không chạy git nào, kể cả lệnh chỉ đọc bằng đường tuyệt đối | `cai.mjs` | VH1b-AC-5 xuat-workflow chạy thật: không tiến trình git nào (git giả trên PATH ghi sổ) | đỏ (bắt được) |
| 6a | AC-6 | lượt xanh 0 gói tin | `canh-bao-day.mjs` | VH1b-AC-6 diễn tập: lượt xanh 0 gói tin, 1 issue mở ≤ 35′ sau cấy, đóng sau hai lượt hồi, go sạch | đỏ (bắt được) |
| 6b | AC-6 | lượt xanh ghi log | `cai-boc.mjs` | VH1b-AC-6 diễn tập: lượt xanh 0 gói tin, 1 issue mở ≤ 35′ sau cấy, đóng sau hai lượt hồi, go sạch | đỏ (bắt được) |
| 6c | AC-6 | đúng 1 issue mở, giờ mở − giờ cấy ≤ 35′ (nhịp đọc từ plist) | `cai.mjs` | VH1b-AC-6 diễn tập: lượt xanh 0 gói tin, 1 issue mở ≤ 35′ sau cấy, đóng sau hai lượt hồi, go sạch | đỏ (bắt được) |
| 6d | AC-6 | đúng 1 issue (không mở trùng) | `cai-xu-ly.mjs` | VH1b-AC-6 diễn tập: lượt xanh 0 gói tin, 1 issue mở ≤ 35′ sau cấy, đóng sau hai lượt hồi, go sạch | đỏ (bắt được) |
| 6e | AC-6 | issue đóng sau hai lượt hồi | `cai-xu-ly.mjs` | VH1b-AC-6 diễn tập: lượt xanh 0 gói tin, 1 issue mở ≤ 35′ sau cấy, đóng sau hai lượt hồi, go sạch | đỏ (bắt được) |
| 6f | AC-6 | sau go sổ launchctl giả không còn nhãn | `cai.mjs` | VH1b-AC-6 diễn tập: lượt xanh 0 gói tin, 1 issue mở ≤ 35′ sau cấy, đóng sau hai lượt hồi, go sạch | đỏ (bắt được) |
| 6g | AC-6 | in nhịp đọc từ plist và số phút đo (đầu ra E6) | `cai.test.mjs` | đầu ra E6 thiếu dòng /^StartInterval=300 phut=\d+$/ | đỏ (bắt được) |

cay-loi: 129 vế, 0 hỏng

Các ca «chiều đỏ» viết sẵn trong hợp đồng (AC-1 StartInterval 600, AC-3 bọc bỏ argv, AC-4 bỏ tra issue mở, AC-5 contents: write,
AC-6 StartInterval 3600) là phép cấy lỗi có sẵn trong `cai.test.mjs`. Chúng đứng song song với bảng trên, không thay bảng.

## Vế không đo bằng máy (judgment)

| Mã | AC | Vế | Cách đo |
|---|---|---|---|
| 7a | AC-7 | hồ sơ áp có lệnh áp | judgment E7 |
| 7b | AC-7 | hồ sơ áp có số chạy thử | judgment E7 |
| 7c | AC-7 | hồ sơ áp có trạng thái trước | judgment E7 |
| 7d | AC-7 | hồ sơ áp có cách lùi | judgment E7 |
| 7e | AC-7 | lệnh kiểm sau gồm bốn bước diễn tập (lượt đầu không issue; cấy s03 mở 1 issue ≤ 35′ theo nhịp plist; hồi đóng issue; gỡ sạch) | judgment E7 |
| 7f | AC-7 | tạm dừng job thật trong diễn tập rồi nạp lại | judgment E7 |
| 7g | AC-7 | runbook: người tạo token, chỉ kho onehub-coord, ba quyền | judgment E7 |
| 7h | AC-7 | runbook: cất ở `~/.config/onehub/canh-bao-day.token`, quyền 0600 | judgment E7 |
| 7i | AC-7 | runbook: cách gỡ và thu hồi | judgment E7 |
| 7j | AC-7 | không câu nào bảo agent đọc, in hay tạo token | judgment E7 |
