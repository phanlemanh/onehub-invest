#!/usr/bin/env node
// so-khoa.cjs — SỔ KHOÁ MỘT NGUỒN (hồ sơ so-khoa-mot-nguon, hàng V2a). Mỗi khoá cấu hình mà kit đọc có ĐÚNG một dòng ở
// mảng SO_KHOA dưới đây: tên tiếng Anh (hay tên hôm nay khi chưa đổi), tên cũ còn đọc được, giải thích tiếng Việt, làn,
// điều kiện máy kiểm, thước nó dịch chuyển, lợi · mất · đảo, số đo có nguồn.
//
// `chuanHoa(text)` là đường đọc-cũ DUY NHẤT: viết lại mỗi tên cũ thành tên mới đúng dưới khối cha của nó; văn bản không
// mang tên cũ nào trả lại đúng từng byte. Bên dùng: resolveConfigKey/resolveConfigList của lib/evidence-core.cjs (nạp
// lười), bộ đọc bash của pre-merge-check.sh (`--chuan-hoa`), lệnh gộp của gói điều phối, lệnh kiểm (`--kiem`). Khuôn init
// (`--khuon`) và bảng GUIDE (`--bang`) rút từ đây; ca tests/scripts/so-khoa.test.mjs giữ hai khối tài liệu khớp từng byte.
//
// Tệp KHÔNG nạp evidence-core ở đầu (evidence-core nạp tệp này) — nạp lười trong hàm khi cần.
//
// Ba trường mỗi dòng (hồ sơ luot-cham-chi-sinh-khi-vat-doi, mảnh M5): `gia_tri_bat` — giá trị khoá mang khi BẬT (làn
// `may-bat`: giá trị khi kho không khai, lấy từ MAC_DINH của lib/khoa-mac-dinh.cjs, nguồn duy nhất; làn khác: giá trị
// `--nang --bat` ghi; null = sổ không có giá trị bật, khai tay), `ton_tien` — bật khoá làm tốn
// thêm token hay giờ máy, `kho_dao` — hệ quả khi bật khó đảo. Luật `--kiem`: `kho_dao` ⇒ làn `nguoi-quyet`; `may-bat` ⇒
// có `gia_tri_bat` (bằng MAC_DINH) và không `kho_dao`. Làn `may-bat` nghĩa là BẬT MẶC ĐỊNH: kho không khai thì bật.
'use strict';
const fs = require('fs');
const path = require('path');
// Bản chép CI của pre-merge-check.sh chỉ cần tệp này cho `--chuan-hoa`; thiếu lib/khoa-mac-dinh.cjs cạnh nó thì sổ vẫn
// nạp được (MAC_DINH rỗng) — dòng may-bat mất gia_tri_bat và `--kiem` của kit đỏ gọi tên từng khoá.
let MAC_DINH = Object.freeze({});
try { ({ MAC_DINH } = require(path.join(__dirname, '..', 'lib', 'khoa-mac-dinh.cjs'))); } catch (_) { /* xem trên */ }

const LAN = ['may-bat', 'chinh-sach', 'nguoi-quyet', 'khai-bao'];
const NHAN_LAN = { 'may-bat': 'Máy bật sẵn', 'chinh-sach': 'Chính sách rủi ro', 'nguoi-quyet': 'Người quyết', 'khai-bao': 'Khai báo của kho' };
const CHUA_DO = 'chưa đo được';

// Dòng khai báo: khoá mô tả kho, không phải quyết định — ba câu lợi/mất/đảo theo một khuôn.
function kb(khoa, giai_thich, them = {}) {
  return {
    khoa, tep: 'config.yaml', ten_cu: [], giai_thich, lan: 'khai-bao', dieu_kien: null, thuoc: 'không',
    loi_ich: 'kit chạy được phần việc dùng khoá này', danh_doi: 'không — khoá chỉ mô tả kho',
    cach_dao: 'xoá dòng khoá — hành vi khi vắng ghi ở phần giải thích', so_do: null,
    gia_tri_bat: null, ton_tien: false, kho_dao: false, ...them,
  };
}
// Dòng của tệp đợt (gói điều phối): dieu-phoi.config.json / dieu-khien.json.
const dp = (khoa, giai_thich, them = {}) => kb(khoa, giai_thich, { tep: 'dieu-phoi.config.json', ...them });

