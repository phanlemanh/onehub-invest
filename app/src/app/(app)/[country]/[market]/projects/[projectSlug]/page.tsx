export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { ProjectBody } from "@/components/project/project-body";
import { ProjectOffers, ProjectOffersHead, ProjectOffersSkeleton } from "@/components/project/project-offers";
import { PROTO_PROJECTS, protoOffers } from "@/components/project/proto-data";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { slugifyName } from "@/lib/queries";

type Params = Promise<{ country: string; market: string; projectSlug: string }>;
type Search = Promise<{ kind?: string; page?: string; proto?: string }>;

// BẢN BẤM ĐƯỢC (S1-D, DA13): đọc PROTO_PROJECTS thay cho loader; `?proto=loading|error` dựng trạng thái vùng tin để chụp.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = PROTO_PROJECTS[(await params).projectSlug];
  return { title: p ? p.name : "Không tìm thấy dự án", robots: { index: false, follow: false } };
}

/** Trang một dự án trên Invest: chỉ dự án có hồ sơ công khai; slug đúng mà thị trường sai thì về URL đúng. */
export default async function ProjectPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { country, market, projectSlug } = await params;
  const sp = await searchParams;
  const p = PROTO_PROJECTS[projectSlug];
  if (!p) notFound();
  if (`${country}-${market}` !== p.market.id) permanentRedirect(`${p.market.path}/projects/${p.slug}`);
  const kind = sp.kind === "rent" ? "rent" : "sale";
  const pages = Math.max(1, Math.ceil(p.offerCount[kind] / 24));
  const page = Math.min(pages, Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1));
  const basePath = `${p.market.path}/projects/${p.slug}`;
  return (
    <ProjectBody
      project={p}
      offers={
        <section id="tin" className="flex scroll-mt-20 flex-col gap-4">
          <ProjectOffersHead kind={kind} counts={p.offerCount} />
          {sp.proto === "loading" ? (
            <ProjectOffersSkeleton />
          ) : sp.proto === "error" ? (
            <Alert variant="destructive">
              <AlertTitle>Không tải được tin</AlertTitle>
              <AlertDescription>Bản bấm được: ô lỗi thật là RegionError có nút «Thử lại».</AlertDescription>
            </Alert>
          ) : (
            <ProjectOffers
              projectName={p.name}
              basePath={basePath}
              kind={kind}
              counts={p.offerCount}
              rows={protoOffers(p, kind, page)}
              page={page}
              wardHrefOf={(o) => `${p.market.path}/${slugifyName(o.ward.name)}`}
            />
          )}
        </section>
      }
    />
  );
}
