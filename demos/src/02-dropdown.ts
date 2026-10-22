import "../../src";
import "../../src/style.css";

// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
const select = document.querySelector("maptiler-routing-select")!;

select.options = [
  { label: "Fast", value: "fastest" },
  { label: "Short", value: "shortest" },
  { label: "Very much balanced", value: "balanced" },
];

select.value = "fastest";

select.addEventListener("change", (e) => {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  console.log((e as CustomEvent).detail.value);
});
