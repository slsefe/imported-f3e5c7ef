"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
import { normalizeRoutePath } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { trackPageView } from "../../lib/track";

/**
 * Site chrome: header (logo left, nav grouped right) and footer (brand +
 * note, the config's link groups, the trademark smallprint). The header is
 * a client component so aria-current comes from usePathname — no page has
 * to pass its path; `currentPath` stays optional for renderers outside the
 * router. Free-first: there is no sign-in control in the chrome. The skip
 * link is the first focusable element on every page.
 */
export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const t = uiStringsFor(config.language ?? "zh");
  const routerPath = usePathname();
  // page_view once per load — the entrance/returning flags the owner reads,
  // and the D1 event row the 本周完成 N 题 counter counts from.
  useEffect(() => {
    trackPageView();
  }, []);
  const here = normalizeRoutePath(routerPath ?? currentPath ?? "/");
  const isHere = (href: string) => normalizeRoutePath(href) === here;
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <div className="container site-header-inner">
        <a className="brand" href="/" aria-label={config.brandName}>
          {config.brandLogo ? <img src={config.brandLogo} alt="" className="brand-mark" /> : null}
          <span className="brand-name">{config.brandName}</span>
        </a>
        <div className="header-right">
          <nav className="site-nav" aria-label={t.navLabel}>
            {(config.nav ?? []).map((link) => (
              <a
                key={link.href}
                className={"nav-link" + (isHere(link.href) ? " is-here" : "")}
                href={link.href}
                aria-current={isHere(link.href) ? "page" : undefined}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="brand brand-footer">
              {config.brandLogo ? <img src={config.brandLogo} alt="刷题呀标识" className="brand-mark" /> : null}
              <span className="brand-name">{config.brandName}</span>
            </div>
            {config.footerNote ? <p className="footer-note">{config.footerNote}</p> : null}
          </div>
          {(config.footerGroups ?? []).map((group) => (
            <nav className="footer-group" key={group.title} aria-label={group.title}>
              <h3 className="footer-group-title">{group.title}</h3>
              {group.links.map((link) => (
                <a key={link.href} className="footer-link" href={link.href}>
                  {link.label}
                </a>
              ))}
            </nav>
          ))}
        </div>
        <p className="footer-legal">
          © {year} {config.brandName}，免登录刷题备考站。AWS、Amazon Web Services
          与相关标记是 Amazon.com, Inc. 或其附属公司的商标；本站与 AWS 无隶属关系，题目为依据官方文档的原创整理。
          {" "}
          网站由{" "}
          <a className="footer-link" href="https://shipsite.ai">
            ShipSite.ai
          </a>{" "}
          构建。
        </p>
      </div>
    </footer>
  );
}