const SO_KHOA_THO = [
  // ── cấp 0 ─────────────────────────────────────────────────────────────────────────────────────────────────────
  kb('schema_version', 'Phiên bản khuôn của tệp cấu hình; hôm nay là 1.'),
  {
    khoa: 'enforcement', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', dieu_kien: null, thuoc: 'lượt gọi người/vòng',
    giai_thich: 'Mức chặn của móc ghi tệp và sổ luật trước-gộp: strict chặn, warn chỉ cảnh báo, off tắt cả hai.',
    loi_ich: 'strict giữ bằng chứng không tự dối ngay lúc ghi tệp', danh_doi: 'strict chặn cả lỗi nhỏ của kho đang chuyển sang kit',
    cach_dao: 'đổi giá trị thành warn hay off', so_do: null,
  },
  {
    khoa: 'gap_probe', tep: 'config.yaml', ten_cu: [], lan: 'nguoi-quyet', gia_tri_bat: 'required', ton_tien: true, dieu_kien: null, thuoc: 'lượt gọi người/vòng',
    giai_thich: 'Luật phản biện context sạch ở lưới trước-gộp: required chặn, advisory chỉ ghi chú, off tắt (vắng = advisory).',
    loi_ich: 'hồ sơ T2/T3 không lên Cổng Phạm vi khi chưa được phản biện', danh_doi: 'required thêm một bước máy ở mỗi vòng',
    cach_dao: 'đổi giá trị hay xoá dòng (về advisory)', so_do: null,
  },
  {
    khoa: 'recheck', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', dieu_kien: null, thuoc: 'không',
    giai_thich: 'Mức kiểm lại bằng chứng đã commit ở CI: strict, warn hay off.',
    loi_ich: 'bằng chứng đã ký không bị sửa lặng sau chữ ký', danh_doi: 'strict đỏ với báo cáo đời cũ của kho mới nhận kit',
    cach_dao: 'đổi giá trị thành warn hay off', so_do: null,
  },
  {
    khoa: 'tep_chu_ho_so', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', dieu_kien: null, thuoc: 'lượt đỏ tránh được ở CI',
    giai_thich: 'Tên tệp chữ riêng của kho ở gốc thư mục hồ sơ (tệp đo, tệp ghi chép) — PR chỉ đổi chúng không kéo hồ sơ vào xét bằng chứng cũ, như opportunity.md và decisions.jsonl. Lưới đọc khoá ở nhánh chính; mục phải là tên tệp trơn (không /, không glob) và không trùng tệp khuôn vật của kit, mục sai bị bỏ kèm một dòng NOTE; eval có paths phủ tệp thì tệp vẫn là vật; vắng = như trước từng byte.',
    loi_ich: 'ghi tệp đo vào hồ sơ đã ký không còn đòi một lượt chấm ngoài kế hoạch (đo 14/12: hàng 1h của onehub-inventory, hai lượt)', danh_doi: 'tệp khai tên ở đây mà thật ra là thứ phép đo đọc thì sửa nó không kéo xét lại — trừ khi paths của eval phủ nó',
    cach_dao: 'xoá dòng khoá hay bớt mục', so_do: null,
  },
  // ── executors ────────────────────────────────────────────────────────────────────────────────────────────────
  kb('executors.*', 'Lệnh chạy được của kho, theo loại và tên (executors.<loại>.<tên>); eval trỏ tới bằng cmd: config:<khoá>.'),
  // ── risk_tiers ───────────────────────────────────────────────────────────────────────────────────────────────
  kb('risk_tiers.t1_skip_globs', 'Mẫu tệp thuộc hạng T1 (tài liệu, cấu hình thuần) — vòng chỉ chạm chúng thì thoát vòng lặp.'),
  kb('risk_tiers.t3_paths', 'Mẫu tệp nhạy cảm — chạm một tệp khớp là hạng T3 (thêm Gate 1.5).'),
  {
    khoa: 'risk_tiers.stale_scope', tep: 'config.yaml', ten_cu: [], lan: 'may-bat', dieu_kien: null, thuoc: 'giờ máy làm-xong→gộp',
    gia_tri_bat: MAC_DINH['risk_tiers.stale_scope'], ton_tien: false, kho_dao: false,
    giai_thich: 'Phạm vi «bằng chứng cũ»: paths (vắng) chỉ coi là cũ khi diff chạm paths của eval; all là luật cũ — mọi tệp vật.',
    loi_ich: 'bớt lượt ghim lại vì đổi tệp không liên quan', danh_doi: 'eval khai paths thiếu thì một thay đổi lọt khỏi lưới cũ',
    cach_dao: 'khai all', so_do: null,
  },
  // ── signoff ──────────────────────────────────────────────────────────────────────────────────────────────────
  kb('signoff.required_for', 'Hạng cần chữ ký người ở Cổng Bằng chứng (mặc định T2, T3).'),
  kb('signoff.approvers', 'Danh sách người ký — chỉ để thông tin, lưới không cưỡng chế; nấc cuối khi suy tên người ký.'),
  kb('signoff.require_human_commit', 'Khoá đời trước (hết hiệu lực từ 2.1, ADR 0012); lưới chỉ in ghi chú khi còn khai.'),
  kb('signoff.agent_authors', 'Khoá đời trước (hết hiệu lực từ 2.1, ADR 0012); lưới chỉ in ghi chú khi còn khai.'),
  // ── dev_server · capture · discovery · production ───────────────────────────────────────────────────────────
  kb('dev_server.start', 'Lệnh khởi bản chạy của kho cho eval ui-check.'),
  kb('dev_server.url', 'Địa chỉ bản chạy cho eval ui-check.'),
  kb('dev_server.api_base', 'Danh sách tiền tố API thật khi khác gốc của url — khoanh lưới mạng của ui-check.'),
  kb('dev_server.login', 'Đường tương đối gốc kho tới một tệp của kho mô tả lối đăng nhập thử trên máy cục bộ (hàm thử, người dùng gieo, hộp thư thử) — con trỏ, không chứa mã hay bí mật; hồ sơ có eval ui-check thì người chấm được chỉ tới tệp ấy, tệp không có thì s4-args dừng; vắng = lời gọi ui-check như trước.'),
  kb('capture.ui', 'Lệnh chụp màn ra tệp cho trình chiếu bằng chứng ở Cổng Bằng chứng.'),
  kb('discovery.brainstorm_skill', 'Skill nghĩ ý của kho mà lệnh vào phiên gợi ý ở bước khám phá.'),
  kb('production.nhanh', 'Nhánh đang phục vụ người dùng thật — bộ đọc hồ sơ dùng để biết vật đã tới prod chưa.', { doi_ten_sau: 'production.branch' }),
  // ── design · design_floor · design_pass ─────────────────────────────────────────────────────────────────────
  kb('design.surface_globs', 'Mẫu tệp giao diện của kho — bật làn thiết kế và lưới lệch hạng thiết kế ở lượt chấm.'),
  kb('design_floor.tokens', 'Tệp token thiết kế của kho cho sàn thiết kế.'),
  kb('design_floor.registry', 'Sổ thành phần của kho cho sàn thiết kế.'),
  {
    khoa: 'design_floor.niem_phong', tep: 'config.yaml', ten_cu: [], lan: 'nguoi-quyet', dieu_kien: null, thuoc: 'không',
    giai_thich: 'Niêm phong bậc M3 của sàn thiết kế — chỉ người ghi; bật thì độ phủ token cũng chặn.',
    loi_ich: 'kho đã sạch hex thô giữ được mức sạch', danh_doi: 'mọi trang mới phải đủ token mới qua', cach_dao: 'xoá dòng khoá',
    so_do: null, doi_ten_sau: 'design_floor.sealed',
  },
  kb('design_floor.sinh_lai', 'Lệnh sinh lại của kho chạy cuối S3 sau khi tự sửa trang giao diện.', { doi_ten_sau: 'design_floor.regen_cmds' }),
  kb('design_pass.proto_route', 'Đường của bản mẫu bấm được cho nghi thức thiết kế.'),
  kb('design_pass.ds_skill', 'Skill chuẩn hệ thiết kế của kho mà nghi thức thiết kế nạp làm nguồn luật.'),
  kb('design_pass.dev_cmd', 'Lệnh khởi bản mẫu cho nghi thức thiết kế.'),
  kb('design_pass.host_embed.guide', 'Tài liệu nhúng bản mẫu vào bản chạy của kho.'),
  kb('design_pass.host_embed.route', 'Đường nhúng bản mẫu trong bản chạy.'),
  kb('design_pass.host_embed.dev_flag', 'Cờ bật chế độ nhúng bản mẫu.'),
  // ── feature_loop ─────────────────────────────────────────────────────────────────────────────────────────────
  kb('feature_loop.suite_keys', 'Danh sách khoá executors chạy ở mỗi lượt chấm và mỗi lượt ghim lại.', { khuon: '#   suite_keys: [<khoá executors>]   # S4 thêm bằng scripts/config-patch.mjs' }),
  kb('feature_loop.suite_paths', 'Glob của từng khoá bộ test, mỗi dòng là tên khoá, một dấu cách, một glob: lượt có mốc mang sang (máy tự tính từ run-log) mang kết quả khoá sang khi lần sửa không chạm glob của nó, lượt trước xanh, cấu hình không đổi, cây sạch; vắng = bộ test luôn chạy lại.'),
  kb('feature_loop.suite_long_running', 'Thời lượng tối đa (phút, 1..240) của từng khoá bộ test, mỗi dòng là tên khoá, một dấu cách, số phút: lượt chấm chạy lệnh của khoá ấy theo đường lệnh dài (chạy nền, chờ bằng lệnh máy sinh, hạn = số phút) thay vì để công cụ cắt ở trần 600 giây; vắng = bộ test đi đường thường.'),
  {
    khoa: 'feature_loop.suites_after_evals', tep: 'config.yaml', ten_cu: [], lan: 'may-bat', dieu_kien: null, thuoc: 'phút máy/lượt chấm',
    gia_tri_bat: MAC_DINH['feature_loop.suites_after_evals'], ton_tien: false, kho_dao: false,
    giai_thich: 'Chuỗi lệnh bộ test chỉ mở sau nhánh eval, và không mở khi một lệnh eval đỏ (lượt REJECT, dòng suite-bo-qua); vắng = bật; false = hai nhánh chạy đồng thời.',
    loi_ich: 'lượt đã chắc REJECT không tốn giờ máy chạy bộ test', danh_doi: 'lượt xanh dài thêm đúng thời gian nhánh eval',
    cach_dao: 'khai false', so_do: null,
  },
  {
    khoa: 'feature_loop.suites_from_ci', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', dieu_kien: null, thuoc: 'phút máy/lượt chấm',
    giai_thich: 'Khoá bộ test đọc từ CI, mỗi dòng là tên khoá, một dấu cách, một mẫu tên job (* là đại diện): lượt chấm không chạy các khoá này tại máy, doc-ci.mjs đọc kết luận từng job khớp mẫu trên đúng commit lượt chấm; thẻ Cổng Bằng chứng và bước máy đã thông chờ tới khi đã đọc; vắng hay rỗng = như trước từng byte.',
    loi_ich: 'lượt chấm giữ khoá s4 ngắn đi đúng phần bộ test đã khai', danh_doi: 'vòng chờ lượt CI trên đúng commit sau lượt chấm; GitHub hỏng thì vòng BLOCKED, không tự chạy tại máy',
    cach_dao: 'xoá khối khoá', so_do: null,
  },
  {
    khoa: 'feature_loop.pre_push_premerge', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', dieu_kien: null, thuoc: 'lượt đỏ tránh được ở CI',
    giai_thich: 'Mỗi lần đẩy nhánh ở phiên (móc PreToolUse của feature-loop) và mỗi lần pr-san-sang.mjs đẩy, chạy lưới trước-gộp tại máy trên cây đã gộp nhánh chính: khối tránh được thì chặn và gọi tên hồ sơ, khối dở theo thiết kế (vòng chưa chấm, chờ ký) thì in ra mà đi; sổ chạy ở <git-common-dir>/truoc-khi-day.jsonl; vắng hay khác true = như trước từng byte.',
    loi_ich: 'lỗi tránh được (bằng chứng cũ, approved_by trống, PR thiếu hồ sơ) bắt trước khi nhánh rời máy, không tốn một lượt CI đỏ', danh_doi: 'mỗi lần đẩy chờ thêm một lượt lưới trước-gộp chạy tại máy; lần đẩy ngoài phiên không qua móc',
    cach_dao: 'xoá dòng khoá hay đổi thành false', so_do: null,
  },
  kb('feature_loop.suites_from_ci_workflow', 'Tên workflow CI mà doc-ci.mjs đọc lượt của nó; vắng = mọi workflow chạy trên commit.'),
  kb('feature_loop.models', 'Model theo vai của tác tử chấm (judge, finder…); session = kế thừa model phiên.', { khuon: '#   models: { judge: opus, finder: session }   # tuỳ chọn: model theo vai của tác tử chấm' }),
  kb('feature_loop.ship_default', 'Cách S5 giao vật: pr (vắng = pr), merge, branch hay ask.', { khuon: '#   ship_default: pr         # pr (vắng = pr) | merge | branch | ask' }),
  kb('feature_loop.ui_standards_skill', 'Skill chuẩn giao diện của kho mà S1 nạp làm đối trọng chuẩn nội.', { khuon: '#   ui_standards_skill: <skill chuẩn giao diện của kho>' }),
  {
    khoa: 'feature_loop.review_skill', tep: 'config.yaml', ten_cu: [], lan: 'khai-bao', ton_tien: true, dieu_kien: null, thuoc: 'không',
    giai_thich: 'Đường tới SKILL.md quy trình soát của kho; s4-args đưa nó vào lượt chấm, lượt chấm thiếu nó không qua được.',
    loi_ich: 'quy trình soát của kho chạy ở mọi lượt chấm, không trông phiên nhớ (#44)',
    danh_doi: 'thêm một làn tìm lỗi mỗi lượt chấm', cach_dao: 'xoá dòng khoá — lượt chấm về soát theo quy ước chung', so_do: null,
    khuon: '#   review_skill: <đường tới SKILL.md quy trình soát của kho>   # có thì lượt chấm thiếu nó không qua',
  },
  {
    khoa: 'feature_loop.repin_parallel_suites', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', gia_tri_bat: 'true',
    dieu_kien: 'các suite cho cùng mã thoát khi chạy song song — máy chưa kiểm được rẻ', thuoc: 'phút máy/lượt chấm',
    giai_thich: 'Làn ghim lại chạy các suite song song (eval vẫn tuần tự).',
    loi_ich: 'lượt ghim lại ngắn hơn khi kho có nhiều suite', danh_doi: 'suite giẫm chân nhau thì đỏ vì hạ tầng',
    cach_dao: 'xoá dòng khoá', so_do: null,
    khuon: '#   repin_parallel_suites: true  # làn ghim lại chạy suite song song (eval vẫn tuần tự); đo cùng mã thoát trước',
  },
  {
    khoa: 'feature_loop.repin_retry', tep: 'config.yaml', ten_cu: [], lan: 'may-bat', dieu_kien: null, thuoc: 'lượt đỏ tránh được ở CI',
    gia_tri_bat: MAC_DINH['feature_loop.repin_retry'], ton_tien: false, kho_dao: false,
    giai_thich: 'Chạy lại một lệnh đỏ của làn ghim lại một lần, riêng lẻ; gọi tên ca chập chờn (không bao giờ eval model); vắng = 1.',
    loi_ich: 'một ca chập chờn không làm đỏ cả lượt ghim lại', danh_doi: 'lượt ghim lại có lệnh đỏ thật dài thêm một lần chạy lệnh ấy',
    cach_dao: 'khai 0', so_do: null,
    khuon: '#   repin_retry: 1           # chạy lại lệnh đỏ một lần (không bao giờ eval model)',
  },
  kb('feature_loop.model_evals', 'Các eval gọi model thật — không bao giờ chạy lại, đếm riêng; lượt chấm chạy chúng sau cùng.', { khuon: '#   model_evals: [<slug>/<Eid>]  # eval gọi model thật' }),
  kb('feature_loop.model_carry_cmd', 'Lệnh in dấu vân tay môi trường model — bật dùng lại kết quả eval model theo băm đầu vào.', { khuon: '#   model_carry_cmd: "<lệnh>"  # in dấu vân tay môi trường model; có thì eval model dùng lại theo băm đầu vào' }),
  kb('feature_loop.repin_budget_min', 'Trần phút của làn ghim lại (đặt dưới trần công cụ); vượt thì thoát 4.', { khuon: '#   repin_budget_min: 80     # trần phút của làn ghim lại' }),
  kb('feature_loop.repin_cost_cmd', 'Lệnh in một số tăng theo chi phí; dòng tổng kết của làn ghi phần chênh.', { khuon: '#   repin_cost_cmd: "<lệnh>"  # in một số tăng theo chi phí' }),
  {
    khoa: 'feature_loop.repin_scope', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', gia_tri_bat: 'diff', dieu_kien: null, thuoc: 'giờ máy làm-xong→gộp',
    giai_thich: 'Phạm vi làn ghim lại: diff chỉ chạy lại eval có paths giao phần đổi từ pin cũ (suite chung luôn chạy), eval khác giữ kết quả đạt kèm vết; full (vắng) chạy mọi eval.',
    loi_ich: 'lượt ghim lại sau chữ ký ngắn hơn khi main dời mà không chạm vùng của eval', danh_doi: 'eval khai paths thiếu thì giữ kết quả mà vật nó đo đã đổi',
    cach_dao: 'xoá dòng (về full), hoặc chạy làn với --tron-bo', so_do: null,
    khuon: '#   repin_scope: diff         # làn ghim lại chỉ chạy lại eval có paths giao phần đổi; --tron-bo chạy trọn',
  },
  kb('feature_loop.repin_ci_blank_env', 'Biến môi trường đặt RỖNG cho suite của làn ghim lại (như CI); eval theo khoá eval_blank_env.', { khuon: '#   repin_ci_blank_env: [KEY]  # suite chạy với các biến này rỗng (như CI)' }),
  kb('feature_loop.eval_blank_env', 'Biến môi trường gán RỖNG (không xoá — xoá thì bộ nạp .env điền lại) cho lệnh eval test/script ở lượt chấm (thường · lệnh dài · đường nền) và ở làn ghim lại; run-log mang env_trong, dòng repin mang evals_env_trong; bộ test không đổi; vắng = eval chạy với môi trường của phiên chấm, và s4-args in một dòng cờ vàng khi gốc kho có .env hay .env.local.'),
  {
    khoa: 'feature_loop.red_on_base', tep: 'config.yaml', ten_cu: ['feature_loop.do_san_tren_nen'], lan: 'may-bat',
    dieu_kien: null, thuoc: 'giờ máy làm-xong→gộp',
    gia_tri_bat: MAC_DINH['feature_loop.red_on_base'], ton_tien: false, kho_dao: false,
    giai_thich: 'Nhận nhãn «đỏ sẵn trên nền»: dòng ghim lại mang do_san chỉ được nhận khi cùng chỗ đỏ đã ghi trên nhánh chính; vắng = bật.',
    loi_ich: 'một đỏ có sẵn trên nhánh chính không chặn hồ sơ không chạm nó', danh_doi: 'một đỏ thật trùng chỗ đỏ cũ có thể bị đọc là đỏ sẵn',
    cach_dao: 'khai false', so_do: null,
    khuon: '#   red_on_base: true        # chính sách: nhận nhãn «đỏ sẵn trên nền» khi nhánh chính đã ghi cùng chỗ đỏ',
  },
  {
    khoa: 'feature_loop.duong_nen_doc_lai', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', dieu_kien: null, thuoc: 'giờ máy làm-xong→gộp',
    giai_thich: 'Đường nền đọc lại kết quả bộ test XANH đã có cho đúng commit gốc (mọi worktree của bản clone) thay vì chạy lại; vắng = chạy mỗi lần.',
    loi_ich: 'vòng hay dãy thứ hai trên cùng commit không chạy lại bộ test của nền', danh_doi: 'kho có thư mục phụ thuộc bị git bỏ qua theo worktree có thể đọc nhầm kết quả xanh của worktree khác',
    cach_dao: 'xoá dòng khoá; nghi một lần đọc lại thì chạy đường nền kèm --chay-lai', so_do: null, doi_ten_sau: 'feature_loop.baseline_reuse',
  },
  {
    khoa: 'feature_loop.cung_luot_khi_vat_khong_doi', tep: 'config.yaml', ten_cu: [], lan: 'may-bat', dieu_kien: null, thuoc: 'lượt gọi người/vòng',
    gia_tri_bat: MAC_DINH['feature_loop.cung_luot_khi_vat_khong_doi'], ton_tien: false, kho_dao: false,
    giai_thich: 'Lượt REJECT mà từ đó tới nay vật không đổi (chỉ thước, hồ sơ hay cấu hình đổi) thì lần chấm kế giữ CÙNG lượt, một lần, không đếm vào trần ba lượt; vắng = bật.',
    loi_ich: 'lượt đỏ vì thước hay hạ tầng không đẩy vòng tới thẻ Lối ra', danh_doi: 'thêm một lần chấm lại mỗi lượt khi vật không đổi',
    cach_dao: 'khai false', so_do: null,
  },
  {
    khoa: 'feature_loop.route_out_of_contract', tep: 'config.yaml', ten_cu: ['feature_loop.ngoai_n_tu_dinh_tuyen'], lan: 'chinh-sach', gia_tri_bat: 'true',
    dieu_kien: 'luôn', thuoc: 'lượt gọi người/vòng',
    giai_thich: 'Máy tự ghi định tuyến cho mục ngoài hợp đồng mà chính máy đề xuất ghi-giới-hạn hay chấp-nhận (hồ sơ T2 · PASS · 0 UNCERTAIN).',
    loi_ich: 'Cổng Bằng chứng bớt mục người phải chọn tay', danh_doi: 'một đề xuất sai của máy đi qua tới khi người đảo bằng lệnh ở khoá dao',
    cach_dao: 'xoá dòng khoá hay đổi thành false',
    so_do: null, // số đo 117/117 (mốc 3.2.0) là của kho kit, không phải của kho đang kiểm — lệnh kiểm in «chưa đo được»
    khuon: '  route_out_of_contract: true  # máy bật sẵn: máy tự định tuyến mục ngoài hợp đồng nó đề xuất; xoá dòng là tắt',
  },
  {
    khoa: 'feature_loop.merge_on_signoff', tep: 'config.yaml', ten_cu: ['feature_loop.gop_theo_loi_ky'], lan: 'nguoi-quyet', gia_tri_bat: 'true',
    kho_dao: true, dieu_kien: null, thuoc: 'giờ máy làm-xong→gộp',
    giai_thich: 'Lời gộp trong câu ký: thẻ Cổng Bằng chứng in ô «gộp: khi CI xanh»; câu ký mang lời gộp thì máy gộp khi CI xanh.',
    loi_ich: 'bớt một lượt gọi người giữa ký và gộp', danh_doi: 'gộp diễn ra không có người bấm nút', cach_dao: 'xoá dòng khoá hay đổi thành false',
    so_do: null, khuon: '#   merge_on_signoff: true   # người quyết: câu ký mang «gộp: khi CI xanh» thì máy gộp',
  },
  // ── tro_ly_quyet_dinh ────────────────────────────────────────────────────────────────────────────────────────
  {
    khoa: 'tro_ly_quyet_dinh.mac_ky', tep: 'config.yaml', ten_cu: [], lan: 'nguoi-quyet', dieu_kien: null, thuoc: 'lượt gọi người/vòng',
    giai_thich: 'Mặc-ký có phủ quyết: câu chỉ-người đảo được, có tiền lệ thì máy đi theo khuyến nghị, người phủ quyết trước khi gộp.',
    loi_ich: 'bớt câu hỏi ở Cổng Phạm vi', danh_doi: 'một khuyến nghị sai đi tới lúc người phủ quyết', cach_dao: 'xoá dòng khoá hay đổi thành false',
    so_do: null, doi_ten_sau: 'decision_assistant.default_sign',
  },
  kb('tro_ly_quyet_dinh.nguong_hoi', 'Ngưỡng của trợ lý quyết định: số lần hỏi trước khi một loại câu được mặc-ký.', { doi_ten_sau: 'decision_assistant.*' }),
  kb('tro_ly_quyet_dinh.nguong_theo', 'Ngưỡng của trợ lý quyết định: số lần người theo khuyến nghị.', { doi_ten_sau: 'decision_assistant.*' }),
  kb('tro_ly_quyet_dinh.nguong_lam_lai', 'Ngưỡng của trợ lý quyết định: số lần làm lại làm giáng một loại câu.', { doi_ten_sau: 'decision_assistant.*' }),
  kb('tro_ly_quyet_dinh.kiem_mau_moi', 'Nhịp kiểm mẫu của trợ lý quyết định.', { doi_ten_sau: 'decision_assistant.*' }),
  kb('tro_ly_quyet_dinh.nguoi_quyet', 'Tên người quyết mà trợ lý quyết định ghi vào sổ.', { doi_ten_sau: 'decision_assistant.*' }),
  kb('tro_ly_quyet_dinh.loai_tat', 'Loại câu kho tắt mặc-ký.', { doi_ten_sau: 'decision_assistant.*' }),
  kb('tro_ly_quyet_dinh.thang_cap', 'Loại câu chủ kho đã ký thăng cấp.', { doi_ten_sau: 'decision_assistant.*' }),
  kb('tro_ly_quyet_dinh.khong_bao_gio', 'Vùng không bao giờ tự quyết.', { doi_ten_sau: 'decision_assistant.*' }),
  // ── ổ cắm ────────────────────────────────────────────────────────────────────────────────────────────────────
  kb('lo_trinh.tep', 'Tệp ý định (lộ trình) của kho — một tệp hay danh sách; bật trang LO-TRINH.html.', { doi_ten_sau: 'roadmap.file' }),
  {
    khoa: 'lo_trinh.chan', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', gia_tri_bat: 'true',
    dieu_kien: 'kho khai lo_trinh.tep và bật gói road-map ở .claude/settings.json', thuoc: 'lượt gọi người/vòng',
    giai_thich: 'Chặn hồ sơ mới ngoài lộ trình: lưới trước-gộp đòi mỗi hồ sơ mới có hàng ở tệp ý định.',
    loi_ich: 'mọi việc mở ra đều thuộc một hàng lộ trình', danh_doi: 'PR mở việc ngoài lộ trình bị chặn tới khi thêm hàng',
    cach_dao: 'xoá dòng khoá hay đổi thành false', so_do: null, doi_ten_sau: 'roadmap.block',
  },
  kb('tin_hieu.nguon', 'Nguồn tín hiệu của cửa tín hiệu (danh sách).', { doi_ten_sau: 'signals.sources' }),
  kb('tin_hieu.gom', 'Thư mục gom nhóm tín hiệu.', { doi_ten_sau: 'signals.collect_dir' }),
  kb('tri_thuc.noi', 'Nơi đặt kho tri thức của kho (trong cây hay kho riêng).', { doi_ten_sau: 'knowledge.*' }),
  kb('tri_thuc.cong_khai', 'Kho công khai: tri thức sống ở kho riêng đi kèm.', { doi_ten_sau: 'knowledge.*' }),
  kb('tri_thuc.kho.ten', 'Tên kho tri thức riêng.', { doi_ten_sau: 'knowledge.*' }),
  kb('tri_thuc.kho.duong', 'Đường kho tri thức riêng, tương đối gốc checkout chính.', { doi_ten_sau: 'knowledge.*' }),
  kb('tri_thuc.kho.remote', 'Địa chỉ clone kho tri thức riêng.', { doi_ten_sau: 'knowledge.*' }),
  kb('dieu_phoi.goi_dot', 'Thư mục gói đợt của gói điều phối; {ten} thay bằng tên đợt.', { doi_ten_sau: 'dispatch.batch_pack' }),
  kb('dieu_phoi.lich_su', 'Lịch sử đợt mà lệnh kiểm chuyển đọc.', { doi_ten_sau: 'dispatch.history' }),
  {
    khoa: 'ban_do.ngoai_git', tep: 'config.yaml', ten_cu: [], lan: 'nguoi-quyet', dieu_kien: null, thuoc: 'giờ máy làm-xong→gộp',
    giai_thich: 'Bản đồ sản phẩm sống ngoài git (nhánh riêng do CI ghi) thay vì commit cùng chữ ký.',
    loi_ich: 'commit chữ ký không kéo theo tệp bản đồ', danh_doi: 'bản đồ trên nhánh chính có thể trễ một nhịp CI',
    cach_dao: 'xoá dòng khoá', so_do: null, doi_ten_sau: 'product_map.outside_git',
  },
  kb('ban_do.nhanh_ve', 'Nhánh CI ghi bản đồ khi ban_do.ngoai_git bật.', { doi_ten_sau: 'product_map.branch' }),
  // ── known_limits (hồ sơ so-gioi-han-co-nguong) ──────────────────────────────────────────────────────────────────
  kb('known_limits.ledger', 'Đường tới sổ giới hạn đã biết (TSV); có thì lượt chấm tự ghi hàng cho mục known-limits và thẻ Cổng Bằng chứng in khối «Sổ giới hạn» — vắng thì không bước nào đọc hay ghi sổ.'),
  {
    khoa: 'known_limits.thresholds', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', dieu_kien: 'kho khai known_limits.ledger', thuoc: 'không',
    giai_thich: 'Bảng ngưỡng theo lớp (TSV class·max_song): lớp có số hàng sống vượt ngưỡng được in trên thẻ Cổng Bằng chứng.',
    loi_ich: 'thấy lớp giới hạn nào đang phình ngay trên thẻ ký', danh_doi: 'ngưỡng chặt quá thì thẻ luôn có dòng kêu',
    cach_dao: 'sửa số trong bảng hay xoá dòng khoá (thẻ in một dòng «chưa khai ngưỡng»)', so_do: null,
  },
  {
    khoa: 'known_limits.due_days', tep: 'config.yaml', ten_cu: [], lan: 'chinh-sach', dieu_kien: 'kho khai known_limits.ledger', thuoc: 'không',
    giai_thich: 'Số ngày từ lúc ghi hàng sổ tới hạn; hàng còn sống quá hạn hiện trên thẻ Cổng Bằng chứng kế.',
    loi_ich: 'giới hạn bị bỏ quên tự nổi lên thẻ', danh_doi: 'ngắn quá thì thẻ đầy hàng quá hạn',
    cach_dao: 'đổi số hay xoá dòng khoá (hàng mới không có hạn)', so_do: null,
  },
  // ── dieu-phoi.config.json (thư mục đợt) ─────────────────────────────────────────────────────────────────────
  dp('nhanh_chinh', 'Nhánh chính của kho mà đợt gộp vào.'),
  dp('tick_giay', 'Chu kỳ giây của bộ phát lịch.'),
  dp('han_thue_phut', 'Hạn thuê khoá theo loại lượt (s4, ghim-lai, duong-nen, merge).'),
  dp('nhip_cu_phut', 'Số phút không nhịp thì khoá bị coi là cũ.'),
  dp('suc_khoe', 'Ngưỡng sức khoẻ máy cho bộ phát lịch (áp lực, swap, chỗ trống mỗi lượt).'),
  dp('s4_tran_gom_phut', 'Trần phút gom lượt chấm.'),
  dp('bao_ve', 'Tệp dùng chung chỉ được thêm dòng.'),
  dp('goc_kho', 'Gốc kho của đợt.'),
  dp('nguon_hang', 'Nguồn hàng của đợt (tệp lộ trình).'),
  dp('kiem_moi_truong', 'Lệnh kiểm môi trường trước khi chạy đợt.'),
  dp('han_muc', 'Ngưỡng hạn mức (báo trước, bàn giao) của đợt.'),
  {
    ...dp('gop_khong_chay_lai_ci', 'Gộp PR không trùng tệp với nhánh chính mà không chạy lại CI.'),
    lan: 'nguoi-quyet', kho_dao: true, thuoc: 'giờ máy làm-xong→gộp', loi_ich: 'bớt giờ chờ CI ở đoạn ký→gộp',
    danh_doi: 'lưới là CI trên nhánh chính sau gộp — đỏ thì báo giám sát ngay', cach_dao: 'xoá khoá hay đổi thành false',
  },
  {
    ...dp('gop_tha_o_do_san', 'Lệnh gộp tha ô kiểm KHÔNG bắt buộc đã đỏ thật cùng tên ở đỉnh nhánh chính; mỗi lần tha ghi tên ô vào dòng sự kiện.'),
    lan: 'nguoi-quyet', kho_dao: true, thuoc: 'lượt gọi người/vòng', loi_ich: 'PR đã ký không còn bị «chờ CI» vì nợ đỏ sẵn của nhánh chính',
    danh_doi: 'PR làm gãy thêm một bài trong ô vốn đã đỏ sẽ lọt — so theo tên ô, chỉ lộ khi nợ đỏ được trả', cach_dao: 'xoá khoá hay đổi thành false',
  },
  {
    ...dp('luoi_gop_nhanh', 'Tên các luồng CI của nhánh chính là lưới của lối gộp nhanh: chỉ luồng này đỏ mới đưa về lối cũ; luồng lưới vắng ở đỉnh cũng về lối cũ.'),
    lan: 'chinh-sach', thuoc: 'giờ máy ký→gộp', loi_ich: 'luồng đỏ không đọc mã (phát hành, triển khai) thôi chặn lối gộp nhanh',
    danh_doi: 'khai thiếu một luồng có đọc mã thì lối nhanh gộp chồng lên nhánh chính đỏ thật', cach_dao: 'xoá khoá — mọi luồng lại tính như cũ',
  },
  {
    ...dp('chuyen_gop', 'Chuyến gộp: gom PR đã đạt bằng chứng trong một cửa sổ, kiểm một lần trên ngọn.'),
    lan: 'chinh-sach', thuoc: 'giờ máy làm-xong→gộp', loi_ich: 'nhiều PR gộp qua một lượt CI', danh_doi: 'một PR đỏ trên ngọn giữ cả chuyến',
    cach_dao: 'xoá khoá hay đặt bat: false',
  },
  {
    ...dp('ghim_lai_chi_dau_hang_gop', 'Hàng đã ký chỉ được cấp lượt ghim lại khi đứng đầu hàng gộp, rồi gộp ngay sau lượt ghim.'),
    lan: 'chinh-sach', thuoc: 'giờ máy ký→gộp', loi_ich: 'mỗi hàng đã ký ghim lại một lần thay vì mỗi lần nhánh chính dời',
    danh_doi: 'hàng đầu giữ khoá merge suốt lượt ghim — các hàng sau chờ gộp', cach_dao: 'xoá khoá hay đổi thành false',
  },
  {
    ...dp('may_phu', 'Máy chấm phụ nối qua SSH: khe nặng thứ hai cho ghim lại và đường nền; máy phụ chết thì lượt về máy chính.'),
    lan: 'chinh-sach', thuoc: 'giờ máy ký→gộp', loi_ich: 'ghim lại và đường nền chạy ở máy phụ, khe chính của máy chính để cho lượt chấm',
    danh_doi: 'lượt ghim đo trên máy phụ — môi trường của nó phải tương đương máy chính', cach_dao: 'xoá khoá',
  },
  {
    ...dp('lan_db', 'Lệnh dựng và hạ một lane DB; lượt nặng mang --db tự dựng lane của nó và hạ lane khi xong hay bị dừng.'),
    lan: 'chinh-sach', thuoc: 'giờ máy ký→gộp', loi_ich: 'lượt sau không vấp lane mà lượt trước bỏ dở hay đã hạ',
    danh_doi: 'mỗi lượt mang lane trả thêm thời gian dựng và hạ lane', cach_dao: 'xoá khoá và bỏ --db khỏi lệnh bọc',
  },
  // ── dieu-khien.json (thư mục đợt) ────────────────────────────────────────────────────────────────────────────
  {
    khoa: 'auto_merge', tep: 'dieu-khien.json', ten_cu: ['tu_merge'], lan: 'nguoi-quyet', kho_dao: true, dieu_kien: null, thuoc: 'giờ máy làm-xong→gộp',
    giai_thich: 'Quyền tự gộp của đợt — chủ kho trả ở thẻ khởi tạo; lệnh pha ghi, lệnh gộp đọc.',
    loi_ich: 'thợ gộp PR của mình khi đủ vế, không chờ người bấm', danh_doi: 'gộp diễn ra không có người bấm nút',
    cach_dao: 'pha dang-chay --tu-merge khong', so_do: null,
  },
];
// Dòng viết dạng đối tượng đầy đủ không nhắc ba trường mới thì mang giá trị trung tính; dòng tự khai giữ giá trị của nó.
const SO_KHOA = SO_KHOA_THO.map((d) => ({ gia_tri_bat: null, ton_tien: false, kho_dao: false, ...d }));

