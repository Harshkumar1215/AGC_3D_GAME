export function settings(content, {state,guns,skins,colors,credits}) {
  content.innerHTML='<small>Saved preferences for future missions</small>'+['volume','sensitivity'].map((k,i)=>
      '<label>'+(i?'Aim sensitivity':'Sound volume')+' &nbsp; <output>'+state[k]+'</output><input type="range" name="'+k+'" value="'+state[k]+'"></label>').join('')+
      '<label><input type="checkbox" name="invert" '+(state.invert?'checked':'')+'> Invert vertical aim</label>';
}
