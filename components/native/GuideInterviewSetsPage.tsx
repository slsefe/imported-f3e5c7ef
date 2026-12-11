// /面试题单/ — 挑一张题单并按单刷完。题单即抽题配置（模式 × 范围）：
// 页面先给四张现成题单（来自内容里的 practice-sets 区块），每张卡片都锚到
// 下方 SaaPracticeTool 的抽题配置（#saa-tool-title），选完当场开刷；
// 错题本收尾作为题单的最后一步写进正文与 FAQ。
import type { PageContent, PageSection } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, PageUpdated, SectionBlock, renderInline } from "../site/Sections";
import SaaPracticeTool from "./SaaPracticeTool";

type Props = { route: Route; content: PageContent; config: SiteConfig };

/** 题单选择器：每张题单卡锚到下方刷题卡，把模式与范围对上题单即可就地开刷。 */
function SetsSection({ section }: { section: PageSection }) {
  const titleId = `sec-${section.id}-title`;
  return (
    <section className="section" id={section.id} aria-labelledby={titleId}>
      <h2 id={titleId}>{section.title}</h2>
      {section.body ? <p className="lead">{renderInline(section.body)}</p> : null}
      {section.items ? (
        <ul className="domain-items-grid">
          {section.items.map((it) => (
            <li key={it.title} className="domain-card">
              <strong className="domain-item-title">{it.title}</strong>
              <span className="domain-item-body">{renderInline(it.body)}</span>
              <a className="quiet-link" href="#saa-tool-title">{t_startPractice}</a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default function GuideInterviewSetsPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  // practice-sets 区块是题单选择器：提到刷题卡之前，选完当场开刷。
  const sets = content.sections.find((s) => s.id === "practice-sets");
  const sections = content.sections.filter((s) => s.id !== "practice-sets");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <h1 className="display">{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderInline(content.heroText)}</p> : null}
          {sets ? <SetsSection section={sets} /> : null}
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
            {sections.map((section) => (
              <SectionBlock key={section.id} section={section} />
            ))}
            {content.faq && content.faq.length > 0 ? (
              <section className="section" aria-labelledby="sets-faq-title">
                <h2 id="sets-faq-title">{t.faqTitle}</h2>
                <FaqList items={content.faq} titleId="sets-faq" />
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
