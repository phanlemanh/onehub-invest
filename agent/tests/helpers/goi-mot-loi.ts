// goi-mot-loi.ts — HT87: một lời gọi qua bộ gọi thật tới máy chủ giả, dùng trong tiến trình test, tiến trình bị giết giữa lời và bản mã bị sửa.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { nhanTin, sinhChu, taoAnthropic, taoModelGateway } from "../../src/runtime/goi-model.js";

export type Duong = "gateway" | "anthropic";
export const MA_GOI: Record<Duong, string> = { gateway: "anthropic/claude-haiku-5.5", anthropic: "claude-haiku-5-5" };
/** Lời gọi mẫu: hệ thống «s», người dùng «x», trần 1.000 token ra. */
export async function goiMotLoi(duong: Duong, c = { viec: "thu", soLanGui: 2, hetGioMs: 300 }): Promise<string> {
  if (duong === "anthropic") {
    const r = await nhanTin(taoAnthropic(c), { model: MA_GOI.anthropic, max_tokens: 1000, system: "s", messages: [{ role: "user", content: "x" }] });
    return r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  }
  return (await sinhChu({ model: taoModelGateway(MA_GOI.gateway, c), system: "s", prompt: "x", maxOutputTokens: 1000 })).text;
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  await goiMotLoi(process.argv[2] as Duong, { viec: "thu", soLanGui: 2, hetGioMs: Number(process.argv[3] ?? 300) }).then(console.log, (e) => { console.error((e as Error).name); process.exitCode = 1; });
}
