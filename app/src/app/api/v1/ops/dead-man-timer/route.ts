import { kiemCron } from "@/lib/cron-guard"

export const dynamic = "force-dynamic"
export const maxDuration = 15

const DICH = "https://api.github.com/repos/phanlemanh/onehub-invest/actions/workflows/dead-man.yml/dispatches"
const TRAN_MS = 10_000

/**
 * GET /api/v1/ops/dead-man-timer — HT114: bộ hẹn giờ của job dead-man. Vercel cron gọi mỗi 15 phút (app/vercel.json); route
 * gọi GitHub đúng một lần để chạy workflow, đích cố định, không gọi lại (nhịp sau tự bù). Không đọc cơ sở dữ liệu, nên DB
 * cloud hỏng thì job vẫn chạy và tự báo. Thân trả lời của GitHub không bao giờ được chép ra ngoài.
 */
export async function GET(req: Request) {
  const c = kiemCron(req)
  if (!c.ok) return c.res
  const khoaGoi = process.env.DEAD_MAN_DISPATCH_TOKEN
  if (!khoaGoi) return Response.json({ error: "not_configured" }, { status: 503 })

  let ma: string
  let xong = false
  try {
    const res = await fetch(DICH, {
      method: "POST",
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${khoaGoi}`,
        "content-type": "application/json",
        "user-agent": "onehub-dead-man-timer",
        "x-github-api-version": "2022-11-28",
      },
      body: JSON.stringify({ ref: "main" }),
      cache: "no-store",
      redirect: "error", // khoá không đi theo sang host khác
      signal: AbortSignal.timeout(TRAN_MS),
    })
    xong = res.ok
    ma = String(res.status)
    void res.body?.cancel().catch(() => {})
  } catch (e) {
    ma = e instanceof Error && e.name === "TimeoutError" ? "het-gio" : "mang"
  }
  console.log(`dead-man-timer: ${ma}`)
  return xong ? Response.json({ ok: true }) : Response.json({ ok: false, ma }, { status: 502 })
}
