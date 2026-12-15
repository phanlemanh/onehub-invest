"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Building2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

const DOAN = /^[a-z0-9-]{1,60}$/;

/** Mọi slug không có trang cùng một câu (dự án chưa đạt, phân khu, slug lạ); nút về trang thị trường của URL đang mở. */
export default function NotFound() {
  const params = useParams<{ country?: string; market?: string }>();
  const c = params?.country, m = params?.market;
  const ve = c && m && DOAN.test(c) && DOAN.test(m) ? `/${c}/${m}` : "/vn";
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Building2Icon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Không tìm thấy dự án</EmptyTitle>
        <EmptyDescription>Dự án này chưa có trang, hoặc đường dẫn không đúng. Thị trường vẫn xem được.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<Link prefetch={false} href={ve} />}>
          Về thị trường
        </Button>
      </EmptyContent>
    </Empty>
  );
}
