// cli-khong-cong.js — cli.js của bản dựng cũ, chưa có cổng quyền: chỉ đọc --city, --source rồi thu.
import { COLLECTORS } from "./collectors/index.js";
import { cityById } from "./config/cities.js";
import { runCollector } from "./core/scheduler.js";

const lay = (co) => process.argv[process.argv.indexOf(co) + 1];
const goc = new URL("..", import.meta.url).pathname;
await runCollector({ city: cityById(lay("--city")), collector: COLLECTORS.get(lay("--source")), snapshotRoot: `${goc}snapshots`, stateDir: `${goc}state` });
