// The selling funnel's one delegate (lib/shipsite-funnel.js, platform-owned: the build writes it from
// shared/selling-funnel.ts FUNNEL_RUNTIME_SOURCE every time). It reports paywall_shown and cta_click from the
// data-shipsite-paywall / data-shipsite-cta marks; the first install on a page wins.
// The installed delegate keeps its state on window.__shipsiteFunnel and appends every report (name, props, at)
// to state.events, so the page's own modules — the member export's paywall_shown section — can read what
// the funnel saw without a network call.
export type ShipsiteFunnelEvent = {
  name: string;
  props: Record<string, string | number | boolean>;
  at: string;
};

export type ShipsiteFunnelState = {
  version: string;
  ref: string;
  events: ShipsiteFunnelEvent[];
};

export declare function installShipsiteFunnel(
  track: (name: string, props: Record<string, string | number | boolean>) => void,
): ShipsiteFunnelState | null;

declare global {
  interface Window {
    __shipsiteFunnel?: ShipsiteFunnelState;
  }
}
