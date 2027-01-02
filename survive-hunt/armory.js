const types = ['Pistol','Assault rifle','Assault rifle','Submachine gun','Submachine gun','Personal defense weapon','Battle rifle','Assault rifle','Pump shotgun','Semi-auto shotgun','Sniper rifle','Light machine gun'];

// Original side profiles, shared by the inspection view and the selection strip.
function profile(i) {
  const wood = i===2 || i===8;
  const paint = wood?'#b96331':i===6?'#b79a67':i===10?'#687454':'#454e57';
  const length = [0,614,648,512,536,495,672,578,745,703,796,730][i];
  const rect=(x,y,w,h,color='url(#steel)',r=3)=>
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'"/>';
  const path=(d,color=paint)=>'<path d="'+d+'" fill="'+color+'"/>';
  const ribs=(x,y,n,h,step=9)=>Array.from({length:n},(_,j)=>rect(x+j*step,y,4,h,'#161d24',1)).join('');
  const grip=path('M213 128L264 130L230 220L175 214L203 164Z','#343940')+ribs(207,157,3,35);
  const trigger=path('M245 133H313L304 172H244ZM256 141L252 164H298L302 141Z','#899199')+
    path('M271 136Q267 151 281 160Q259 157 263 136Z','#b7b9b5');
  let art;
  if(i===0){
    art=path('M194 101H410V144H318L304 170H261L242 239L166 230L203 150L177 132Z','#414850')+
      rect(179,76,233,43)+ribs(191,80,6,34)+rect(195,69,21,7)+rect(390,69,10,7)+
      rect(282,87,65,19,'#1a2026')+rect(269,145,35,18,'#10161c')+rect(163,226,82,12,'#20272b')+
      path('M210 152L247 156L228 219L188 214Z','#20272b')+ribs(213,160,3,35,6);
  } else if(i===5){
    art=path('M23 73H423L453 141L430 193H390L370 155H303L270 187H196L143 166L40 200Z')+
      rect(30,54,362,21,'#a58b63')+rect(160,90,276,41)+rect(435,92,60,20)+
      rect(76,122,91,32,'#0c1116',16)+rect(220,133,55,35,'#0c1116',15)+
      rect(320,24,83,28)+rect(345,48,33,12)+ribs(359,96,7,25);
  } else {
    const end=[0,534,531,466,467,0,553,469,620,567,531,578][i];
    const solid=wood||i===10||i===7;
    art=rect(17,98,224,26)+
      path(solid?'M18 88L182 91L233 116L208 148L160 135L25 186Z':
        'M17 82L135 82L155 102L129 138L104 136L27 178Z')+
      rect(10,84,14,101,'#20272b')+rect(26,88,105,10,'#ffffff27')+
      rect(352,96,length-352,18)+rect(length-46,91,46,28)+ribs(length-36,94,4,20)+
      rect(190,77,193,64)+rect(194,82,179,7,'#abb2b4')+rect(209,102,114,12,'#161c22')+
      rect(235,101,56,10)+rect(315,119,51,14,paint)+trigger;
    if(i!==8)art+=grip;
    if(i===2)art+=path('M309 135L359 134Q370 185 441 206L418 242Q326 215 309 135Z','#30373b')+
      path('M329 145Q344 199 420 222L422 217Q354 195 336 145Z','#778089');
    else if(i===11)art+=rect(288,136,117,98,'#606448')+ribs(300,149,9,73,11);
    else if(i===8||i===9)art+=rect(375,117,end-349,16);
    else art+=path(i===7?'M104 132H146L153 221H111Z':i===10?'M312 134H365V183H308Z':
      i===3?'M317 135H352L382 239H346Z':'M309 134H360L371 224L321 233Z','#525a60');
    art+=rect(373,83,end-373,49,paint)+rect(377,85,end-383,5,'#ffffff48')+
      ribs(386,96,Math.floor((end-390)/11),25,11);
    if(i===10) art+=rect(201,29,244,23)+rect(174,21,52,40)+rect(404,13,77,56)+rect(258,46,21,35)+rect(345,46,21,35)+rect(300,16,40,19);
    else if(i===7)art+=path('M130 81L152 27H378L400 81H381L363 44H169L155 81Z','#606970');
    else if(i!==8)art+=rect(211,67,155,10)+ribs(216,62,16,8)+path('M'+(end-15)+' 90v-36h10l17 36Z','#59636b');
    if([1,4,6,11].includes(i))art+=rect(259,34,65,32)+rect(273,39,40,20,'#131a20');
    if(i===11)art+=path('M555 129L668 209H650L535 129Z','#555c61');
  }
  return '<svg aria-hidden="true" viewBox="'+(i===0?'130 10 320 270':'0 0 '+(length+12)+' 260')+'"><g fill-rule="evenodd" stroke="#090e13" stroke-width="1.6">'+art+'</g></svg>';
}

export function armory(content,{state,guns}){
  content.innerHTML = `
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <linearGradient id="steel" x2="0" y2="1"><stop stop-color="#b8c2c6"/><stop offset=".18" stop-color="#697581"/><stop offset=".52" stop-color="#39444f"/><stop offset="1" stop-color="#20272f"/></linearGradient>
    </defs></svg>
    <div class="inspection" aria-live="polite"></div>
    <div class="rack-title"><button aria-label="Previous weapon">‹</button><strong></strong><button aria-label="Next weapon">›</button></div>
    <div class="rack" role="group" aria-label="Choose weapon">${guns.map(([name],i)=>
      `<button data-gun="${i}">${profile(i)}${name}</button>`).join('')}</div>`;
  const rack=content.querySelector('.rack');
  const buttons=[...rack.children];
  function select(i){
    const [name,damage,rate]=guns[i];
    const stat=(label,value,max)=>`<div>${label}<strong>${value}</strong><i style="--level:${100*value/max}%"></i></div>`;
    content.querySelector('.inspection').innerHTML=`
      <div class="model">${profile(i)}</div>
      <div class="gun-info"><div><small>${types[i]} · Equipped</small><h3>${name}</h3></div>
      ${stat('Damage',damage,100)}${stat('Fire rate',rate+' RPM',1000)}</div>`;
    buttons.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===i)));
    content.querySelector('.rack-title strong').textContent='WEAPONS  /  '+String(i+1).padStart(2,'0')+' OF '+guns.length;
    rack.scrollLeft=buttons[i].offsetLeft-(rack.clientWidth-buttons[i].offsetWidth)/2;
  }
  const step=delta=>{
    const button=buttons[(state.gun+delta+guns.length)%guns.length];
    button.click();
    button.focus({preventScroll:true});
  };
  content.querySelectorAll('.rack-title button').forEach((b,n)=>b.onclick=()=>step(n?1:-1));
  rack.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      step(e.key==='ArrowLeft'?-1:1);
    }
  };
  rack.onclick=e=>{
    const button=e.target.closest('[data-gun]');
    if(button)select(Number(button.dataset.gun));
  };
  select(state.gun);
}
