# Tờ triển khai — ZC34 bộ thu S01 đọc giá đặt phòng (s01-bat-gia-khoi-dat-phong, claudedp-2112-28, vòng mở lại 22/12/2026)

Chỉ áp khi có `tin GIAO` triển khai riêng (cần lời Mạnh). Đích: xong trước Chủ nhật 27/12/2026 19:30 giờ VN — lượt tuần kế,
để bản chi tiết 27/12 có giá trở lại. Gộp PR chưa đồng nghĩa đang chạy: lượt đọc `collector/dist` (bản dựng) ở checkout chính.
Cùng một lần dựng lại này áp luôn mã ghim bản danh sách của `s01-luat-tuan-ghim-danh-sach` (đã gộp và đã ký, chưa dựng lại).

## Điều kiện bắt buộc trước khi dựng (từ lời mở lại của điều phối)

Bản ghi căn từ vòng này mang `schemaVersion` 17. **Bên nạp trên `main` phải nhận 17 TRƯỚC** — đã đạt từ HT76
(vào `main` 21:35 ngày 22/12/2026 giờ VN: `SUPPORTED_SCHEMA_VERSIONS` trong `pipeline/import-airbnb.mjs` là `{1..11, 17}`).
Chưa nhận mà đã dựng lại bản dựng thì mọi bản thu mới bị từ chối nạp: lượt 27/12 mất chi tiết của tuần ấy. Kiểm trước khi làm bước nào dưới đây:

```bash
grep -nE "^export const SUPPORTED_SCHEMA_VERSIONS = .*\\b17\\b" ~/dev/onehub-invest/pipeline/import-airbnb.mjs   # phải in đúng một dòng (17 nằm trong danh sách); rỗng = chưa nhận
```

Không thấy 17 thì DỪNG, báo điều phối; không tự sửa `pipeline/`.

## Tệp đổi và có cần dựng lại không

| Tệp | Lượt thu đọc lúc nào | Có cần build không |
|---|---|---|
| `collector/src/collectors/airbnb-listing.ts` | launchd gọi `npm run collect` → `node dist/cli.js`, tức đọc `collector/dist` | **CÓ** — phải dựng lại `collector/dist` ở checkout chính, và chỉ sau điều kiện trên. Không dựng thì vẫn chạy mã cũ (0 giá) |
| `collector/docs/DATA-CONTRACT.md` | hợp đồng dữ liệu (mục S01 bộ thu chi tiết v17, dòng lịch sử v17) | không |
| `collector/contract/hop-dong.mjs` | lệnh kiểm hợp đồng thu, chạy tay; chưa lượt thu nào gọi | không |
| `collector/src/test/s01-bat-gia-khoi-dat-phong.test.ts`, `s01-hop-dong-thu.test.ts`, bốn tệp `collector/src/test/fixtures/s01-*.json` | chỉ khi chạy test | không |
| `_acceptance/s01-bat-gia-khoi-dat-phong/**`, `_acceptance/config.yaml` | hồ sơ nghiệm thu | không |
| `docs/plan/lo-trinh.json`, `LO-TRINH.html`, `PRODUCT-MAP.md` | hàng nối hồ sơ với lộ trình và hai bản vẽ máy sinh | không |

Không migration, không đổi plist, không cần khởi động lại dịch vụ nào. Khuôn item của bản ghi căn thêm đúng MỘT khoá
`payload.pdpBookIt` (thân phản hồi khối đặt phòng hoặc `null`); manifest của bộ thu chi tiết ghi `schemaVersion` 17; bộ thu
danh sách của S01 và nguồn khác không đổi.

## Lệnh áp (checkout chính `~/dev/onehub-invest`, sau khi PR đã gộp VÀ điều kiện trên đã đạt)

Thời điểm: ban ngày, ngoài 19:05–19:55 (lượt S02 đang chạy từ cùng thư mục `dist`), ngoài 20:00–20:05 (smoke), ngoài
Chủ Nhật 19:30–20:30; theo luật bộ nặng (không có tệp khoá s4, tải một phút dưới 12, ngoài 05:30–06:30 và 14:00–14:45).

```bash
cd ~/dev/onehub-invest && git pull --ff-only origin main && git log --oneline -1
# điều kiện: bên nạp đã nhận 17
grep -cE "^export const SUPPORTED_SCHEMA_VERSIONS = .*\\b17\\b" pipeline/import-airbnb.mjs   # 1
# sao lưu trước (theo lệ đặt tên sẵn có của thư mục collector)
cd ~/dev/onehub-invest/collector && cp -R dist "dist.bak-$(date +%Y%m%d%H%M)" && ls -d dist.bak-* | tail -1
# dựng lại
npm run build && echo "DỰNG XONG"
```

