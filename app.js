"use strict";
const el = id => document.getElementById(id);
const format = n => n.toLocaleString("ru-RU");
const names = {
  "Козерог": ["Козерог"], "Архар": ["Архар Марко Поло", "Архар Тянь-Шаньский"],
  "Марал": ["Марал"], "Сибирская косуля": ["Косуля сибирская"]
};
const months = ["Янв","Фев","Мар","Апр","Май","Июн","Июл","Авг","Сен","Окт","Ноя","Дек"];
const belts = ["1 500–2 000","2 000–2 500","2 500–3 000","3 000–3 500","3 500–4 000","Выше 4 000"];
const monthNames = ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
for (const year of [...new Set(observations.map(r => r.year))].sort()) el("year").add(new Option(year,year));
monthNames.forEach((name,i) => el("month").add(new Option(name,i+1)));
function matchesPeriod(period,year,month,season) {
  return (!period.year || period.year === year) &&
    (!period.month || period.month === month) &&
    (period.season === "Все сезоны" || period.season === season);
}
let animal = "Козерог";
function totals(rows) {
  const result = {n:0, points:0, cells:new Map(), months:Array(12).fill(0), belts:Array(6).fill(0)};
  for (const r of rows) {
    result.n += r.n;
    result.points += r.points;
    result.months[r.month-1] += r.n;
    result.belts[r.belt] += r.n;
    if (!result.cells.has(r.cell)) result.cells.set(r.cell, {...r, n:0});
    result.cells.get(r.cell).n += r.n;
  }
  return result;
}
function chart(id,labels,values) {
  const max = Math.max(1,...values);
  el(id).replaceChildren(...values.map((n,i) => {
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = '<span></span><span class="track"><span class="fill"></span></span><b></b>';
    row.firstChild.textContent = labels[i];
    row.querySelector(".fill").style.width = (100*n/max)+"%";
    row.lastChild.textContent = format(n);
    return row;
  }));
}
function render() {
  const period = {year:Number(el("year").value), month:Number(el("month").value), season:el("season").value};
  const sub = el("sub").selectedIndex;
  const split = animal === "Архар" && sub > 0;
  const species = split ? [names[animal][sub-1]] : names[animal];
  const rows = observations.filter(r => species.includes(r.species) && matchesPeriod(period,r.year,r.month,r.season));
  const a = totals(rows);
  el("subfilter").hidden = animal !== "Архар";
  el("selection").textContent = [split ? species[0] : animal, period.year || "2016–2021", monthNames[period.month-1], period.season].filter(Boolean).join(" · ");
  el("total").textContent = format(a.n);
  el("rows").textContent = format(rows.length);
  el("points").textContent = format(a.points);
  el("cell-count").textContent = "Ячеек: "+format(a.cells.size);
  el("status").textContent = el("selection").textContent+". Наблюдений: "+format(a.n);
  el("popup").hidden = rows.length > 0;
  el("popup").textContent = rows.length ? "" : "Для этой выборки наблюдений нет";
  drawHeatmap(a.cells);
  chart("months",months,a.months);
  chart("belts",belts,a.belts);
  updateHabitat(species, period, a);
}
document.querySelectorAll(".choices button").forEach(button => button.onclick = () => {
  animal = button.textContent;
  document.querySelectorAll(".choices button").forEach(b => b.setAttribute("aria-pressed",String(b === button)));
  render();
});
for (const id of ["year","month","season","sub"]) el(id).onchange = render;
let scale = 1;
function zoom(delta) {
  const view = el("viewport");
  const previous = scale;
  scale = Math.max(1,Math.min(4,scale+delta));
  const left = (view.scrollLeft+view.clientWidth/2)*scale/previous-view.clientWidth/2;
  const top = (view.scrollTop+view.clientHeight/2)*scale/previous-view.clientHeight/2;
  el("terrain").style.width = el("terrain").style.height = (100*scale)+"%";
  view.scrollTo(left,top);
  el("minus").disabled = scale === 1;
  el("plus").disabled = scale === 4;
}
el("plus").onclick = () => zoom(1);
el("minus").onclick = () => zoom(-1);
el("minus").disabled = true;
const video = el("film-video");
function updateFilmControls() {
  el("play").textContent = video.paused ? "Воспроизвести" : "Пауза";
  el("sound").textContent = video.muted ? "Включить звук" : "Выключить звук";
}
el("play").onclick = () => {
  if (video.paused) video.play().catch(updateFilmControls);
  else video.pause();
};
el("sound").onclick = () => { video.muted = !video.muted; };
for (const event of ["play", "pause", "volumechange"]) {
  video.addEventListener(event, updateFilmControls);
}
function cinema(enabled) {
  el("film").classList.toggle("cinema", enabled);
  document.querySelector(".story").hidden = enabled;
  el("return").hidden = !enabled;
  video.controls = enabled;
  (enabled ? el("return") : el("cinema")).focus();
}
el("cinema").onclick = () => cinema(true);
el("return").onclick = () => cinema(false);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !el("return").hidden) cinema(false);
});
updateFilmControls();
render();