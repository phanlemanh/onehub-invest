import { rmSync } from "node:fs";
import { join } from "node:path";
import { TokenBucket } from "./ratelimit.js";
import { Checkpoint } from "./checkpoint.js";
import { SnapshotWriter } from "./storage.js";
import { dailyBudget, inActivityWindow, jitterMs } from "./conduct.js";
import type { CityRef, Collector, RateLimitLike } from "./types.js";

export type RunOptions = {
  city: CityRef;
  collector: Collector;
  snapshotRoot: string; // "snapshots/"
  stateDir: string; // "state/"
};

/** Env CCP (ADR-0007) — override được cho chạy tay / smoke test. */
const JITTER = process.env.CONDUCT_JITTER !== "0";
const WINDOW = process.env.CONDUCT_WINDOW ?? "19-23";
const DAILY_MAX = Number(process.env.CONDUCT_DAILY_MAX ?? 600);

/** Bọc rateLimit: sau mỗi take ngủ jitter 2–15s — tránh nhịp metronome. */
function withJitter(inner: RateLimitLike): RateLimitLike {
  return {
    async take(n?: number) {
      await inner.take(n);
      await new Promise((r) => setTimeout(r, jitterMs()));
    },
  };
}

/**
 * Chạy một collector cho một city: checkpoint → collect (rate-limited) →
 * ghi raw snapshot + manifest → lưu checkpoint. Cron/launchd bên ngoài gọi CLI.
 * Conduct CCP: cửa sổ giờ hoạt động + cap items/ngày + jitter sau mỗi request.
 */
export async function runCollector(opts: RunOptions): Promise<void> {
  const { city, collector, snapshotRoot, stateDir } = opts;
  const log = (...a: unknown[]) => console.log(`[${collector.id}/${city.id}]`, ...a);
  const checkpoint = await Checkpoint.load(`${stateDir}/${city.id}__${collector.id}.json`);
  const rateLimit = new TokenBucket(collector.requestsPerSecond);

  if (!inActivityWindow(new Date(), WINDOW)) {
    log(`skip: ngoài cửa sổ giờ hoạt động ${WINDOW} (CONDUCT_WINDOW=off để chạy tay)`);
    return;
  }
  const budgetKey = `conduct:${dailyBudget(undefined).date}`;
  const budget = dailyBudget(checkpoint.get<{ date: string; used: number }>(budgetKey));
  if (budget.used >= DAILY_MAX) {
    log(`skip: vượt cap ngày ${DAILY_MAX} items (CONDUCT_DAILY_MAX) — đã dùng ${budget.used}`);
    return;
  }

  // 2510-32: writer chiếm '.<id>.partial' ngay trong constructor (2510-8 v3)
  // nên phải tạo SAU hai chỗ dừng sớm — không thì mỗi lượt skip để lại một
  // thư mục '.partial' rỗng vĩnh viễn.
  const writer = new SnapshotWriter(
    snapshotRoot, city.id, collector.id,
    collector.schemaVersion ? { schemaVersion: collector.schemaVersion } : undefined,
  );
  log("start");
  try {
    const { items, coverage } = await collector.collect({
      city,
      checkpoint,
      rateLimit: JITTER ? withJitter(rateLimit) : rateLimit,
      log,
      paths: { snapshotRoot, stateDir },
    });
    await writer.write(items);
    const manifest = await writer.finalize(coverage);
    checkpoint.set("lastRunAt", manifest.finishedAt);
    checkpoint.set("lastSnapshotId", manifest.snapshotId);
    checkpoint.set(budgetKey, { date: budget.date, used: budget.used + coverage.captured });
    await checkpoint.save();
    log(
      `done: ${manifest.counts.items} items, ${manifest.files.length} file(s) → ${manifest.snapshotId}`,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // 0112-2 vòng 3: cờ SKIP_RONG (vd S07 bộ chạy tự ghi raw) → dọn '.partial',
    // không finalize lỗi, không ném ra ngoài; mã thoát 5 của bộ chạy → exitCode 45.
    if ((err as { SKIP_RONG?: boolean })?.SKIP_RONG === true) {
      try { rmSync((writer as unknown as { partial: string }).partial, { recursive: true, force: true }); } catch { /* không có thì bỏ qua */ }
      if ((err as { maThoat?: number }).maThoat === 5) process.exitCode = 45;
      log(`skip: ${message} — raw do bộ chạy tự ghi`);
      await checkpoint.save();
      return;
    }
    // 1711-1(b): lượt ném lỗi toàn phần giữ '.partial' ẩn (manifest lỗi nằm
    // trong đó) — không sinh thư mục tên thật 0 items trông như bản thu thật
    // (29 thư mục bản thu của S02 khiến đếm bản thu không lộ ra lỗi).
    // 0312-23 mở lại: collect() ném kèm items + coverage phần đã thu → ghi vào
    // snapshot (finalize lỗi có dữ liệu, không giuTam) rồi ném lại cho cli ánh xạ.
    const vat = (err as { items?: unknown[] })?.items;
    const cov = (err as { coverage?: import("./types.js").CoverageReport })?.coverage;
    if (Array.isArray(vat) && vat.length > 0) {
      await writer.write(vat as never[]);
      const m = await writer.finalize(
        cov ?? { discovered: vat.length, captured: vat.length, failed: 0, methods: {}, notes: ["dừng giữa chừng"] },
        message,
      );
      await checkpoint.save();
      log(`dừng giữa chừng: giữ ${vat.length} item đã thu → ${m.snapshotId}`);
      throw err;
    }
    await writer.finalize(
      { discovered: 0, captured: 0, failed: 0, methods: {}, notes: ["run failed"] },
      message,
      { giuTam: true },
    );
    await checkpoint.save();
    log("FAILED:", message);
    throw err;
  }
}
