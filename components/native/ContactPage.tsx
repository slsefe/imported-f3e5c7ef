import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import ContactForm from "../site/ContactForm";
import { PageUpdated, renderInline, SectionBlock } from "../site/Sections";

type Props = { route: Route; content: PageContent; config: SiteConfig };

/**
 * The contact page: the form is the first thing under the headline, and beside
 * it the one thing that makes a message useful (what to include). The rest of
 * the approved sections follow in array order.
 */
export default function ContactPage({ route, content, config }: Props) {
  const [first, ...rest] = content.sections;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderInline(content.heroText)}</p> : null}
          <div className="contact-split">
            <div className="contact-form-col">
              <ContactForm language={config.language} path={route.path} />
            </div>
            <aside className="contact-side" id={first.id} aria-labelledby="contact-side-title">
              <h2 id="contact-side-title">{first.title}</h2>
              {first.body ? <p>{renderInline(first.body)}</p> : null}
              {first.items ? (
                <ul>
                  {first.items.map((item) => {
                    const it = item as { title?: string; label?: string; body?: string };
                    const title = it.title ?? it.label ?? "";
                    return (
                      <li key={title}>
                        <strong>{title}</strong> {renderInline(it.body ?? "")}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </aside>
          </div>
          {rest.map((section) => <SectionBlock key={section.id} section={section} />)}
          {content.updated ? <PageUpdated date={content.updated} /> : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
