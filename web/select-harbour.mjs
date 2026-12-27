import { harbourParams } from "./transit-ui.mjs";
import "./harbour.mjs?v=harbour";
const select = document.querySelector("#harbour");
function update() {
  document.querySelector("#halifax-area").hidden = select.value !== "halifax";
  document.querySelector("#vancouver-area").hidden =
    select.value !== "vancouver";
  document.querySelector("#vancouver-picker").dispatchEvent(new Event("seabus-hour"));
}
const requested = harbourParams().get("harbour");
if (requested==="halifax" || requested==="vancouver") select.value=requested;
select.addEventListener("change", update);
update();
