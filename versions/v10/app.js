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
    const params=assignment(),list=frames['group-assignment-block'].frameList;
    const f=replaceParameters(list[movieIndex],params),source=f.video.source[0].src;
    const controlled=f.kind==='exp-lookit-video-infant-control';
    const delay=Number(f.measurementPeriodDelay||0),ceiling=Number(f.requiredDuration||60);
    const token=generation;
    const icon=(symbol,label)=>'<span class="transport-symbol" aria-hidden="true">'+symbol+'</span><span class="transport-label">'+label+'</span>';
    player.innerHTML='<section class="movie-card"><div class="movie-stage"><video playsinline preload="auto" aria-label="GROUP study movie" src="'+esc(source)+'"></video><div class="movie-overlay"><div><h2>'+(movieIndex===0?'The study starts now':'Ready?')+'</h2>'+(movieIndex===0?'<p>Start when your baby is looking at the screen.</p>':'')+'<button type="button" data-play aria-label="Start movie">'+icon('▶','Start')+'</button></div></div></div><p class="movie-status" role="status"></p><p class="movie-keyboard-reminder">Press <kbd>P</kbd> to pause</p><div class="movie-actions"><button type="button" data-replay aria-label="Replay current movie from the beginning">'+icon('↻','Replay')+'</button><button type="button" data-pause aria-label="Pause movie">'+icon('Ⅱ','Pause')+'</button></div></section>';
    const video=player.querySelector('video'),overlay=player.querySelector('.movie-overlay'),status=player.querySelector('.movie-status'),pauseButton=player.querySelector('[data-pause]');
    let running=false,paused=false,timer=null,disposed=false,attempt=0;
    function requestFullscreen(){player.classList.add('study-immersive');if(!document.fullscreenElement&&player.requestFullscreen)player.requestFullscreen().catch(()=>{});}
    function play(){
      if(disposed)return;
      requestFullscreen();clearTimeout(timer);attempt++;const playAttempt=attempt;
      running=false;paused=false;video.pause();video.currentTime=0;
      pauseButton.innerHTML=icon('Ⅱ','Pause');pauseButton.setAttribute('aria-label','Pause movie');
      status.classList.remove('is-error');status.textContent='';overlay.hidden=true;running=true;
      const result=video.play();
      if(result&&result.catch)result.catch(()=>{
        if(disposed||playAttempt!==attempt)return;
        running=false;overlay.hidden=false;overlay.firstElementChild.innerHTML='<h2>Ready to continue?</h2><button type="button" data-retry aria-label="Start movie">'+icon('▶','Start')+'</button>';
        overlay.querySelector('[data-retry]').onclick=play;
      });
    }
    function nextMovie(){
      if(disposed)return;clearTimeout(timer);running=false;attempt++;video.pause();
      movieIndex++;
      if(movieIndex>=list.length){movieIndex=0;move(1);}
      else{show(index);player.querySelector('[data-play]')?.click();}
    }
    function pause(){
      if(disposed||(!running&&!paused))return;
      clearTimeout(timer);attempt++;running=false;paused=true;video.pause();
      pauseButton.innerHTML=icon('▶','Restart');pauseButton.setAttribute('aria-label','Restart paused movie from the beginning');
      overlay.hidden=false;overlay.firstElementChild.innerHTML='<h2>Paused</h2><p>Continuing restarts this movie.</p><button type="button" data-resume aria-label="Restart movie from the beginning">'+icon('▶','Restart')+'</button>';
      overlay.querySelector('[data-resume]').onclick=play;
    }
    video.onended=()=>{
      if(disposed||!running)return;
      if(!controlled)nextMovie();
      else timer=setTimeout(()=>{if(!disposed&&running&&generation===token)nextMovie();},Math.max(0,ceiling-delay)*1000);
    };
    video.onerror=()=>{
      if(disposed)return;attempt++;running=false;clearTimeout(timer);overlay.hidden=false;
      overlay.firstElementChild.innerHTML='<h2>Movie could not load</h2><button type="button" data-retry aria-label="Retry movie">'+icon('↻','Try again')+'</button>';
      overlay.querySelector('[data-retry]').onclick=()=>{video.load();play();};
    };
    function key(e){
      if(e.key==='Escape'){player.classList.remove('study-immersive');if(document.fullscreenElement===player)document.exitFullscreen?.().catch(()=>{});return;}
      if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)&&e.key.toLowerCase()!=='p'||e.repeat)return;
      if((e.code==='Space'||e.key===' ')&&controlled&&running){
        e.preventDefault();if(video.ended||video.currentTime>=delay)nextMovie();
      }else if(e.key.toLowerCase()==='p'){e.preventDefault();paused?play():pause();}
    }
    function visibility(){if(document.hidden&&running)pause();}
    player.querySelector('[data-play]').onclick=play;
    player.querySelector('[data-replay]').onclick=play;
    pauseButton.onclick=()=>paused?play():pause();
    document.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);
    movieCleanup=()=>{disposed=true;attempt++;clearTimeout(timer);running=false;video.onended=null;video.onerror=null;video.pause();document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility);};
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
