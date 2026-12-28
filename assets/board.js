/* محرّك السبورة التفاعلية: MRBoard(element, {scenes, audio, words}). كل مشهد: {t,say,items?,kind,max(i),frame(i,step)} */
(function(){'use strict';
var RM=matchMedia('(prefers-reduced-motion: reduce)');
window.MRBoard=function(el,cfg){
 var S=cfg.scenes,s=0,it=0,st=0,tm=0,playing=false,done=S.map(function(){return {}}),ended=false,et=0,au=null,W=cfg.words;
 function g(){return window.gsap&&!RM.matches}
 el.insertAdjacentHTML('beforeend','<div class="bd-sc" role="group" aria-label="مشاهد السبورة"></div><div class="bd-w"><div class="bd-b"><div class="bd-t"></div><button type="button" class="bd-go"></button><div class="bd-i"></div><div class="bd-st"></div><div class="bd-c"></div></div></div><p class="bd-cm" aria-live="polite" aria-atomic="true"></p><p class="bd-hp">يتوقف العرض بعد كل خطوة. الزر المضيء للمتابعة، و«تشغيل» لعرض المشهد كاملًا.</p><div class="bd-ct"><button type="button" class="p" data-c="play">▶ تشغيل</button><button type="button" data-c="next">خطوة ←</button><button type="button" data-c="prev">→ رجوع</button><button type="button" data-c="again">↻ إعادة</button><span class="sp"></span><button type="button" data-c="snd" hidden>🔊 الصوت</button><button type="button" data-c="full">⛶ ملء الشاشة</button></div>');
 var q=function(c){return el.querySelector(c)},w=q('.bd-w'),b=q('.bd-b'),I=q('.bd-i'),T=q('.bd-st'),C=q('.bd-c'),M=q('.bd-cm'),N=q('.bd-sc'),mute=false,GO=q('.bd-go'),NX=q('[data-c=next]');
 GO.onclick=function(){stop();next()};
 S.forEach(function(x,k){var e=document.createElement('button');e.type='button';e.textContent=(k+1).toLocaleString('ar-EG')+'. '+x.t;e.onclick=function(){stop();open(k)};N.appendChild(e)});
 if(cfg.voice)q('[data-c=snd]').hidden=false;
 function n(){return S[s].items?S[s].items.length:1}
 function mx(){return S[s].max(it)}
 function say(t,c,v){C.className='bd-c'+(c?' '+c:'')+(t.replace(/[\u064B-\u0652]/g,'').length>78?' sm':'');C.textContent=t;M.textContent=v||t}
 var vq=[],vend=null;
 function hf(t){var v=5381;for(var i=0;i<t.length;i++)v=((v*33)^t.charCodeAt(i))>>>0;return ('0000000'+v.toString(16)).slice(-8)+'.mp3'}
 function hush(){vq=[];vend=null;if(au){au.onended=au.onerror=null;au.pause();au=null}}
 function vnext(){if(!vq.length){au=null;var f=vend;vend=null;if(f)f();ready();return}
  var a=au=new Audio(cfg.voice+hf(vq.shift())),d=0,g=function(){if(!d&&au===a){d=1;vnext()}};a.onended=a.onerror=g;a.play().catch(g)}
 function voice(t,add){if(mute||!cfg.voice){if(!add)hush();return}t=[].concat(t).filter(Boolean);if(add&&au){vq=vq.concat(t);return}hush();vq=t;vnext()}
 function draw(an){
  var x=S[s],f=x.frame(it,st);ended=false;clearTimeout(et);el.classList.remove('rdy','end');
  if(window.gsap)gsap.killTweensOf(T.querySelectorAll('*'));
  q('.bd-t').textContent='المشهد '+(s+1).toLocaleString('ar-EG')+' من '+S.length.toLocaleString('ar-EG')+': '+x.t;
  [].forEach.call(N.children,function(e,k){e.setAttribute('aria-pressed',k===s);var all=S[k].items?S[k].items.length:1;e.classList.toggle('dn',Object.keys(done[k]).length>=all)});
  if(I.dataset.s!=s){I.dataset.s=s;I.innerHTML='';if(x.items&&!x.list)x.items.forEach(function(d,k){var e=document.createElement('button');e.type='button';e.className='bd-it';e.innerHTML=d.i+'<span>'+d.l+'</span>';e.onclick=function(){pick(k)};I.appendChild(e)})}
  var cu=N.children[s];if(N.scrollWidth>N.clientWidth)N.scrollLeft+=cu.getBoundingClientRect().right-N.getBoundingClientRect().right;
  [].forEach.call(I.children,function(e,k){e.setAttribute('aria-pressed',k===it&&st>0);e.classList.toggle('sn',!!done[s][k])});
  T.innerHTML=f.h||'';say(f.c||'',f.k,f.v);if(an)voice(f.v||f.c);
  if(x.hide)[].forEach.call(I.children,function(e,k){e.lastChild.textContent=done[s][k]||(k===it&&st>1)?x.items[k].l:'؟'});
  [].forEach.call(T.querySelectorAll('[data-pick]'),function(e){e.onclick=function(){x.jump?(stop(),st=+e.dataset.pick,draw(true)):pick(+e.dataset.pick)}});
  [].forEach.call(T.querySelectorAll('[data-ch]'),function(e){e.onclick=function(){stop();if(e.dataset.ch==='1'){st=mx();draw(true);say(W.ok+' '+S[s].frame(it,st).c,'ok');voice([W.ok,S[s].frame(it,st).c])}else{say(x.hint,'no');voice(x.hint);if(g())gsap.fromTo(e,{x:-10},{x:0,duration:.35,ease:'elastic.out(1,.3)'})}}});
  var fin=0;if(st>=mx()){done[s][it]=1;var a=S.every(function(y,k){return Object.keys(done[k]).length>=(y.items?y.items.length:1)});if(a&&an&&!el.dataset.fin){el.dataset.fin=1;fin=1}}
  if(an&&f.a&&g())f.a(T);
  cue(f,x);if(!au)ready();
  if(fin)setTimeout(function(){var z=function(){et=setTimeout(showEnd,1400)};if(au)vend=z;else z()},50);
 }
 // إشارة المتابعة: تضيء بعد انتهاء الكلام، ونصها يصف ما يأتي
 function cue(f,x){var last=st>=mx()&&it>=n()-1,t=!last?((f.h||'').indexOf('data-ch=')>0||(x.hide&&st%2)?'لمعرفة الجواب ←':'للمتابعة ←'):s<S.length-1?'المشهد التالي ←':'إنهاء العرض ←';GO.textContent=t;NX.textContent=t}
 function ready(){el.classList.toggle('rdy',!playing&&!ended)}
 function showEnd(){stop();ended=true;el.classList.remove('rdy');el.classList.add('end');q('.bd-t').textContent='';NX.textContent='↻ من البداية';
  T.innerHTML='<div class="bd-df bd-fn"><h4>انتهى العرض</h4><p>'+W.end+'</p><div class="bd-ch"><button type="button" data-e="0">↻ من البداية</button>'+(cfg.after?'<button type="button" data-e="1">'+cfg.after[1]+' ↓</button>':'')+'</div></div>';
  [].forEach.call(T.querySelectorAll('[data-e]'),function(e){e.onclick=function(){if(e.dataset.e==='0'){open(0);return}if(el.classList.contains('fs'))full();var h=document.querySelector(cfg.after[0]);if(h)setTimeout(function(){h.scrollIntoView({behavior:RM.matches?'auto':'smooth'})},120)}});
  say('');M.textContent='انتهى العرض. '+W.end;voice(W.end);if(g())gsap.from(T.querySelectorAll('.bd-fn>*'),{opacity:0,y:24,stagger:.15,duration:.45,ease:'power2.out'})}
 function pick(k){stop();it=k;st=1;draw(true)}
 function open(k,quiet){s=k;it=0;st=0;draw(true)}
 function next(){if(ended){open(0);return true}if(st<mx())st++;else if(it<n()-1){it++;st=1}else if(s<S.length-1){open(s+1);return true}else{showEnd();return true}draw(true);return true}
 function prev(){if(ended){draw(false);return}if(st>1||(st&&!it))st--;else if(it){it--;st=mx()}else if(s){s--;it=n()-1;st=mx()}draw(false)}
 function stop(){playing=false;clearTimeout(tm);hush();q('[data-c=play]').textContent='▶ تشغيل';ready()}
 function tick(){if(!playing)return;var end=st>=mx()&&it>=n()-1;if(end){if(s===S.length-1)showEnd();else stop();return}next();wait()}
 function wait(){var t=M.textContent.replace(/[\u064B-\u0652]/g,'').length;clearTimeout(tm);if(au){var o=vend;vend=function(){if(o)o();if(playing)tm=setTimeout(tick,650)}}else tm=setTimeout(tick,Math.max(2400,t*62))}
 function play(){if(ended)s=0;if(ended||(st>=mx()&&it>=n()-1)){it=0;st=0;draw(true)}playing=true;el.classList.remove('rdy');q('[data-c=play]').textContent='❚❚ إيقاف';if(!st){voice(S[s].frame(it,0).v||S[s].frame(it,0).c);wait()}else tick()}
 el.querySelector('.bd-ct').addEventListener('click',function(e){var c=e.target.closest('button');if(!c)return;c=c.dataset.c;
  if(c==='play')playing?stop():play();else if(c==='next'){stop();next()}else if(c==='prev'){stop();prev()}else if(c==='again'){stop();open(ended?0:s,true)}
  else if(c==='snd'){mute=!mute;e.target.closest('button').textContent=mute?'🔇 الصوت':'🔊 الصوت';if(mute){var r=playing;hush();if(r)wait()}}
  else full()});
 function full(){var on=!el.classList.contains('fs');el.classList.toggle('fs',on);document.documentElement.style.overflow=on?'hidden':'';if(on&&el.requestFullscreen)el.requestFullscreen().catch(function(){});if(!on&&document.fullscreenElement)document.exitFullscreen();lab();fit()}
 function lab(){q('[data-c=full]').textContent=el.classList.contains('fs')?'✕ خروج':'⛶ ملء الشاشة'}
 document.addEventListener('fullscreenchange',function(){if(!document.fullscreenElement&&el.classList.contains('fs')){el.classList.remove('fs');document.documentElement.style.overflow='';lab();fit()}});
 document.addEventListener('keydown',function(e){if(!el.classList.contains('fs')&&!w.contains(document.activeElement))return;var k=e.key;
  if(k==='ArrowLeft'||k==='PageDown'){stop();next()}else if(k==='ArrowRight'||k==='PageUp'){stop();prev()}else if(k==='Escape'&&el.classList.contains('fs')){full();return}else return;e.preventDefault()});
 function fit(){var fs=el.classList.contains('fs');w.style.width='';if(fs){var o=[].reduce.call(el.children,function(a,c){return c===w?a:a+c.offsetHeight+18},24),W2=Math.min(el.clientWidth-24,(innerHeight-o)*16/9);w.style.width=Math.max(280,W2)+'px'}else w.style.width='100%';
  var k=w.clientWidth/1280;b.style.transform='scale('+k+')';w.style.height=720*k+w.offsetHeight-w.clientHeight+'px'}
 new ResizeObserver(fit).observe(el);addEventListener('resize',fit);fit();
 if(RM.matches){st=mx()}draw(false);
 var API={lines:function(){var o=[],f;S.forEach(function(x,a){for(var i=0;i<(x.items?x.items.length:1);i++)for(var t=0;t<=x.max(i);t++){f=x.frame(i,t);f=f.v||f.c;if(f&&!o.some(function(y){return y[1]===f}))o.push([x.t,f])}if(x.hint)o.push([x.t,x.hint])});return o.concat([['عام',W.ok],['عام',W.end]])},go:function(a,i,t){stop();s=a;it=i;st=t;draw(false)}};
 // حفظ أصوات الدرس على الجهاز مرة واحدة عند فتحه (قاعدة 0.4)، ويُترك لمن فعّل توفير البيانات
 if(cfg.voice&&'serviceWorker' in navigator&&!(navigator.connection&&navigator.connection.saveData)){var KY='bdv:'+location.pathname+':'+(cfg.ver||1),dn=0;try{dn=localStorage.getItem(KY)}catch(e){}
  if(!dn)navigator.serviceWorker.ready.then(function(){setTimeout(function(){if(!navigator.serviceWorker.controller)return;var L=API.lines().map(function(x){return cfg.voice+hf(x[1])});
   (function nx(){if(!L.length){try{localStorage.setItem(KY,1)}catch(e){}return}fetch(L.shift()).then(function(r){return r.ok?r.blob():Promise.reject()}).then(nx).catch(function(){})})()},4000)}).catch(function(){})}
 return API;
};})();
