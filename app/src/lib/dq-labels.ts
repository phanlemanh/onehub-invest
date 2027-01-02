/**
 * Diễn giải kết quả kiểm chất lượng (`dq_check_results`) bằng tiếng Việt cho /ops/quality (ON12 `ops-nhan-theo-context`,
 * design doc §2.3). Đọc theo khuôn CỦA BÊN GHI — pipeline/sql/450_dq_checks.sql, pipeline/dq-truthful-coverage.mjs,
 * pipeline/dq-enum-vocab.mjs, pipeline/scripts/bench-extraction.mjs — và khuôn cũ còn trong 7 ngày. Không sửa pipeline:
 * đổi ở bên ghi không đổi được dòng đã ghi. Khuôn lạ → giữ chuỗi gốc (hiện trong `<code>`) kèm `known: false`.
 */
import { marketNameOf } from "./market-names"
import { FIELD_LABEL } from "./labels-normalize"
import { confidenceLabel, offerKindLabel, propertyTypeLabel } from "./ops-labels"
import { LABELS_VI } from "./vocab.generated"

export type DqText = { text: string; code?: string; known: boolean }

const TEN_KIEM: Record<string, string> = {
  "occupancy-domain": "Công suất trong khoảng 0–1",
  "not-null": "Không có dòng rỗng",
  "area-slug-valid": "Mã khu vực hợp lệ",
  area_con_ngoai_cha: "Khu vực con nằm trong khu vực cha",
  "listing-volume": "Khối lượng listing",
  "adr-drift": "ADR không trôi",
  freshness: "Độ tươi",
  "truthful-coverage": "Độ phủ tham chiếu",
  "extraction-quality": "Chất lượng trích xuất",
  "enum-vocab:property_type-coverage": "Độ phủ loại hình",
  "media:local-file": "Ảnh tin đã tải", // pipeline/transform-media.mjs (NH1)
  "enrich:proposal-assertion": "Đề xuất có phát biểu", // pipeline/bac-du-lieu.mjs (PL16)
  "data-level:distribution": "Phân bố bậc", // pipeline/bac-du-lieu.mjs (PL16)
  "so-chua-xac-minh": "Nhãn số chưa xác minh", // pipeline/sql/450_dq_checks.sql (070)
  "s03-floor-fill": "Tầng của tin căn hộ S03", // pipeline/sql/450_dq_checks.sql (DV4, migration 095)
  "s03-phuong-trai-du-an": "Phường S03 trái tỉnh dự án", // pipeline/sql/450_dq_checks.sql (DV5, migration 143)
  // pipeline/do-danh-ba-sdt.mjs (SD5) — trục SĐT của danh bạ Người
  "danh-ba-sdt:n1": "Danh bạ SĐT: cặp một–một chưa gộp",
  "danh-ba-sdt:n2": "Danh bạ SĐT: người không có tin",
  "danh-ba-sdt:n3": "Danh bạ SĐT: bảng người bán so với tin",
  "danh-ba-sdt:n4": "Danh bạ SĐT: tin nhiều số",
  "danh-ba-sdt:n5": "Danh bạ SĐT: số bộ bóc bỏ sót",
  "danh-ba-sdt:n6": "Danh bạ SĐT: mỗi số một người",
  "eval-classify": "Độ đúng cách đọc", // pipeline/eval-classify.mjs (PL9)
  "gcq1-quy-uoc": "Quy ước nhóm: kết quả đo", // pipeline/scripts/do-quy-uoc-nhom.mjs (GCQ1)
  "scorecard:chuan-dau-ra": "Chuẩn đầu ra của nguồn", // scripts/chuan-dau-ra/moi-dem.mjs (C2)
  "scorecard:so-thu-cu": "Số thu theo ngày, phần dựng lại", // scripts/so-thu-cu.mjs (BT34) — vẽ ở khối riêng, bảng chung loại
  // pipeline/do-the-duyet.mjs (HD11) — độ đủ dữ liệu của thẻ ghép căn chờ duyệt
  "the-duyet:roi-kho": "Thẻ ghép căn: bên đã rời kho",
  "the-duyet:anh-ops": "Thẻ ghép căn: bên không có ảnh cho vai Vận hành",
  "the-duyet:anh-admin": "Thẻ ghép căn: bên không có ảnh nào",
  "the-duyet:do-day": "Thẻ ghép căn: độ đầy trường",
  // pipeline/do-lam-giau.mjs (DO3) — có khối «Làm giàu» riêng, bảng chung loại do3-* (dq-checks.ts)
  "do3-thay-doi": "Làm giàu: thay đổi theo ngày",
  "do3-kiem-nguoc": "Làm giàu: kiểm ngược tuần",
  // pipeline/do-mot-can-nha.mjs (DO2) — có khối «Một Căn Nhà» riêng, bảng chung loại do2-* (dq-checks.ts)
  "do2-gan-dung": "Một Căn Nhà: gắn đúng theo mức",
  "do2-tach-nham": "Một Căn Nhà: tách nhầm",
  "do2-gop-nham": "Một Căn Nhà: gộp nhầm",
  "do2-tre-ngung-rao": "Một Căn Nhà: độ trễ ngừng rao",
  "s03-moc-ngay": "Số mốc S03 theo ngày", // pipeline/sql/600_data_flow.sql (SM1) — vẽ ở /ops/data-flow, bảng chung loại dòng này
  "s03-vong-phut": "Vòng phút của tin S03 theo ngày", // scripts/vong-phut/do-ngay.mjs (BT37) — vẽ ở /ops/data-flow, bảng chung loại dòng này
}
const COT_ENUM: Record<string, string> = {
  kind: "loại tin",
  confidence: "độ tin trích xuất",
  price_tier: "bậc giá",
  property_type: "loại hình",
}

