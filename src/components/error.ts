import { LitElement, css, html, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";

import { localeConverter, t } from "../i18n/index.ts";
import type { Locale } from "../types.ts";
import styles from "./error.css?inline";

import "./icons/route-error-icon.ts";

@customElement("maptiler-routing-error")
export class MaptilerRoutingError extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: String }) code?: string;
  @property({ converter: localeConverter }) locale?: Locale;

  render() {
    // Only the network failure gets its own wording so far; every other code falls back to "no routes".
    const isNetworkError = this.code === "MT_NETWORK_ERROR";

    return html`
      <maptiler-routing-route-error-icon></maptiler-routing-route-error-icon>
      <div class="error-heading">${t(isNetworkError ? "networkError" : "noRoutesFound", this.locale)}</div>
      <div class="error-text">${t(isNetworkError ? "networkErrorNote" : "noRoutesFoundNote", this.locale)}</div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-error": MaptilerRoutingError;
  }
}
