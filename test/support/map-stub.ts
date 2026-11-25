import { getAdaptiveColorsForStyle, type Marker, type Map as SDKMap } from "@maptiler/sdk";

type Layer = { id: string; source?: string; paint?: Record<string, unknown>; layout?: Record<string, unknown> };
type Source = { id: string; data: unknown };

export type MapStub = {
  map: SDKMap;
  container: HTMLElement;
  /** Markers in the order they were put on the map, which is the order the control makes them in. */
  markers: Marker[];
  layers: Layer[];
  sources: Source[];
  fitBounds: Array<{ bounds: unknown; options: unknown }>;
  listeners: Array<{ type: string; layerIds?: string | string[] }>;
  /** Says a style change has happened. While it is still loading the new style, nothing can be added to it until it is done. */
  changeStyle: (styleId: string) => void;
  startLoading: () => void;
  finishLoading: () => void;
  click: (lngLat: [number, number], on?: { layerId: string; features: unknown[] }) => boolean;
  remove: () => void;
};

/**
 * As much of a map as the control asks for, and no more: a real one needs WebGL, and what matters here is what
 * the control does with it. Everything it is told is recorded for a test to look at afterwards.
 */
export function createMapStub({ styleId = "streets" }: { styleId?: string } = {}): MapStub {
  const container = document.createElement("div");

  container.style.width = "800px";
  container.style.height = "600px";
  document.body.appendChild(container);

  const markers: Marker[] = [];
  const layers: Layer[] = [];
  const sources: Source[] = [];
  const fitBounds: MapStub["fitBounds"] = [];
  const listeners: MapStub["listeners"] = [];
  const handlers = new Map<string, Array<{ handler: (event?: unknown) => void; layerIds?: string | string[] }>>();
  let currentStyle = styleId;
  let isLoading = false;
  const fire = (type: string) => {
    for (const { handler, layerIds } of handlers.get(type) ?? []) if (!layerIds) handler();
  };

  const map = {
    telemetry: { registerModule: () => undefined },
    getSdkConfig: () => ({ primaryLanguage: { code: "en" }, apiKey: "test-key" }),
    getContainer: () => container,
    _container: container,
    getCanvas: () => container,

    on: (type: string, second: unknown, third?: unknown) => {
      const layerIds = typeof third === "function" ? (second as string | string[]) : undefined;
      const handler = (typeof third === "function" ? third : second) as (event?: unknown) => void;

      listeners.push({ type, layerIds });
      handlers.set(type, [...(handlers.get(type) ?? []), { handler, layerIds }]);

      return { unsubscribe: () => undefined };
    },
    off: () => undefined,

    addMarker: (marker: Marker) => {
      if (!markers.includes(marker)) markers.push(marker);
      if (!marker.getElement().isConnected) container.appendChild(marker.getElement());
    },

    isStyleLoaded: () => !isLoading,
    getStyleId: () => currentStyle,
    getAdaptiveColorsForCurrentStyle: () => getAdaptiveColorsForStyle(currentStyle),

    addSource: (id: string, source: { data: unknown }) => sources.push({ id, data: source.data }),
    getSource: (id: string) => {
      const source = sources.find((candidate) => candidate.id === id);

      return (
        source && {
          setData: (data: unknown) => {
            source.data = data;

            return Promise.resolve();
          },
        }
      );
    },
    removeSource: (id: string) =>
      sources.splice(
        sources.findIndex((source) => source.id === id),
        1,
      ),

    addLayer: (layer: Layer) => layers.push(layer),
    getLayer: (id: string) => layers.find((layer) => layer.id === id),
    removeLayer: (id: string) =>
      layers.splice(
        layers.findIndex((layer) => layer.id === id),
        1,
      ),
    setPaintProperty: () => undefined,

    fitBounds: (bounds: unknown, options: unknown) => fitBounds.push({ bounds, options }),
  } as unknown as SDKMap;

  return {
    map,
    container,
    markers,
    layers,
    sources,
    fitBounds,
    listeners,
    changeStyle: (nextStyle: string) => {
      isLoading = true;
      currentStyle = nextStyle;
      // A style change takes every source and layer with it, and the map says so.
      layers.length = 0;
      sources.length = 0;
      fire("styledata");
    },
    startLoading: () => {
      isLoading = true;
    },
    finishLoading: () => {
      isLoading = false;
      fire("idle");
    },
    click: ([lng, lat], on) => {
      let defaultPrevented = false;
      const event = {
        lngLat: { lng, lat },
        preventDefault: () => {
          defaultPrevented = true;
        },
        get defaultPrevented() {
          return defaultPrevented;
        },
      };

      for (const { handler, layerIds } of handlers.get("click") ?? []) {
        if (!layerIds) handler(event);
        else if (on && [layerIds].flat().includes(on.layerId)) handler({ ...event, features: on.features, defaultPrevented });
      }

      return defaultPrevented;
    },
    remove: () => {
      container.remove();
    },
  };
}
