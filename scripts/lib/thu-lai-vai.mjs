// Thử lại câu migration đụng vai (role) toàn cụm. Vai nằm ở pg_authid, dùng chung mọi DB của cụm: hai lượt ci-db-init dựng hai
// DB khác nhau cùng lúc vẫn cùng CREATE/ALTER một vai (139 sync_swap, 141 onehub_data_api), bên sau nhận lỗi dù migration đúng.
// Khoá tư vấn của Postgres chỉ có nghĩa trong một DB nên không xếp hàng được hai lượt này.
// Tệp riêng vì ci-db-init.mjs nối DB ngay khi được import. Dùng: scripts/ci-db-init.mjs.

/** Tổng số lần chạy một câu, kể cả lần đầu. Mỗi vòng đụng có ít nhất một bên xong nên chừng này đủ cho nhiều khe cùng dựng. */
export const SO_LAN = 8;

/** Đúng hai lỗi: hai bên cùng sửa một dòng catalog, và hai bên cùng tạo một vai. Lỗi khác là lỗi thật. */
export const laDungVai = (e) =>
  (e?.code === "XX000" && e.message === "tuple concurrently updated") ||
  (e?.code === "23505" && e.constraint === "pg_authid_rolname_index");

/** Giãn cách trước lần thử lại thứ n: 100, 200, 400… tối đa 2000 ms, cộng tới 50% ngẫu nhiên để các lượt không dội cùng nhịp. */
const gian = (n) => { const ms = Math.min(100 * 2 ** (n - 1), 2000); return Math.round(ms * (1 + Math.random() / 2)); };

/** Chạy một câu (tự commit) và thử lại khi đụng vai. Lỗi khác, hay hết trần, thì ném ra như không có lớp này. */
export async function chayCau(db, q, { ten, log = console.log, ngu = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  let goc = null;
  for (let lan = 1; ; lan++) {
    try {
      return await db.query(q);
    } catch (e) {
      // Câu nằm trong BEGIN của tệp: lần đụng đã làm hỏng giao dịch, báo lỗi đụng chứ không báo «transaction is aborted».
      if (goc && e.code === "25P02") throw goc;
      if (!laDungVai(e) || lan >= SO_LAN) throw e;
      goc = e;
      const ms = gian(lan);
      log(`ci-db-init: ${ten} đụng vai toàn cụm (${e.message}), thử lại lần ${lan}/${SO_LAN - 1} sau ${ms} ms`);
      await ngu(ms);
    }
  }
}
