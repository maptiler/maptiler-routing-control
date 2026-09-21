import "../../src/components/router.ts";

import { getApiKey } from "./demo-utils.ts";

import { config } from "@maptiler/client"; // @TODO replace with @maptiler/sdk when routing is available there
config.apiKey = getApiKey();