/** Cột enum của bảng danh bạ (DB2b) — tên cột trùng cột của sale_offers (`kind`) nên tra theo `<bảng>.<cột>` trước. */
const COT_ENUM_THEO_BANG: Record<string, string> = {
  "parties.status": "trạng thái danh bạ",
  "registry_aliases.kind": "loại bí danh",
  "registry_events.kind": "sự kiện danh bạ",
  "party_roles.role": "vai của người",
  "party_contacts.kind": "loại liên lạc",
  "party_contacts.rule_id": "luật liên lạc",
}

/** Tên kiểm của bên ghi → tên tiếng Việt. `entity` (bảng) phân biệt cột enum trùng tên giữa các bảng. */
export function dqCheckName(check: string, entity?: string): DqText {
  if (Object.hasOwn(TEN_KIEM, check)) return { text: TEN_KIEM[check], known: true }
  const m = check.match(/^enum-vocab:(\w+)$/)
  const theoBang = m && entity ? `${entity}.${m[1]}` : null
  if (theoBang && Object.hasOwn(COT_ENUM_THEO_BANG, theoBang)) return { text: `Từ vựng ${COT_ENUM_THEO_BANG[theoBang]}`, known: true }
  if (m && Object.hasOwn(COT_ENUM, m[1])) return { text: `Từ vựng ${COT_ENUM[m[1]]}`, known: true }
  return { text: "Kiểm khác (chưa diễn giải)", code: check, known: false }
}

const DOI_TUONG: Record<string, string> = {
  market_metrics: "Chỉ số thị trường",
  listing_stats: "Số liệu listing",
  areas: "Khu vực",
  sale_offers: "Tin rao",
  parties: "Danh bạ người",
  registry_aliases: "Bí danh người",
  registry_events: "Sự kiện danh bạ người",
  party_roles: "Vai trò của người",
  party_contacts: "Liên lạc của người",
  regex: "Bộ đọc theo luật",
  llm: "Bộ đọc AI",
  all: "Mọi thị trường",
  enrichment_proposals: "Bảng đề xuất",
  sellers: "Bảng người bán",
  entity_match: "Thẻ ghép căn chờ duyệt",
  "S04/danang": "S04 · Đà Nẵng",
  "S04/haiphong": "S04 · Hải Phòng",
}

