// truong-dd.mjs — GT6 AC-10: đọc mọi khối `<bảng>.fields` của mappings.yaml (canonical, history_transactional, media, listings, node_attributes)
// và kiểm từng `dd:` là tên trường có thật của RESO DD 2.1. Tên thật do người gọi đưa vào (tệp gốc hay bản trích), không chép ở đây.

/** @returns {Array<{khoi: string, ten: string, dd: string, resource: string, f: object}>} mọi trường có khai `dd` */
export function truongDd(doc) {
  const ra = [];
  for (const [khoi, v] of Object.entries(doc ?? {})) {
    if (!v || typeof v !== "object" || !v.fields || Array.isArray(v.fields)) continue;
    for (const [ten, f] of Object.entries(v.fields)) if (f?.dd) ra.push({ khoi, ten, dd: f.dd, resource: f.dd_resource ?? v.dd_resource ?? "Property", f });
  }
  return ra;
}

/**
 * @param {ReturnType<typeof truongDd>} ds
 * @param {Set<string>} co «Resource.Field» có trong DD 2.1; tên trần là một resource (seller_name trỏ resource Member)
 * @returns {string[]} lỗi, mỗi dòng ghim tên trường
 */
export function loiTruongDd(ds, co) {
  return ds.flatMap(({ khoi, ten, dd, resource, f }) => [
    ...(co.has(`${resource}.${dd}`) || co.has(dd) ? [] : [`${ten} (${khoi}): DD 2.1 không có ${resource}.${dd}`]),
    ...(f.local === true || f.vn_extension || f.rationale ? [`${ten} (${khoi}): đã khai dd mà còn khai như trường VN riêng`] : []),
  ]);
}
