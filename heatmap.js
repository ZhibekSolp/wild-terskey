"use strict";
const heatCanvas = document.getElementById("heatmap");
const heatContext = heatCanvas.getContext("2d");
const heatColors = [[255,229,155],[247,151,66],[190,65,58],[112,36,58]];
let heatCenters = [];
function drawHeatmap(cells) {
  const {width,height} = heatCanvas;
  const density = new Float32Array(width*height);
  const radius = 20;
  let peak = 0;
  heatCenters = [];
  for (const cell of cells.values()) {
    const x = (cell.lon-75.75)/4.55*width;
    const y = (42.98-cell.lat)/2*height;
    heatCenters.push({x,y,cell});
    // Sum a smooth, finite-radius kernel weighted by the cell's observation count.
    for (let j=Math.max(0,Math.floor(y-radius)); j<=Math.min(height-1,y+radius); j++) {
      for (let i=Math.max(0,Math.floor(x-radius)); i<=Math.min(width-1,x+radius); i++) {
        const weight = 1-((i-x)**2+(j-y)**2)/radius**2;
        if (weight<=0) continue;
        const k = j*width+i;
        density[k] += cell.n*weight**3;
        peak = Math.max(peak,density[k]);
      }
    }
  }
  const pixels = heatContext.createImageData(width,height);
  for (let i=0;i<density.length;i++) {
    if (!density[i]) continue;
    const t = Math.sqrt(density[i]/peak);
    const step = Math.min(2,Math.floor(t*3));
    const blend = t*3-step;
    for (let channel=0;channel<3;channel++) {
      pixels.data[i*4+channel] = heatColors[step][channel]*(1-blend)+heatColors[step+1][channel]*blend;
    }
    pixels.data[i*4+3] = 238*Math.min(1,t*4);
  }
  heatContext.putImageData(pixels,0,0);
  heatCanvas.setAttribute("aria-label","Плотность наблюдений. "+document.getElementById("status").textContent);
}
heatCanvas.onclick = event => {
  if (!heatCenters.length) return;
  const rect = heatCanvas.getBoundingClientRect();
  let nearest, distance = 12**2;
  for (const point of heatCenters) {
    const dx = rect.left+point.x/heatCanvas.width*rect.width-event.clientX;
    const dy = rect.top+point.y/heatCanvas.height*rect.height-event.clientY;
    if (dx*dx+dy*dy<=distance) {
      nearest=point.cell; distance=dx*dx+dy*dy;
    }
  }
  const popup=document.getElementById("popup");
  popup.hidden=!nearest;
  if (nearest) popup.textContent="Ячейка "+nearest.cell+" · "+nearest.km+" км · наблюдений: "+nearest.n.toLocaleString("ru-RU");
};
