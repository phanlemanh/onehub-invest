"use client"

// chuyển thể từ @reui/solution-ai-ops-2 (provider-settings.tsx): trang cài đặt kết nối —
// dải đầu có thao tác, danh sách hàng kết nối trong một Frame xếp chồng, hộp Connect.
// Ở đây: tài khoản zalouser (thêm bằng QR) + nhóm của tài khoản đang chọn.
// Trên cloud (Vercel): chỉ đọc — danh sách từ ops-heartbeat, không nút quản trị.
// Mọi lời gọi API giữ nguyên như bản cũ (đo bằng b1-ops.mjs api-contract).
import { useCallback, useEffect, useRef, useState } from "react"
import { PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/reui/badge"
import { Frame, FrameDescription, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { fmtInt } from "@/lib/format"

import { ConfirmDelete } from "./confirm-delete"
import { ZaloAccountRow, type ZaloAccount } from "./zalo-account-row"
import { ZaloGroupsGrid, type ZaloGroup } from "./zalo-groups-grid"
import { canHoi, trangThaiHang, type KetQuaHoi } from "./zalo-login-state"
import { ZaloQrDialog } from "./zalo-qr-dialog"

type GroupsResult = { groups: ZaloGroup[] | null; error: string | null }
/** `soNhomBat`: bản tin mới gửi số nhóm bật, `enabledGroups` rỗng (mã nhóm không rời máy — dinh-danh-tai-khoan-thu-theo-vai). */
type CloudAccount = { accountId: string; name: string | null; profile: string; enabledGroups: string[]; soNhomBat?: number }

async function fetchAccounts(): Promise<ZaloAccount[] | null> {
  const r = await fetch("/api/v1/ops/zalo/accounts")
  return r.ok ? (await r.json()).accounts : null
}

async function fetchGroups(accountId: string, refresh = false): Promise<GroupsResult> {
  try {
    const r = await fetch(`/api/v1/ops/zalo/groups?account=${encodeURIComponent(accountId)}${refresh ? "&refresh=1" : ""}`)
    const b = await r.json()
    if (!r.ok) throw new Error(b.error ?? `HTTP ${r.status}`)
    return { groups: b.groups, error: null }
  } catch (e) {
    return { groups: null, error: e instanceof Error ? e.message : "lỗi tải nhóm" }
  }
}

const LOGIN = "/api/v1/ops/zalo/login"
const DANG_XIN: KetQuaHoi = {
  qrBase64: null,
  processAlive: true,
  trangThai: { ma: "sinh-ma", dangNhapLuc: null, luc: null, han: null, nhacLuc: null },
  truoc: null,
}

/** Máy chủ xem trạng thái kênh mất tới 15 giây; quá 20 giây là lời hỏi treo, bỏ để nhịp sau hỏi lại. */
const HOI_TOI_DA_MS = 20_000
/** Lời xin mã trả sau nhiều nhất khoảng 30 giây: dừng lượt cũ 10 giây, chờ ảnh 20 giây. */
const XIN_TOI_DA_MS = 60_000
/** Mã QR sống 100 giây; máy chủ ẩn trước, trang tự ẩn khi không hỏi được máy chủ. */
const QR_SONG_MS = 100_000

async function fetchCoHan(url: string, ms: number, init?: RequestInit): Promise<Response> {
  const c = new AbortController()
  const hen = setTimeout(() => c.abort(), ms)
  try {
    return await fetch(url, { ...init, signal: c.signal })
  } finally {
    clearTimeout(hen)
  }
}

function Header({ children }: { children?: React.ReactNode }) {
  return (
    <Frame className="w-full">
      <FramePanel className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-px">
          <FrameTitle role="heading" aria-level={3}>
            Tài khoản Zalo
          </FrameTitle>
          <FrameDescription>Thêm tài khoản bằng QR · gán nhóm thu · 1 nhóm – 1 tài khoản</FrameDescription>
        </div>
        {children}
      </FramePanel>
    </Frame>
  )
}

function CloudAccounts() {
  const [accounts, setAccounts] = useState<CloudAccount[] | null>(null)
  useEffect(() => {
    // Cloud: đọc từ ops-heartbeat qua API collections
    fetch("/api/v1/ops/collections?days=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setAccounts(d?.zaloAccounts ?? []))
      .catch(() => setAccounts([]))
  }, [])
  return (
    <div className="flex flex-col gap-3">
      <Header />
      <Frame stacked className="w-full">
        {accounts === null ? (
          <FramePanel>
            <Skeleton className="h-10 w-full" />
          </FramePanel>
        ) : accounts.length === 0 ? (
          <FramePanel className="text-muted-foreground text-sm">Chưa có dữ liệu tài khoản từ máy thu.</FramePanel>
        ) : (
          accounts.map((a) => (
            <FramePanel key={a.accountId} className="flex items-center gap-2">
              <span className="font-mono text-sm" translate="no">{a.accountId}</span>
              <Badge variant="outline">{fmtInt(a.soNhomBat ?? a.enabledGroups.length)} nhóm bật</Badge>
            </FramePanel>
          ))
        )}
      </Frame>
      <p className="text-muted-foreground text-xs">Danh sách từ máy thu (cập nhật mỗi 15 phút). Thêm tài khoản, QR, bật/tắt nhóm chỉ làm được trên máy thu.</p>
    </div>
  )
}

export function ZaloAccounts({ isCloud = false }: { isCloud?: boolean }) {
  if (isCloud) return <CloudAccounts />
  return <LocalAccounts />
}

function LocalAccounts() {
  const [accounts, setAccounts] = useState<ZaloAccount[] | null>(null)
  const [picked, setSelected] = useState<string>("default")
  const [groups, setGroups] = useState<ZaloGroup[] | null>(null)
  const [groupsFor, setGroupsFor] = useState<string | null>(null)
  const [groupsLoading, setGroupsLoading] = useState(false)
  const [groupsError, setGroupsError] = useState<string | null>(null)
  const [newId, setNewId] = useState("")
  /** Tài khoản đang mở hộp QR. */
  const [hop, setHop] = useState<string | null>(null)
  const [dangNhap, setDangNhap] = useState<Record<string, KetQuaHoi | undefined>>({})
  const [removing, setRemoving] = useState<string | null>(null)
  const dangNhapRef = useRef<Record<string, KetQuaHoi | undefined>>({})
  /** Tăng mỗi lần bấm xin mã hay huỷ — phản hồi của lượt cũ về muộn thì bỏ. */
  const luotRef = useRef<Record<string, number>>({})
  /** Lượt đang chờ lời xin mã trả lời: máy chủ còn nói về lượt cũ, chưa hỏi vội. */
  const dangXinRef = useRef<Record<string, number>>({})

  // Tài khoản đang chọn bị gỡ (hoặc chưa từng có) → rơi về tài khoản đầu tiên; suy lúc render.
  const selected = accounts && !accounts.some((a) => a.accountId === picked) ? (accounts[0]?.accountId ?? "default") : picked
  // Nhóm đang hiển thị thuộc tài khoản khác tài khoản đang chọn → coi là đang tải.
  const groupsBusy = groupsLoading || groupsFor !== selected

  const loadAccounts = useCallback(async () => {
    const list = await fetchAccounts()
    if (list) setAccounts(list)
  }, [])
  const applyGroups = useCallback((accountId: string, res: GroupsResult) => {
    setGroups(res.groups)
    setGroupsError(res.error)
    setGroupsFor(accountId)
  }, [])
  const loadGroups = useCallback(
    async (accountId: string, refresh = false) => {
      setGroupsLoading(true)
      applyGroups(accountId, await fetchGroups(accountId, refresh))
      setGroupsLoading(false)
    },
    [applyGroups]
  )

  useEffect(() => {
    fetchAccounts().then((list) => {
      if (list) setAccounts(list)
    })
  }, [])
  useEffect(() => {
    if (!selected) return
    // Đổi tài khoản nhanh → bỏ kết quả của lần tải cũ về muộn.
    let stale = false
    fetchGroups(selected).then((res) => {
      if (!stale) applyGroups(selected, res)
    })
    return () => {
      stale = true
    }
  }, [selected, applyGroups])

  /** Mã QR của từng tài khoản và lúc trang thấy nó lần đầu. */
  const maTuRef = useRef<Record<string, { qr: string; luc: number }>>({})

  const ghiDangNhap = useCallback((accountId: string, v: KetQuaHoi | undefined) => {
    dangNhapRef.current = { ...dangNhapRef.current, [accountId]: v }
    setDangNhap(dangNhapRef.current)
    if (v?.trangThai === null) setHop((h) => (h === accountId ? null : h)) // máy chủ không còn lượt nào để nói tới
  }, [])

  /** Hỏi trạng thái đăng nhập một lần. Mất mạng hay lỗi thì giữ trạng thái đang có, nhịp sau hỏi lại. */
  const hoiDangNhap = useCallback(
    async (accountId: string): Promise<KetQuaHoi | null> => {
      if (dangXinRef.current[accountId] !== undefined) return null
      const luot = luotRef.current[accountId]
      try {
        const r = await fetchCoHan(`${LOGIN}?account=${encodeURIComponent(accountId)}`, HOI_TOI_DA_MS)
        if (!r.ok) return null
        const v = (await r.json()) as KetQuaHoi
        if (luotRef.current[accountId] !== luot) return null
        ghiDangNhap(accountId, v)
        return v
      } catch {
        return null
      }
    },
    [ghiDangNhap]
  )

  // Chọn tài khoản → nếu có lệnh đăng nhập đang chạy cho nó (bắt đầu từ CLI, API hay tab khác),
  // hiện luôn hộp QR thay vì im lặng.
  useEffect(() => {
    if (!selected) return
    let stale = false
    void (async () => {
      const v = await hoiDangNhap(selected)
      if (!stale && v?.processAlive && v.qrBase64) setHop(selected)
    })()
    return () => {
      stale = true
    }
  }, [selected, hoiDangNhap])

  // Theo mọi tài khoản còn đổi trạng thái, kể cả khi hộp đã đóng: 3 giây khi hộp mở, 10 giây khi đóng.
  const maTaiKhoan = accounts?.map((a) => a.accountId).join(" ") ?? ""
  useEffect(() => {
    if (!maTaiKhoan) return
    let dung = false
    let hen: ReturnType<typeof setTimeout>
    const nhip = async () => {
      const ids = canHoi(maTaiKhoan.split(" "), dangNhapRef.current)
      await Promise.all(ids.map(hoiDangNhap))
      if (!dung) hen = setTimeout(nhip, hop ? 3000 : 10_000)
    }
    void nhip()
    return () => {
      dung = true
      clearTimeout(hen)
    }
  }, [maTaiKhoan, hop, hoiDangNhap])

  const qrDangHien = hop ? (dangNhap[hop]?.qrBase64 ?? null) : null
  useEffect(() => {
    if (!hop || !qrDangHien) return
    if (maTuRef.current[hop]?.qr !== qrDangHien) maTuRef.current[hop] = { qr: qrDangHien, luc: Date.now() }
    const hen = setTimeout(
      () => ghiDangNhap(hop, { ...DANG_XIN, trangThai: { ...DANG_XIN.trangThai!, ma: "ma-het-han" } }),
      maTuRef.current[hop].luc + QR_SONG_MS - Date.now()
    )
    return () => clearTimeout(hen)
  }, [hop, qrDangHien, ghiDangNhap])

  /** Xin mã QR cho một tài khoản — tạo mới, đăng nhập lại hay «Mã QR mới». Hộp mở ngay, không chờ mã. */
  const startQr = useCallback(
    async (accountId: string) => {
      const luot = (luotRef.current[accountId] ?? 0) + 1
      luotRef.current[accountId] = luot
      dangXinRef.current[accountId] = luot
      ghiDangNhap(accountId, DANG_XIN)
      setHop(accountId)
      let loi: string | null = null
      try {
        const r = await fetchCoHan(LOGIN, XIN_TOI_DA_MS, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ accountId }),
        })
        const b = (await r.json()) as KetQuaHoi & { error?: string }
        if (luotRef.current[accountId] !== luot) return
        if (r.ok) ghiDangNhap(accountId, b)
        else loi = b.error ?? `HTTP ${r.status}`
      } catch {
        loi = "Mất kết nối với máy chủ"
      } finally {
        if (dangXinRef.current[accountId] === luot) delete dangXinRef.current[accountId]
      }
      if (loi === null || luotRef.current[accountId] !== luot) return
      ghiDangNhap(accountId, undefined) // hỏi lại máy chủ xem lượt nào đang chạy
      setHop((h) => (h === accountId ? null : h))
      toast.error("Không tạo được mã QR", { description: loi })
    },
    [ghiDangNhap]
  )

  const createAccount = async () => {
    const r = await fetch("/api/v1/ops/zalo/accounts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: newId.trim() }),
    })
    const b = await r.json()
    if (!r.ok) {
      toast.error("Không tạo được tài khoản", { description: b.error })
      return
    }
    setNewId("")
    toast.success("Đã tạo tài khoản", { description: b.account.accountId })
    await loadAccounts()
    setSelected(b.account.accountId)
    await startQr(b.account.accountId)
  }

  const toggleGroup = async (row: ZaloGroup) => {
    // Lạc quan: đổi ngay, lỗi thì hoàn giá trị cũ.
    setGroups((gs) => gs?.map((g) => (g.groupId === row.groupId ? { ...g, enabled: !row.enabled } : g)) ?? gs)
    const r = await fetch("/api/v1/ops/zalo/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accountId: selected, groupId: row.groupId, enabled: !row.enabled }),
    })
    if (!r.ok) {
      setGroups((gs) => gs?.map((g) => (g.groupId === row.groupId ? { ...g, enabled: row.enabled } : g)) ?? gs)
      const b = r.status === 409 ? await r.json().catch(() => ({})) : {}
      toast.error(r.status === 409 ? "Nhóm thuộc tài khoản khác" : "Không ghi được cấu hình", { description: b.error })
      return
    }
    toast.success(!row.enabled ? "Đã bật nhóm" : "Đã tắt nhóm")
    await Promise.all([loadAccounts(), loadGroups(selected)])
  }

  const cancelLogin = async () => {
    if (!hop) return
    const accountId = hop
    const luot = (luotRef.current[accountId] ?? 0) + 1
    luotRef.current[accountId] = luot
    delete dangXinRef.current[accountId]
    setHop(null)
    const r = await fetch(`${LOGIN}?account=${encodeURIComponent(accountId)}`, { method: "DELETE" }).catch(() => null)
    if (luotRef.current[accountId] === luot) ghiDangNhap(accountId, undefined) // lần đăng nhập thành công trước đó (nếu có) hiện lại ở nhịp hỏi sau
    if (!r?.ok) toast.error("Không huỷ được lệnh đăng nhập")
    else toast("Đã huỷ lệnh đăng nhập", { description: "Bấm Đăng nhập QR khi sẵn sàng số điện thoại." })
  }

  const removeAccount = async (accountId: string) => {
    const r = await fetch("/api/v1/ops/zalo/accounts", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: accountId }),
    })
    const b = await r.json()
    setRemoving(null)
    if (!r.ok) toast.error("Không gỡ được tài khoản", { description: b.error })
    else toast.success("Đã gỡ tài khoản", { description: `${accountId} — phiên đăng nhập đã thoát` })
    await loadAccounts()
  }

  return (
    <div className="flex flex-col gap-3">
      <Header>
        <form
          className="flex w-full items-center sm:w-auto"
          onSubmit={(e) => {
            e.preventDefault()
            if (newId.trim()) void createAccount()
          }}
        >
          <ButtonGroup className="w-full sm:w-auto">
            <Input value={newId} onChange={(e) => setNewId(e.target.value)} placeholder="mã mới, ví dụ acc2" aria-label="Mã tài khoản mới" className="sm:w-40" />
            <Button type="submit" variant="outline" disabled={!newId.trim()}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              Thêm
            </Button>
          </ButtonGroup>
        </form>
      </Header>

      <Frame stacked className="w-full">
        {accounts === null ? (
          <FramePanel>
            <Skeleton className="h-10 w-full" />
          </FramePanel>
        ) : (
          accounts.map((a) => (
            <FramePanel key={a.accountId} className="p-0!">
              <ZaloAccountRow
                account={a}
                selected={a.accountId === selected}
                trangThai={trangThaiHang(dangNhap[a.accountId])}
                onSelect={() => setSelected(a.accountId)}
                onLogin={() => startQr(a.accountId)}
                onShowLogin={() => setHop(a.accountId)}
                onRemove={a.accountId !== "default" ? () => setRemoving(a.accountId) : undefined}
              />
            </FramePanel>
          ))
        )}
      </Frame>

      <ZaloGroupsGrid account={selected} groups={groups} busy={groupsBusy} error={groupsError} onReload={() => loadGroups(selected, true)} onToggle={toggleGroup} />

      <ZaloQrDialog
        accountId={hop}
        kq={hop ? dangNhap[hop] : undefined}
        onOpenChange={(open) => {
          if (!open) setHop(null)
        }}
        onRetry={() => hop && startQr(hop)}
        onCancelLogin={cancelLogin}
        onViewGroups={() => {
          if (hop) setSelected(hop)
          setHop(null)
        }}
      />
      <ConfirmDelete
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Gỡ tài khoản Zalo?"
        description={<>Gỡ «<span data-tier-a>{removing ?? ""}</span>»: phiên đăng nhập Zalo bị thoát và cấu hình bị xoá (tệp sao lưu <code>.bak</code> vẫn giữ để hoàn nguyên).</>}
        confirmLabel="Gỡ tài khoản"
        onConfirm={() => removing && removeAccount(removing)}
      />
    </div>
  )
}