// Luật `--kiem` trên chính sổ: trả mỗi vi phạm một câu «<khoá>: <lỗi>».
function kiemSo(so = SO_KHOA, macDinh = MAC_DINH) {
  const sai = [];
  for (const d of so) {
    if (!('gia_tri_bat' in d) || typeof d.ton_tien !== 'boolean' || typeof d.kho_dao !== 'boolean') sai.push(`${d.khoa}: thiếu một trong ba trường gia_tri_bat · ton_tien · kho_dao`);
    if (d.kho_dao && d.lan !== 'nguoi-quyet') sai.push(`${d.khoa}: khó đảo mà ở làn ${d.lan} — khó đảo luôn là câu hỏi cho người`);
    if (d.lan === 'may-bat') {
      if (d.kho_dao) sai.push(`${d.khoa}: làn may-bat mà kho_dao`);
      if (d.gia_tri_bat == null) sai.push(`${d.khoa}: làn may-bat mà không có gia_tri_bat`);
      else if (d.gia_tri_bat !== macDinh[d.khoa]) sai.push(`${d.khoa}: gia_tri_bat «${d.gia_tri_bat}» khác giá trị mặc định ở lib/khoa-mac-dinh.cjs «${macDinh[d.khoa]}»`);
    }
  }
  for (const k of Object.keys(macDinh)) {
    const d = so.find((x) => x.khoa === k);
    if (!d || d.lan !== 'may-bat') sai.push(`${k}: có giá trị mặc định ở lib/khoa-mac-dinh.cjs mà không ở làn may-bat của sổ`);
  }
  return sai;
}

