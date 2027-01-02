export function mission(content, {state,guns,skins,colors,credits}) {
  content.innerHTML = '<h3>01 &nbsp; / &nbsp; Last Signal</h3><p>The campus has gone silent. Reach the guard office, restore the emergency radio and return to the main gate.</p><p>Threats &nbsp; / &nbsp; Zombies and devils</p><p>Starting health &nbsp; / &nbsp; 100 HP<br>Weapon &nbsp; / &nbsp; '+guns[state.gun][0]+'</p><button class="action" data-page="Armory">Choose weapon →</button><p><small>Mission preview · Combat coming soon</small></p>';
}
