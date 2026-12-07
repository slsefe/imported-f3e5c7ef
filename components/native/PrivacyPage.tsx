import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, LegalDoc, PageUpdated, renderInline } from "../site/Sections";

type Props = { route: Route; content: PageContent; config: SiteConfig };

/** 隐私政策：approved sections in order, then the way back into the tool. */
export default function PrivacyPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderInline(content.heroText)}</p> : null}
          <LegalDoc sections={content.sections} backLabel={t.backToPractice} backHref="/practice/aws-saa/" />
          {content.faq?.length ? (
            <section className="section" aria-labelledby="privacy-faq-title">
              <h2 id="privacy-faq-title">常见问题</h2>
              <FaqList items={content.faq} titleId="privacy-faq" />
            </section>
          ) : null}
          {content.updated ? <PageUpdated date={content.updated} /> : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
