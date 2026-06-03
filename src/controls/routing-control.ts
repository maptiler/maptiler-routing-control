import { Evented, type IControl, type Map as SDKMap } from "@maptiler/sdk";
import { name, version } from "../../package.json";
import { MaptilerRoutingControlOptions } from "./routing-control-options";

export class MaptilerRoutingControl extends Evented implements IControl {
  #options: MaptilerRoutingControlOptions = {};
  #map?: SDKMap;

  constructor(options: MaptilerRoutingControlOptions = {}) {
    super();
    this.setOptions(options);
  }

  /** @internal Not to be called directly */
  onAdd(map: SDKMap): HTMLElement {
    this.#map = map;

    this.#map.telemetry.registerModule(name, version);

    const options = this.getOptions();
    const { /*primaryLanguage,*/ apiKey } = map.getSdkConfig();

    if (options.apiKey === undefined) {
      this.setOptions({ apiKey });
    }

    // if (options.language === undefined) {
    //   const match = primaryLanguage.code?.match(/^([a-z]{2,3})($|_|-)/);
    //   if (match) {
    //     this.setOptions({ language: match[1] });
    //   }
    // }

    // this.#element = map._container.ownerDocument.createElement("maptiler-geocoder");
    // this.#element.classList.add("maplibregl-geocoder");

    // this.#setElementOptions();
    // this.#addEventListeners();

    const div = map._container.ownerDocument.createElement("div");
    // div.classList.add("maplibregl-ctrl-geocoder", "maplibregl-ctrl", "maplibregl-ctrl-group");
    // div.style.position = "relative";
    // div.style.zIndex = "3";
    // div.appendChild(this.#element as Node);
    // setTimeout(() => this.#element?.setOptions({ openListOnTop: div.matches(".maplibregl-ctrl-bottom-left *, .maplibregl-ctrl-bottom-right *") }));

    // div.classList.add("maptiler-ctrl-geocoder");
    // div.querySelector("maptiler-geocoder")?.classList.add("maptiler-geocoder");
    return div;
  }

  /** @internal Not to be called directly */
  onRemove(): void {
    // this.#removeEventListeners();
    // this.#removeElements();
    this.#map = undefined;
    // this.#element = undefined;
  }

  getOptions(): MaptilerRoutingControlOptions {
    return { ...this.#options };
  }

  setOptions(options: MaptilerRoutingControlOptions) {
    // const originalAdjustUrl = options.adjustUrl;
    Object.assign(this.#options, {
      ...options,
      // adjustUrl: (url: URL) => {
      //   originalAdjustUrl?.(url);
      //   const opts = this.getOptions();
      //   if (
      //     (config.session ? options.session !== false : options.session === true) &&
      //     this.#map &&
      //     (!opts.apiUrl || new URL(opts.apiUrl).host === new URL(import.meta.env.VITE_API_URL).host) //
      //   ) {
      //     url.searchParams.append("mtsid", this.#map.getMaptilerSessionId());
      //   }
      // },
    });
    // this.#setElementOptions();
  }

  // declare on: EventHandlingMethod<Subscription>;
  // declare off: EventHandlingMethod<this>;
  // declare once: EventOnceHandlingMethod<this>;
}
