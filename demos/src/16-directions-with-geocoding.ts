import { GeocodingControl } from "@maptiler/geocoding-control/maptilersdk";

import { createControlDemo } from "./control-demo";

const { map } = createControlDemo();

map.addControl(new GeocodingControl(), "top-right");
