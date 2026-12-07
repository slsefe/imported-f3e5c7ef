import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, PageUpdated, renderInline as inline, SectionBlock } from "../site/Sections";
import PricingTiers from "./PricingTiers";

type Props = { route: Route; content: PageContent; config: SiteConfig };

/**
 * The pricing page: the two tiers side by side (the yearly view opens first,
 * per the contract's price_display), then the approved sections in array
 * order — the entitlement list, the comparison table — then one FAQ block.
 * No checkout links: the contract keeps sales paused, so the member tier
 * shows its coming-soon state instead of a buy button.
 */
export default function PricingPage({ route, content, config }: Props) {
  const primaryCta = content.ctas.find((c) => Boolean((c as { primary?: boolean }).primary)) ?? content.ctas[0];
  const faqSection = content.sections.find((s) => s.id === "faq");
  const bodySections = content.sections.filter((s) => s.id !== "faq");
  const faq = content.faq ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <h1>{content.h1}</h1>
          <PricingTiers
            language={config.language}
            freeCtaLabel={primaryCta?.label}
            freeCtaHref={primaryCta?.href}
          />
          {bodySections.map((section) => (
            <SectionBlock key={section.id} section={section} />
          ))}
          {faqSection ? (
            <section className="section" id={faqSection.id} aria-labelledby="pricing-faq-title">
              <h2 id="pricing-faq-title">{faqSection.title}</h2>
              {faqSection.body ? <p className="section-body">{inline(faqSection.body)}</p> : null}
              {faq.length ? <FaqList items={faq} titleId="pricing-faq" /> : null}
            </section>
          ) : null}
          {content.updated ? <PageUpdated date={content.updated} /> : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