/** Ô độ đúng của eval-classify (PL9): `<lát>|<phân khúc>|<cách đọc>|<trường>`. */
const LAT_NHAN: Record<string, string> = { ocp1: "Lát OCP1" }
const CACH_DOC_NHAN: Record<string, string> = { parser: "Bộ đọc theo luật" }
const PHAN_KHUC_NHAN: Record<string, string> = { "tat-ca": "mọi loại hình", "khong-neu": "loại hình không nêu" }
/** Nhãn trường của màn gắn nhãn; trường `project` gọi theo CONTEXT.md («Dự án», mục 39 Hỏi-1) — lấy thẳng từ FIELD_LABEL. */
export const TRUONG_DO_DUNG: Record<string, string> = { ...FIELD_LABEL }
function oDoDung(entity: string): DqText | null {
  const m = entity.match(/^([a-z0-9]+)\|([a-z_-]+)\|([a-z0-9_]+)\|([a-z_0-9]+)$/)
  if (!m) return null
  const [, lat, pk, cd, truong] = m
  const pt = propertyTypeLabel(pk)
  const pkNhan = Object.hasOwn(PHAN_KHUC_NHAN, pk) ? PHAN_KHUC_NHAN[pk] : pt.known ? pt.label : null
  if (!Object.hasOwn(LAT_NHAN, lat) || !pkNhan || !Object.hasOwn(CACH_DOC_NHAN, cd) || !Object.hasOwn(TRUONG_DO_DUNG, truong)) return null
  return { text: `${LAT_NHAN[lat]} · ${pkNhan} · ${CACH_DOC_NHAN[cd]} · ${TRUONG_DO_DUNG[truong]}`, known: true }
}

/** Đối tượng kiểm: tên bảng, `sale_offers:S0x`, `S0x/<mã thị trường>`, mã khu vực `vn-…`, mã thị trường trần. */
export function dqEntityLabel(entity: string, areaNames: ReadonlyMap<string, string>): DqText {
  if (Object.hasOwn(DOI_TUONG, entity)) return { text: DOI_TUONG[entity], known: true }
  const o = oDoDung(entity)
  if (o) return o
  const tin = entity.match(/^sale_offers:(S0\d)$/)
  if (tin) return { text: `Tin rao · ${tin[1]}`, known: true }
  if (/^S\d\d$/.test(entity)) return { text: `Nguồn ${entity}`, known: true } // mã nguồn trần (media:local-file)
  const nguon = entity.match(/^(S0\d)\/(.+)$/)
  const tt = marketNameOf(nguon ? nguon[2] : entity, areaNames)
  if (tt.known) return { text: nguon ? `${nguon[1]} · ${tt.name}` : tt.name, known: true }
  return { text: "Đối tượng khác (chưa diễn giải)", code: entity, known: false }
}

/** Mười trường của bảng so trên thẻ ghép căn + người đăng, đúng thứ tự detail của the-duyet:do-day. */
const TRUONG_DO_DAY = ["giá", "diện tích", "giá/m²", "phường", "loại hình", "phòng ngủ", "phòng tắm", "đường", "toà", "tầng", "người đăng"]
/** Số thập phân kiểu Việt («0.966» → «0,966»). */
const so = (s: string) => s.replace(".", ",")
/** Số nguyên có dấu chấm nghìn. */
const nguyen = (s: string) => (/^\d+$/.test(s) ? Number(s).toLocaleString("vi-VN") : s)
const chuaCo = (s: string) => (s === "null" || s === "n/a" ? "chưa có" : s)
/** Kỳ «2026-09» → «09/2026». */
const ky = (s: string) => (/^\d{4}-\d{2}$/.test(s) ? `${s.slice(5)}/${s.slice(0, 4)}` : chuaCo(s))

/** Nhãn giá trị của sáu trục danh bạ (sổ từ vựng, không viết tay). */
const NHAN_DANH_BA: Record<string, string> = {
  ...LABELS_VI.registry_status,
  ...LABELS_VI.alias_kind,
  ...LABELS_VI.registry_event_kind,
  ...LABELS_VI.party_role,
  ...LABELS_VI.contact_kind,
  ...LABELS_VI.contact_rule,
}

