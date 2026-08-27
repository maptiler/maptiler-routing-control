import "../../src/components/router.js";

import { getApiKey } from "./demo-utils.js";

import { config } from "@maptiler/client"; // @TODO replace with @maptiler/sdk when routing is available there
config.apiKey = getApiKey();
