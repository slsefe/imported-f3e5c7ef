import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig, resolveRoute, normalizeRoutePath, localePublicPath, isPreviewDeployment, type Route } from "@/lib/site-config";
import { loadPageContent } from "@/lib/content-loader";
import { PageRenderer } from "@/components/PageRenderer";

type Params = { path: string[] };

export async function generateStaticParams() {
  // Primary inner pages plus every locale page. The locale homepage is an
  // inner path here ("/es/" -> ["es"]), so it is never filtered out.
  const primary = siteConfig.routes
    .filter((r) => normalizeRoutePath(r.path) !== "/")
    .map((r) => ({ path: r.path.split("/").filter(Boolean) }));
  const locales = (siteConfig.locales ?? []).flatMap((locale) =>
    locale.routes.map((r) => ({ path: localePublicPath(locale.code, r.path).split("/").filter(Boolean) })));
  // /ladder/ (the question-order guide's public URL) must always have an
  // exported file. When the route table already emits /ladder/ the dedupe
  // keeps this from doubling the param; when it still carries the page under
  // its earlier path, this is what puts /ladder/ into the build output.
  const params = [...primary, ...locales];
  if (!params.some((p) => p.path.length === 1 && p.path[0] === "ladder")) {
    params.push({ path: ["ladder"] });
  }
  // /guide/company-interview/ (the company-interview guide) must always have
  // an exported file too. When the route table already carries the page, the
  // dedupe keeps this from doubling the param.
  if (!params.some((p) => p.path.length === 2 && p.path[0] === "guide" && p.path[1] === "company-interview")) {
    params.push({ path: ["guide", "company-interview"] });
  }
  return params;
}

// /ladder/ is the question-order guide's public URL. The route table may carry
// the page under /ladder/ itself or under its earlier Chinese path, so a
// /ladder/ request falls back to that route and renders it AS /ladder/: the
// canonical URL, metadata and the native-page lookup all stay /ladder/.
// /guide/company-interview/ is the company-interview guide's public URL. The
// route table may not carry it yet, so a /guide/company-interview request
// falls back to the route synthesized below and renders it AS
// /guide/company-interview/: the canonical URL, metadata and the native-page
// lookup all stay /guide/company-interview/. Once a config pass moves the
// page into the route table, resolveRoute wins and this fallback goes quiet.
function guideCompanyInterviewRoute(): Route {
  return {
    path: "/guide/company-interview/",
    contentKey: "guide-company-interview",
    title: "公司面试题怎么准备：用 AWS SAA 题库备公司面试 - 刷题呀",
    description: "公司技术面试的云知识考点与 SAA-C03 题库高度重合：按 JD 圈考点、限时自测、错题本收尾。免登录免费可用。",
    index: true,
    canonical: "/guide/company-interview/",
    navLabel: "公司面试题",
    routeArchetype: "article_guide",
  };
}

function resolvePagePath(pathname: string) {
  const resolved = resolveRoute(pathname);
  if (resolved) return resolved;
  if (pathname === "/ladder" || pathname === "/ladder/") {
    const aliased = resolveRoute("/刷题顺序/");
    return aliased ? { ...aliased, route: { ...aliased.route, path: "/ladder/" } } : null;
  }
  if (pathname === "/guide/company-interview" || pathname === "/guide/company-interview/") {
    return { route: guideCompanyInterviewRoute(), locale: null };
  }
  return null;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { path } = await params;
  const resolved = resolvePagePath("/" + (path?.join("/") ?? ""));
  const route = resolved?.route;
  const content = route ? await loadPageContent(route.contentKey, route) : null;
  return {
    // The same chain PageRenderer uses for pageTitle/pageDescription.
    title: content?.title || route?.title || content?.h1 || siteConfig.title,
    description: (content?.description || route?.description || content?.heroText || content?.h1 || siteConfig.description || "").slice(0, 300),
    // Next injects this as the first <meta name="robots">. PageRenderer also
    // emits one. They must agree: a preview that leads with index,follow fails
    // tech-seo (QA reads the first tag) and can leak a preview into the index.
    robots: isPreviewDeployment()
      ? { index: false, follow: false }
      : { index: route?.index ?? true, follow: true },
  };
}

export default async function CatchAllPage({ params }: { params: Promise<Params> }) {
  const { path } = await params;
  const resolved = resolvePagePath("/" + (path?.join("/") ?? ""));
  if (!resolved) return notFound();
  const content = await loadPageContent(resolved.route.contentKey, resolved.route);
  return <PageRenderer route={resolved.route} content={content} config={siteConfig} locale={resolved.locale ?? undefined} />;
}
