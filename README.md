<img src="https://raw.githubusercontent.com/maptiler/maptiler-sdk-kotlin/main/Examples/maptiler-logo.png" alt="Company Logo" height="32"/>

# MapTiler Routing Controls for MapTiler SDK

The JavaScript & TypeScript map controls for the <a href="https://www.maptiler.com/routing/">MapTiler Routing</a> service! Easy to add to any application built with [MapTiler SDK JS](https://docs.maptiler.com/sdk-js/).

The _directions control_ adds route planning to your map. Your users pick where they start, where they are going and any stops on the way, choose how they travel, and get up to three routes to compare – drawn on the map, with turn-by-turn directions they can print or take with them.

[![](https://img.shields.io/npm/v/@maptiler/routing-control?style=for-the-badge&labelColor=D3DBEC&color=f2f6ff&logo=npm&logoColor=333359)](https://www.npmjs.com/package/@maptiler/routing-control)
![](https://img.shields.io/badge/-white?style=for-the-badge&logo=javascript)![](https://img.shields.io/badge/-white?style=for-the-badge&logo=typescript)![](https://img.shields.io/badge/-white?style=for-the-badge&logo=lit&logoColor=%23324fff)

---

📖 [Documentation](https://docs.maptiler.com/sdk-js/modules/routing/) &nbsp; 📦 [NPM Package](https://www.npmjs.com/package/@maptiler/routing-control) &nbsp; 🌐 [Website](https://www.maptiler.com/routing/) &nbsp; 🔑 [Get API Key](https://cloud.maptiler.com/account/keys/)

---

<br>

<details> <summary><b>Table of Contents</b></summary>
<ul>
<li><a href="#-installation">Installation</a></li>
<li><a href="#-basic-usage">Basic Usage</a></li>
<li><a href="#-features">Features</a></li>
<li><a href="#-placement">Placement</a></li>
<li><a href="#-options">Options</a></li>
<li><a href="#-events">Events</a></li>
<li><a href="#-customization">Customization</a></li>
<li><a href="#-related-examples">Examples</a></li>
<li><a href="#-api-reference">API Reference</a></li>
<li><a href="#-support">Support</a></li>
<li><a href="#-contributing">Contributing</a></li>
<li><a href="#-license">License</a></li>
<li><a href="#-acknowledgements">Acknowledgements</a></li>
</ul>
</details>

## 📦 Installation

Install the package using `npm`, together with MapTiler SDK and MapTiler Geocoding control:

```shell
npm install --save @maptiler/routing-control @maptiler/sdk @maptiler/geocoding-control
```

The control works with MapTiler SDK JS v5 and MapTiler Geocoding control v4. To use the Geocoding control on your page as well, import it from `@maptiler/geocoding-control/maptilersdk`.

<br>

## 🚀 Basic Usage

Use the component in your mapping application that uses MapTiler SDK:

```js
import * as maptilersdk from "@maptiler/sdk";
import { DirectionsControl } from "@maptiler/routing-control/directions";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import "@maptiler/routing-control/style.css";

maptilersdk.config.apiKey = "YOUR_MAPTILER_API_KEY_HERE";

const map = new maptilersdk.Map({
  container: "map", // id of HTML container element
});

const directions = new DirectionsControl();

map.addControl(directions);
```

Out of the box, the control opens in a sidebar beside the map, behind a button among the map controls. See [Placement](#-placement) for how to lay out the page for it, or for other places to put it.

### Without a bundler

You can load MapTiler SDK, the [Geocoding control](https://docs.maptiler.com/sdk-js/modules/geocoding/) (v4) and the directions control from MapTiler's CDN as ES modules. The [import map](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/importmap) tells the browser where to load each of them from, so your page and both controls share the same SDK, and your page can use the same Geocoding control as the directions control by importing `@maptiler/geocoding-control/maptilersdk`:

```html
<link rel="stylesheet" href="https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.css" />
<link rel="stylesheet" href="https://cdn.maptiler.com/maptiler-routing-control/v1.0.0/style.css" />

<script type="importmap">
  {
    "imports": {
      "@maptiler/sdk": "https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.min.mjs",
      "@maptiler/geocoding-control/maptilersdk": "https://cdn.maptiler.com/maptiler-geocoding-control/v4.0.0/maptilersdk.cdn.mjs",
      "@maptiler/routing-control/directions": "https://cdn.maptiler.com/maptiler-routing-control/v1.0.0/directions.cdn.mjs"
    }
  }
</script>

<script type="module">
  import * as maptilersdk from "@maptiler/sdk";
  import { DirectionsControl } from "@maptiler/routing-control/directions";

  maptilersdk.config.apiKey = "YOUR_MAPTILER_API_KEY_HERE";

  const map = new maptilersdk.Map({ container: "map" });

  map.addControl(new DirectionsControl());
</script>
```

Prefer classic `<script>` tags? Use the UMD builds: load the SDK first, then the Geocoding control (v4), then the directions control, which provides the global `maptilerRouting.DirectionsControl`. The stylesheets are the same as above, and your page can use the Geocoding control from the global `maptilerGeocoder.GeocodingControl`:

```html
<link rel="stylesheet" href="https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.css" />
<link rel="stylesheet" href="https://cdn.maptiler.com/maptiler-routing-control/v1.0.0/style.css" />

<script src="https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.umd.min.js"></script>
<script src="https://cdn.maptiler.com/maptiler-geocoding-control/v4.0.0/maptilersdk.umd.js"></script>
<script src="https://cdn.maptiler.com/maptiler-routing-control/v1.0.0/maptiler-routing-control.umd.js"></script>

<script>
  maptilersdk.config.apiKey = "YOUR_MAPTILER_API_KEY_HERE";

  const map = new maptilersdk.Map({ container: "map" });

  map.addControl(new maptilerRouting.DirectionsControl());
</script>
```

### Entry points

Import each control from an entry point of its own – the directions control from `@maptiler/routing-control/directions`. It has all that using the control takes: the control itself, the types of its options and events, and `translationsConfig`. The stylesheet, `@maptiler/routing-control/style.css`, is the same for every control.

You most likely don't need the package's root, `@maptiler/routing-control`. It holds no control, only the building blocks the controls share.

On the CDN, the entry points are `directions.cdn.mjs` and, for the root, `shared.cdn.mjs`.

<br>

## ✨ Features

- **Places by search** – start, destination and stops are found by name or address with the [MapTiler Geocoding control](https://docs.maptiler.com/sdk-js/modules/geocoding/). Stops can be added, dragged into another order and removed.
- **Places by where they are** – a field can also take the device's own location, or a point clicked on the map. It then lists what is there, so the point can be swapped for an address.
- **Four ways to travel** – by car, truck, bicycle or on foot, each with its own settings: the fastest, shortest or a balanced route, the truck's size, weight and load, the kind of bike, or an average speed.
- **Departure time and things to avoid** – leave now or later, and keep away from tolls, highways or ferries.
- **Routes to compare** – the main route and up to two alternates, each with its travel time, arrival time, distance, and whether it uses tolls, highways or ferries.
- **On the map** – every route is drawn with a label saying how long it takes, placed where that route differs most from the others; where labels would still cover one another, an alternate's gives way to the selected route's. A click on an alternate's line or label selects it. Markers show the start, the destination and the stops. The map moves to the selected route.
- **Fits the map style** – the selected route and the markers take their colours from the map style, light or dark, and are drawn again in new colours when the style changes.
- **Turn-by-turn directions** – each route opens into its directions, which can be printed (or saved as a PDF by the browser's print dialog) and downloaded as GPX for a navigation device. Add your own PDF of the route with the [`createPdf`](#downloading-a-pdf) option.
- **26 languages** – the panel and the directions, with distances in kilometres or miles.

<br>

## 🧭 Placement

The `placement` option says where the panel goes. It is settled when the control is added to the map; changing it afterwards has no effect.

### Sidebar (default)

```js
map.addControl(new DirectionsControl({ placement: "sidebar", side: "left" }), "top-left");
```

The panel gets a column of its own beside the map, on the `side` you choose (`"right"` by default). The element that holds the map is laid out as a row of the two, so give the map an element to itself, sized to the space the map and the panel share:

```html
<div style="display: flex; height: 100vh">
  <div id="map" style="flex: 1"></div>
</div>
```

The panel starts hidden, and a button to show and hide it goes where `addControl` puts controls. Add a [Geocoding control](https://docs.maptiler.com/sdk-js/modules/geocoding/) to the same corner right after it (or right before it in a bottom corner, where the map stacks its controls the other way round) and the two share a row, the button on the outer side. To keep the panel always shown, without the button, pass `collapsible: false`. The panel is `25rem` wide; set the `--mt-routing-panel-width` CSS property to change that.

### In the map's corner

```js
map.addControl(new DirectionsControl({ placement: "control" }), "top-left");
```

The panel sits on the map, among its controls, in the corner `addControl` was given.

### In an element of yours

```js
map.addControl(new DirectionsControl({ placement: "element", target: document.getElementById("directions") }));
```

The panel is put inside `target`, and its placing and size are up to you.

<br>

## 🔧 Options

Pass options to the constructor, or change them later with `directions.setOptions({ ... })`. `directions.getOptions()` returns the current ones.

| Option                                                      | Default                                                            | Description                                                                                                                                                                                       |
| ----------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `placement`, `side`, `collapsible`, `target`                | `"sidebar"`                                                        | Where the panel goes – see [Placement](#-placement).                                                                                                                                              |
| `apiKey`                                                    | the map's key                                                      | The MapTiler API key places and routes are looked for with.                                                                                                                                       |
| `session`                                                   | as `session` of the SDK config says – `true` unless set otherwise  | Whether requests to the MapTiler API carry the session ID (`mtsid`), for session-based billing.                                                                                                   |
| `geocodingTypes`                                            | every kind of place but seas, landforms and statistical units      | The [kinds of place](https://docs.maptiler.com/cloud/api/geocoding/) a search by name looks among, such as `"municipality"` or `"address"`. The default is exported as `DEFAULT_GEOCODING_TYPES`. |
| `reverseGeocodingTypes`                                     | as `geocodingTypes`                                                | The kinds of place a point – clicked on the map, or where the device is – is listed as, for one of them to be picked instead.                                                                     |
| `locale`                                                    | the map's language, or English                                     | The language of the panel and of the directions, such as `"de"` or `"en-US"` – see [Languages](#languages).                                                                                       |
| `distanceUnit`                                              | `"mi"` for the `en-US`, `en-LR` and `my` locales, `"km"` otherwise | `"km"` or `"mi"`.                                                                                                                                                                                 |
| `profiles`                                                  | all of them                                                        | Which ways to travel to offer, in this order: any of `"car"`, `"truck"`, `"bicycle"` and `"pedestrian"`.                                                                                          |
| `profileDisplayMode`                                        | `"both"`                                                           | Whether the buttons for the ways to travel show an `"icon"`, a `"text"` label, or `"both"`.                                                                                                       |
| `flyTo`                                                     | `true`                                                             | Whether the map moves to the selected route. Pass [`fitBounds` options](https://docs.maptiler.com/sdk-js/api/map/#map#fitbounds) to change how.                                                   |
| `startMarkerStyle`, `endMarkerStyle`, `waypointMarkerStyle` | a circle, a pin and a smaller circle                               | [MapTiler SDK marker options](https://docs.maptiler.com/sdk-js/api/markers/#marker) for the start, the destination and the stops. They replace the default style rather than add to it.           |
| `createPdf`                                                 | none                                                               | Makes a PDF of a route for the directions to offer to download – see [Downloading a PDF](#downloading-a-pdf).                                                                                     |

### Downloading a PDF

The directions can always be printed and downloaded as GPX. Most browsers' print dialogs can also save the printout as a PDF, so your users can usually get a PDF of the directions with nothing more from you. Give `createPdf` only for a PDF of your own – such as one with your branding or a map of the route, or one your server makes – which the directions then offer to download alongside:

```js
const directions = new DirectionsControl({
  async createPdf(route, { name, locale, distanceUnit }) {
    const response = await fetch("https://example.com/route-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ route, name, locale, distanceUnit }),
    });

    if (!response.ok) throw new Error(`The PDF could not be made: ${response.status}`);

    return response.blob();
  },
});
```

It is called when the download is asked for, with the [route](https://docs.maptiler.com/cloud/api/routing/), the name it is exported under (the places it runs between), and the locale and distance unit the panel shows it in. It resolves to the PDF as a `Blob`, or to an address the PDF can be downloaded from. The file is saved as `route.pdf` – except from an address on another origin, which the browser names, and saves rather than opens, only as its server says in `Content-Disposition`. If the promise is rejected, nothing is downloaded and the error is logged to the console.

<br>

## 📣 Events

The control tells you what the user does through events:

```js
directions.on("routeselect", (event) => {
  console.log("Selected route:", event.route);
});
```

| Event              | Properties        | Fired when                                                                                                                                                                                             |
| ------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `locationschange`  | `locations`       | The places change. A place that has not been picked yet is `undefined`.                                                                                                                                |
| `routeschange`     | `routes`          | New routes are found, the main one first.                                                                                                                                                              |
| `routeselect`      | `route`           | A route becomes the selected one – the main one when routes are found, then any the user picks.                                                                                                        |
| `routesclear`      |                   | The routes go away, taking the selection with them.                                                                                                                                                    |
| `routesrequest`    | `request`         | Routes are asked for, with what is sent to the [Routing API](https://docs.maptiler.com/cloud/api/routing/): the places, the way to travel and its settings. A `routeschange` or `routeserror` follows. |
| `routeserror`      | `code`, `message` | No routes could be found. `code` is the API's error code, or `MT_NETWORK_ERROR` when nothing answered at all.                                                                                          |
| `mappickstart`     |                   | A field starts waiting for a click on the map, which the control then takes – a good time to pause your own handling of map clicks.                                                                    |
| `mappickend`       |                   | The field stops waiting: the click came, or the user went back to the fields.                                                                                                                          |
| `routedetailopen`  | `route`           | The detail of a route opens: its turn-by-turn directions and exports.                                                                                                                                  |
| `routedetailclose` |                   | The route detail closes, back to the routes.                                                                                                                                                           |

Routes are the routes of the [MapTiler Routing API](https://docs.maptiler.com/cloud/api/routing/). Stop listening with `directions.off(type, listener)`, or listen once with `directions.once(type, listener)`.

<br>

## 🎨 Customization

### Colours

The panel's colours are CSS custom properties starting with `--mt-routing-color-`, set on `:root` in `style.css`. Override them on any element the panel is inside, or on `:root` in a stylesheet loaded after the control's:

```css
:root {
  --mt-routing-color-background-surface1: #fffaf0; /* the panel's background */
  --mt-routing-color-primary-dark: #222222; /* its text */
  --mt-routing-color-background-accent-muted: #f5a3cf; /* the alternates on the map, and their labels */
}
```

The selected route and the markers take their colours from the map style. Change the markers with the [marker options](#-options).

### Font

The panel, its fields and the printed directions use the `--mt-routing-font-family` CSS property – the same fonts the Geocoding control uses, unless you set it to your own, as with the colours above:

```css
:root {
  --mt-routing-font-family: "Roboto", sans-serif;
}
```

### Languages

The panel speaks Bulgarian (`bg`), Catalan (`ca`), Czech (`cs`), Danish (`da`), German (`de`), Greek (`el`), English (`en`), Spanish (`es`), Estonian (`et`), Finnish (`fi`), French (`fr`), Hindi (`hi`), Hungarian (`hu`), Italian (`it`), Japanese (`ja`), Norwegian Bokmål (`nb`), Dutch (`nl`), Polish (`pl`), Portuguese (`pt`), Romanian (`ro`), Russian (`ru`), Slovak (`sk`), Slovenian (`sl`), Swedish (`sv`), Turkish (`tr`) and Ukrainian (`uk`) – the same languages the [MapTiler Routing API](https://docs.maptiler.com/cloud/api/routing/) writes its turn-by-turn instructions in, so the panel and the directions always speak the same one. Unless `locale` says otherwise, it speaks the map's language, and English where it does not have that one.

To change a wording, override it before the control is added:

```js
import { translationsConfig } from "@maptiler/routing-control/directions";

translationsConfig.setOverrides({
  en: { addStop: "Add a waypoint" },
});
```

The wordings and their names are listed in the `Translations` type.

<br>

## 💡 Related Examples

- [MapTiler Routing control examples](https://docs.maptiler.com/sdk-js/examples/?q=routing)

The [`demos`](./demos) folder of this repository shows each placement – see [Running the demos](#running-the-demos).

<br>

## 📘 API Reference

For detailed guides, API reference, and advanced examples, visit our documentation:

[API documentation](https://docs.maptiler.com/sdk-js/modules/routing/api/)

[Routing service API documentation](https://docs.maptiler.com/cloud/api/routing/)

<br>

## 💬 Support

- 📚 [Documentation](https://docs.maptiler.com/sdk-js/modules/routing/) - Comprehensive guides and API reference
- ✉️ [Contact us](https://maptiler.com/contact) - Get in touch or submit a request
- 🐦 [Twitter/X](https://twitter.com/maptiler) - Follow us for updates

<br>

---

<br>

## 🤝 Contributing

We love contributions from the community! Whether it's bug reports, feature requests, or pull requests, all contributions are welcome:

- Fork the repository and create your branch from `main`
- If you've added code, add tests that cover your changes
- Ensure your code follows our style guidelines
- Give your pull request a clear, descriptive summary
- Open a Pull Request with a comprehensive description

### Development

#### Building

```bash
npm install && npm run build
```

You will find the compilation result in the `dist` directory.

#### Running the demos

```bash
npm install && VITE_API_KEY=YOUR_MAPTILER_API_KEY_HERE npm run dev
```

Alternatively, you can provide your API key via the `key` URL param.

#### Testing

```bash
npm test
```

The tests run in Chromium, through Playwright. If it is not installed yet, run `npx playwright install chromium` first.

#### Linting

```bash
npm run lint
```

This runs ESLint, Prettier and the TypeScript compiler; `npm run lint:fix` fixes what they can.

<br>

## 📄 License

This project is licensed under the BSD 3-Clause License – see the [LICENSE](./LICENSE) file for details.

<br>

## 🙏 Acknowledgements

The _directions control_ uses the [MapTiler Routing API](https://docs.maptiler.com/cloud/api/routing/) to find routes, and the [MapTiler Geocoding control](https://docs.maptiler.com/sdk-js/modules/geocoding/) to find places. You can use the APIs directly from your web or backend applications, with [MapTiler SDK JS](https://docs.maptiler.com/sdk-js/) or the [API Client JS](https://docs.maptiler.com/client-js/) library.

The control is built of [Web components](https://developer.mozilla.org/en-US/docs/Web/API/Web_components), with [Lit](https://lit.dev/).

<br>

<p align="center" style="margin-top:20px;margin-bottom:20px;"> <a href="https://cloud.maptiler.com/account/keys/" style="display:inline-block;padding:12px 32px;background:#F2F6FF;color:#000;font-weight:bold;border-radius:6px;text-decoration:none;"> Get Your API Key <sup style="background-color:#0000ff;color:#fff;padding:2px 6px;font-size:12px;border-radius:3px;">FREE</sup><br /> <span style="font-size:90%;font-weight:400;">Start building with 100,000 free map loads per month ・ No credit card required.</span> </a> </p>

<br>

<p align="center"> 💜 Made with love by the <a href="https://www.maptiler.com/">MapTiler</a> team <br />
<p align="center">
  <a href="https://www.maptiler.com/routing/">Website</a> •
  <a href="https://docs.maptiler.com/sdk-js/modules/routing/">Documentation</a> •
  <a href="https://github.com/maptiler/maptiler-routing-control">GitHub</a>
</p>
