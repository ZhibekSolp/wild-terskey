"use strict";
const noData = "Нет данных";
const metrics = {
  water: {title:"Расстояние до воды", start:1, labels:["0–100 м","100–300 м","300–750 м","750–1 500 м","1,5–3 км","Более 3 км"]},
  road: {title:"Расстояние до дорог", start:1, labels:["0–500 м","500 м – 2 км","2–5 км","5–15 км"]},
  spring: {title:"Расстояние до родников", start:1, labels:["0–5 км","5–10 км","10–20 км","20–30 км","30–45 км","Более 45 км"]},
  snow: {title:"Снежное покрытие", start:0, labels:["Без снега","1–30 %","31–60 %","Более 60 %"]},
  ndvi: {title:"Растительность (NDVI)", start:0, labels:["Грунт / вода (<0,1)","Разреженная (0,1–0,3)","Умеренная (0,3–0,5)","Плотная (>0,5)"]},
  slope: {title:"Уклон склона", labels:["Ровный","Пологий","Умеренно крутой","Крутой","Очень крутой"]},
  aspect: {title:"Экспозиция склона", labels:["Северный","Восточный","Южный","Западный"]}
};
const metricKeys = Object.keys(metrics);
const primary = document.getElementById("primary");
const secondary = document.getElementById("secondary");
secondary.add(new Option("Без сравнения",""));
for (const key of metricKeys) {
  for (const select of [primary,secondary]) select.add(new Option(metrics[key].title,key));
}
primary.onchange = () => { if(primary.value === secondary.value) secondary.value = ""; render(); };
secondary.onchange = () => render();
function category(group,key) {
  const raw = group[2+metricKeys.indexOf(key)];
  const metric = metrics[key];
  return (typeof raw === "number" ? metric.labels[raw-metric.start] : raw) || noData;
}
function heatColor(value,max) {
  const intensity = max ? Math.sqrt(value/max) : 0;
  return "rgb("+[240-140*intensity,244-100*intensity,232-115*intensity].map(Math.round).join(",")+")";
}
function drawMatrix(labels,columns,values) {
  const table = document.createElement("table");
  table.setAttribute("aria-labelledby","plot-title");
  const head = table.createTHead().insertRow();
  function heading(row,label,scope) {
    const th = document.createElement("th");
    th.scope=scope; th.textContent=label; row.append(th);
  }
  heading(head,metrics[primary.value].title,"col");
  columns.forEach(label => heading(head,label,"col"));
  const body = table.createTBody();
  const peak = Math.max(...values.flat());
  labels.forEach((label,i) => {
    const row = body.insertRow(); heading(row,label,"row");
    values[i].forEach(n => {
      const cell=row.insertCell(); cell.textContent=format(n); cell.style.background=heatColor(n,peak);
    });
  });
  el("matrix").replaceChildren(table);
}
function updateHabitat(species,period,stats) {
  const x=primary.value, y=secondary.value;
  for(const option of secondary.options) option.disabled=option.value===x;
  const groups=environmentGroups.filter(g=>species.includes(g[0])&&matchesPeriod(period,g[9],g[10],g[1]));
  function axis(key) {
    const labels=[...metrics[key].labels];
    if(groups.some(g=>category(g,key)===noData)) labels.push(noData);
    return labels;
  }
  const labels=axis(x), columns=y?axis(y):["Наблюдения"];
  const values=labels.map(()=>columns.map(()=>0));
  let missing=0;
  for(const g of groups) {
    const a=category(g,x), b=y?category(g,y):columns[0], n=g.at(-1);
    values[labels.indexOf(a)][columns.indexOf(b)]+=n;
    if(a===noData||b===noData) missing+=n;
  }
  const title=metrics[x].title+(y?" × "+metrics[y].title:"");
  const selection=el("selection").textContent;
  el("plot-title").textContent=title;
  el("plot-context").textContent=selection+" · число наблюдений"+(y?" · насыщенность цвета растёт с числом наблюдений":"");
  const coverage=stats.n ? "Сведения по "+(y?"обоим показателям":"показателю")+" есть для "+format(stats.n-missing)+" из "+format(stats.n)+" наблюдений." : "В этой выборке наблюдений нет.";
  el("coverage").textContent=coverage;
  el("matrix").hidden=!y; el("distribution").hidden=Boolean(y);
  if(y) drawMatrix(labels,columns,values);
  else chart("distribution",labels,values.map(row=>row[0]));
}
