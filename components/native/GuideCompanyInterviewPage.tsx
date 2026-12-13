// /guide/company-interview/ — 公司面试题指南：公司技术面试反复出现的云知识
// 考点与 SAA-C03 题库高度重合。页面沿用既有 guide 页的同一套骨架
// （SiteHeader/SiteFooter、hero、CTA、正文区块、FAQ、更新时间），内容来自
// content/guide-company-interview.json。
import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, PageUpdated, SectionBlock, renderInline } from "../site/Sections";

type Props = { route: Route; content: PageContent; config: SiteConfig };

export default function GuideCompanyInterviewPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <h1 className="display">{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderInline(content.heroText)}</p> : null}
          <article className="page-article">
            {content.ctas.length > 0 ? (
              <div className="cta-row">
                {content.ctas.map((c) => (
                  <a key={c.href} className={c.primary ? "btn-primary" : "quiet-link"} href={c.href}>
                    {c.label}
                  </a>
                ))}
              </div>
            ) : null}
            {content.sections.map((section) => (
              <SectionBlock key={section.id} section={section} />
            ))}
            {content.faq && content.faq.length > 0 ? (
              <section className="section" aria-labelledby="company-interview-faq-title">
                <h2 id="company-interview-faq-title">{t.faqTitle}</h2>
                <FaqList items={content.faq} titleId="company-interview-faq" />
              </section>
            ) : null}
            {content.updated ? <PageUpdated date={content.updated} /> : null}
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
