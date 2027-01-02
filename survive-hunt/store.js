export function store(content, {state,guns,skins,colors,credits}) {
  content.innerHTML='<p>Menu colors · '+credits()+' demo credits</p><small>Preview purchases only. No real money.</small><div class="grid">'+skins.map((name,i)=>
      '<button data-theme="'+i+'"><span style="color:'+colors[i]+'">◆ '+name+'</span>'+(state.theme===i?'Active':state.owned.includes(i)?'Apply':'Unlock · 300 CR')+'</button>').join('')+'</div>';
}
