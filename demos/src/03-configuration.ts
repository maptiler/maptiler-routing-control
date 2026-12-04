import "../../src/directions";
import "../../src/style.css";

import { getApiKey } from "./demo-utils";

for (const el of document.querySelectorAll("maptiler-directions-configuration")) {
  el.apiKey = getApiKey();
}
