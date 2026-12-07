import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { LegalDoc, PageUpdated, renderInline } from "../site/Sections";

type Props = { route: Route; content: PageContent; config: SiteConfig };

/** Cookie 与本地存储说明：approved sections in order, then the way back in. */
export default function CookiesPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderInline(content.heroText)}</p> : null}
          <LegalDoc sections={content.sections} backLabel={t.backToPractice} backHref="/practice/aws-saa/" />
          {content.updated ? <PageUpdated date={content.updated} /> : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
