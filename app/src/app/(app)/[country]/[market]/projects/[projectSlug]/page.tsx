export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";

import { ProjectBody } from "@/components/project/project-body";
import { ProjectOffersHead, ProjectOffersRegion, ProjectOffersSkeleton } from "@/components/project/project-offers";
import { RegionError } from "@/components/states/region-error";
import { getPublicProject, PROJECT_OFFERS_PAGE } from "@/lib/projects-public";

type Params = Promise<{ country: string; market: string; projectSlug: string }>;
type Search = Promise<{ kind?: string | string[]; page?: string | string[] }>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Trang chưa vào chỉ mục cho tới khi Mạnh mở (như Trang tin). */
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getPublicProject((await params).projectSlug);
  return { title: p ? p.name : "Không tìm thấy dự án", robots: { index: false, follow: false } };
}

/** Trang một dự án trên Invest (DA13): chỉ dự án có dòng hồ sơ công khai; slug đúng mà thị trường sai thì về URL đúng (308). */
export default async function ProjectPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { country, market, projectSlug } = await params;
  const sp = await searchParams;
  const p = await getPublicProject(projectSlug);
  if (!p) notFound();
  const kind = one(sp.kind) === "rent" ? "rent" : "sale";
  const basePath = `${p.market.path}/projects/${p.slug}`;
  if (`${country}-${market}` !== p.market.id) permanentRedirect(kind === "rent" ? `${basePath}?kind=rent` : basePath);
  // Review Focus 4: trang chữ, âm, vượt số trang → kẹp về khoảng hợp lệ; loại lạ → Bán.
  const pages = Math.max(1, Math.ceil(p.offerCount[kind] / PROJECT_OFFERS_PAGE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1));
  return (
    <ProjectBody
      project={p}
      offers={
        <section id="tin" className="flex scroll-mt-20 flex-col gap-4">
          <ProjectOffersHead kind={kind} counts={p.offerCount} />
          <RegionError what="tin">
            <Suspense key={`${kind}-${page}`} fallback={<ProjectOffersSkeleton />}>
              <ProjectOffersRegion
                projectNodeId={p.nodeId}
                marketPath={p.market.path}
                projectName={p.name}
                basePath={basePath}
                kind={kind}
                counts={p.offerCount}
                page={page}
              />
            </Suspense>
          </RegionError>
        </section>
      }
    />
  );
}