Kiểm hai phía ngay sau khi áp:

```bash
grep -c 'StaysPdpBookItQuery' ~/dev/onehub-invest/collector/dist/collectors/airbnb-listing.js   # ≥ 2 (trước khi áp: 0)
grep -c 'pdpBookIt' ~/dev/onehub-invest/collector/dist/collectors/airbnb-listing.js            # ≥ 2 (trước khi áp: 0)
grep -c 'schemaVersion: 17' ~/dev/onehub-invest/collector/dist/collectors/airbnb-listing.js    # ≥ 1
grep -c 'S01_DISCOVERY_SNAPSHOT' ~/dev/onehub-invest/collector/dist/collectors/airbnb-listing.js   # ≥ 1 (mã ghim của vòng trước)
launchctl list | grep -E 'com\.oneinvest\.(collector|smoke|collector-api)'                        # ba dịch vụ vẫn nằm trong lịch; collector-api giữ PID cũ
git -C ~/dev/onehub-invest status --short | grep -v 'dist.bak-'                                     # rỗng
```

Không gọi nguồn để thử: phép thử đã chạy trên worktree bằng trình duyệt giả và bản thu sẵn có.

## Số chạy thử (trên worktree, 22/12/2026)

- Tệp test mới 30/30 (23 ca của vòng đầu, 7 ca của vòng mở lại); mã cũ cùng tệp test 27 đỏ / 3 xanh (ba ca giữ hành vi cũ);
  hai mươi mốt bản phá đều bị bắt (12 chỗ bắt giá, 9 chỗ khoá và `schemaVersion`).
- Cách đọc mới với cách cũ trên bản thu thật 08/12 (100 item, 62 có giá): giống nhau 100/100.
- Trọn bộ collector: xem `_acceptance/s01-bat-gia-khoi-dat-phong/evidence-report.md` (eval E13).
- Chưa đo được nếu không gọi nguồn: thời gian chờ thêm thật mỗi trang. Suy từ bản ghi 21/12 (phản hồi khối đặt phòng tới
  trước lịch 0,80 giây) là 0 giây; lượt thử 25 căn (nấc 1, chờ lời Mạnh) sẽ ra số «giây/căn» thật để đối chiếu.

## Cách lùi

Mọi lùi đều cần cùng một lời GIAO triển khai.

1. Lùi `dist`: trả về bản sao lưu ghi ở bước «sao lưu trước» — `cd ~/dev/onehub-invest/collector && rm -rf dist && cp -R dist.bak-<mốc đã ghi> dist`;
   hoặc sau khi PR lùi đã gộp: `git -C ~/dev/onehub-invest pull --ff-only origin main && npm run build`.
2. Bản thu đã ghi theo v17 giữ nguyên (raw bất biến): bên nạp đã nhận 17 thì đọc được; bản cũ không bị ảnh hưởng vì khoá mới
   chỉ thêm vào item mới. Không cần lùi dữ liệu.
3. Không cần khởi động lại gì: mỗi lượt tuần, mỗi lượt S02 và mỗi lượt smoke đều khởi `node dist/cli.js` mới.

## Lệnh kiểm sau (bản chi tiết mới nhất sau lượt 27/12, chỉ đọc)

```bash
d=$(ls -d ~/dev/onehub-invest/collector/snapshots/hanoi/hanoi__airbnb-listing__* | tail -1); echo "$d"
python3 - "$d" <<'PY'
import gzip, json, os, sys
d = sys.argv[1]
m = json.load(open(os.path.join(d, "manifest.json"), encoding="utf-8"))
print("schemaVersion:", m.get("schemaVersion"))
print("\n".join(m.get("coverage", {}).get("notes", [])))
items = []
for f in sorted(os.listdir(d)):
    if f.startswith("items-"):
        items += json.loads(gzip.decompress(open(os.path.join(d, f), "rb").read()).decode("utf-8"))
song = [i for i in items if (i.get("payload") or {}).get("pageOutcome") in (None, "live")]
print("item:", len(items), "· còn sống:", len(song), "· có khoá pdpBookIt:", sum("pdpBookIt" in (i.get("payload") or {}) for i in items),
      "· pdpBookIt khác null:", sum((i.get("payload") or {}).get("pdpBookIt") is not None for i in song))
PY
```

Kỳ vọng so với 13/12–20/12 (108 item của 40 bản, 0 item có giá): `schemaVersion` in 17; dòng thứ hai của số đo lượt có «giá: a/b»
với a lớn hơn 0, kèm «nguồn giá: khối đặt phòng a» và «không có giá: (b − a)»; mọi item có khoá `pdpBookIt`, phần lớn căn còn
sống có `pdpBookIt` khác null. Lệch thì dừng và báo, không tự sửa cho khớp.
