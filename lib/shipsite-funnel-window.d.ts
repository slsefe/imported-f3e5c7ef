// Window declarations for the selling-funnel kit's in-page state
// (lib/shipsite-funnel.js, the platform-owned runtime the build rewrites from
// shared/selling-funnel.ts on every build). The runtime itself is plain
// JavaScript, so nothing else puts its object on Window's type; the member
// export (lib/practice/memberExport.ts) reads paywall_shown events out of
// window.__shipsiteFunnel.events, and lib/shipsite-events.ts reads its ref.
export {};

export type ShipsiteFunnelEvent = {
  name: string;
  at: string;
  props: Record<string, string | number | boolean | undefined>;
};

declare global {
  interface Window {
    __shipsiteFunnel?: {
      version: string;
      readonly ref: string;
      events: ShipsiteFunnelEvent[];
      refresh?: () => void;
    };
  }
}
