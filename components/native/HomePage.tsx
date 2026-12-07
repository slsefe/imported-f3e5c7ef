// 刷题呀 home: the practice card is the product. First screen = headline,
// the two approved entry links and the card; the local progress capsule
// rides beside them on desktop and follows the card on a phone. The lede
// sits under the card so the first screen reaches the tool fast.
import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { bank } from "../../lib/practice/engine";
import { SaaProgress } from "../site/SaaProgress";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, GalleryBand, PageUpdated, SectionBlock, renderInline } from "../site/Sections";
import ContactForm from "../site/ContactForm";
import SaaPracticeTool from "./SaaPracticeTool";

type Props = { route: Route; content: PageContent; config: SiteConfig };

export default function HomePage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  // The bank's own composition beside the four steps: a real anchor for
  // what the steps claim about the bank (domains, counts, single/multi mix).
  const singleCount = bank.questions.filter((q) => (q.answerKeys?.length ?? 1) === 1).length;
  const domainCounts = new Map<string, number>();
  for (const q of bank.questions) {
    domainCounts.set(q.domain, (domainCounts.get(q.domain) ?? 0) + 1);
  }
  // The band shows the hero photo only; sections already render their own
  // figures, so their images never repeat here.
  const shownInSections = new Set(
    content.sections.map((s) => s.image?.src).filter((src): src is string => Boolean(src)),
  );
  const images = content.hero && !shownInSections.has(content.hero.src) ? [content.hero] : [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <div className="home-hero">
            <div className="home-hero-head">
              <h1 className="display">{content.h1}</h1>
              <div className="cta-row">
                {content.ctas.map((c) => (
                  <a key={c.href} className={c.primary ? "btn-primary" : "quiet-link"} href={c.href}>
                    {c.label}
                  </a>
                ))}
              </div>
            </div>
            <div className="home-hero-side">
              <SaaProgress language={config.language} />
            </div>
            <div className="home-hero-tool">
              <SaaPracticeTool language={config.language} />
            </div>
          </div>
          {content.heroText ? <p className="lead home-intro">{renderInline(content.heroText)}</p> : null}
          {content.sections.map((section) =>
            section.id === "faq" && content.faq && content.faq.length > 0 ? (
              <section key={section.id} className="section" id={section.id} aria-labelledby={`sec-${section.id}-title`}>
                <h2 id={`sec-${section.id}-title`}>{section.title}</h2>
                {section.body ? <p className="section-body">{renderInline(section.body)}</p> : null}
                <FaqList items={content.faq} titleId="home-faq" />
              </section>
            ) : section.id === "feedback" ? (
              <section key={section.id} className="section" id={section.id} aria-labelledby={`sec-${section.id}-title`}>
                <h2 id={`sec-${section.id}-title`}>{section.title}</h2>
                {section.body ? <p className="section-body">{renderInline(section.body)}</p> : null}
                <ContactForm language={config.language} path={route.path} toolSurface={false} />
              </section>
            ) : (
              <SectionBlock
                key={section.id}
                section={section}
                aside={
                  section.id === "how-it-works" ? (
                    <aside className="bank-aside">
                      <h3>{t.bankAsideTitle}</h3>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th scope="col">{t.bankAsideDomain}</th>
                            <th scope="col">{t.bankAsideCount}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bank.domains.map((d) => (
                            <tr key={d.id}>
                              <td>{d.label}</td>
                              <td>{domainCounts.get(d.id) ?? 0}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="bank-note">
                        {formatMessage(t.bankAsideNote, {
                          total: bank.questions.length,
                          single: singleCount,
                          multi: bank.questions.length - singleCount,
                        })}
                      </p>
                    </aside>
                  ) : undefined
                }
              />
            ),
          )}
          <GalleryBand images={images} label={t.galleryLabel} />
          {content.updated ? <PageUpdated date={content.updated} /> : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
