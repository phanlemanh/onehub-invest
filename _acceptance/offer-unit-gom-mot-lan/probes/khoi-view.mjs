// khoi-view.mjs — cắt khối CREATE OR REPLACE VIEW offer_unit AS … ; ra khỏi một tệp migration (dùng chung cho các probe).

/** Khối view: từ dòng CREATE OR REPLACE VIEW offer_unit AS tới dấu ; đầu tiên ở cuối dòng. */
export function khoiView(sql) {
  const i = sql.indexOf("CREATE OR REPLACE VIEW offer_unit AS");
  if (i < 0) throw new Error("khoiView: không thấy CREATE OR REPLACE VIEW offer_unit AS");
  const m = /;[ \t]*$/m.exec(sql.slice(i));
  if (!m) throw new Error("khoiView: không thấy dấu ; kết thúc khối view");
  return sql.slice(i, i + m.index + 1);
}
