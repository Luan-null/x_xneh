'use strict';
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Gift entry is a separate route-like experience, intentionally not a private page.
const gift = $('#gift');
const website = $('#website');
if (document.documentElement.classList.contains('gift-mode')) {
  gift.hidden = false;
  website.inert = true;
  document.title = 'Para você — X_XNEH';
}
$('#enter-site').addEventListener('click', () => {
  gift.hidden = true;
  document.documentElement.classList.remove('gift-mode');
  website.inert = false;
  const url = new URL(location.href);
  url.searchParams.delete('gift');
  url.hash = 'inicio';
  history.replaceState(null, '', url);
  document.title = 'X_XNEH — Seven City Underground';
  window.scrollTo({top:0, behavior:'auto'});
  $('#header .brand').focus({preventScroll:true});
});

// Menu and active navigation.
const toggle = $('.menu-toggle');
const nav = $('#primary-nav');
function closeMenu() { toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label','Abrir menu'); nav.classList.remove('open'); }
toggle.addEventListener('click', () => {
  if (toggle.getAttribute('aria-expanded') === 'true') return closeMenu();
  toggle.setAttribute('aria-expanded', 'true'); toggle.setAttribute('aria-label','Fechar menu'); nav.classList.add('open');
});
$$('#primary-nav a').forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) {closeMenu();toggle.focus();} });
document.addEventListener('click', e => {if (!e.target.closest('#header') && nav.classList.contains('open')) closeMenu();});
const sections = $$('main section');
const links = $$('#primary-nav a');
let scrollQueued = false;
function updateActive() {
  scrollQueued=false;
  const threshold = Math.min(innerHeight*.38, 220);
  let current = sections[0].id;
  for (const section of sections) if (section.getBoundingClientRect().top <= threshold) current = section.id;
  for (const link of links) {
    const active=link.hash === '#'+current;
    link.classList.toggle('active', active);
    if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(updateActive)}},{passive:true});
addEventListener('resize',updateActive,{passive:true});
updateActive();

if ('IntersectionObserver' in window && !reducedMotion) {
  document.documentElement.classList.add('enhanced');
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}
  }),{threshold:0.05});
  $$('.reveal').forEach(el=>observer.observe(el));
}

