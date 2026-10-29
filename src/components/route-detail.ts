import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property, query } from "lit/decorators.js";

import { type RoutingRoute } from "@maptiler/sdk";
import { formatDistance } from "../format.ts";
import { localeConverter, t } from "../i18n/index.ts";
import type { CreatePdf, DistanceUnit, Locale, Position, Route } from "../types.ts";
import styles from "./route-detail.css?inline";

import { downloadFile } from "../download.ts";
import { routeToGpx } from "../gpx.ts";

import "./button.ts";
import "./dropdown.ts";
import type { MaptilerRoutingDropdown } from "./dropdown.ts";
import "./icons/caret-icon.ts";
import "./icons/maneuver-icon.ts";

@customElement("maptiler-routing-route-detail")
export class MaptilerRoutingRouteDetail extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: Object }) route?: RoutingRoute;
  @property({ type: String }) distanceUnit: DistanceUnit = "km";
  @property({ converter: localeConverter }) locale?: Locale;

  /** What the route is called - where it runs from and to. */
  @property({ type: String }) name?: string;

  /**
   * Makes a PDF of the route. When given, the export menu offers to download one, which it does once the PDF
   * is ready. If making it fails, nothing is downloaded and the error is logged.
   */
  @property({ attribute: false }) createPdf?: CreatePdf;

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

  #handleGpxClick() {
    this.#closeActions();

    if (!this.route) return;

    const routeName = this.name ?? this.#getNameFromGeometry(this.route) ?? t("routeOverview", this.locale);

    downloadFile(new Blob([routeToGpx(this.route, { routeName })], { type: "application/gpx+xml" }), "route.gpx", this.ownerDocument);
  }

  #handlePdfClick() {
    this.#closeActions();

    if (this.route && this.createPdf) void this.#downloadPdf(this.route, this.createPdf);
  }

  async #downloadPdf(route: Route, createPdf: CreatePdf) {
    try {
      downloadFile(await createPdf(route), "route.pdf", this.ownerDocument);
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
      <div class="header-row">
        <div class="header">
          <maptiler-routing-button plain class="back-button" aria-label=${t("backToResults", this.locale)} @click=${this.#handleBackClick}>
            <maptiler-routing-caret-icon type="left"></maptiler-routing-caret-icon>
          </maptiler-routing-button>
          <h2 class="heading">${t("routeOverview", this.locale)}</h2>
        </div>

        <maptiler-routing-dropdown plain class="actions" label=${t("exportRoute", this.locale)}>
          <maptiler-routing-button plain class="action" @click=${this.#handleGpxClick}>${t("downloadGpx", this.locale)}</maptiler-routing-button>
          ${this.createPdf
            ? html`<maptiler-routing-button plain class="action" @click=${this.#handlePdfClick}>${t("downloadPdf", this.locale)}</maptiler-routing-button>`
            : nothing}
        </maptiler-routing-dropdown>
      </div>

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
    "maptiler-routing-route-detail": MaptilerRoutingRouteDetail;
  }
}
