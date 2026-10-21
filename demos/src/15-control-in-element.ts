/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { createControlDemo } from "./control-demo.ts";

createControlDemo({ placement: "element", target: document.querySelector<HTMLElement>("#panel")! });