// A local audio file can be used when supplied. Otherwise use TikTok's official player.
const list = $('#track-list'), otherList = $('#other-track-list'), otherPreviews = $('#other-previews'), audio = $('#audio'), play = $('#play'), listen = $('#listen'), record = $('#record'), note = $('#audio-note'), wave = $('.wave'), seek = $('#seek');
const previewPlay = $('#preview-play'), sourceLink = $('#source-link'), previewDialog = $('#preview-dialog'), previewRecord = $('#preview-record'), frameSlot = $('#preview-frame-slot'), previewStatus = $('#preview-status');
const tiktokOrigin = 'https://www.tiktok.com';
let activeFrame = null, previewTimeout = null, previewTrigger = null;
for(let i=0;i<44;i++){const bar=document.createElement('i');bar.style.setProperty('--height', (6+Math.round(23*Math.abs(Math.sin(i*2.13)*Math.sin(i*.32))))+'px');bar.style.setProperty('--delay',(i%8)*-0.06+'s');wave.append(bar)}
let tracks=[], selected=0;
let pendingSeek=null, seekDragging=false;
const formatTime=(n)=>Number.isFinite(n)?Math.floor(Math.max(0,n)/60)+':'+String(Math.floor(Math.max(0,n)%60)).padStart(2,'0'):'0:00';
seek.step='0.1';
const localAudioMode=new URLSearchParams(location.search).get('teste')==='audio';
const localInput=$('#local-audio-input'), localStatus=$('#local-audio-status'), localSources=new Map();
$('#local-audio-tools').hidden=!localAudioMode;
function matchTitle(value){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');}
localInput.addEventListener('change',()=>{
  const selectedFiles=Array.from(localInput.files||[]);
  if(!selectedFiles.length)return;
  audio.pause();audio.removeAttribute('src');audio.load();
  let count=0;
  for(const file of selectedFiles){
    if(!/\.mp3$/i.test(file.name))continue;
    const title=matchTitle(file.name.replace(/\.mp3$/i,''));
    const track=tracks.find(t=>!t.untitled&&matchTitle(t.title)===title);
    if(!track)continue;
    if(localSources.has(track.postId))URL.revokeObjectURL(localSources.get(track.postId));
    localSources.set(track.postId,URL.createObjectURL(file));count++;
  }
  localStatus.textContent=count?localSources.size+' prévias locais prontas. Nenhum arquivo foi enviado.':'Não encontrei arquivos com os nomes das faixas.';
  selectTrack(selected);
});
function audioSource(track){return localSources.get(track.postId)||track.audio;}
window.addEventListener('pagehide',event=>{if(!event.persisted){for(const url of localSources.values())URL.revokeObjectURL(url);}});
function embeddedId(track){
  // IDs are strings to preserve all digits of the TikTok video ID.
  return track && typeof track.postId==='string' && /^\d{15,25}$/.test(track.postId) ? track.postId : null;
}
function setPreviewPlaying(playing){
  previewRecord.classList.toggle('playing',playing);
  record.classList.toggle('playing',playing);
}
function clearPreview(){
  clearTimeout(previewTimeout);
  if(activeFrame){activeFrame.remove();activeFrame=null;}
  setPreviewPlaying(false);
}
function openPreview(){
  const track=tracks[selected], id=embeddedId(track);
  if(!id||!track.url)return;
  clearPreview();
  audio.pause();
  previewTrigger=document.activeElement;
  $('#preview-title').textContent=track.title;
  $('#preview-source').href=track.url;
  previewStatus.textContent='Carregando o player do TikTok…';
  const frame=document.createElement('iframe');
  frame.title='Prévia de '+track.title+' no TikTok';
  frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.allowFullscreen=true;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.src=tiktokOrigin+'/player/v1/'+id+'?controls=1&autoplay=0&loop=0&rel=0';
  activeFrame=frame;
  frameSlot.replaceChildren(frame);
  previewDialog.showModal();
  $('.preview-close').focus();
  previewTimeout=setTimeout(()=>{
    if(activeFrame===frame)previewStatus.textContent='Se o player não carregar, abra a publicação original.';
  },9000);
}
previewPlay.addEventListener('click',openPreview);
$('.preview-close').addEventListener('click',()=>previewDialog.close());
previewDialog.addEventListener('click',e=>{if(e.target===previewDialog)previewDialog.close();});
previewDialog.addEventListener('close',()=>{clearPreview();previewTrigger?.focus({preventScroll:true});});
window.addEventListener('message',event=>{
  if(!activeFrame||event.origin!==tiktokOrigin||event.source!==activeFrame.contentWindow)return;
  const message=event.data;
  if(!message||message['x-tiktok-player']!==true)return;
  if(message.type==='onPlayerReady'){
    clearTimeout(previewTimeout);previewStatus.textContent='Aperte play no vídeo para ouvir.';
  }else if(message.type==='onStateChange'){
    const state=Number(message.value);
    setPreviewPlaying(state===1);
    if(state===1){clearTimeout(previewTimeout);previewStatus.textContent='Reproduzindo prévia. Se estiver sem som, ative o alto-falante no player.';}
    else if(state===2)previewStatus.textContent='Prévia pausada.';
    else if(state===0)previewStatus.textContent='Prévia concluída.';
    else if(state===3)previewStatus.textContent='Carregando…';
  }else if(message.type==='onPlayerError'||message.type==='onError'){
    clearTimeout(previewTimeout);setPreviewPlaying(false);
    previewStatus.textContent='Se não reproduzir aqui, abra a publicação original.';
  }
});
function selectTrack(index, follow=false) {
  if(!tracks.length)return;
  if(previewDialog.open)previewDialog.close();
  selected=(index+tracks.length)%tracks.length;
  const track=tracks[selected];
  pendingSeek=null;seekDragging=false;
  audio.pause(); audio.removeAttribute('src'); audio.load();
  $('#now-title').textContent=track.title;
  $$('.track-row', $('.track-panel')).forEach(row=>{
    const active=Number(row.dataset.index)===selected;
    row.classList.toggle('selected',active);row.setAttribute('aria-pressed',String(active));
  });
  if(track.untitled)otherPreviews.open=true;
  if(follow){
    const row=$('.track-row.selected'), scroll=$('.track-scroll');
    if(row&&scroll){
      const r=row.getBoundingClientRect(), s=scroll.getBoundingClientRect();
      if(r.bottom>s.bottom)scroll.scrollTop+=r.bottom-s.bottom+8;
      if(r.top<s.top)scroll.scrollTop-=s.top-r.top+8;
    }
  }
  if(track.url){listen.href=track.url;sourceLink.href=track.url;sourceLink.textContent='Publicação original ↗';}else{listen.removeAttribute('href');sourceLink.removeAttribute('href');}
  sourceLink.hidden=!track.url;
  const src=audioSource(track), canPlay=Boolean(src), canEmbed=Boolean(embeddedId(track)&&track.url);
  play.hidden=!canPlay;previewPlay.hidden=canPlay||!canEmbed;listen.hidden=canPlay||canEmbed||!track.url;$('#audio-progress').hidden=!canPlay;$('#audio-volume').hidden=!canPlay;
  if(canPlay){audio.preload='metadata';audio.src=src;audio.load();note.textContent='Toque para ouvir.';seek.value='0';seek.setAttribute('aria-valuetext','0:00');$('#elapsed').textContent='0:00';$('#duration').textContent=track.duration?formatTime(track.duration):'0:00';}
  else note.textContent=canEmbed?'Prévia na publicação original do TikTok.':track.url?'Ouça na publicação original.':'Prévia em preparação.';
  record.classList.remove('playing');play.textContent='Reproduzir';
}
function mountTracks(data) {
  tracks=data.filter(track=>track && typeof track.title==='string');
  for(const [index,track] of tracks.entries()){
    const button=document.createElement('button');button.type='button';button.className='track-row';button.dataset.index=String(index);button.setAttribute('aria-pressed','false');
    const img=document.createElement('img');img.src=track.image;img.alt='';img.loading='lazy';
    const text=document.createElement('span');const title=document.createElement('strong');title.textContent=track.title;const category=document.createElement('small');category.textContent=track.category||'Prévia';text.append(title,category);
    const arrow=document.createElement('b');arrow.textContent='→';arrow.setAttribute('aria-hidden','true');button.append(img,text,arrow);button.addEventListener('click',()=>selectTrack(index));(track.untitled?otherList:list).append(button);
  }
  otherPreviews.hidden=!tracks.some(track=>track.untitled);
  localInput.disabled=false;
  selectTrack(0);
}
fetch('./data/tracks.json').then(response=>{if(!response.ok)throw Error('catálogo indisponível');return response.json()}).then(mountTracks).catch(()=>{list.textContent='Não foi possível carregar as faixas.';$('#previous').disabled=true;$('#next').disabled=true;});
$('#previous').addEventListener('click',()=> selectTrack(selected-1,true));
$('#next').addEventListener('click',()=> selectTrack(selected+1,true));
// Real frequency visualizer; gracefully retain the CSS animation if unsupported.
let audioContext=null, analyser=null, spectrum=null, animationId=null;
const bars=$$('i',wave);
function startVisualizer(){
  if(reducedMotion)return;
  const AudioContextImpl=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextImpl)return;
  try{
    if(!audioContext){
      audioContext=new AudioContextImpl();
      const source=audioContext.createMediaElementSource(audio);
      analyser=audioContext.createAnalyser();analyser.fftSize=256;analyser.smoothingTimeConstant=.72;
      source.connect(analyser);analyser.connect(audioContext.destination);
      spectrum=new Uint8Array(analyser.frequencyBinCount);
    }
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  }catch(_error){return;}
}
function animateSpectrum(){
  if(!analyser||!spectrum||audio.paused){wave.classList.remove('reactive');return;}
  analyser.getByteFrequencyData(spectrum);
  wave.classList.add('reactive');
  for(let i=0;i<bars.length;i++){
    const bin=Math.min(spectrum.length-1,Math.floor(Math.pow(i/(bars.length-1),1.65)*(spectrum.length-1)));
    bars[i].style.setProperty('--level',String(.1+.9*(spectrum[bin]/255)));
  }
  animationId=requestAnimationFrame(animateSpectrum);
}
function stopSpectrum(){if(animationId!==null)cancelAnimationFrame(animationId);animationId=null;wave.classList.remove('reactive');}
play.addEventListener('click',()=>{
  if(audio.paused){applyPendingSeek(true);startVisualizer();audio.play().catch(()=>{note.textContent='Não foi possível reproduzir esta faixa.';});}
  else audio.pause();
});
audio.addEventListener('playing',()=>{stopSpectrum();animateSpectrum();});
audio.addEventListener('waiting',stopSpectrum);
audio.addEventListener('pause',stopSpectrum);
audio.addEventListener('ended',stopSpectrum);
$('#volume').addEventListener('input',e=>{audio.volume=Number(e.target.value)/100;});
audio.addEventListener('play',()=>{record.classList.add('playing');play.textContent='Pausar';note.textContent='Reprodução em andamento.'});
audio.addEventListener('pause',()=>{if(!previewDialog.open)record.classList.remove('playing');play.textContent='Reproduzir';});
audio.addEventListener('ended',()=>selectTrack(selected+1));
audio.addEventListener('error',()=>{if(audio.getAttribute('src')){note.textContent='Não foi possível carregar o áudio. Tente a publicação original.';record.classList.remove('playing');play.hidden=true;previewPlay.hidden=!embeddedId(tracks[selected]);listen.hidden=Boolean(embeddedId(tracks[selected]))||!tracks[selected]?.url;}});
// Timeline: allow selection before playback, including while metadata is loading.
function knownDuration(){
  const actual=audio.duration;
  return Number.isFinite(actual)&&actual>0?actual:(Number(tracks[selected]?.duration)||0);
}
function setTimeline(fraction,duration){
  const value=Math.max(0,Math.min(1,fraction));
  seek.value=String(value*100);
  const position=formatTime(value*duration);
  $('#elapsed').textContent=position;
  $('#duration').textContent=formatTime(duration);
  seek.setAttribute('aria-valuetext',position+' de '+formatTime(duration));
}
function applyPendingSeek(allowEstimated=false){
  if(pendingSeek===null||!audio.getAttribute('src'))return false;
  const ready=audio.readyState>=1&&Number.isFinite(audio.duration)&&audio.duration>0;
  if(!ready&&!allowEstimated)return false;
  const duration=ready?audio.duration:knownDuration();
  if(!(duration>0))return false;
  const target=Math.min(Math.max(0,duration-.025),pendingSeek*duration);
  try{
    audio.currentTime=target;
    // Keep the requested fraction until actual metadata exists; then seek precisely.
    if(ready)pendingSeek=null;
    return ready;
  }catch(_error){return false;}
}
function updateTime(){
  const duration=knownDuration();
  if(!(duration>0))return;
  $('#duration').textContent=formatTime(duration);
  // Native timeupdate events must not pull the slider back while dragging.
  if(seekDragging||pendingSeek!==null||audio.seeking)return;
  setTimeline(audio.currentTime/duration,duration);
}
function seekInput(){
  if(!audio.getAttribute('src'))return;
  pendingSeek=Math.max(0,Math.min(1,Number(seek.value)/100));
  setTimeline(pendingSeek,knownDuration());
  // Clicks and keyboard input commit immediately. A pointer drag commits on release.
  if(!seekDragging)applyPendingSeek();
}
function finishSeek(){
  if(!seekDragging)return;
  seekDragging=false;
  if(pendingSeek!==null)applyPendingSeek();
}
seek.addEventListener('pointerdown',()=>{seekDragging=true;});
seek.addEventListener('input',seekInput);
seek.addEventListener('change',()=>{seekInput();finishSeek();});
window.addEventListener('pointerup',finishSeek,{passive:true});
window.addEventListener('pointercancel',finishSeek,{passive:true});
seek.addEventListener('blur',finishSeek);
audio.addEventListener('loadedmetadata',()=>{applyPendingSeek();updateTime();});
audio.addEventListener('durationchange',()=>{applyPendingSeek();updateTime();});
audio.addEventListener('canplay',()=>{applyPendingSeek();updateTime();});
audio.addEventListener('seeked',()=>{applyPendingSeek();updateTime();});
audio.addEventListener('timeupdate',updateTime);

