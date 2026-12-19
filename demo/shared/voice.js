// Audio stays in the embedded TheCallAgent player. Only two volume readings reach this page.
(() => {
  const harbor = document.body.dataset.venue === 'harbor';
  const name = harbor ? 'Harbor Street Bistro' : 'Hudson Realty';
  const url = new URL(harbor?'https://restaurant.thecallagent.com/api/website-voice/014be5ee-8af7-41e6-bf7f-61ea81c7b63e/embed':'https://real-estate.thecallagent.com/agent-immo/222e230f-7d00-4acf-b66b-816233720dec');
  url.searchParams.set('layout', 'concierge');
  if (harbor) url.searchParams.set('host',location.origin);
  const phone = harbor ? '+12694865152' : '+15109453027';
  const label = harbor ? 'Talk to our host' : 'Talk to Léa';
  const prompt = harbor ? 'Ask about a dish or reserve a table.' : 'Ask Léa about a property or a neighborhood.';
  const localLogo = harbor ? './harbor.svg' : './hudson.svg';
  const make = (tag,cls) => Object.assign(document.createElement(tag),{className:cls});
  const dock = make('button','tca-dock');
  dock.setAttribute('aria-label',label);
  dock.dataset.callAgent = '';
  dock.innerHTML = '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.9" aria-hidden="true"><path d="M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4"/></svg><span>'+label+'</span>';
  const modal = make('dialog','tca-sheet');
  modal.id='tca-voice';
  modal.setAttribute('aria-labelledby','tca-title');
  modal.innerHTML = `
    <div class="tca-art"><img src="./concierge.webp" alt="" loading="lazy">
     <button type="button" aria-label="Close voice assistant and end call" autofocus><svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16"/></svg></button>
    </div>
    <div class="tca-seal" aria-hidden="true">
      <canvas width="320" height="320"></canvas>
      <span class="tca-mark"><span>${name.split(' ').map(w=>w[0]).join('')}</span><img alt=""></span>
    </div>
    <h2 id="tca-title">${name}</h2>
    <p class="tca-sub">${prompt}</p>
    <div class="tca-content"><span role="status">Loading voice assistant…</span></div>
    <div class="tca-foot">
      <p>AI demo · Microphone access requires permission.<br>Calls may be recorded. Use fictional details.</p>
      <div><a href="tel:${phone}">Call by phone</a><b aria-hidden="true">·</b><a href="/politique-de-confidentialite.html" target="_blank" rel="noopener">Privacy</a></div>
    </div>`;
  document.body.append(dock,modal);
  const get = s=>modal.querySelector(s);
  const area=get('.tca-content'), logo=get('.tca-mark img'), initials=get('.tca-mark span');
  logo.onload=()=>{logo.hidden=false;initials.hidden=true;};
  logo.onerror=()=>{
    if(logo.getAttribute('src')!==localLogo)logo.src=localLogo;
    else{logo.hidden=true;initials.hidden=false;}
  };
  logo.hidden=true;
  logo.src=localLogo;
  const canvas=get('canvas'), ctx=canvas.getContext('2d');
  const tint=harbor ? ['#872822','#ce7134'] : ['#11533f','#398d79'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const history=new Float32Array(36);
  let previous, frame, resetTimer, staleTimer, lastSample=-Infinity;
  const cap=n=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
  function draw(mic=0,voice=0,clear=false){
    if(!ctx)return;
    const volume=Math.max(cap(mic),cap(voice));
    if(clear||volume===0)history.fill(0);
    else{history.copyWithin(1,0,history.length-1);history[0]=Math.sqrt(volume);}
    ctx.clearRect(0,0,320,320);
    ctx.lineCap='round';
    ctx.lineWidth=4.5;
    for(let i=0;i<72;i++){
      const a=i*Math.PI/36-Math.PI/2;
      // Mirror the measured envelope around the mark. Silence has no generated motion.
      const amplitude=reduced.matches ? 0 : history[Math.min(i,71-i)];
      const size=7+amplitude*43;
      const x=Math.cos(a),y=Math.sin(a);
      ctx.globalAlpha=0.38+amplitude*0.62;
      ctx.strokeStyle=tint[voice>mic?1:0];
      ctx.beginPath();ctx.moveTo(160+x*102,160+y*102);
      ctx.lineTo(160+x*(102+size),160+y*(102+size));ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  const loading=get('.tca-content span');
  function showFrame(height){
    if(!frame)return;
    clearTimeout(staleTimer);
    loading.hidden=true;
    frame.style.height=Math.max(harbor?124:60,Math.min(harbor?290:190,Math.ceil(height)))+'px';
    frame.style.opacity='1';
  }
  window.addEventListener('message',event=>{
    if(!frame||event.source!==frame.contentWindow||event.origin!==url.origin||!modal.open)return;
    const msg=event.data;
    if(!msg||typeof msg!=='object')return;
    if(msg.type==='tca:height'&&Number.isFinite(msg.height))showFrame(msg.height);
    if(msg.type==='tca:logo'&&typeof msg.logo==='string'){
      const valid=msg.logo.length<=96000&&/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(msg.logo);
      logo.src=valid?msg.logo:localLogo;
    }
    if(msg.type==='tca:levels'){
      const now=performance.now();
      if(now-lastSample<30 && (msg.mic || msg.voice))return;
      lastSample=now;
      clearTimeout(resetTimer);
      draw(msg.mic,msg.voice);
      if(msg.mic||msg.voice)resetTimer=setTimeout(()=>draw(),230);
    }
  });
  document.querySelectorAll('[data-call-agent]').forEach(button=>{
    button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',modal.id);
  });
  function open(trigger){
    if(modal.open)return;
    previous=trigger;lastSample=-Infinity;
    frame=document.createElement('iframe');
    frame.title=name+' · Voice assistant';
    frame.allow='microphone';frame.referrerPolicy='origin';
    if(harbor)frame.setAttribute('sandbox','allow-scripts allow-same-origin');
    frame.src=url.href;loading.hidden=false;
    loading.textContent='Loading voice assistant…';
    staleTimer=setTimeout(()=>{loading.textContent='Still connecting. You can also call by phone.';},10000);
    area.append(frame);modal.showModal();draw();modal.scrollTop=0;
    document.documentElement.classList.add('tca-open');
  }
  document.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-call-agent]');
    if(!trigger)return;
    event.preventDefault();open(trigger);
  });
  get('button').addEventListener('click',()=>modal.close());
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const rect=modal.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)modal.close();
  });
  function end(){
    clearTimeout(staleTimer);clearTimeout(resetTimer);
    frame?.remove();frame=null;draw();
    document.documentElement.classList.remove('tca-open');
  }
  modal.addEventListener('close',()=>{
    end();
    if(previous?.isConnected&&previous.getClientRects().length)previous.focus({preventScroll:true});
    else dock.focus({preventScroll:true});
  });
  window.addEventListener('pagehide',()=>{if(modal.open)modal.close();end();});
})();