// ── tra cứu ──────────────────────────────────────────────────────────────────────────────────────────────────────
const khopMau = (mau, khoa) => mau.endsWith('.*') ? khoa === mau.slice(0, -2) || khoa.startsWith(mau.slice(0, -1)) : mau === khoa;
function dongCua(khoa) {
  return SO_KHOA.find((d) => khopMau(d.khoa, khoa) || d.ten_cu.includes(khoa)) || null;
}
const tenCuCua = (khoa) => (SO_KHOA.find((d) => d.khoa === khoa) || { ten_cu: [] }).ten_cu.slice();
function tenMoiCua(khoa) {
  const d = SO_KHOA.find((x) => x.ten_cu.includes(khoa));
  return d ? d.khoa : null;
}

// ── chuẩn hoá văn bản cấu hình ───────────────────────────────────────────────────────────────────────────────────
const boGiaTri = (s) => String(s).replace(/\s+#.*$/, '').trim().replace(/^(["'])(.*)\1$/, '$2').trim();
const laChuThich = (l) => /^\s*(#.*)?$/.test(l);

// Ánh xạ (đường cha đã chuẩn hoá + '.' + tên lá cũ) → tên mới đầy đủ. Đổi tên cha (vòng sau) được nhờ ngăn xếp giữ tên
// đã chuẩn hoá: dòng cha được viết lại trước khi tới con.
function bangDoi(tep) {
  const m = new Map();
  for (const d of SO_KHOA) {
    if (d.tep !== tep) continue;
    for (const cu of d.ten_cu) {
      const p = d.khoa.split('.'); const c = cu.split('.');
      if (p.length !== c.length) continue;
      m.set([...p.slice(0, -1), c[c.length - 1]].join('.'), d.khoa);
    }
  }
  return m;
}

// Giá trị của khoá ở dòng i: vô hướng trên dòng, hoặc khối con (các dòng thụt sâu hơn, bỏ chú thích) nối lại.
function giaTriTai(dong, i, thut) {
  const m = dong[i].match(/^\s*[\w-]+\s*:(.*)$/);
  const tren = boGiaTri(m ? m[1] : '');
  if (tren) return tren;
  const con = [];
  for (let j = i + 1; j < dong.length; j++) {
    if (laChuThich(dong[j])) continue;
    if (dong[j].length - dong[j].trimStart().length <= thut) break;
    con.push(boGiaTri(dong[j]));
  }
  return con.join('\n');
}
function hetKhoi(dong, i, thut) {
  let j = i + 1;
  for (; j < dong.length; j++) {
    if (laChuThich(dong[j])) continue;
    if (dong[j].length - dong[j].trimStart().length <= thut) break;
  }
  return j;
}

function chuanHoa(text, tep = 'config.yaml') {
  const goc = String(text == null ? '' : text);
  const doi = bangDoi(tep);
  if (!doi.size) return { text: goc, vang: [], do: [] };
  const dong = goc.split('\n');
  const ngan = []; // tên đã chuẩn hoá theo cấp
  const gap = new Map(); // tên mới → [{ i, cu, gia_tri, thut }]
  for (let i = 0; i < dong.length; i++) {
    const l = dong[i];
    if (laChuThich(l)) continue;
    const m = l.match(/^( *)([\w-]+)\s*:/);
    if (!m) continue;
    const thut = m[1].length;
    if (thut % 2) continue;
    const cap = thut / 2;
    ngan.length = cap;
    const duong = [...ngan, m[2]].join('.');
    const moi = doi.get(duong);
    const ten = moi ? moi.split('.').pop() : m[2];
    ngan[cap] = ten;
    const khoaMoi = moi || duong;
    const laMoiTrongSo = SO_KHOA.some((d) => d.tep === tep && d.khoa === khoaMoi && d.ten_cu.length);
    if (!moi && !laMoiTrongSo) continue;
    if (!gap.has(khoaMoi)) gap.set(khoaMoi, []);
    gap.get(khoaMoi).push({ i, cu: moi ? duong : null, gia_tri: giaTriTai(dong, i, thut), thut, ten });
  }
  const vang = []; const doList = []; const bo = new Set(); const doiDong = new Map();
  for (const [moi, ds] of gap) {
    const cu = ds.filter((x) => x.cu); const ms = ds.filter((x) => !x.cu);
    for (const x of cu) {
      vang.push(`${x.cu} là tên cũ của ${moi} — đọc như ${moi}; đổi tên trong cấu hình khi tiện`);
      if (!ms.length) { doiDong.set(x.i, x.ten); continue; }
      const m0 = ms[0];
      if (m0.gia_tri === x.gia_tri) { for (let j = x.i; j < hetKhoi(dong, x.i, x.thut); j++) bo.add(j); continue; }
      doList.push({ moi, cu: x.cu, gia_tri_moi: m0.gia_tri, gia_tri_cu: x.gia_tri, cau: `${moi}: ${m0.gia_tri} ≠ ${x.cu}: ${x.gia_tri} — sửa một trong hai` });
      for (let j = x.i; j < hetKhoi(dong, x.i, x.thut); j++) bo.add(j);
    }
  }
  if (!doiDong.size && !bo.size) return { text: goc, vang, do: doList };
  const ra = [];
  for (let i = 0; i < dong.length; i++) {
    if (bo.has(i)) continue;
    if (doiDong.has(i)) ra.push(dong[i].replace(/^( *)[\w-]+/, `$1${doiDong.get(i)}`));
    else ra.push(dong[i]);
  }
  return { text: ra.join('\n'), vang, do: doList };
}

// Đối tượng JSON (dieu-khien.json): cùng luật, một tầng.
function chuanHoaObj(obj, tep) {
  const ra = { ...(obj || {}) }; const vang = []; const doList = [];
  for (const d of SO_KHOA.filter((x) => x.tep === tep)) {
    for (const cu of d.ten_cu) {
      if (!(cu in ra)) continue;
      vang.push(`${cu} là tên cũ của ${d.khoa} — đọc như ${d.khoa}`);
      if (d.khoa in ra && JSON.stringify(ra[d.khoa]) !== JSON.stringify(ra[cu])) {
        doList.push({ moi: d.khoa, cu, cau: `${d.khoa}: ${JSON.stringify(ra[d.khoa])} ≠ ${cu}: ${JSON.stringify(ra[cu])} — sửa một trong hai` });
      } else if (!(d.khoa in ra)) ra[d.khoa] = ra[cu];
      delete ra[cu];
    }
  }
  return { obj: ra, vang, do: doList };
}

module.exports = { SO_KHOA, LAN, NHAN_LAN, CHUA_DO, MAC_DINH, kiemSo, chuanHoa, chuanHoaObj, dongCua, tenCuCua, tenMoiCua };

// `--chuan-hoa` chạy ngay trong tệp này: bản chép CI của pre-merge-check.sh chỉ cần MỘT tệp sổ khoá cạnh nó.
if (require.main === module) {
  const a = process.argv.slice(2);
  const i = a.indexOf('--chuan-hoa');
  if (i >= 0) {
    let t = null;
    try { t = fs.readFileSync(a[i + 1] || '', 'utf8'); } catch (_) { /* dưới */ }
    if (t == null) { fs.writeSync(2, 'so-khoa: --chuan-hoa <tệp> — không đọc được tệp\n'); process.exit(2); }
    const r = chuanHoa(t);
    fs.writeSync(1, r.text);
    for (const x of r.do) fs.writeSync(2, `${x.cau}\n`);
    process.exit(r.do.length ? 3 : 0);
  }
  require(path.join(__dirname, 'lenh-so-khoa.cjs')).chay(a);
}