const GIA_TRI_ENUM = (v: string): string => {
  for (const f of [propertyTypeLabel, offerKindLabel, confidenceLabel]) {
    const n = f(v)
    if (n.known) return n.label
  }
  if (Object.hasOwn(NHAN_DANH_BA, v)) return NHAN_DANH_BA[v]
  return v // P0/P1/P2 — mã bậc giá giữ nguyên
}

const TRUONG_F1: Record<string, string> = {
  kind: "loại tin",
  priceVnd: "giá",
  pricePerm2Vnd: "giá/m²",
  areaM2: "diện tích",
  bedrooms: "phòng ngủ",
  phuong: "phường",
}

/** Bốn ô chuẩn đầu ra và kết luận của ô, chép từ scripts/chuan-dau-ra/xet.mjs (app không nhập mã ngoài app/). */
const O_CHUAN: Record<string, string> = { shape: "đúng khuôn", freshness: "tươi", completeness: "đủ", pacing: "nhịp và trần" }
const DO_TUOI: Record<string, string> = { newest_age_hours: "lần thu mới nhất", oldest_age_hours: "phần cũ nhất" }
const KET_LUAN_CHUAN: Record<string, string> = { lech: "lệch", "chua-khai": "chưa khai chuẩn", "khong-do-duoc": "không đo được" }
type DoChuan = { measure: string; value: number | null; limit: number | null; verdict: string }

/** Câu của một ô chưa đạt. Ô tươi dựng từ số (lý do của lệnh đo viết cho người gõ lệnh); ô đúng khuôn chỉ lấy câu đếm; bỏ mã thước trong ngoặc. */
function lyDoChuan(o: string, c: { measures: DoChuan[]; reasons: string[] }): string {
  if (o !== "freshness") return (o === "shape" ? c.reasons.slice(0, 1) : c.reasons).map((r) => r.replace(/ \([a-z]+(?:_[a-z0-9]+)+\)/g, "").replace(/^bộ canh: (?=bộ canh )/, "")).join("; ")
  const gio = (v: number | null) => (v === null ? "chưa có số" : `${so(String(v))} giờ`)
  const xau = c.measures.filter((x) => x.verdict !== "dat").sort((a, b) => (b.value ?? Infinity) - (a.value ?? Infinity))
  const dau = Object.keys(DO_TUOI).flatMap((m) => xau.find((x) => x.measure === m) ?? [])
  return dau.map((x) => `${DO_TUOI[x.measure]} ${gio(x.value)}, hạn ${gio(x.limit)}`).join("; ")
}

/** C2: JSON của một dòng `scorecard:chuan-dau-ra` → một câu; null khi sai khuôn. */
function chuanDauRa(d: string): string | null {
  try {
    const j = JSON.parse(d) as { cells: Record<string, { verdict: string; measures: DoChuan[]; reasons: string[] }> }
    const hong = Object.entries(O_CHUAN).filter(([o]) => j.cells[o].verdict !== "dat")
    if (hong.length === 0) return "Đạt cả bốn chuẩn: đúng khuôn, tươi, đủ, nhịp và trần"
    if (hong.some(([o]) => !Object.hasOwn(KET_LUAN_CHUAN, j.cells[o].verdict))) return null
    return hong.map(([o, ten]) => `Ô «${ten}» ${KET_LUAN_CHUAN[j.cells[o].verdict]}: ${lyDoChuan(o, j.cells[o])}`).join(" · ")
  } catch {
    return null // JSON hỏng hay thiếu ô → «chưa diễn giải» kèm mã thô
  }
}

