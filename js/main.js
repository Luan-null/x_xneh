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

// Track selection. Audio is enabled only when a real authorized source is supplied.
const list = $('#track-list'), audio = $('#audio'), play = $('#play'), listen = $('#listen'), record = $('#record'), note = $('#audio-note'), wave = $('.wave'), seek = $('#seek');
for(let i=0;i<44;i++){const bar=document.createElement('i');bar.style.setProperty('--height', (6+Math.round(23*Math.abs(Math.sin(i*2.13)*Math.sin(i*.32))))+'px');bar.style.setProperty('--delay',(i%8)*-0.06+'s');wave.append(bar)}
let tracks=[], selected=0;
function selectTrack(index) {
  if(!tracks.length)return;
  selected=(index+tracks.length)%tracks.length;
  const track=tracks[selected];
  audio.pause(); audio.removeAttribute('src'); audio.load();
  $('#now-title').textContent=track.title;
  $$('.track-row',list).forEach((row,i)=>{row.classList.toggle('selected',i===selected);row.setAttribute('aria-pressed',String(i===selected));});
  if(track.url)listen.href=track.url;else listen.removeAttribute('href');listen.textContent='Ver prévia ↗';
  const canPlay=Boolean(track.audio);
  play.hidden=!canPlay;listen.hidden=canPlay||!track.url;$('#audio-progress').hidden=!canPlay;
  if(canPlay){audio.src=track.audio; note.textContent='Toque para ouvir.';seek.value='0';$('#elapsed').textContent='0:00';$('#duration').textContent='0:00';}
  else note.textContent=track.url?'Ouça a prévia na publicação original.':'Prévia em preparação.';
  record.classList.remove('playing');play.textContent='Reproduzir';
}
function mountTracks(data) {
  tracks=data.filter(track=>track && typeof track.title==='string');
  tracks.forEach((track,index)=>{
    const button=document.createElement('button');button.type='button';button.className='track-row';button.setAttribute('aria-pressed','false');
    const img=document.createElement('img');img.src=track.image;img.alt='';img.loading='lazy';
    const text=document.createElement('span');const title=document.createElement('strong');title.textContent=track.title;const category=document.createElement('small');category.textContent=track.category||'Prévia';text.append(title,category);
    const arrow=document.createElement('b');arrow.textContent='→';arrow.setAttribute('aria-hidden','true');button.append(img,text,arrow);button.addEventListener('click',()=>selectTrack(index));list.append(button);
  });
  selectTrack(0);
}
fetch('./data/tracks.json').then(response=>{if(!response.ok)throw Error('catálogo indisponível');return response.json()}).then(mountTracks).catch(()=>{list.textContent='Não foi possível carregar as faixas.';$('#previous').disabled=true;$('#next').disabled=true;});
$('#previous').addEventListener('click',()=> selectTrack(selected-1));
$('#next').addEventListener('click',()=> selectTrack(selected+1));
play.addEventListener('click',()=>{if(audio.paused){audio.play().catch(()=>{note.textContent='Não foi possível reproduzir esta faixa.';});}else audio.pause();});
audio.addEventListener('play',()=>{record.classList.add('playing');play.textContent='Pausar';note.textContent='Reprodução em andamento.'});
audio.addEventListener('pause',()=>{record.classList.remove('playing');play.textContent='Reproduzir';});
audio.addEventListener('ended',()=>selectTrack(selected+1));
audio.addEventListener('error',()=>{if(audio.getAttribute('src')){note.textContent='Não foi possível carregar o áudio.';record.classList.remove('playing');listen.hidden=!tracks[selected]?.url;}});
const formatTime=(n)=>Number.isFinite(n)?Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0'):'0:00';
function updateTime(){if(!Number.isFinite(audio.duration)||audio.duration<=0)return;$('#elapsed').textContent=formatTime(audio.currentTime);$('#duration').textContent=formatTime(audio.duration);seek.value=String(100*audio.currentTime/audio.duration);}
audio.addEventListener('loadedmetadata',updateTime);audio.addEventListener('timeupdate',updateTime);
seek.addEventListener('input',()=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(seek.value)/100*audio.duration;});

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
