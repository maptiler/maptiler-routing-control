import "../../src";
import "../../src/style.css";

import { getApiKey } from "./demo-utils.ts";

import { config } from "@maptiler/sdk";
config.apiKey = getApiKey();
