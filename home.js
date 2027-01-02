const bindCard = (card, assetPath) => card?.addEventListener('click', async event => {
  event.preventDefault();
  if (card.classList.contains('loading')) return;

  card.classList.add('loading');
  card.setAttribute('aria-busy', 'true');
  const ring = card.querySelector('.card-progress-ring');
  const label = card.querySelector('.card-progress-text');
  const href = card.getAttribute('href');
  let progress = 0;
  const started = performance.now();

  const update = value => {
    progress = Math.min(100, Math.max(progress, value));
    if (ring) ring.style.setProperty('--progress', `${progress * 3.6}deg`);
    if (label) label.textContent = `${Math.round(progress)}%`;
  };

  const timer = window.setInterval(() => update(progress + 2), 45);
  try {
    const [pageResponse, cssResponse] = await Promise.all([
      fetch(href),
      fetch(assetPath),
    ]);
    if (!pageResponse.ok || !cssResponse.ok) throw new Error('Game mode preload failed.');
    await Promise.all([pageResponse.text(), cssResponse.text()]);
  } catch (error) {
    console.warn(error);
  } finally {
    const elapsed = performance.now() - started;
    if (elapsed < 900) await new Promise(resolve => window.setTimeout(resolve, 900 - elapsed));
  }

  update(100);
  window.clearInterval(timer);
  await new Promise(resolve => window.setTimeout(resolve, 220));
  card.removeAttribute('aria-busy');
  window.location.href = href;
});

bindCard(document.querySelector('#campus-tour-card'), './campus-tour/play/campusTour.css');
