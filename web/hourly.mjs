import { by, node, comma, harbourParams } from "./transit-ui.mjs";

const fields = {
  halifax: ["route","comparison","weekday","month"],
  vancouver: ["syear","sseason","sday"]
};
const selection = {};
const clock = h => String(h).padStart(2,"0")+":00";

export function restore(port) {
  const params = harbourParams();
  if (params.get("harbour") !== port) return;
  for (const id of fields[port]) {
    const value = params.get(id);
    if (Array.from(by(id).options).some(item=>item.value === value)) by(id).value=value;
  }
  const h=params.get("hour");
  if (h && /^([0-9]|1[0-9]|2[0-3])$/.test(h)) selection[port]=Number(h);
}

function updateLink(port) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("harbour",port);
  for (const id of fields[port]) url.searchParams.set(id,by(id).value);
  url.searchParams.set("hour",selection[port]);
  const link=by(port+"-link");
  link.href=url.href;
  link.hidden=false;
}

function button(label,title) {
  const b=node("button",label);
  b.type="button";
  if (title) b.setAttribute("aria-label",title);
  return b;
}

// The two providers use different denominators. Only Halifax supplies dates.
export function plotHours(port,names,series,observations) {
  const local=port==="halifax";
  const zone=local?"Halifax":"Pacific";
  const format=(i,h)=>{
    const value=series[i][h];
    if (value==null) return local?"No observations":"No published value";
    const dates=observations?.[i][h].days;
    return comma(value)+(local?" avg · "+comma(dates)+(dates===1?" date":" dates"):" avg passengers");
  };
  const chart=by(local?"chart":"splot");
  const panel=by(port+"-picker");
  const table=by(port+"-table");
  const top=Math.ceil(Math.max(1,...series.flat().filter(Number.isFinite))/2)*2;
  const highByHour=series[0].map((v,h)=>Math.max(v??-1,series[1][h]??-1));
  const peak=Math.max(...highByHour);
  const initial=selection[port]??(peak<0?8:highByHour.indexOf(peak));
  const axis=node("div",null,"plot-hours");
  const labels=node("div",null,"axis-hours");
  labels.setAttribute("aria-hidden","true");
  axis.setAttribute("role","group");
  axis.setAttribute("aria-label","Hourly averages in "+zone+" time. Use left and right arrows to step through hours.");
  for (let h=0; h<24; h++) {
    const tick=button(null,clock(h)+". "+names.map((name,i)=>name+" "+format(i,h)).join(". "));
    tick.title=tick.getAttribute("aria-label");
    tick.className=local?"hour":"spark";
    tick.dataset.hour=h;
    for (let i=0; i<series.length; i++) {
      const value=series[i][h];
      const bar=node("span",null,(local?"bar":"strip")+(i?" second":""));
      if (value!=null) bar.style.height=(100*value/top)+"%";
      if (value===0) bar.classList.add("zero");
      tick.append(bar);
    }
    tick.onclick=()=>pick(h);
    tick.onkeydown=event=>{
      const target={ArrowLeft:h-1,ArrowRight:h+1,Home:0,End:23}[event.key];
      if (typeof target!=="number") return;
      event.preventDefault();
      const next=Math.max(0,Math.min(23,target));
      pick(next);
      axis.children[next].focus();
    };
    axis.append(tick);
    labels.append(node("span",h%3?"":clock(h).slice(0,2)));
  }
  const scale=node("div",null,"scale-hours");
  scale.setAttribute("aria-hidden","true");
  for (const mark of [top,top/2,0]) scale.append(node("span",comma(mark)));
  const hint=node("div","Choose an hour on the chart or use the time selector below.","axis-hint");
  chart.replaceChildren(scale,axis,labels,hint);

  const readout=node("div",null,"readout");
  readout.setAttribute("aria-live","polite");
  readout.setAttribute("aria-atomic","true");
  const controls=node("div",null,"clock");
  const select=node("select");
  select.id=port+"-hour";
  select.setAttribute("aria-label",zone+" time");
  for (let h=0; h<24; h++) select.add(new Option(clock(h),h));
  const before=button("−","Previous hour"), after=button("+","Next hour");
  before.onclick=()=>pick(selection[port]-1);
  after.onclick=()=>pick(selection[port]+1);
  select.onchange=()=>pick(Number(select.value));
  const open=button("Show this hour in the table");
  open.className="lookup";
  open.onclick=()=>{
    table.open=true;
    const tr=table.querySelector("tr.selected");
    tr.tabIndex=-1;
    tr.focus();
    tr.scrollIntoView({block:"center"});
  };
  const zoneName=node("span",zone+" time");
  controls.append(before,select,after,zoneName);
  panel.className="inspector";
  panel.replaceChildren(controls,readout,open);

  function pick(h) {
    selection[port]=h;
    select.value=h;
    before.disabled=h===0;
    after.disabled=h===23;
    [...axis.children].forEach((b,i)=>{
      b.setAttribute("aria-pressed",String(i===h));
      b.tabIndex=i===h?0:-1;
    });
    table.querySelectorAll("tbody tr").forEach((r,i)=>r.classList.toggle("selected",h===i));
    readout.replaceChildren(...names.map((name,i)=>{
      const line=node("div");
      line.append(node("span",name),node("strong",format(i,h)));
      return line;
    }));
    updateLink(port);
    if (!local) panel.dispatchEvent(new Event("seabus-hour"));
  }
  pick(initial);
}
