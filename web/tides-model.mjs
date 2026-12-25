// The input groups contain the individual reported counts, including zeroes.
// Empty groups describe missing observations and cannot enter a comparison.
export const routes = {
  woodside: {name:"Woodside", morning:7, start:"2025-12-03", codes:["FerryWH","FerryHW"]},
  alderney: {name:"Alderney", morning:8, start:"2026-11-30", codes:["FerryDH","FerryHD"]}
};

export function pairedDays(rows) {
  const seen = new Set();
  const days = [];
  for (const [date,...groups] of rows) {
    const day = new Date(date+"T12:00:00Z");
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(+day) ||
        day.toISOString().slice(0,10)!==date || day.getUTCDay()%6===0 ||
        seen.has(date) || groups.length!==4) throw Error("Invalid weekday or group");
    seen.add(date);
    if (!groups.every(g=>Array.isArray(g) && g.every(n=>Number.isSafeInteger(n) && n>=0))) {
      throw Error("Invalid boarding count");
    }
    if (groups.some(g=>!g.length)) continue;
    const [a,b,c,d] = groups.map(g=>g.reduce((sum,n)=>sum+n,0));
    days.push({date,groups,counts:[[a,b],[c,d]], totals:[a+b,c+d],
      same:a+b===c+d, flip:a>b && c<d, reverse:a<b && c>d});
  }
  return days.sort((a,b)=>a.date.localeCompare(b.date));
}

export function selection(archive,search) {
  const params = new URLSearchParams(search);
  const route = Object.hasOwn(routes,params.get("crossing")) ? params.get("crossing") : "woodside";
  const days = pairedDays(archive.routes[route]);
  if (!days.length) throw Error("No paired weekdays");
  const find = key=>days.findIndex(d=>d.date===key);
  const index = [find(params.get("date")),find(routes[route].start),0].find(i=>i>=0);
  return {route,days,index,totals:params.get("show")==="totals"};
}

export function href(route,date,totals) {
  return "?crossing="+route+"&date="+date+(totals?"&show=totals":"")+"#tides";
}

export function nextMatching(days,index,property) {
  for (let i=1;i<=days.length;i++) {
    const key = (i+index)%days.length;
    if (days[key][property]) return key;
  }
  return -1;
}

export function sourceLink(route,date) {
  const {codes,morning} = routes[route];
  const where = "ROUTE_DATETIME >= TIMESTAMP '"+date+" 00:00:00' AND ROUTE_DATETIME < TIMESTAMP '"+
    date+" 23:59:59' AND ROUTE_NUMBER IN ('"+codes[0]+"','"+codes[1]+"') AND ROUTE_HOUR IN ("+morning+",16)";
  // Both hours fall on the same UTC date as the local service date year-round.
  const query = new URLSearchParams({where, outFields:"ROUTE_NAME,ROUTE_HOUR,ROUTE_DATETIME,RIDERSHIP_TOTAL,OBJECTID",
    orderByFields:"ROUTE_DATETIME,ROUTE_NAME",returnGeometry:"false",f:"pjson"});
  return "https://services2.arcgis.com/11XBiaBYA9Ep0yNJ/arcgis/rest/services/Transit_Ferry_Passenger_Counts/FeatureServer/0/query?"+query;
}
