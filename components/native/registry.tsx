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
  "/刷题顺序/": GuideQuestionOrderPage,
  "/秋招刷题/": GuideAutumnCalendarPage,
  "/面试题单/": GuideInterviewSetsPage,
};

