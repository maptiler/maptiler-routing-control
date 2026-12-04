import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property, query } from "lit/decorators.js";

import { type RoutingRoute } from "@maptiler/sdk";
import { formatDistance, formatDuration } from "../format.js";
import { localeConverter, t } from "../i18n/index.js";
import type { DistanceUnit, Locale, Position } from "../types.js";
import styles from "./route-detail.css?inline";
import type { CreatePdf, Route } from "./types.js";

import { downloadFile } from "../download.js";
import { printIsolatedElement } from "../print.js";
import { routeToGpx } from "./gpx.js";

import "../components/button.js";
import "../components/dropdown.js";
import type { MaptilerRoutingDropdown } from "../components/dropdown.js";
import "../components/icons/caret-icon.js";
import "../components/icons/detail-icon.js";
import "../components/icons/download-icon.js";
import "../components/icons/maneuver-icon.js";

@customElement("maptiler-directions-route-detail")
export class MaptilerDirectionsRouteDetail extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ attribute: false }) route?: RoutingRoute;
  @property({ type: String, attribute: "distance-unit" }) distanceUnit: DistanceUnit = "km";
  @property({ converter: localeConverter }) locale?: Locale;

  /** What the route is called - where it runs from and to. */
  @property({ type: String }) name?: string;

  /**
   * Makes a PDF of the route, told what the route is called and the locale and distance unit it is shown in.
   * When given, the export menu offers to download one, which it does once the PDF is ready. If making it
   * fails, nothing is downloaded and the error is logged.
   */
  @property({ attribute: false }) createPdf?: CreatePdf;

  /** Whether this is the copy being printed rather than the one on the page. */
  @property({ type: Boolean, reflect: true }) printing: boolean = false;

  @query(".actions") private actions?: MaptilerRoutingDropdown;

  #handleBackClick() {
    this.dispatchEvent(new CustomEvent("back"));
  }

  /** The menu has had its answer, and a menu left open over the page it acted on is a menu in the way. */
  #closeActions() {
    if (this.actions) this.actions.open = false;
  }

  /**
   * Where the route starts and ends, for calling it by when nothing better is known - as for a route whose
   * places were given as coordinates rather than picked by name. Latitude first, as coordinates are read.
   */
  #getNameFromGeometry(route: Route): string | undefined {
    const start = route.legs.at(0)?.geometry.at(0);
    const end = route.legs.at(-1)?.geometry.at(-1);
    const describe = ([longitude, latitude]: Position) => `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

    return start && end ? `${describe(start)} – ${describe(end)}` : undefined;
  }

  /** What an export calls the route, so that every file made of it goes by the same name. */
  #getExportName(route: Route): string {
    return this.name ?? this.#getNameFromGeometry(route) ?? t("routeOverview", this.locale);
  }

  #handlePrintClick() {
    this.#closeActions();

    if (!this.route) return;

    const copy = this.ownerDocument.createElement("maptiler-directions-route-detail");
    copy.route = this.route;
    copy.distanceUnit = this.distanceUnit;
    copy.locale = this.locale;
    copy.name = this.name;
    copy.printing = true;

    void printIsolatedElement(copy, this.ownerDocument);
  }

  #handleGpxClick() {
    this.#closeActions();

    if (!this.route) return;

    const routeName = this.#getExportName(this.route);

    downloadFile(new Blob([routeToGpx(this.route, { routeName })], { type: "application/gpx+xml" }), "route.gpx", this.ownerDocument);
  }

  #handlePdfClick() {
    this.#closeActions();

    if (this.route && this.createPdf) void this.#downloadPdf(this.route, this.createPdf);
  }

  async #downloadPdf(route: Route, createPdf: CreatePdf) {
    try {
      const pdf = await createPdf(route, { name: this.#getExportName(route), locale: this.locale, distanceUnit: this.distanceUnit });

      downloadFile(pdf, "route.pdf", this.ownerDocument);
    } catch (err: unknown) {
      console.error("[@maptiler/routing-control] Error when creating a PDF of the route:", err);
    }
  }

  protected render(): TemplateResult | symbol {
    if (!this.route) return nothing;

    // Steps hang off the legs rather than the route itself, so a multi-waypoint route has several batches.
    const steps = this.route.legs.flatMap((leg) => leg.steps ?? []);

    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      ${this.printing
        ? html`
            <div class="print-header">
              <h2 class="heading">${this.#getExportName(this.route)}</h2>
              <div class="print-summary">
                <div class="print-summary-item">
                  <maptiler-routing-detail-icon type="clock"></maptiler-routing-detail-icon>
                  ${formatDuration(this.route.summary.totalTime, this.locale)}
                </div>
                <div class="print-summary-item">
                  <maptiler-routing-detail-icon type="route"></maptiler-routing-detail-icon>
                  ${formatDistance(this.route.summary.totalLength, this.distanceUnit, this.locale)}
                </div>
              </div>
            </div>
          `
        : html`
            <div class="header-row">
              <div class="header">
                <maptiler-routing-button plain class="back-button" aria-label=${t("backToResults", this.locale)} @click=${this.#handleBackClick}>
                  <maptiler-routing-caret-icon type="left"></maptiler-routing-caret-icon>
                </maptiler-routing-button>
                <h2 class="heading">${t("routeOverview", this.locale)}</h2>
              </div>

              <maptiler-routing-dropdown plain class="actions" label=${t("exportRoute", this.locale)}>
                <maptiler-routing-download-icon slot="trigger"></maptiler-routing-download-icon>

                <maptiler-routing-button plain class="action" @click=${this.#handlePrintClick}>${t("printGuide", this.locale)}</maptiler-routing-button>
                ${this.createPdf
                  ? html`<maptiler-routing-button plain class="action" @click=${this.#handlePdfClick}>${t("downloadPdf", this.locale)}</maptiler-routing-button>`
                  : nothing}
                <maptiler-routing-button plain class="action" @click=${this.#handleGpxClick}>${t("downloadGpx", this.locale)}</maptiler-routing-button>
              </maptiler-routing-dropdown>
            </div>
          `}

      <div class="steps">
        ${steps.map(
          (step) => html`
            <div class="step">
              <maptiler-routing-maneuver-icon class="step-icon" .type=${step.maneuver?.type ?? "none"}></maptiler-routing-maneuver-icon>
              <div class="step-detail">
                <div class="step-instruction">${step.maneuver?.instruction ?? step.streetName ?? ""}</div>
                <div class="step-length">${formatDistance(step.length, this.distanceUnit, this.locale)}</div>
              </div>
            </div>
          `,
        )}
      </div>
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-directions-route-detail": MaptilerDirectionsRouteDetail;
  }
}