/** Chi tiết kiểm → câu tiếng Việt. `check` chỉ dùng để phân biệt khuôn trùng hình. */
export function dqDetail(check: string, detail: string | null): DqText {
  if (detail === null || detail === "") return { text: "—", known: true }
  const d = detail.trim()
  let m: RegExpMatchArray | null
  if ((m = d.match(/^vi phạm: (\d+)$/))) return { text: `${nguyen(m[1])} vi phạm`, known: true }
  if ((m = d.match(/^dòng toàn NULL: (\d+)$/))) return { text: `${nguyen(m[1])} dòng rỗng toàn bộ`, known: true }
  if ((m = d.match(/^slug rỗng\/lệch: (\d+)$/))) return { text: `${nguyen(m[1])} mã khu vực rỗng hoặc lệch`, known: true }
  if ((m = d.match(/^(\d+) khu vực con có tâm ngoài polygon cha \/ (\d+) con$/)))
    return { text: `${nguyen(m[1])}/${nguyen(m[2])} khu vực con nằm ngoài khu vực cha`, known: true }
  if ((m = d.match(/^7 ngày gần: (\d+) vs 7 ngày trước: (\d+)$/)))
    return { text: `7 ngày gần: ${nguyen(m[1])} · 7 ngày trước: ${nguyen(m[2])}`, known: true }
  if ((m = d.match(/^snapshot mới (\d+) vs trước (\d+) \(([+-]?\d+)\)$/)))
    return { text: `Snapshot mới ${nguyen(m[1])} · trước ${nguyen(m[2])} (${m[3]})`, known: true }
  if ((m = d.match(/^median ADR (\d+) vs (\d+)$/)))
    return { text: `ADR trung vị ${nguyen(m[1])} · kỳ trước ${nguyen(m[2])}`, known: true }
  if ((m = d.match(/^snapshot cuối (\d{4}-\d{2}-\d{2}) \((\d+) ngày, SLO (\d+)\)$/)))
    return { text: `Snapshot cuối ${m[1]} (${m[2]} ngày, SLO ${m[3]} ngày)`, known: true }
  if (d === "chưa có snapshot") return { text: "Chưa có snapshot", known: true }
  if ((m = d.match(/^(\d+)\/(\d+) tin căn hộ S03 có tầng$/)))
    return { text: `${nguyen(m[1])}/${nguyen(m[2])} tin căn hộ S03 có tầng (số tầng hoặc dải)`, known: true }
  if (d === "chưa có crosswalk S02 nào") return { text: "Chưa nối thị trường S02 nào", known: true }
  if ((m = d.match(/^our=(\w+) (?:s02|S02|airdna)_active=(\w+)\(([^)]*)\) universe=(\w+) history=(\w+)m coverage=([\d.]+%|n\/a) captured_age=(\w+|n\/a)d$/)))
    return {
      text:
        `Tự thu ${nguyen(m[1])} · S02 đang hoạt động ${nguyen(chuaCo(m[2]))} (${ky(m[3])}) · đã mua ${nguyen(chuaCo(m[4]))} · ` +
        `lịch sử ${chuaCo(m[5])} tháng · độ phủ ${so(chuaCo(m[6]))} · số tham chiếu ${m[7] === "n/a" ? "chưa có" : `${m[7]} ngày tuổi`}`,
      known: true,
    }
  if ((m = d.match(/^(\d+) giá trị ngoài vocabulary \(([^)]*)\)$/)))
    return { text: `${nguyen(m[1])} giá trị ngoài danh sách cho phép (${m[2].split("|").map(GIA_TRI_ENUM).join(", ")})`, known: true }
  if ((m = d.match(/^(\d+) giá trị ngoài vocabulary, ví dụ: (.+)$/)))
    return { text: `${nguyen(m[1])} giá trị ngoài danh sách cho phép, ví dụ:`, code: m[2], known: true }
  if ((m = d.match(/^(\d+)\/(\d+) offers có loại hình$/)))
    return { text: `${nguyen(m[1])}/${nguyen(m[2])} tin rao có loại hình`, known: true }
  if ((m = d.match(/^rows=(\d+) local=(\d+) offers_with_media=(\d+)$/)))
    return { text: `${nguyen(m[1])} ảnh · ${nguyen(m[2])} đã tải · ${nguyen(m[3])} tin có ảnh`, known: true }
  if ((m = d.match(/^applied=(\d+) missing=(\d+)$/)))
    return { text: `${nguyen(m[1])} đề xuất đã áp · ${nguyen(m[2])} thiếu phát biểu`, known: true }
  if ((m = d.match(/^units=(\d+) B0=(\d+) B1=(\d+) B2=(\d+) B3=(\d+) B4=(\d+) B5=(\d+)$/)))
    return { text: [`${nguyen(m[1])} đơn vị`, ...m.slice(2).map((n, i) => `B${i} ${nguyen(n)}`)].join(" · "), known: true }
  const kiemDanhBa = check.match(/^danh-ba-sdt:(n[1-6])$/)
  if (kiemDanhBa) {
    const kiem = kiemDanhBa[1]
    if ((m = d.match(/^so=(\d+) tong=(\d+)$/)) && ["n1", "n2", "n5"].includes(kiem)) {
      const [, so, tong] = m
      if (kiem === "n1") return { text: `${nguyen(so)}/${nguyen(tong)} cặp một–một chưa gộp`, known: true }
      if (kiem === "n2") return { text: `${nguyen(so)}/${nguyen(tong)} người theo SĐT không có tin`, known: true }
      return { text: `${nguyen(so)} bài bộ bóc bỏ sót · ${nguyen(tong)} bài có số`, known: true }
    }
    if (kiem === "n3" && (m = d.match(/^sellers=(\d+) sdt_tren_tin=(\d+)$/)))
      return { text: `${nguyen(m[1])} dòng bảng người bán · ${nguyen(m[2])} SĐT trên tin`, known: true }
    if (kiem === "n6" && (m = d.match(/^trung=(\d+) thua=(\d+) thieu=(\d+) tong=(\d+)$/)))
      return {
        text: `${nguyen(m[1])} số thuộc hai người · ${nguyen(m[2])} số lạ không có trên tin · ${nguyen(m[3])} số trên tin chưa có người · ${nguyen(m[4])} số trong danh bạ`,
        known: true,
      }
    if (kiem === "n4" && (m = d.match(/^nhieu=(\d+) rong=(\d+) tong=(\d+)$/)))
      return { text: `${nguyen(m[1])} tin nhiều số · ${nguyen(m[2])} tin trống số dù bài có số · ${nguyen(m[3])} tin`, known: true }
  }
  // Nhãn số chưa xác minh (450, 070); vế «S03 qua người đăng» thêm ở 079 (enrich-nguoi-s03) — DB chạy 450 trước 079 còn dạng cũ.
  if (
    check === "so-chua-xac-minh" &&
    (m = d.match(/^S06 có số: (\d+), chưa xác minh: (\d+), nguồn khác có nhãn: (\d+)(?:, S03 qua người đăng: (\d+))?$/))
  )
    return {
      text: [
        `${nguyen(m[1])} tin S06 có số`,
        `${nguyen(m[2])} số chưa xác minh`,
        `${nguyen(m[3])} tin nguồn khác mang nhãn`,
        ...(m[4] === undefined ? [] : [`${nguyen(m[4])} tin S03 có số qua người đăng`]),
      ].join(" · "),
      known: true,
    }
  if (/^the-duyet:(roi-kho|anh-ops|anh-admin)$/.test(check) && (m = d.match(/^tong=(\d+) so=(\d+) ben=(\d+)$/)))
    return { text: `${nguyen(m[2])}/${nguyen(m[1])} thẻ chờ · ${nguyen(m[3])} bên`, known: true }
  if (
    /^the-duyet:do-day$/.test(check) &&
    (m = d.match(/^tong=(\d+) gia=(\d+) dt=(\d+) gia_m2=(\d+) phuong=(\d+) loai=(\d+) pn=(\d+) wc=(\d+) duong=(\d+) toa=(\d+) tang=(\d+) nguoi_dang=(\d+)$/))
  )
    return {
      text: [`${nguyen(m[1])} tin còn sống`, ...TRUONG_DO_DAY.map((t, i) => `${t} ${nguyen(m![i + 2])}`)].join(" · "),
      known: true,
    }
  if (
    (m = d.match(
      /^run=\S+ tap=nguoi split=(test|dev) n=(\d+) dung=(\d+|-) ti_le=([\d.]+|-) can_duoi=([\d.]+|-) nguong=([\d.]+) nhom=([AB]) ly_do=(-|chua-co-nhan-nguoi|chua-co-cach-doc) bat_dong=(\d+) mat_chu=(\d+)$/,
    ))
  ) {
    const [, split, n, dung, , canDuoi, nguong, nhom, lyDo, batDong, matChu] = m
    const nguongChu = `ngưỡng ${so(nguong)} (nhóm ${nhom})`
    const dau =
      lyDo === "chua-co-cach-doc" ? "Bỏ qua — chưa có cách đọc cho trường này"
      : lyDo === "chua-co-nhan-nguoi" ? "Bỏ qua — chưa có nhãn người"
      : `Đúng ${nguyen(dung)}/${nguyen(n)} · cận dưới ${so(canDuoi)}`
    const them = [
      split === "test" ? "tập chấm" : "tập chỉnh luật",
      ...(batDong !== "0" ? [`${nguyen(batDong)} trường người gắn bất đồng`] : []),
      ...(matChu !== "0" ? [`${nguyen(matChu)} tin mất chữ`] : []),
    ]
    return { text: [dau, nguongChu, ...them].join(" · "), known: true }
  }
  // GCQ1 (do-quy-uoc-nhom.mjs): một ô = một thẻ quy ước × một trường
  if (check === "gcq1-quy-uoc" && d.startsWith("{")) {
    try {
      const j = JSON.parse(d) as Record<string, unknown>
      const dem = [j.the, j.bai, j.dat, j.duoi_nguong, j.thieu_mau]
      if (dem.every((v) => Number.isInteger(v)) && typeof j.nguong === "number") {
        const [the, bai, dat, duoi, thieu] = dem.map((v) => nguyen(String(v)))
        return {
          text: `${the} thẻ quy ước · ${bai} bài có nhãn người · ${dat} ô đạt ngưỡng ${so(String(j.nguong))} · ${duoi} ô dưới ngưỡng · ${thieu} ô thiếu mẫu`,
          known: true,
        }
      }
    } catch {
      // JSON hỏng → rơi xuống «chưa diễn giải» kèm mã thô
    }
  }
  if (check === "scorecard:chuan-dau-ra") {
    const cau = chuanDauRa(d)
    if (cau) return { text: cau, known: true }
  }
  // DV5 (450, migration 143): detail là JSON {con_trai_tinh, da_xu: {doi_phuong, ve_tinh, de_trong}}
  if (check === "s03-phuong-trai-du-an" && d.startsWith("{")) {
    try {
      const j = JSON.parse(d) as { con_trai_tinh?: unknown; da_xu?: Record<string, unknown> }
      const x = j.da_xu ?? {}
      const vals = [j.con_trai_tinh, x.doi_phuong, x.ve_tinh, x.de_trong]
      if (vals.every((v) => Number.isInteger(v)))
        return {
          text:
            `${nguyen(String(vals[0]))} tin còn trái tỉnh · đã xử: ${nguyen(String(vals[1]))} đổi phường, ` +
            `${nguyen(String(vals[2]))} về tỉnh dự án, ${nguyen(String(vals[3]))} để trống`,
          known: true,
        }
    } catch {
      // JSON hỏng → rơi xuống «chưa diễn giải» kèm mã thô
    }
  }
  if (d === "samples=0") return { text: "Chưa có mẫu", known: true }
  if ((m = d.match(/^samples=(\d+) avgF1=([\d.]+)((?: \w+=[\d.]+)*)$/))) {
    const truong = m[3].trim() ? m[3].trim().split(" ").map((kv) => kv.split("=")) : []
    if (truong.every(([k]) => Object.hasOwn(TRUONG_F1, k)))
      return {
        text: [`${nguyen(m[1])} mẫu`, `F1 trung bình ${so(m[2])}`, ...truong.map(([k, v]) => `${TRUONG_F1[k]} ${so(v)}`)].join(" · "),
        known: true,
      }
  }
  return { text: "(chưa diễn giải)", code: d, known: false }
}
