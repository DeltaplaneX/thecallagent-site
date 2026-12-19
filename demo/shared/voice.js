// TheCallAgent embeds own the microphone permission, consent, WebRTC, and hangup.
(() => {
  const restaurant = document.body.dataset.venue === 'harbor';
  const src = restaurant
    ? 'https://restaurant.thecallagent.com/api/website-voice/014be5ee-8af7-41e6-bf7f-61ea81c7b63e/embed?host=' + encodeURIComponent(location.origin)
    : 'https://immo.thecallagent.com/agent-immo/222e230f-7d00-4acf-b66b-816233720dec';
  const heading = restaurant ? 'Harbor Street Bistro' : 'Hudson Realty';
  const phone = restaurant ? '+12694865152' : '+15109453027';
  const label = restaurant ? 'Talk to our host' : 'Talk to Léa';
  const frameTitle = heading + ' · Voice assistant';
  const dock = document.createElement('button');
  dock.type = 'button';
  dock.className = 'tca-dock';
  dock.dataset.callAgent = '';
  dock.innerHTML = '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.9" aria-hidden="true"><path d="M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4"/></svg><span>' + label + '</span>';
  dock.setAttribute('aria-label', label);
  const modal = document.createElement('dialog');
  modal.className = 'tca-sheet';
  modal.id = 'tca-voice';
  modal.setAttribute('aria-labelledby','tca-title');
  modal.innerHTML = '<header class="tca-bar"><span id="tca-title">' + heading + '</span><button type="button" aria-label="Close voice assistant and end call" autofocus><svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16"/></svg></button></header><div class="tca-content"></div><p class="tca-note">AI demo · Calls may be recorded. Use fictional details.<br><a href="tel:' + phone + '">Call by phone instead</a></p>';
  document.body.append(dock, modal);
  const area = modal.querySelector('.tca-content');
  let previous;
  document.querySelectorAll('[data-call-agent]').forEach(button => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', modal.id);
  });
  function open(trigger) {
    if (modal.open) return;
    previous = trigger;
    const frame = document.createElement('iframe');
    frame.title = frameTitle;
    frame.allow = 'microphone';
    frame.referrerPolicy = 'origin';
    if (restaurant) frame.setAttribute('sandbox','allow-scripts allow-same-origin');
    frame.src = src;
    area.replaceChildren(frame);
    modal.showModal();
    document.documentElement.classList.add('tca-open');
  }
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-call-agent]');
    if (!button) return;
    e.preventDefault();
    open(button);
  });
  modal.querySelector('button').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => {
    if(e.target !== modal) return;
    const b = modal.getBoundingClientRect();
    if(e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close();
  });
  function end() {
    area.replaceChildren();
    document.documentElement.classList.remove('tca-open');
  }
  modal.addEventListener('close', () => {
    end();
    if(previous?.isConnected && previous.getClientRects().length) previous.focus({preventScroll:true});
    else dock.focus({preventScroll:true});
  });
  window.addEventListener('pagehide', () => { if (modal.open) modal.close(); end(); });
})();
