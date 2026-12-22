#!/usr/bin/env node
// khoa-mac-dinh.cjs — MỘT nguồn giá trị mặc định cho năm khoá của lớp «lượt chấm không do vật» (hồ sơ
// luot-cham-chi-sinh-khi-vat-doi, mảnh M5; chủ kho lật ở Cổng Phạm vi 21/12: kho không khai thì bật).
//
// Mọi bộ đọc của năm khoá — ở lib/, ở scripts/ của acceptance-gate, ở feature-loop, và bộ đọc bash của
// pre-merge-check.sh (qua lệnh `--doc`) — hỏi `docKhoa` ở đây; sổ khoá (scripts/so-khoa.cjs) lấy `gia_tri_bat`
// của làn `may-bat` từ `MAC_DINH`. Không bên nào được giữ bản giá trị mặc định thứ hai: hai bản là hai khuôn sẽ trôi.
//
// `docKhoa` chỉ ĐỌC: kho khai → giá trị kho khai, nguyên văn (bên đọc tự kiểm kiểu và gọi tên khoá khi sai); kho
// không khai mà khoá có giá trị mặc định → giá trị mặc định; còn lại → vắng. Tắt một khoá là khai tường minh
// (`false`, `0`, hay `all` với `risk_tiers.stale_scope`). Đọc bằng `resolveConfigKey` của evidence-core.cjs, nên tên cũ
// (`feature_loop.do_san_tren_nen`) vẫn nhận; nạp muộn trong hàm vì evidence-core nạp sổ khoá, sổ khoá nạp tệp này.
//
//   node khoa-mac-dinh.cjs --doc <khoá> <đường config.yaml>   in giá trị đọc được (rỗng khi vắng), thoát 0;
//                                                             tên cũ và tên mới khác giá trị → stderr, thoát 3;
//                                                             thiếu evidence-core.cjs cạnh tệp (bản chép CI chỉ có
//                                                             một phần lib/) → stderr, thoát 4
'use strict';
const fs = require('fs');

const MAC_DINH = Object.freeze({
  'feature_loop.repin_retry': '1',
  'feature_loop.red_on_base': 'true',
  'risk_tiers.stale_scope': 'paths',
  'feature_loop.suites_after_evals': 'true',
  'feature_loop.cung_luot_khi_vat_khong_doi': 'true',
});

function docKhoa(configText, khoa) {
  const core = require('./evidence-core.cjs');
  const v = configText == null ? null : core.resolveConfigKey(String(configText), khoa);
  if (v != null && String(v).trim() !== '') return { giaTri: String(v).trim(), nguon: 'kho' };
  if (Object.prototype.hasOwnProperty.call(MAC_DINH, khoa)) return { giaTri: MAC_DINH[khoa], nguon: 'mac-dinh' };
  return { giaTri: null, nguon: 'vang' };
}

module.exports = { MAC_DINH, docKhoa };

if (require.main === module) {
  const a = process.argv.slice(2);
  const i = a.indexOf('--doc');
  if (i < 0 || !a[i + 1]) {
    process.stderr.write('khoa-mac-dinh: dùng --doc <khoá> <đường config.yaml>\n');
    process.exit(2);
  }
  try { require('./evidence-core.cjs'); } catch (e) {
    if (e && e.code === 'MODULE_NOT_FOUND' && /evidence-core\.cjs/.test(String(e.message))) {
      process.stderr.write('khoa-mac-dinh: thiếu lib/evidence-core.cjs cạnh tệp này — không đọc được khoá\n');
      process.exit(4);
    }
    throw e;
  }
  let text = null;
  try { text = a[i + 2] ? fs.readFileSync(a[i + 2], 'utf8') : null; } catch { text = null; } // tệp vắng = kho chưa khai khoá nào
  try {
    const r = docKhoa(text, a[i + 1]);
    process.stdout.write(r.giaTri == null ? '' : `${r.giaTri}\n`);
    process.exit(0);
  } catch (e) {
    process.stderr.write(`khoa-mac-dinh: ${String((e && e.message) || e)}\n`);
    process.exit(3);
  }
}
