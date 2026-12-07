// AWS SAA-C03 practice page: the visitor came to 刷题, so nothing stands
// between the headline and the card. The lede follows the card, then the
// approved sections in stored order — the exam's four official domains carry
// their real bank weights as bars — then the FAQ, all as one reading article.
import type { PageContent, PageSection } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { bank } from "../../lib/practice/engine";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, PageUpdated, SectionBlock, renderInline } from "../site/Sections";
import SaaPracticeTool from "./SaaPracticeTool";

type Props = { route: Route; content: PageContent; config: SiteConfig };

/** The four official exam domains with their real weights from the bank. */
function DomainSection({ section }: { section: PageSection }) {
  const titleId = `sec-${section.id}-title`;
  return (
    <section className="section" id={section.id} aria-labelledby={titleId}>
      <h2 id={titleId}>{section.title}</h2>
      <div className="bars">
        {bank.domains.map((d) => (
          <div className="bar-row" key={d.id}>
            <span className="bar-label">{d.short}</span>
            <span className="bar-track">
              <span className="bar-fill" style={{ width: `${d.weight}%` }} />
            </span>
            <span className="bar-num">{d.weight}%</span>
          </div>
        ))}
      </div>
      {section.items ? (
        <ul className="domain-items-grid">
          {section.items.map((it) => (
            <li key={it.title} className="domain-card">
              <strong className="domain-item-title">{it.title}</strong>
              <span className="domain-item-body">{renderInline(it.body)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {section.body ? <p className="strip-note">{renderInline(section.body)}</p> : null}
    </section>
  );
}

export default function PracticeAwsSaaPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <h1 className="display">{content.h1}</h1>
          <SaaPracticeTool language={config.language} />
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
            {content.heroText ? <p className="lead">{renderInline(content.heroText)}</p> : null}
            {content.sections.map((section) =>
              section.id === "exam-domains" ? (
                <DomainSection key={section.id} section={section} />
              ) : (
                <SectionBlock key={section.id} section={section} />
              ),
            )}
            {content.faq && content.faq.length > 0 ? (
              <section className="section" aria-labelledby="practice-faq-title">
                <h2 id="practice-faq-title">{t.faqTitle}</h2>
                <FaqList items={content.faq} titleId="practice-faq" />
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
