import { settings } from './settings.js';
import { store } from './store.js';
import { armory } from './armory.js';
import { mission } from './mission.js';
// Menu preview values for future gameplay. Damage per hit and rounds per minute.
const guns = [
  ['Glock 17',24,340], ['M4A1',33,780], ['AK-47',42,600], ['MP5',26,800],
  ['UMP45',32,620], ['P90',22,900], ['SCAR-H',48,540], ['FAMAS',29,950],
  ['M870',85,70], ['Benelli M4',68,150], ['AWM',100,40], ['M249',36,750]
];
const skins = ['Standard','Ember','Frost','Toxic'];
const colors = ['#ff6239','#ffb237','#83dcff','#b8ed54'];
const key = 'agc.hunt.menu.v1';
const state = {gun:1, theme:0, owned:[0], volume:70, sensitivity:50, invert:false};
try { Object.assign(state,JSON.parse(localStorage.getItem(key))); } catch {}
const screen = document.querySelector('#screen');
const content = screen.querySelector('section');
const credits = () => 900 - (state.owned.length-1)*300;
function refresh(){
  document.documentElement.style.setProperty('--hot',colors[state.theme]);
  document.querySelector('#credits').textContent = '◆ ' + credits() + ' CR';
  document.querySelector('#weapon').textContent = 'EQUIPPED / ' + guns[state.gun][0] + ' ↗';
  try { localStorage.setItem(key,JSON.stringify(state)); } catch {}
}
const pages = {mission,armory,store,settings};
function show(){
  const page=location.hash.slice(1);
  const active=Object.hasOwn(pages,page);
  document.querySelector('#home').hidden=active;
  screen.hidden=!active;
  if(active){
    const heading=screen.querySelector('h2');
    heading.textContent=page==='mission'?'Mission briefing':page;
    pages[page](content,{state,guns,skins,colors,credits});
    heading.focus({preventScroll:true});
  }
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',show);
window.addEventListener('keydown',event=>{
  if(event.key==='Escape' && !screen.hidden) location.hash='home';
});
show();
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  const {gun,theme}=button.dataset;

  if(gun!==undefined || theme!==undefined){
    if(gun!==undefined)state.gun=Number(gun);
    else {
      const i=Number(theme);
      if(!state.owned.includes(i)){
        if(credits()<300)return;
        state.owned.push(i);
      }
      state.theme=i;
    }
    refresh();
    if(gun!==undefined)return;
    store(content,{state,guns,skins,colors,credits});
    content.querySelector('.selected, [data-theme="'+state.theme+'"]')?.focus();
  }
});
content.addEventListener('input',({target})=>{
  state[target.name]=target.type==='checkbox'?target.checked:Number(target.value);
  if(target.type==='range')target.previousElementSibling.value=target.value;
  refresh();
});
refresh();
