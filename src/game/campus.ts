// Metres from the existing entrance. Positive depth is south, towards campus (-Z).
// Approximate footprint, calibrated to the 20.5 acre area reported in AGC AQAR 2023–24.
export const area = 20.5 * 4046.8564224;
export const west = (area - 277*78 - 163*57 - 63*35)/212 - 62;
export const outline = [[-62,10],[west,10],[west,222],[215,222],[215,357],
  [115,357],[115,392],[52,392],[52,300],[-62,300]];
export type Rect = [number,number,number,number];
export const roads: Rect[] = [
  [-12,27,9,35],[12,27,9,35],[0,43,32,9],[0,132,10,180],
  [60,216,132,9],[115,286,8,148],[31,224,74,7],[78,295,75,8],
  [78,351,75,7],[0,263,7,73],[155,221,82,6],[200,287,6,137],
  [153,292,77,6],[83,116,160,6],[54,163,6,92],[114,165,6,90],
  [-33,239,58,6],[51,64,66,6],[9,110,20,6]
];
export const lawns: [string,...Rect][] = [
  ['ACET Park',-28,108,34,150],['Main Ground',82,258,54,61],
  ['Grove',86,166,48,82],['Courtyard',81,322,48,40],['East lawn',-34,267,44,38]
];
// Label, centre, footprint, storeys. Unconfirmed uses retain generic names.
export const buildings: [string,...Rect,number][] = [
  ['Entry block',1,23,12,26,4],['North wing',31,48,23,24,3],
  ['Teaching block',31,88,32,35,4],['Annex',30,144,24,42,3],
  ['Workshop',34,189,27,13,2],['West hall',141,189,39,28,2],
  ['Staff residency',24,263,34,58,3],['Engineering',150,258,39,49,4],
  ['Labs',188,260,13,44,3],['Central Library',177,325,36,48,3],
  ['Academic wing',137,325,24,51,4],['South block',84,374,53,28,3]
];
export const trees: [number,number][] = [];
for (let d=51;d<211;d+=9) trees.push([-8,d],[8,d]);
for (let x=61;x<111;x+=7) for (let d=127;d<205;d+=8)
  trees.push([x+2*Math.sin(d*x),d+2*Math.cos(x+d)]);
for (let x=14;x<199;x+=10) trees.push([x,209]);
for (let d=225;d<348;d+=9) trees.push([109,d]);
for (let d=40;d<180;d+=10) trees.push([-48,d]);

export function mapSvg() {
  const rect = ([x,d,w,h]:Rect,fill:string) =>
    '<rect x="'+(x-w/2)+'" y="'+(-d-h/2)+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
  const label = (name:string,x:number,d:number) =>
    '<text x="'+x+'" y="'+(-d+2)+'">'+name+'</text>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-105 -434 350 516" width="700" height="1032">
  <rect x="-105" y="-434" width="350" height="516" fill="#112726"/>
  <g font-family="Arial,sans-serif" text-anchor="middle" fill="#fff9e9">
  <text x="70" y="-411" font-size="12" font-weight="bold">AGC  /  CAMPUS MAP</text>
  <polygon points="${outline.map(([x,d])=>x+','+-d).join(' ')}" fill="#365149" stroke="#a6bda1"/>
  ${lawns.map(([,x,d,w,h])=>rect([x,d,w,h],'#578452')).join('')}
  ${roads.map(r=>rect(r,'#a69f89')).join('')}
  ${trees.map(([x,d])=>'<circle cx="'+x+'" cy="'+-d+'" r="2" fill="#254b39"/>').join('')}
  ${buildings.map(([,x,d,w,h])=>rect([x,d,w,h],'#b37952')).join('')}
  ${rect([0,-29,180,39],'#526161')}
  <g font-size="6.2" font-weight="bold" stroke="#142926" stroke-width="1.7" paint-order="stroke">
  ${[...buildings.slice(1),...lawns].map(([name,x,d])=>label(name,x,d + (name==='Central Library' ? 8 : name==='Academic wing' ? -8 : 0))).join('')}
  ${label('Main gate',0,8)}${label('GT ROAD',0,-31)}${label('HDFC',35,4)}
  ${label('N ↓',211,32)}</g>
  <path d="M145 -36v4h50v-4" fill="none" stroke="white"/>
  <text x="170" y="-39" font-size="6">50 m</text>
  <text x="70" y="65" font-size="6.7">20.5 acres  ·  Approximate layout  ·  South up</text>
  </g></svg>`;
}
