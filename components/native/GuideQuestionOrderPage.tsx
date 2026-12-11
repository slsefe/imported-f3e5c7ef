// /刷题顺序/ guide page: the reader came for an order, so the method comes
// first — one ordered pass over the whole bank, weak domains by chapter,
// random mixing, then the 错题本 as the finish line — and each round maps to
// one of the practice card's four 抽题 modes. The card itself sits at the
// #tool anchor at the bottom of the page, so the guide's last word is "start
// now" and the controls (mode / domain / language) are right there. It is the
// same SaaPracticeTool as on /practice/aws-saa/, sharing the local record.
import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, PageUpdated, SectionBlock, renderInline } from "../site/Sections";
import SaaPracticeTool from "./SaaPracticeTool";

type Props = { route: Route; content: PageContent; config: SiteConfig };

export default function GuideQuestionOrderPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <h1 className="display">{content.h1}</h1>
          <article className="page-article">
            {content.heroText ? <p className="lead">{renderInline(content.heroText)}</p> : null}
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
            <div id="tool">
              <SaaPracticeTool language={config.language} />
            </div>
            {content.faq && content.faq.length > 0 ? (
              <section className="section" aria-labelledby="order-faq-title">
                <h2 id="order-faq-title">{t.faqTitle}</h2>
                <FaqList items={content.faq} titleId="order-faq" />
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