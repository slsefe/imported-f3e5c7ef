"use client";

import { useEffect, useRef, useState } from "react";
import { formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { renderInline } from "../site/Sections";
import { track } from "../../lib/track";

type Props = { language?: string; freeCtaLabel?: string; freeCtaHref?: string };

// The billing toggle opens on the yearly view: that is the pricing contract's
// price_display.default_billing. The contract prices the member plan at
// 12 元/月 and the annual plan at 8× monthly = 96 元/年 (≈8 元/月, −33%), so
// the yearly view's big figure is the 8 元/月 equivalent with the 12 元/月
// monthly price struck beside it and the 96 元 yearly total in the note.
// Each price figure appears once: the big 8 元/月, the 月付 12 元/月 aside,
// and the note carries only 省 33% + 按年计费 96 元 (no second 8 元/月, and
// the FAQ below repeats no figures). Every line is left-aligned (one
// alignment per component).
export default function PricingTiers({ language = "zh", freeCtaLabel, freeCtaHref = "/practice/aws-saa/" }: Props) {
  const t = uiStringsFor(language);
  const [annual, setAnnual] = useState(true);
  const freeCta = freeCtaLabel || t.planFreeCta;
  // 转化漏斗 selling-funnel.v1 第 4 步「看到付费卡」：付费卡进入视口时上报
  // paywall_shown（每次页面加载只报一次）。站点免费首发、购买未开放，付费卡
  // 即这里「即将开放」的会员卡；标记 data-shipsite-paywall/-moment/-offer 供
  // 漏斗读取，不含任何购买入口。
  const paidCardRef = useRef<HTMLElement | null>(null);
  const paywallSeenRef = useRef(false);
  useEffect(() => {
    const card = paidCardRef.current;
    if (!card || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !paywallSeenRef.current) {
            paywallSeenRef.current = true;
            track("paywall_shown", {
              moment: card.dataset.shipsiteMoment || "page",
              offer_id: card.dataset.shipsiteOffer || "vip-annual",
            });
          }
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="tiers-wrap">
      <div className="billing-toggle" role="group" aria-label={t.billingLabel}>
        <button type="button" className="toggle-btn" aria-pressed={!annual} onClick={() => setAnnual(false)}>
          {t.billingMonthly}
        </button>
        <button type="button" className="toggle-btn" aria-pressed={annual} onClick={() => setAnnual(true)}>
          {t.billingAnnual}
        </button>
      </div>
      <div className="tiers">
        <article className="tier">
          <h3 className="tier-name">{t.planFree}</h3>
          <p className="price-row">
            <span className="price-big">0<span className="price-unit">元</span></span>
            <span className="price-note">{t.planFreeNote}</span>
          </p>
          <ul className="tier-list">
            <li>{t.tierFree1}</li>
            <li>{t.tierFree2}</li>
            <li>{t.tierFree3}</li>
          </ul>
          <a className="btn-primary tier-cta" href={freeCtaHref}>{renderInline(freeCta)}</a>
        </article>
        <article
          className="tier is-recommended"
          ref={paidCardRef}
          data-shipsite-paywall=""
          data-shipsite-moment="page"
          data-shipsite-offer={annual ? "vip-annual" : "vip"}
        >
          <p className="tier-tag">{t.recommendTag}</p>
          <h3 className="tier-name">{t.planVip}</h3>
          <p className="price-row">
            {annual ? (
              <>
                <span className="price-big">
                  8<span className="price-unit">元/月</span>
                </span>
                {/* 免费首发、未售出：不做划线价（划线价需真实卖过的证据），
                    12 元/月作为合同月付价以普通次级文字出现。 */}
                <span className="price-later">月付 12 元/月</span>
              </>
            ) : (
              <span className="price-big">
                12<span className="price-unit">元/月</span>
              </span>
            )}
          </p>
          <p className="price-note">
            {annual
              ? `${formatMessage(t.savePct, { pct: 33 })}，${formatMessage(t.billedYearly, { price: "96 元" })}`
              : t.monthlyNoLock}
          </p>
          <ul className="tier-list">
            <li>{t.tierVip1}</li>
            <li>{t.tierVip2}</li>
            <li>{t.tierVip3}</li>
            <li>{t.tierVip4}</li>
            <li>{t.tierVip5}</li>
          </ul>
          <p className="price-note coming-soon">
            <span className="soon-chip" aria-disabled="true">{t.planComingSoon}</span>
            {t.comingSoonNote}
          </p>
        </article>
      </div>
    </div>
  );
}
