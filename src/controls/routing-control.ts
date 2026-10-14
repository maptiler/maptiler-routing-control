import { Evented, type IControl, type Map as SDKMap } from "@maptiler/sdk";
import { name, version } from "../../package.json";
import type { ExtendedLocale } from "../types.ts";
import type { MaptilerRoutingControlEventName, MaptilerRoutingControlEventType } from "./routing-control-events.ts";
import type { MaptilerRoutingControlOptions } from "./routing-control-options.ts";

import "../components/router.ts";
import type { MaptilerRoutingRouter } from "../components/router.ts";

type Subscription = ReturnType<Evented["on"]>;
type Listener = Parameters<Evented["on"]>[1];

export class MaptilerRoutingControl extends Evented implements IControl {
  #options: MaptilerRoutingControlOptions = {};
  #map?: SDKMap;
  #element?: MaptilerRoutingRouter;
  #container?: HTMLDivElement;

  constructor(options: MaptilerRoutingControlOptions = {}) {
    super();
    this.setOptions(options);
  }

  /** @internal Not to be called directly */
  onAdd(map: SDKMap): HTMLElement {
    this.#map = map;

    this.#map.telemetry.registerModule(name, version);

    const options = this.getOptions();
    const { primaryLanguage, apiKey } = map.getSdkConfig();

    if (options.apiKey === undefined) {
      this.setOptions({ apiKey });
    }

    if (options.locale === undefined && primaryLanguage.code) {
      this.setOptions({ locale: primaryLanguage.code as ExtendedLocale });
    }

    this.#element = map._container.ownerDocument.createElement("maptiler-routing-router");
    this.#setElementOptions();
    // this.#addEventListeners();

    this.#container = map._container.ownerDocument.createElement("div");
    this.#container.classList.add("maplibregl-ctrl", "maplibregl-ctrl-group", "maptiler-ctrl-routing");
    this.#container.appendChild(this.#element);

    return this.#container;
  }

  /** @internal Not to be called directly */
  onRemove(): void {
    // this.#removeEventListeners();
    this.#element?.remove();
    this.#container?.remove();

    this.#map = undefined;
    this.#element = undefined;
    this.#container = undefined;
  }

  /** Get copy of the control options. */
  getOptions(): MaptilerRoutingControlOptions {
    return { ...this.#options };
  }

  /** Update the control options. */
  setOptions(options: MaptilerRoutingControlOptions) {
    Object.assign(this.#options, options);
    this.#setElementOptions();
  }

  /** Push all applicable options onto underlying element */
  #setElementOptions() {
    if (!this.#element) return;

    const { distanceUnit, locale, profileDisplayMode, profiles } = this.#options;

    if (distanceUnit !== undefined) this.#element.distanceUnit = distanceUnit;
    if (locale !== undefined) this.#element.locale = locale;
    if (profileDisplayMode !== undefined) this.#element.profileDisplayMode = profileDisplayMode;
    if (profiles !== undefined) this.#element.profiles = profiles;
  }

  // Typed overloads for the control's own events, following the SDK `Map`'s approach: add a narrow overload per
  // event map entry, then keep the inherited signature as a fallback so nothing is lost by overriding.
  override on<T extends MaptilerRoutingControlEventName>(type: T, listener: (event: MaptilerRoutingControlEventType[T]) => void): Subscription;
  override on(type: string, listener: Listener): Subscription;
  override on(type: string, listener: Listener): Subscription {
    return super.on(type, listener);
  }

  override once<T extends MaptilerRoutingControlEventName>(type: T, listener: (event: MaptilerRoutingControlEventType[T]) => void): this;
  override once<T extends MaptilerRoutingControlEventName>(type: T): Promise<MaptilerRoutingControlEventType[T]>;
  override once(type: string, listener?: Listener): this | Promise<unknown>;
  override once(type: string, listener?: Listener): this | Promise<unknown> {
    return listener ? super.once(type, listener) : super.once(type);
  }

  override off<T extends MaptilerRoutingControlEventName>(type: T, listener: (event: MaptilerRoutingControlEventType[T]) => void): this;
  override off(type: string, listener: Listener): this;
  override off(type: string, listener: Listener): this {
    return super.off(type, listener);
  }
}
