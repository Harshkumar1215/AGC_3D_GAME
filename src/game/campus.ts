// Approximate metres, registered to the supplied north-up trace at the GT Road gate.
// Game +X points west and -Z points south. The trace is not a surveyed parcel.
export const outline = [
  [-27,10],[19,10],[19,195],[99,195],[99,160],[155,160],[155,131],
  [178,131],[178,143],[192,143],[192,195],[220,195],[220,350],
  [119,350],[119,385],[40,385],[40,296],[-26,296],[-26,230],
  [-42,230],[-42,111],[-27,111]
];
export type Rect = [number,number,number,number];
export const roads: Rect[] = [
  [-13,111,8,204],[12,103,7,187],[0,43,30,7],[0,193,30,6],
  [63,206,158,8],[109,273,7,134],[42,275,7,134],
  [76,286,68,6],[76,328,68,6],[127,214,36,6],[166,210,55,6],
  [112,260,24,6],[148,284,78,6],[152,317,5,66],[208,268,6,139],
  [162,344,99,5],[130,201,6,10],[-3,219,23,5]
];
export const lawns: [string,...Rect][] = [
  ['ACET Park',-30,157,17,78],['Main Ground',74,247,59,65],
  ['Court',73,313,46,23],['',169,221,32,17],['',177,171,21,40]
];
// Empty labels extend a named building, leaving the inner courts open.
export const buildings: [string,...Rect,number][] = [
  ['Entry',0,22,12,24,4],['Amritsar Law College',0,65,14,34,3],
  ['',0,97,14,27,3],['Annex',0,144,15,47,3],
  ['West hall',134,182,40,31,3],
  ['Staff residency',-15,255,10,60,3],['',9,255,11,60,3],
  ['',-3,230,14,10,3],['',-3,280,14,10,3],['',26,245,13,42,3],
  ['Engineering',165,249,54,17,3],['',194,242,11,44,3],['',136,242,11,44,3],
  ['',165,269,29,22,3],
  ['Central Library',177,298,44,13,3],['',177,331,44,13,3],
  ['',160,315,10,20,3],['',194,315,10,20,3],
  ['Academic wing',131,312,25,50,4],
  ['South block',76,340,61,14,3],['',76,367,61,15,3],
  ['',51,353,11,13,3],['',101,353,11,13,3],
  ['',74,294,56,8,2]
];
export const trees: [number,number][] = [];
for(let d=49;d<202;d+=8) trees.push([-20,d],[-8,d]);
for(let d=120;d<197;d+=9) trees.push([-39,d]);
for(let x=22;x<106;x+=9) trees.push([x,199],[x,212]);
for(let d=220;d<281;d+=8) trees.push([104,d],[46,d]);
for(let d=212;d<342;d+=10) trees.push([215,d]);
for(let x=110;x<158;x+=6) trees.push([x,161]);
export const fountain = [165,222];

export function mapSvg() {
  const rect = ([x,d,w,h]:Rect,fill:string) =>
    '<rect x="'+(-x-w/2)+'" y="'+(d-h/2)+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
  const label = (name:string,x:number,d:number) =>
    '<text x="'+(-x)+'" y="'+(d+2)+'">'+name+'</text>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-244 -96 350 516" width="700" height="1032">
  <rect x="-244" y="-96" width="350" height="516" fill="#102624"/>
  <g font-family="Arial,sans-serif" text-anchor="middle" fill="#fff9e9">
  <text x="-69" y="-76" font-size="11" font-weight="bold">AGC  /  CAMPUS MAP</text>
  <polygon points="${outline.map(([x,d])=>-x+','+d).join(' ')}" fill="#365149" stroke="#ff8a36" stroke-width="2"/>
  ${lawns.map(([,x,d,w,h])=>rect([x,d,w,h],'#578452')).join('')}
  ${roads.map(r=>rect(r,'#a69f89')).join('')}
  ${trees.map(([x,d])=>'<circle cx="'+-x+'" cy="'+d+'" r="2" fill="#254b39"/>').join('')}
  ${buildings.map(([,x,d,w,h],i)=>rect([x,d,w,h],i>=5&&i<=9||i>=19?'#b4a28b':'#497fb2')).join('')}
  <circle cx="-165" cy="222" r="13" stroke="#c3b9a6" stroke-width="5" fill="#518552"/>
  <circle cx="-165" cy="222" r="5" fill="#8ccdd7"/>
  ${rect([0,-29,180,39],'#526161')}
  <g font-size="6.3" font-weight="bold" stroke="#142926" stroke-width="1.6" paint-order="stroke">
  ${[...buildings.slice(1),...lawns].filter(([name])=>name).map(([name,x,d])=>label(name,x,d)).join('')}
  ${label('Main gate',0,4)}${label('GT ROAD',35,-30)}${label('HDFC',36,4)}
  ${label('N ↑',211,32)}</g>
  <path d="M-210 56v4h50v-4" fill="none" stroke="white"/>
  <text x="-185" y="52" font-size="6">50 m</text>
  <text x="-69" y="406" font-size="6.7">Approximate campus layout · North up</text>
  </g></svg>`;
}
