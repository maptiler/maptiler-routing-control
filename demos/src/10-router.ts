import "../../src/components/router.ts";

import { getApiKey } from "./demo-utils.ts";

import { config } from "@maptiler/sdk";
config.apiKey = getApiKey();
