import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import PracticeAwsSaaPage from "./PracticeAwsSaaPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";
import GuideQuestionOrderPage from "./GuideQuestionOrderPage";
import GuideAutumnCalendarPage from "./GuideAutumnCalendarPage";
import GuideInterviewSetsPage from "./GuideInterviewSetsPage";
import GuideCompanyInterviewPage from "./GuideCompanyInterviewPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/practice/aws-saa/": PracticeAwsSaaPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
  // /ladder/ is the guide's public URL on the trailing-slash export; the
  // earlier Chinese path stays registered so an already-published route keeps
  // rendering the authored page unchanged.
  "/ladder/": GuideQuestionOrderPage,
  "/刷题顺序/": GuideQuestionOrderPage,
  "/秋招刷题/": GuideAutumnCalendarPage,
  "/面试题单/": GuideInterviewSetsPage,
  // /guide/company-interview/ is the company-interview guide's public URL;
  // the catch-all exports and renders it even before the route table
  // carries the page (see app/[...path]/page.tsx).
  "/guide/company-interview/": GuideCompanyInterviewPage,
};

