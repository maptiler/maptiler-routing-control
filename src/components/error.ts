import { LitElement, css, html, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";

import { localeConverter, t, type Translations } from "../i18n/index.ts";
import type { ApiErrorCode, Locale } from "../types.ts";
import styles from "./error.css?inline";

import "./icons/route-error-icon.ts";

type ErrorText = { heading: keyof Translations; note: keyof Translations };

// Other codes fall back to generic "no routes found".
const ERROR_TEXTS: Partial<Record<ApiErrorCode, ErrorText>> = {
  MT_NETWORK_ERROR: { heading: "networkError", note: "networkErrorNote" },
  MT_MAX_LOCATIONS_LIMIT: { heading: "tooManyStops", note: "tooManyStopsNote" },
  MT_UNCONNECTED_REGIONS: { heading: "unconnectedRegions", note: "unconnectedRegionsNote" },
  MT_LOCATION_UNREACHABLE: { heading: "locationUnreachable", note: "locationUnreachableNote" },
  MT_KEY_INVALID: { heading: "invalidKey", note: "invalidKeyNote" },
};

const FALLBACK_ERROR_TEXT: ErrorText = { heading: "noRoutesFound", note: "noRoutesFoundNote" };

@customElement("maptiler-routing-error")
export class MaptilerRoutingError extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: String }) code?: ApiErrorCode;
  @property({ converter: localeConverter }) locale?: Locale;

  connectedCallback() {
    super.connectedCallback();
    this.setAttribute("role", "alert");
  }

  protected render(): TemplateResult | symbol {
    const { heading, note } = (this.code && ERROR_TEXTS[this.code]) ?? FALLBACK_ERROR_TEXT;

    return html`
      <maptiler-routing-route-error-icon></maptiler-routing-route-error-icon>
      <div class="error-heading">${t(heading, this.locale)}</div>
      <div class="error-text">${t(note, this.locale)}</div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-error": MaptilerRoutingError;
  }
}
