'use strict';
// Standalone rendering adapter for the saved CHS content. No CHS APIs, child
// profiles, recording, consent submission, uploads, or response storage run here.
// The camera check offers opt-in local preview only.
(() => {
  document.documentElement.classList.toggle('researcher-view',new URLSearchParams(location.search).get('researcher')==='1');
  const protocol=window.GROUP_CHS_SOURCE;
  const player=document.querySelector('#experiment-player');
  const picker=document.querySelector('#page-picker');
  const version=document.querySelector('#version-picker');
  const condition=document.querySelector('#condition-picker');
  const frames=protocol.frames;
  const sourceOrder=protocol.sequence.slice();
  const platformIds=['video-config'];
  const order=sourceOrder.filter(id=>!platformIds.includes(id));
  order.splice(order.indexOf('exit-survey'),0,...platformIds);
  let index=0,movieIndex=0,movieCleanup=()=>{},generation=0;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const human=id=>id.replace(/^group-guided-|^group-/g,'').replace(/-v\d$/,'').replaceAll('-',' ');
  const titleFor=(id,f)=>({
    'group-parent-practice-back-v1':'Original real-baby practice',
    'group-parent-webcam-check-v1':'Live camera check',
    'group-assignment-block':'GROUP study movies',
    'group-start-recording-v1':'Start recording · disabled in this copy',
    'group-stop-recording-v1':'Stop recording · disabled in this copy',
    'group-upload-complete-v1':'Upload confirmation · reference',
    'video-config':'Camera setup',
    'video-consent':'Consent document · reference',
    'exit-survey':'Thank you and debrief'
  })[id]||f.blocks?.map(b=>b.title||b.text?.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1]||'').find(Boolean)||human(id);
  order.forEach((id,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=`${i+1}. ${titleFor(id,frames[id]).replace(/<[^>]*>/g,'')}`;picker.append(o);});
  picker.onchange=()=>show(Number(picker.value));
// Persistent review-only navigation; intentionally does not alter practice scores.
  const researcherPanel=document.querySelector('#preview-researcher-skips');
  const researcherPicker=document.querySelector('#researcher-page-picker');
  const researcherNext=document.querySelector('#researcher-skip-next');
  order.forEach((id,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=`${i+1}. ${titleFor(id,frames[id]).replace(/<[^>]*>/g,'')}`;researcherPicker.append(option);});
  function syncResearcherNavigation(){researcherPicker.value=String(index);researcherNext.textContent=index===order.length-1?'Back to welcome →':'Skip this page →';}
  function researchJump(position){researcherPanel.open=false;show(position);researcherPanel.querySelector('summary').focus({preventScroll:true});}
  researcherPicker.onchange=()=>researchJump(Number(researcherPicker.value));
  researcherNext.onclick=()=>researchJump(index===order.length-1?0:index+1);
  for(const type of ['keydown','keyup'])document.addEventListener(type,event=>{if(researcherPanel.contains(event.target))event.stopImmediatePropagation();},true);

  const assignment=()=>frames['group-assignment-block'].parameterSets.find(p=>p.ASSIGNMENT_ID===condition.value);
  function updateConditions(){
    condition.replaceChildren();
    frames['group-assignment-block'].parameterSets.filter(p=>p.STUDY_ARM===version.value).forEach(p=>{const o=document.createElement('option');o.value=p.ASSIGNMENT_ID;o.textContent=p.ASSIGNMENT_ID;condition.append(o);});
    const requested=new URLSearchParams(location.search).get('condition');if([...condition.options].some(o=>o.value===requested))condition.value=requested;
    movieIndex=0;if(order[index]==='group-assignment-block')show(index);
  }
  const requestedArm=new URLSearchParams(location.search).get('arm');if(['V3','V5'].includes(requestedArm))version.value=requestedArm;
  version.onchange=updateConditions;condition.onchange=()=>{movieIndex=0;if(order[index]==='group-assignment-block')show(index);};updateConditions();
  function sourceFunction(source){
    // CHS's researcher-only URL check is true solely in this standalone review.
    return source.replaceAll("location.pathname.includes('/exp/studies/1d2f8f0f-261f-4b8e-ad11-32b615c07f7a/')",'true')
      .replaceAll('location.pathname.includes("/exp/studies/1d2f8f0f-261f-4b8e-ad11-32b615c07f7a/")','true')
      .replaceAll('/\\/preview\\/?$/.test(location.pathname)','true');
  }
  function initializeShared(){
    if(window.__group6286WelcomeUI)return;
    // These are this project's existing instruction hooks, not an experiment
    // runner. Only the instruction-frame hooks are evaluated.
    new Function('return ('+sourceFunction(frames['group-guided-welcome-v3'].generateProperties)+')')()();
  }
  function stopMedia(){document.querySelectorAll('audio,video').forEach(media=>media.pause());if(window.__group6286WelcomeUI?.audio)window.__group6286WelcomeUI.audio.pause();}
  function move(delta){show(Math.max(0,Math.min(order.length-1,index+delta)));}
  function buttons(next='Continue →'){
    return '<div class="reference-actions"><button type="button" class="btn btn-default" data-back>← Back</button><button type="button" class="btn btn-success" data-next>'+esc(next)+'</button></div>';
  }
  function wireButtons(){player.querySelector('[data-back]')?.addEventListener('click',()=>move(-1));player.querySelector('[data-next]')?.addEventListener('click',()=>move(1));}
  function reference(title,body,next){player.innerHTML='<section class="reference-card"><h1>'+esc(title)+'</h1>'+body+buttons(next)+'</section>';wireButtons();}
  function instruction(id,f){
    const blocks=(f.blocks||[]).map(b=>{
      let html=(b.title?'<h2>'+esc(b.title)+'</h2>':'')+(b.text||'');
      if(b.mediaBlock){const m=b.mediaBlock,tag=m.isVideo?'video':'audio';html+='<div class="media-wrapper"><h2>'+esc(m.title)+'</h2><'+tag+' controls playsinline preload="metadata" class="player-media" src="'+esc(m.sources[0].src)+'"></'+tag+'><p>'+esc(m.text)+'</p></div>';}
      return html;
    }).join('');
    player.innerHTML='<div class="row exp-lookit-instructions instruction-'+esc(id)+'"><div class="exp-text">'+blocks+'</div></div><div class="row exp-lookit-instructions"><div class="exp-text">'+(f.showPreviousButton?'<button type="button" class="btn btn-default pull-left" data-back>Previous</button>':'')+'<button type="button" id="nextbutton" class="btn btn-success pull-right">'+esc(f.nextButtonText||'Continue →')+'</button></div></div>';
    const next=document.querySelector('#nextbutton');if(id==='group-guided-count-real-v3'){
      next.disabled=true;
      const skip=document.createElement('button');skip.type='button';skip.className='btn btn-default v10-skip-example';skip.textContent='Skip video →';skip.onclick=()=>move(1);next.parentElement.append(skip);
    }
    player.querySelector('[data-back]')?.addEventListener('click',()=>move(-1));
    next.onclick=()=>{
      if(next.disabled)return;
      if(f.selectNextFrame){
        const target=new Function('return ('+sourceFunction(f.selectNextFrame)+')')()(order.map(id=>({id})),index);
        if(Number.isInteger(target)&&target>=0){show(target);return;}
      }
      move(1);
    };
    if(f.generateProperties)new Function('return ('+sourceFunction(f.generateProperties)+')')()({},order);
    const required=[...player.querySelectorAll('.player-media')];
    const requiredBlocks=(f.blocks||[]).filter(b=>b.mediaBlock?.mustPlay);
    if(requiredBlocks.length){next.disabled=true;const done=new Set();required.forEach(media=>media.addEventListener('ended',()=>{done.add(media);next.disabled=done.size<requiredBlocks.length;}));}
  }
  function consentReference(){
    const c=frames['video-consent'];
    const paragraphs=[['Why we are running this study',c.purpose],['What happens during this study',c.procedures],['What are the risks?',c.risk_statement],['What are the benefits?',c.payment],['How we use recordings',c.datause],['Questions about research rights',c.research_rights_statement],['Study team contact',c.PIContact]];
    reference('CHS consent document · read-only reference','<div class="preview-only"><strong>No consent is collected here.</strong>This is the source study’s text for collaborator review. Do not use this public preview to enroll a family.</div>'+paragraphs.map(([h,t])=>'<h2>'+esc(h)+'</h2><p>'+esc(t)+'</p>').join(''),'Continue →');
  }
  function cameraReference(id,f){movieCleanup=window.GroupCameraPreview.mount({player,onPrevious:()=>move(-1),onContinue:()=>move(1)});}
  function replaceParameters(value,params){
    if(typeof value==='string'&&Object.prototype.hasOwnProperty.call(params,value))return structuredClone(params[value]);
    if(Array.isArray(value))return value.map(x=>replaceParameters(x,params));
    if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,replaceParameters(v,params)]));
    return value;
  }
  function movie({training=false}={}){
    if(training){movieCleanup=window.GroupRealBabyPractice.mount({player,onPrevious:()=>move(-1),onContinue:()=>move(1)});return;}
    const params=assignment(),list=frames['group-assignment-block'].frameList.map(f=>replaceParameters(f,params));
    const trialIndexes=list.flatMap((f,i)=>f.kind==='exp-lookit-video-infant-control'?[i]:[]);
    const trialNumber=i=>{const n=trialIndexes.findIndex(t=>t===i||t===i+1);return n<0?0:n+1;};
    const trialStart=i=>{const n=trialNumber(i);return n?trialIndexes[n-1]-1:i;};
    const icon=(symbol,label)=>'<span class="transport-symbol" aria-hidden="true">'+symbol+'</span><span class="transport-label">'+label+'</span>';
    player.innerHTML='<section class="movie-card"><div class="movie-stage continuous-stage"><video playsinline preload="auto" aria-label="GROUP study movie"></video><video playsinline preload="auto" aria-hidden="true" style="visibility:hidden"></video><canvas class="movie-hold" aria-hidden="true" hidden></canvas><div class="movie-overlay"><div><h2>The study starts now</h2><p>Start when your baby is looking at the screen.</p><button type="button" data-play aria-label="Start study">'+icon('▶','Start')+'</button></div></div></div><div class="movie-context"><strong data-trial-label>Getting ready</strong><span>Press <kbd>P</kbd> to pause</span></div><div class="movie-actions"><button type="button" data-replay aria-label="Replay current trial from the beginning">'+icon('↻','Replay')+'</button><button type="button" data-pause aria-label="Pause study">'+icon('Ⅱ','Pause')+'</button></div></section>';
    const videos=[...player.querySelectorAll('.movie-stage video')],overlay=player.querySelector('.movie-overlay'),hold=player.querySelector('.movie-hold'),label=player.querySelector('[data-trial-label]'),pauseButton=player.querySelector('[data-pause]');
    let active=-1,desired=movieIndex,running=false,paused=false,disposed=false,serial=0,timer=null,readyTimer=null;
    const loaded=new WeakMap();
    function prepare(v,i){if(i>=list.length)return;if(loaded.get(v)!==i){v.pause();v.src=list[i].video.source[0].src;loaded.set(v,i);v.load();}}
    function updateLabel(i){const n=trialNumber(i);label.textContent=n?'Trial '+n+' of '+trialIndexes.length: i===0?'Getting ready':'Introduction';player.dataset.studyEntry=String(i);player.dataset.studyTrial=String(n);}
    function holdFrame(){if(active<0)return;const v=videos[active];if(v.readyState<2||!v.videoWidth)return;try{hold.width=v.videoWidth;hold.height=v.videoHeight;hold.getContext('2d').drawImage(v,0,0);hold.hidden=false;}catch{}}
    function full(){player.classList.add('study-immersive');if(!document.fullscreenElement&&player.requestFullscreen)player.requestFullscreen().catch(()=>{});}
    function waitReady(v,token){return new Promise((resolve,reject)=>{if(v.readyState>=2){resolve();return;}let timeout;const events=['loadeddata','canplay','seeked'];const done=()=>{clearTimeout(timeout);events.forEach(name=>v.removeEventListener(name,yes));v.removeEventListener('error',no);};const yes=()=>{if(v.readyState<2)return;done();if(token!==serial||disposed)reject(new Error('cancelled'));else resolve();};const no=()=>{done();reject(new Error('load'));};events.forEach(name=>v.addEventListener(name,yes));v.addEventListener('error',no,{once:true});timeout=setTimeout(no,20000);readyTimer=timeout;});}
    function present(v,token){return new Promise(resolve=>{let settled=false;let fallback;const done=()=>{if(settled)return;settled=true;clearTimeout(fallback);resolve();};if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(done);else requestAnimationFrame(()=>requestAnimationFrame(done));fallback=setTimeout(done,500);});}
    function showError(){if(disposed)return;running=false;overlay.hidden=false;overlay.firstElementChild.innerHTML='<h2>Movie could not load</h2><p>Check your connection, then try again.</p><button type="button" data-retry>'+icon('↻','Try again')+'</button>';overlay.querySelector('[data-retry]').onclick=()=>start(desired);}
    async function start(i){
      if(disposed)return;clearTimeout(timer);clearTimeout(readyTimer);const token=++serial;desired=i;running=false;paused=false;holdFrame();videos.forEach(v=>v.pause());
      if(i>=list.length){movieIndex=0;move(1);return;}
      const slot=active===0?1:0,v=videos[slot];prepare(v,i);if(v.currentTime!==0)v.currentTime=0;v.playbackRate=1;v.muted=false;
      overlay.hidden=true;pauseButton.innerHTML=icon('Ⅱ','Pause');pauseButton.setAttribute('aria-label','Pause study');
      try{
        if(v.readyState<2)await waitReady(v,token);if(disposed||token!==serial)return;
        v.style.visibility='visible';
        await v.play();await present(v,token);if(disposed||token!==serial){v.pause();return;}
        if(active>=0){videos[active].style.visibility='hidden';videos[active].setAttribute('aria-hidden','true');}v.style.visibility='visible';v.setAttribute('aria-hidden','false');active=slot;movieIndex=i;running=true;hold.hidden=true;updateLabel(i);
        prepare(videos[1-slot],i+1);
      }catch(error){if(!disposed&&token===serial)showError();}
    }
    function begin(){full();start(desired);}
    function restart(){full();const i=trialStart(desired);start(i);}
    function pause(){
      if(disposed||paused)return;clearTimeout(timer);clearTimeout(readyTimer);serial++;holdFrame();videos.forEach(v=>v.pause());running=false;paused=true;
      const n=trialNumber(desired);label.textContent=n?'Trial '+n+' of '+trialIndexes.length+' — paused':'Introduction — paused';
      pauseButton.innerHTML=icon('▶','Restart');pauseButton.setAttribute('aria-label','Restart paused trial from the beginning');overlay.hidden=false;
      overlay.firstElementChild.innerHTML='<h2>'+(n?'Trial '+n+' paused':'Paused')+'</h2><p>Restart begins this '+(n?'trial, including its attention getter.':'intro clip again.')+'</p><button type="button" data-resume>'+icon('▶','Restart')+'</button>';overlay.querySelector('[data-resume]').onclick=restart;
    }
    function advance(){if(!running||disposed)return;running=false;start(desired+1);}
    videos.forEach((v,slot)=>{v.onended=()=>{if(slot!==active||!running||disposed)return;const f=list[desired];if(f.kind!=='exp-lookit-video-infant-control')advance();else{const delay=Number(f.measurementPeriodDelay||0),ceiling=Number(f.requiredDuration||60);timer=setTimeout(advance,Math.max(0,ceiling-v.duration)*1000);}};v.onerror=()=>{if(slot===active&&running)showError();};});
    function key(e){if(e.repeat||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;if(e.key==='Escape'){player.classList.remove('study-immersive');if(document.fullscreenElement===player)document.exitFullscreen?.().catch(()=>{});return;}if(e.key.toLowerCase()==='p'){e.preventDefault();paused?restart():pause();}else if((e.code==='Space'||e.key===' ')&&running){const f=list[desired],v=videos[active];if(f.kind==='exp-lookit-video-infant-control'){e.preventDefault();if(v.currentTime>=Number(f.measurementPeriodDelay||0)||v.ended)advance();}}}
    function visibility(){if(document.hidden&&(running||overlay.hidden))pause();}
    player.querySelector('[data-play]').onclick=begin;player.querySelector('[data-replay]').onclick=restart;pauseButton.onclick=()=>paused?restart():pause();
    const trialJumpLabel=document.createElement('label'),trialJump=document.createElement('select');trialJumpLabel.textContent='Jump to trial ';trialJump.id='researcher-trial-picker';trialJump.setAttribute('aria-label','Jump to numbered trial');trialJump.innerHTML='<option value="">Choose a trial</option>'+trialIndexes.map((i,n)=>'<option value="'+(i-1)+'">Trial '+(n+1)+'</option>').join('');trialJumpLabel.append(trialJump);researcherPanel.append(trialJumpLabel);trialJump.onchange=()=>{if(trialJump.value==='')return;researcherPanel.open=false;full();start(Number(trialJump.value));};document.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);updateLabel(desired);prepare(videos[0],desired);prepare(videos[1],desired+1);
    movieCleanup=()=>{trialJumpLabel.remove();disposed=true;serial++;clearTimeout(timer);clearTimeout(readyTimer);videos.forEach(v=>{v.onended=null;v.onerror=null;v.pause();v.removeAttribute('src');v.load();});document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility);delete player.dataset.studyEntry;delete player.dataset.studyTrial;};
  }

  function show(position){
    generation++;movieCleanup();movieCleanup=()=>{};stopMedia();
    if(order[position]!=='group-assignment-block'){player.classList.remove('study-immersive');if(document.fullscreenElement===player)document.exitFullscreen?.().catch(()=>{});}
    index=position;picker.value=String(index);syncResearcherNavigation();const id=order[index],f=frames[id];
    try{
      if(id==='group-cover-welcome-v1'){initializeShared();instruction(id,f);}
      else if(id==='group-upload-complete-v1')reference('Upload confirmation · reference only','<div class="preview-only"><strong>No recording or upload took place.</strong>This copy must not show a successful upload confirmation. In CHS, the next screen checks the real upload result.</div><p>The source study shows “Your video uploaded” only after CHS reports a completed upload. Otherwise, it asks the family to contact the study team.</p>','Review webcam setup and consent →');
      else if(f.kind==='exp-lookit-instructions'){initializeShared();instruction(id,f);}
      else if(f.kind==='choice')movie();
      else if(id==='group-parent-practice-back-v1')movie({training:true});
      else if(id==='video-consent')consentReference();
      else if(f.kind==='exp-video-config'||f.kind==='exp-lookit-webcam-display')cameraReference(id,f);
      else if(f.kind==='exp-lookit-start-recording')reference('Study-session recording · disabled here','<div class="preview-only"><strong>Recording is off.</strong>The CHS study starts its consented recording at this point. This GitHub copy does not.</div><p>You can review the original GROUP V3/V5 movies next.</p>','Review study movies →');
      else if(f.kind==='exp-lookit-stop-recording')reference('Study recording and upload · disabled here','<div class="preview-only"><strong>No recording was made or uploaded.</strong>In CHS, this step stops and uploads the study video.</div>','Continue review →');
      else if(f.kind==='exp-lookit-exit-survey'){
        const d=f.debriefing;reference(d.title,'<div class="heart" aria-hidden="true">♡</div><div class="preview-only"><strong>Collaborator review complete.</strong>No participant response, consent video, or study recording was created. The text below is the CHS debrief for reference; this preview does not create a payment entitlement.</div><div class="debrief"><p>'+esc(d.text)+'</p></div>','Back to welcome →');player.querySelector('[data-next]').onclick=()=>show(0);
      }else reference(titleFor(id,f),'<p>This CHS-only frame is available in the original study.</p>');
    }catch(error){reference('This page could not load','<p class="preview-error">'+esc(error.message)+'</p><p>Use Review navigation to inspect another page.</p>');console.error(error);}
    window.scrollTo(0,0);
  }
  show(0);
})();