// Accessible gallery filtering and lightbox.
const filterButtons=$$('.filters button'), cards=$$('.gallery-card'), viewer=$('#viewer');
let activeCards=cards, currentImage=0, lastFocus=null;
filterButtons.forEach(button=>button.addEventListener('click',()=>{
  const value=button.dataset.filter;
  filterButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  cards.forEach(card=>{card.hidden=value!=='all'&&card.dataset.category!==value;});
  activeCards=cards.filter(card=>!card.hidden);
}));
function showImage(index){
  if(!activeCards.length)return;
  currentImage=(index+activeCards.length)%activeCards.length;
  const card=activeCards[currentImage];
  $('#viewer-image').src=card.dataset.image;$('#viewer-image').alt=$('img',card).alt;$('#viewer-caption').textContent=card.dataset.title;
  $('#viewer-prev').disabled=activeCards.length<2;$('#viewer-next').disabled=activeCards.length<2;
}
cards.forEach(card=>card.addEventListener('click',()=>{lastFocus=card;showImage(activeCards.indexOf(card));viewer.showModal();$('.viewer-close').focus();}));
$('.viewer-close').addEventListener('click',()=>viewer.close());
$('#viewer-next').addEventListener('click',()=>showImage(currentImage+1));
$('#viewer-prev').addEventListener('click',()=>showImage(currentImage-1));
viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
viewer.addEventListener('keydown',e=>{if(e.key==='ArrowRight')showImage(currentImage+1);if(e.key==='ArrowLeft')showImage(currentImage-1);});
viewer.addEventListener('close',()=>lastFocus?.focus({preventScroll:true}));
