import "../../src";

import { getApiKey } from "./demo-utils";

for (const el of document.querySelectorAll("maptiler-routing-configuration")) {
  el.apiKey = getApiKey();
}
