// Metres in a north-up plan. X increases west, depth increases south (-Z).
export const start = 12.05; // original gate datum for the road and Law College
export const gateSpan = 30;
export const cabinFront = start - 3.2;
export const cabinDepth = 3.2 * 1.5;
export const cabinCenter = cabinFront + cabinDepth/2;
// Keep the outside faces and guard office fixed. The first pier gives
// up half its original width on the Law lane side only.
const entranceEdge = -17;
export const gateX = entranceEdge + gateSpan/2;
export const pierDepth = 4.8;
const standardWidth = 3.4;
const lawPierWidth = standardWidth/2;
export const lawFenceX = -15.3;
export const gatePiers = [
  { side: -1, x: entranceEdge + lawPierWidth/2, width: lawPierWidth },
  { side: 1, x: entranceEdge + gateSpan - standardWidth/2, width: standardWidth }
] as const;
export const pierRear = 8.38+pierDepth;
const lawLength = 45;
export const junction = start + 175;
export const lawEnd = start + 6 + lawLength;
const thirdDepth = 117;
const thirdLength = 12;
const powerWidth = 7;
const powerLength = 8;
const powerStart = thirdDepth - thirdLength/2 - powerLength;
const frontage = 0.5;
const galleryDepth = 3.65;
export const thirdGallery: Rect = [frontage-galleryDepth/2,thirdDepth,galleryDepth,thirdLength];
export const lawWall: Rect = [frontage,(lawEnd+powerStart)/2,0.36,powerStart-lawEnd];
export const outline = [
  [-17,start],[15,start],[15,110],[23,110],
  [23,161],[49,161],[49,176],[93,176],[93,145],[139,145],
  [139,131],[155,131],[155,186],[194,186],[194,190],[186,190],[186,313],[88,313],
  [88,start+344],[34,start+344],[34,258],[-17,258],[-17,198],
  [-34,198],[-34,110],[-17,110]
];
export type Rect = [number,number,number,number];
// Three half-metre tiles between the lowest Law College tread and the kerb.
export const tileSize = 0.5;
export const stairEdge = -1.95 - 0.24 - 9*0.36 - 0.37/2;
export const tileEdge = stairEdge - 3*tileSize;
export const kerbEdge = tileEdge - 0.18;
export const avenue: Rect = [(kerbEdge+lawFenceX)/2, start+87.5, kerbEdge-lawFenceX, 175];
// The return lane fits between the south goal and the academic wing.
export const fieldReturn = 260.5;
export const roads: Rect[] = [
  avenue,[68,junction,160,7],
  [148,junction-25,6,50],[99,junction+56,6,112],[18,(junction+254)/2,6,254-junction],
  [76.5,fieldReturn,51,5.6],[51,259.5,6,7],[48,258,6,7],[45,256.5,6,7],
  [42,255,6,7],[29,254,26,6]
];
// The office projects half a metre past the straight Law kerb.
export const cabinLeft = kerbEdge-0.5;
export const cabinWidth = 2*(gateX-cabinLeft);
export const cabinRear = cabinFront+cabinDepth;
export const gateLanes = gatePiers.map(({side,x,width})=>{
  const officeEdge=gateX+side*cabinWidth/2;
  const pierEdge=x-side*width/2;
  return {side, officeEdge, pierEdge, center:(officeEdge+pierEdge)/2};
});
export const lawGateX = gateLanes[0].center;
export const lawPath: Rect = [(kerbEdge-5)/2,(cabinRear+lawEnd)/2,-5-kerbEdge,lawEnd-cabinRear];
const officePath: Rect = [0,(cabinRear+start+6)/2,10,start+6-cabinRear];
const thirdEnd = thirdDepth + thirdLength/2;
export const wallPath: Rect = [(kerbEdge-4)/2,lawWall[1],-4-kerbEdge,lawWall[3]];
export const servicePath: Rect = [(kerbEdge+frontage)/2,(powerStart+thirdEnd)/2,frontage-kerbEdge,thirdEnd-powerStart];
// Two openings into ACET Park on the opposite side of the avenue.
export const fenceRuns = [[pierRear,115.3],[118.5,143.7],[146.7,150.5]] as const;
export const parkPaths: Rect[] = [
  [-20.65,116.9,10.7,3.2],[-20.65,145.2,10.7,3],[-25,131.05,2,25.1]
];
export const paths: Rect[] = [
  [8,16.35,4,4.6],officePath,lawPath,wallPath,servicePath,...parkPaths,[20,147,3,70],
  [8,147,20,3],[126,261,54,4],[145,285,4,49],[126,310,54,4],
  [65,266,68,4],[65,303,68,4],[33,285,4,38],[117,181,4,12],
  [11,252,8,4],[-18,182,10,3]
];
export const parking: Rect = [-25,181,13,18];
export const pentagons = [[8,132],[8,164]];
export const lawns: [string,...Rect][] = [
  ['ACET Park',-25,132,16.11,30.46],['Main Ground',63,228,55,61],
  ['Court',65,286,40,21]
];
export const fountain = [148,junction+13];
const [fx,fd] = fountain;
export const buildings: [string,...Rect,number][] = [
  ['1 Law',7,start+6+lawLength/2,13,lawLength,4],['2 Powerhouse',frontage+powerWidth/2,powerStart+powerLength/2,powerWidth,powerLength,1],
  ['3 Building',8,thirdDepth,15,thirdLength,3],['6 Canteen',35,171,21,10,1],
  ['Building',-25,160,13,17,3],['West hall',118,162,35,25,3],
  ['Staff residency',-11,229,10,50,3],['',7,229,10,50,3],
  ['',-2,209,9,10,3],['',-2,249,9,10,3],['',28,226,9,39,3],
  ['Engineering',fx,fd+27,54,17,4],['',fx+29,fd+20,11,44,4],
  ['',fx-29,fd+20,11,44,4],['',fx,fd+47,29,22,4],
  ['Central Library',167,271,34,12,3],['',167,303,34,12,3],
  ['',154,287,8,20,3],['',180,287,8,20,3],
  ['Academic wing',123,285,28,39,4],
  ['South block',61,315,50,13,3],['',61,343,50,13,3],
  ['',41,329,10,15,3],['',81,329,10,15,3],['',65,276,42,10,2]
];
export const trees: [number,number][] = [];
for(let d=155;d<180;d+=8) trees.push([-16,d]);
for(let d=119;d<170;d+=8) trees.push([22,d]);
for(let x=26;x<94;x+=9) trees.push([x,181],[x,194]);
for(let d=204;d<261;d+=8) if(Math.abs(d-fieldReturn)>4) trees.push([94,d],[34,d]);
for(let d=201;d<310;d+=10) trees.push([184.9,d]);
for(let d=140;d<180;d+=8) trees.push([153,d]);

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
  ${rect([gateX,10,gateSpan,1],'#f4be78')}
  ${rect([gateX,cabinCenter,cabinWidth,cabinDepth],'#bb9c78')}
  ${rect(lawWall,'#f4be78')}
  ${rect(parking,'#777777')}
  ${paths.map(r=>rect(r,r===lawPath || r===wallPath || r===servicePath ? '#96a5ae' : '#ebcf99')).join('')}
  ${pentagons.map(([x,d])=>'<circle cx="'+-x+'" cy="'+d+'" r="9" fill="#987450"/>').join('')}
  ${roads.map(r=>rect(r,'#a69f89')).join('')}
  ${gatePiers.map(({x,width})=>rect([x,pierRear-pierDepth/2,width,pierDepth],'#bb9c78')).join('')}
  ${fenceRuns.map(([a,b])=>rect([lawFenceX,(a+b)/2,0.6,b-a],'#88ac79')).join('')}
  ${trees.map(([x,d])=>'<circle cx="'+-x+'" cy="'+d+'" r="2" fill="#254b39"/>').join('')}
  ${buildings.map(([,x,d,w,h],i)=>rect([x,d,w,h],i>=6&&i<=10||i>=20?'#b4a28b':'#497fb2')).join('')}
  ${rect(thirdGallery,'#497fb2')}
  <circle cx="${-fx}" cy="${fd}" r="13" stroke="#c3b9a6" stroke-width="5" fill="#518552"/>
  <circle cx="${-fx}" cy="${fd}" r="2.65" fill="#8ccdd7"/>
  ${rect([0,-29,180,39],'#526161')}
  <g font-size="6.3" font-weight="bold" stroke="#142926" stroke-width="1.6" paint-order="stroke">
  ${[...buildings,...lawns].filter(([name])=>name).map(([name,x,d])=>label(name,x,d)).join('')}
  ${label('Parking',-25,181)}${label('4',8,132)}${label('5',8,164)}${label('Main gate',gateX,4)}${label('GT ROAD',35,-30)}${label('HDFC',36,4)}
  ${label('N ↑',211,32)}</g>
  <path d="M-210 56v4h50v-4" fill="none" stroke="white"/>
  <text x="-185" y="52" font-size="6">50 m</text>
  <text x="-69" y="390" font-size="6.7">228 m x 344 m | Approximate layout | North up</text>
  <text x="-69" y="374" font-size="6">Approach 175 m | Cross road 160 m | Branches 50 / 112 / 60 m</text>
  </g></svg>`;
}
