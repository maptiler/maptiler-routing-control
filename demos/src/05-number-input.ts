import "../../src";
import "../../src/style.css";

document.querySelectorAll("maptiler-routing-number-input").forEach((el) => {
  el.addEventListener("change", (e) => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    console.log((e as CustomEvent).detail.value);
  });
});
