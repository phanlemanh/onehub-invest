// pg giả trong bộ nhớ, chỉ hiểu câu của nap.mjs và của ca BT35.
const so = new Map();
class Client {
  constructor({ connectionString: u }) { this.k = /search_path%3D(\w+)/.exec(u)[1]; }
  async connect() { if (!so.has(this.k)) so.set(this.k, { r: [], e: [], id: 0 }); }
  async end() {}
  async query(q, p = []) {
    const s = so.get(this.k); const ra = (rows) => ({ rows, rowCount: rows.length });
    if (q === "BEGIN") { this.luu = structuredClone(s); return ra([]); }
    if (q === "ROLLBACK") { so.set(this.k, this.luu); return ra([]); }
    if (/^(COMMIT|CREATE SCHEMA|DROP SCHEMA|SELECT pg_advisory|--)/.test(q)) return ra([]);
    const loc = () => s.r.filter((x) => x.schedule === p[0]);
    if (q.startsWith('SELECT line_hash AS "lineHash"')) return ra(loc().filter((x) => x.job === p[1]).map((x) => ({ lineHash: x.line_hash, repeatNo: x.repeat_no, run_key: x.run_key, step: x.step })));
    if (q.startsWith("SELECT c.id, c.run_key")) {
      const c = loc().filter((x) => x.job === p[1]).at(-1); if (!c) return ra([]);
      const cua = s.r.filter((x) => x.schedule === c.schedule && x.job === c.job && x.run_key === c.run_key);
      return ra([{ ...c, step_no: Math.max(0, ...cua.map((x) => x.step_no ?? 0)) || null, steps: cua.map((x) => x.step) }]);
    }
    if (q.startsWith("INSERT INTO job_step_runs")) {
      const cot = /\(([^)]*)\)/.exec(q)[1].split(",").map((x) => x.trim()); const o = Object.fromEntries(cot.map((c, i) => [c, p[i]]));
      if (s.r.some((x) => x.schedule === o.schedule && x.job === o.job && x.line_hash === o.line_hash && x.repeat_no === o.repeat_no)) return { rows: [], rowCount: 0 };
      s.r.push({ id: ++s.id, ...o }); return { rows: [], rowCount: 1 };
    }
    if (q.startsWith("UPDATE job_step_runs SET ends_run")) { const x = s.r.find((y) => y.id === p[0]); x.ends_run = p.length > 1 ? p[1] : true; return ra([]); }
    if (q.startsWith("SELECT DISTINCT job")) return ra([...new Set(loc().map((x) => x.job))].map((job) => ({ job })));
    if (q.startsWith("WITH m AS")) { const l = loc(); const d = p[1] - Math.max(...l.map((x) => +x.ended_at)); for (const x of l) { x.started_at = new Date(+x.started_at + d); x.ended_at = new Date(+x.ended_at + d); } return ra([]); }
    if (q.includes("interval '3 hours'")) { for (const x of loc()) { x.started_at = new Date(+x.started_at - 108e5); x.ended_at = new Date(+x.ended_at - 108e5); } return ra([]); }
    if (q.startsWith("SELECT r.run_key, r.status FROM job_runs")) {
      const nhom = [...Map.groupBy(loc(), (x) => x.run_key).entries()]; const cuoi = loc().at(-1)?.id;
      return ra(nhom.map(([run_key, ds]) => {
        const den = Math.max(...ds.map((x) => (x.ended_at ? +x.ended_at : -Infinity)));
        const t = ds.some((x) => x.exit_code !== 0) ? "failed" : new Set(ds.map((x) => x.step_no).filter(Boolean)).size >= ds[0].steps_expected ? "ok" : ds.at(-1).ends_run ? "ok"
          : ds.at(-1).id === cuoi && (den === -Infinity || den >= Date.now() - 72e5) ? "open" : "incomplete";
        return { run_key, status: t };
      }));
    }
    throw new Error("pg giả chưa hiểu: " + q.slice(0, 120));
  }
}
export default { Client };
