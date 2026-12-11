import type { MetadataRoute } from "next";
import { absoluteSiteUrl, localePublicPath, normalizeRoutePath, siteConfig } from "../lib/site-config";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const primary: MetadataRoute.Sitemap = siteConfig.routes.filter((route) => route.index !== false).map((route) => ({
    url: absoluteSiteUrl(route.path === "/" ? "/" : route.path),
    // The page's own last content change (written when its words are), never the build time.
    ...(route.lastModified ? { lastModified: route.lastModified } : {}),
    changeFrequency: route.path === "/" ? "weekly" : "monthly",
    priority: route.path === "/" ? 1 : 0.7,
  }));
  // Locale pages ship in the same sitemap under their public /{code}/ paths;
  // a site without locales contributes nothing here.
  const locales: MetadataRoute.Sitemap = (siteConfig.locales ?? []).flatMap((locale) =>
    locale.routes.filter((route) => route.index !== false).map((route) => ({
      url: absoluteSiteUrl(localePublicPath(locale.code, route.path)),
      ...(route.lastModified ? { lastModified: route.lastModified } : {}),
      changeFrequency: normalizeRoutePath(route.path) === "/" ? "weekly" as const : "monthly" as const,
      priority: normalizeRoutePath(route.path) === "/" ? 0.8 : 0.6,
    })));
  // /ladder/ is the question-order guide's public canonical address. When the
  // route table already lists /ladder/ the primary entries carry it and this
  // adds nothing; when the page still lives under its earlier path, the
  // /ladder/ alias is appended so the exported sitemap.xml always lists it.
  const hasLadder = siteConfig.routes.some((route) => normalizeRoutePath(route.path) === "/ladder/");
  const ladderAlias: MetadataRoute.Sitemap = hasLadder
    ? []
    : siteConfig.routes
        .filter((route) => route.index !== false && (route.contentKey === "guide-question-order" || normalizeRoutePath(route.path) === "/刷题顺序/"))
        .map((route) => ({
          url: absoluteSiteUrl("/ladder/"),
          ...(route.lastModified ? { lastModified: route.lastModified } : {}),
          changeFrequency: "monthly" as const,
          priority: 0.7,
        }));
  return [...primary, ...ladderAlias, ...locales];
}
