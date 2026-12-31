/* محرّك السبورة التفاعلية: MRBoard(element, {scenes, audio, words}). كل مشهد: {t,say,items?,kind,max(i),frame(i,step)}
   cfg.flow=true: واجهة مبسطة، يسير العرض وحده ويتوقف عند الوقفات فقط، ومعها خيار التقدم اليدوي؛ المشاهد شريط تقدم.
   إضافات اختيارية: cfg.chapters=[[اسم، أول مشهد]…]، وframe.stop وقفة تدريبية تحل محل السبورة بحجم الشاشة، وframe.ask سؤال جوابه في الخطوة التالية. */
(function(){'use strict';
var RM=matchMedia('(prefers-reduced-motion: reduce)');
window.MRBoard=function(el,cfg){
 var S=cfg.scenes,s=0,it=0,st=0,tm=0,playing=false,done=S.map(function(){return {}}),ended=false,et=0,au=null,W=cfg.words,CH=cfg.chapters,Q=null,again=false,CK='bdc:'+location.pathname,MK=cfg.mark,FL=!!cfg.flow,man=false,begun=false;
 if(FL)try{man=localStorage.getItem('bdm')==='1'}catch(e){}
 function g(){return window.gsap&&!RM.matches}
 el.insertAdjacentHTML('beforeend',''+(CH?'<div class="bd-sc bd-chs" role="group" aria-label="فصول السبورة"></div>':'')+'<div class="bd-sc bd-scn" role="group" aria-label="مشاهد السبورة"></div><div class="bd-w"><div class="bd-b"><div class="bd-t"></div><button type="button" class="bd-go"></button><div class="bd-i"></div><div class="bd-st"></div><div class="bd-c"></div></div></div><div class="bd-q" tabindex="-1" hidden></div><p class="bd-cm" aria-live="polite" aria-atomic="true"></p><p class="bd-hp">يتوقف العرض بعد كل خطوة. الزر المضيء للمتابعة، و«تشغيل» لعرض المشهد كاملًا.</p><div class="bd-ct"><button type="button" class="p" data-c="play">▶ تشغيل</button><button type="button" data-c="next">خطوة ←</button><button type="button" data-c="prev">→ رجوع</button><button type="button" data-c="again">↻ إعادة</button><span class="sp"></span><button type="button" data-c="snd" hidden>🔊 الصوت</button><button type="button" data-c="full">⛶ ملء الشاشة</button></div>');
 if(FL){el.classList.add('flow');var ct=el.querySelector('.bd-ct');ct.innerHTML='<button type="button" class="p" data-c="play"></button><button type="button" class="p" data-c="next"></button><button type="button" data-c="prev">→ السابق</button><button type="button" data-c="rep">↻ أعد الجملة</button><button type="button" data-c="snd" hidden></button><button type="button" data-c="full"></button><button type="button" class="md" data-c="mode"></button>'}
 var q=function(c){return el.querySelector(c)},w=q('.bd-w'),b=q('.bd-b'),I=q('.bd-i'),T=q('.bd-st'),C=q('.bd-c'),M=q('.bd-cm'),N=q('.bd-scn'),HN=q('.bd-chs'),QB=q('.bd-q'),mute=false,GO=q('.bd-go'),NX=q('[data-c=next]');
 GO.onclick=function(e){e.stopPropagation();if(FL&&!man)play();else if(FL&&!begun)go();else{stop();next()}};
 // تشغيل العرض من موضعه: تلقائيًّا، أو نطق الجملة الحالية فقط في التقدم اليدوي
 function go(){dispatchEvent(new CustomEvent('bdplay',{detail:el}));begun=true;el.classList.remove('st0');if(man){draw(true)}else{playing=true;el.classList.remove('rdy');PB();draw(true);if(Q){playing=false;again=true;PB()}else wait()}}
 function PB(){var p=q('[data-c=play]');p.textContent=playing?'❚❚ إيقاف':FL&&begun?'▶ متابعة':'▶ تشغيل'}
 function ui(){if(!FL)return;el.classList.toggle('man',man);el.classList.toggle('st0',!begun);q('[data-c=mode]').textContent='التقدم: '+(man?'يدوي':'تلقائي');q('[data-c=snd]').textContent=mute?'🔇':'🔊';q('[data-c=snd]').setAttribute('aria-label',mute?'تشغيل الصوت':'إيقاف الصوت');PB()}
 S.forEach(function(x,k){var e=document.createElement('button');e.type='button';e.textContent=FL?x.t:(k+1).toLocaleString('ar-EG')+'. '+x.t;e.onclick=function(){stop();if(FL){s=k;it=0;st=0;go()}else open(k)};N.appendChild(e)});
 if(CH)CH.forEach(function(c){var e=document.createElement('button');e.type='button';var z=c[0].split(': ');e.appendChild(mk('small',z[0]));e.appendChild(mk('span',z[1]||''));e.onclick=function(){stop();open(c[1])};HN.appendChild(e)});
 function chap(k){var c=0;if(CH)CH.forEach(function(x,i){if(k>=x[1])c=i});return c}
 if(cfg.voice)q('[data-c=snd]').hidden=false;
 function n(){return S[s].items?S[s].items.length:1}
 function mx(){return S[s].max(it)}
 function say(t,c,v){C.className='bd-c'+(c?' '+c:'')+(t.replace(/[\u064B-\u0652]/g,'').length>(FL?58:78)?' sm':'');if(MK&&!Q)C.innerHTML='<span>'+MK(esc(t))+'</span>';else C.textContent=t;M.textContent=v||t}
 // نص بوسم اختياري للحروف (cfg.mark)، مثل تمييز حروف الزيادة
 function esc(t){return t.replace(/&/g,'&amp;').replace(/</g,'&lt;')}
 function put(e,t){if(MK)e.innerHTML='<span>'+MK(esc(t))+'</span>';else e.textContent=t;return e}
 var vq=[],vend=null;
 function hf(t){var v=5381;for(var i=0;i<t.length;i++)v=((v*33)^t.charCodeAt(i))>>>0;return ('0000000'+v.toString(16)).slice(-8)+'.mp3'}
 function hush(){vq=[];vend=null;if(au){au.onended=au.onerror=null;au.pause();au=null}}
 function vnext(){if(!vq.length){au=null;var f=vend;vend=null;if(f)f();ready();return}
  var tx=vq.shift(),a=au=new Audio(cfg.voice+hf(tx)),d=0,g=function(){if(!d&&au===a){d=1;vnext()}},no=function(){if(FL)setTimeout(g,Math.max(2200,tx.replace(/[\u064B-\u0652]/g,'').length*75));else g()};a.onended=g;a.onerror=no;a.play().catch(no)}
 function voice(t,add){if(mute||!cfg.voice){if(!add)hush();return}t=[].concat(t).filter(Boolean);if(add&&au){vq=vq.concat(t);return}hush();vq=t;vnext()}
 function draw(an){
  var x=S[s],f=x.frame(it,st);ended=false;clearTimeout(et);el.classList.remove('rdy','end');
  if(window.gsap)gsap.killTweensOf(T.querySelectorAll('*'));
  q('.bd-t').textContent=FL?x.t:'المشهد '+(s+1).toLocaleString('ar-EG')+' من '+S.length.toLocaleString('ar-EG')+': '+x.t;
  [].forEach.call(N.children,function(e,k){e.setAttribute('aria-pressed',k===s);var all=S[k].items?S[k].items.length:1;e.classList.toggle('dn',Object.keys(done[k]).length>=all)});
  if(I.dataset.s!=s){I.dataset.s=s;I.innerHTML='';if(x.items&&!x.list)x.items.forEach(function(d,k){var e=document.createElement('button');e.type='button';e.className='bd-it';e.innerHTML=d.i+'<span>'+d.l+'</span>';e.onclick=function(){pick(k)};I.appendChild(e)})}
  var cu=N.children[s];if(N.scrollWidth>N.clientWidth)N.scrollLeft+=cu.getBoundingClientRect().right-N.getBoundingClientRect().right;
  [].forEach.call(I.children,function(e,k){e.setAttribute('aria-pressed',k===it&&st>0);e.classList.toggle('sn',!!done[s][k])});
  if(CH){var cc=chap(s);[].forEach.call(HN.children,function(e,k){e.setAttribute('aria-pressed',k===cc)});[].forEach.call(N.children,function(e,k){e.hidden=chap(k)!==cc})}
  panel(f.stop,an);
  if(!f.stop)T.innerHTML=f.h||'';say(f.c||'',f.k,f.v);if(an)voice(f.v||f.c);
  if(x.hide)[].forEach.call(I.children,function(e,k){e.lastChild.textContent=done[s][k]||(k===it&&st>1)?x.items[k].l:'؟'});
  [].forEach.call(T.querySelectorAll('[data-pick]'),function(e){e.onclick=function(){x.jump?(stop(),st=+e.dataset.pick,draw(true)):pick(+e.dataset.pick)}});
  [].forEach.call(T.querySelectorAll('[data-nx]'),function(e){e.onclick=function(){stop();next()}});
  [].forEach.call(T.querySelectorAll('[data-ch]'),function(e){e.onclick=function(){stop();if(e.dataset.ch==='1'){st=mx();draw(true);say(W.ok+' '+S[s].frame(it,st).c,'ok');voice([W.ok,S[s].frame(it,st).c])}else{say(x.hint,'no');voice(x.hint);if(g())gsap.fromTo(e,{x:-10},{x:0,duration:.35,ease:'elastic.out(1,.3)'})}}});
  var fin=0;if(st>=mx()){done[s][it]=1;var a=S.every(function(y,k){return Object.keys(done[k]).length>=(y.items?y.items.length:1)});if(a&&an&&!FL&&!el.dataset.fin){el.dataset.fin=1;fin=1}}
  if(an&&f.a&&g())f.a(T);
  cue(f,x);if(!au)ready();
  if(fin)setTimeout(function(){var z=function(){et=setTimeout(showEnd,1400)};if(au)vend=z;else z()},50);
 }
 // إشارة المتابعة: تضيء بعد انتهاء الكلام، ونصها يصف ما يأتي
 function cue(f,x){if(FL){GO.textContent=!begun?'▶ ابدأ':man?(f.ask?'الجواب ←':'التالي ←'):'▶ متابعة';NX.textContent=st>=mx()&&s===S.length-1?'إنهاء ←':'التالي ←';return}var last=st>=mx()&&it>=n()-1,t=f.stop&&!f.stop.end?'تخطَّ ←':f.stop&&f.stop.end?'الفصل التالي ←':!last?(f.ask||(f.h||'').indexOf('data-ch=')>0||(x.hide&&st%2)?'لمعرفة الجواب ←':'للمتابعة ←'):s<S.length-1?'المشهد التالي ←':'إنهاء العرض ←';GO.textContent=t;NX.textContent=t}
 function ready(){if(Q||(FL&&!begun)){el.classList.remove('rdy');return}el.classList.toggle('rdy',!playing&&!ended)}
 function showEnd(){stop();panel(null);ended=true;el.classList.remove('rdy');el.classList.add('end');q('.bd-t').textContent='';NX.textContent='↻ من البداية';
  T.innerHTML='<div class="bd-df bd-fn"><h4>'+(cfg.fin||'انتهى العرض')+'</h4><p>'+(W.end||cfg.endt||'')+'</p><div class="bd-ch"><button type="button" data-e="0">↻ من البداية</button>'+(cfg.after?'<button type="button" data-e="1">'+cfg.after[1]+' ↓</button>':'')+(cfg.ends||[]).map(function(x,i){return '<button type="button" data-g="'+i+'">'+x[0]+(FL?'':' ↓')+'</button>'}).join('')+'</div></div>';
  [].forEach.call(T.querySelectorAll('[data-g]'),function(e){e.onclick=function(){if(el.classList.contains('fs'))full();cfg.ends[+e.dataset.g][1]()}});
  [].forEach.call(T.querySelectorAll('[data-e]'),function(e){e.onclick=function(){if(e.dataset.e==='0'){if(FL){s=0;it=0;st=0;go()}else open(0);return}if(el.classList.contains('fs'))full();var h=document.querySelector(cfg.after[0]);if(h)setTimeout(function(){h.scrollIntoView({behavior:RM.matches?'auto':'smooth'})},120)}});
  say('');M.textContent='انتهى العرض. '+W.end;voice(W.end);if(g())gsap.from(T.querySelectorAll('.bd-fn>*'),{opacity:0,y:24,stagger:.15,duration:.45,ease:'power2.out'})}
 // الوقفة التدريبية: لوحة بحجم الشاشة الحقيقي مكان السبورة، بلا علامة ولا وقت
 function mk(t,x,c,f){var e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;if(f){e.type='button';e.onclick=f}return e}
 function panel(p,an){Q=p||null;again=false;el.classList.toggle('ask',!!p);QB.hidden=!p;QB.textContent='';QB.removeAttribute('style');if(!p){if(w.clientWidth)fit();return}
  // السبورة لا يتغير حجمها: السؤال داخلها في الشاشة الضيقة والخيارات تحتها، وفي العريضة تغطيها الوقفة بمقاسها نفسه
  T.innerHTML='<div class="bd-df bd-sq"><p class="k">'+(p.end?'':'سؤال')+'</p><h4></h4><p class="x"></p></div>';T.querySelector('h4').textContent=p.q;if(p.x)put(T.querySelector('.x'),p.x);
  var fb=mk('div','','bd-fb'),ac=mk('div','','bd-ac'),tries=0,ov=false,L=[];fb.setAttribute('aria-live','polite');
  if(p.end){var c=chap(s);QB.appendChild(mk('p',p.q,'bd-qh'));ac.appendChild(mk('button','الفصل التالي ←','go',function(){open(CH[c+1][1])}));
   ac.appendChild(mk('button','أكمل لاحقًا','',function(){try{localStorage.setItem(CK,c+1)}catch(e){}fb.className='bd-fb ok';fb.textContent='حُفظ مكانك. ستبدأ السبورة من «'+CH[c+1][0]+'» عند العودة.'}));
   QB.appendChild(ac);QB.appendChild(fb);pfit();if(an)QB.focus({preventScroll:true});return}
  QB.appendChild(mk('p','سؤال','bd-qk'));QB.appendChild(mk('p',p.q,'bd-qh'));if(p.x)QB.appendChild(put(mk('p','','bd-qx'),p.x));QB.appendChild(mk('p',p.n,'bd-qn'));
  function tell(t,k){fb.className='bd-fb '+(k||'');if(k==='ok'||ov)put(fb,t);else fb.textContent=t;pfit()}
  function fin(shown){ov=true;L.forEach(function(o){o.b.removeAttribute('aria-pressed');if(o.d[1])o.b.classList.add('ok')});tell((shown?'الجواب: ':'إجابة صحيحة! ')+p.r,shown?'hint':'ok');
   if(FL&&!shown&&again){var P0=p;clearTimeout(tm);tm=setTimeout(function(){if(Q===P0&&ov){next();cont()}},Math.max(3500,p.r.length*75))}
   var res=again;ac.textContent='';ac.appendChild(mk('button','متابعة ←','go',function(){clearTimeout(tm);next();if(res)cont()}));
   if(shown){ac.appendChild(mk('button','أعد المشهد','',function(){open(s)}));ac.appendChild(mk('button','جرّب من جديد','',function(){panel(p,true)}))}NX.textContent='للمتابعة ←';pfit();ac.firstChild.focus({preventScroll:true})}
  function miss(h){tries++;if(tries>1)fin(true);else tell(h+' نحاول مرة أخرى.','hint')}
  p.l.forEach(function(row){var R=mk('div','','bd-qr');row.forEach(function(d){var o={d:d,on:false};o.b=mk('button',d[0],'bd-qw',function(){if(ov)return;
   if(p.m){o.on=!o.on;o.b.setAttribute('aria-pressed',o.on)}else if(d[1])fin(false);else miss(d[2])});if(p.m)o.b.setAttribute('aria-pressed','false');R.appendChild(o.b);L.push(o)});QB.appendChild(R)});
  if(p.m)ac.appendChild(mk('button','تحقّق','go',function(){var on=L.filter(function(o){return o.on});if(!on.length){tell('اضغط على الإجابة أولًا.','hint');return}
   var bad=on.filter(function(o){return !o.d[1]})[0];if(bad)miss(bad.d[2]);else if(L.some(function(o){return o.d[1]&&!o.on}))miss(p.p);else fin(false)}));
  ac.appendChild(mk('button','تخطَّ','',function(){var r=again;next();if(r)cont()}));QB.appendChild(fb);QB.appendChild(ac);pfit();if(an)QB.focus({preventScroll:true})}
 // الوقفة بمقاس السبورة: موضعها من موضع السبورة، ويصغر محتواها إن زاد عنها
 function pfit(){if(!Q)return;var nw=w.offsetWidth<640&&innerHeight>520;el.classList.toggle('nr',nw);if(nw){QB.removeAttribute('style');return}
  QB.style.cssText='top:'+w.offsetTop+'px;left:'+w.offsetLeft+'px;width:'+w.offsetWidth+'px;height:'+w.offsetHeight+'px';for(var z=1;z>.5&&QB.scrollHeight>QB.clientHeight+1;)QB.style.setProperty('--s',z=Math.round((z-.04)*100)/100)}
 function pick(k){stop();it=k;st=1;draw(true)}
 function open(k,quiet){begun=true;el.classList.remove('st0');s=k;it=0;st=0;draw(true)}
 function next(){if(ended){open(0);return true}if(st<mx())st++;else if(it<n()-1){it++;st=1}else if(s<S.length-1){open(s+1);return true}else{showEnd();return true}draw(true);return true}
 function prev(){if(ended){draw(false);return}if(st>1||(st&&!it))st--;else if(it){it--;st=mx()}else if(s){s--;it=n()-1;st=mx()}draw(false)}
 function stop(){playing=false;clearTimeout(tm);hush();PB();ready()}
 function tick(){if(!playing)return;var end=st>=mx()&&it>=n()-1;if(FL&&!el.offsetWidth){stop();return}if(end&&(!FL||s===S.length-1)){if(s===S.length-1)showEnd();else stop();return}next();if(Q){playing=false;clearTimeout(tm);PB();again=!Q.end;return}wait()}
 function wait(){var t=M.textContent.replace(/[\u064B-\u0652]/g,'').length;clearTimeout(tm);if(au){var o=vend;vend=function(){if(o)o();if(playing)tm=setTimeout(tick,FL?(S[s].frame(it,st).ask?2600:1100):650)}}else tm=setTimeout(tick,Math.max(2400,t*62))}
 function cont(){if(Q){again=!Q.end;return}if(ended)return;playing=true;el.classList.remove('rdy');PB();wait()}
 function play(){if(FL&&(ended||!begun)){if(ended){s=0;it=0;st=0}go();return}if(FL&&!Q){dispatchEvent(new CustomEvent('bdplay',{detail:el}));playing=true;el.classList.remove('rdy');PB();draw(true);wait();return}if(Q&&!ended){var e=Q.end;next();if(!e)cont();return}if(ended)s=0;if(ended||(st>=mx()&&it>=n()-1)){it=0;st=0;draw(true)}playing=true;el.classList.remove('rdy');PB();if(!st){voice(S[s].frame(it,0).v||S[s].frame(it,0).c);wait()}else tick()}
 el.querySelector('.bd-ct').addEventListener('click',function(e){var c=e.target.closest('button');if(!c)return;c=c.dataset.c;
  if(c==='play')playing?stop():play();else if(c==='next'){stop();if(FL&&!begun)go();else next()}else if(c==='prev'){stop();prev()}else if(c==='again'){stop();open(ended?0:s,true)}
  else if(c==='rep'){if(ended)return;var pl=playing;stop();if(pl||!man)play();else draw(true)}
  else if(c==='mode'){var p0=playing;stop();man=!man;try{localStorage.setItem('bdm',man?'1':'0')}catch(e){}dispatchEvent(new CustomEvent('bdmode',{detail:man}));ui();cue(S[s].frame(it,st),S[s]);if(!Q&&!ended){if(!man&&begun&&!p0)play();else ready()}}
  else if(c==='snd'&&FL){mute=!mute;ui();var r1=playing;hush();if(r1)wait()}
  else if(c==='snd'){mute=!mute;e.target.closest('button').textContent=mute?'🔇 الصوت':'🔊 الصوت';if(mute){var r=playing;hush();if(r)wait()}}
  else full()});
 // لمس السبورة: إيقاف ومتابعة في التلقائي، والتالي في اليدوي
 if(FL){w.addEventListener('click',function(e){if(Q||ended||e.target.closest('button,[data-pick],[data-ch],[data-nx]'))return;if(!begun)go();else if(man){stop();next()}else playing?stop():play()});addEventListener('bdplay',function(e){if(e.detail!==el&&playing)stop()});addEventListener('bdmode',function(e){if(e.detail!==man){man=e.detail;stop();ui();cue(S[s].frame(it,st),S[s])}})}
 function full(){var on=!el.classList.contains('fs');el.classList.toggle('fs',on);document.documentElement.style.overflow=on?'hidden':'';if(on&&el.requestFullscreen)el.requestFullscreen().catch(function(){});if(!on&&document.fullscreenElement)document.exitFullscreen();lab();fit()}
 function lab(){q('[data-c=full]').textContent=el.classList.contains('fs')?(FL?'✕':'✕ خروج'):(FL?'⛶':'⛶ ملء الشاشة');q('[data-c=full]').setAttribute('aria-label',el.classList.contains('fs')?'خروج من ملء الشاشة':'ملء الشاشة')}
 document.addEventListener('fullscreenchange',function(){if(!document.fullscreenElement&&el.classList.contains('fs')){el.classList.remove('fs');document.documentElement.style.overflow='';lab();fit()}});
 document.addEventListener('keydown',function(e){if(!el.classList.contains('fs')&&!w.contains(document.activeElement))return;var k=e.key;
  if(k==='ArrowLeft'||k==='PageDown'){stop();next()}else if(k==='ArrowRight'||k==='PageUp'){stop();prev()}else if(k==='Escape'&&el.classList.contains('fs')){full();return}else return;e.preventDefault()});
 function fit(){var fs=el.classList.contains('fs');w.style.width='';if(fs){var o=[].reduce.call(el.children,function(a,c){return c===w||c===QB||!c.offsetHeight?a:a+c.offsetHeight+18},24),W2=Math.min(el.clientWidth-24,(innerHeight-o)*16/9);w.style.width=Math.max(280,W2)+'px'}else w.style.width='100%';
  var k=w.clientWidth/1280;b.style.transform='scale('+k+')';w.style.height=720*k+w.offsetHeight-w.clientHeight+'px';hold();pfit()}
 // سطر النص تحت السبورة يُحجز له أطول نص، فلا تنزل الأزرار ولا ترتفع
 var hw=0;function hold(){var W0=M.clientWidth;if(!API||!W0||W0===hw)return;hw=W0;var t=M.textContent,h=0;M.style.minHeight='';API.lines().forEach(function(x){M.textContent=x[1];h=Math.max(h,M.offsetHeight)});M.textContent=t;M.style.minHeight=h+'px'}
 var API=null;new ResizeObserver(fit).observe(el);addEventListener('resize',fit);fit();
 if(CH){try{var sv=+localStorage.getItem(CK);if(sv&&CH[sv]){s=CH[sv][1];localStorage.removeItem(CK)}}catch(e){}}
 if(RM.matches&&!FL&&!s&&!S[0].frame(0,mx()).stop){st=mx()}draw(false);
 API={lines:function(){var o=[],f;S.forEach(function(x,a){for(var i=0;i<(x.items?x.items.length:1);i++)for(var t=0;t<=x.max(i);t++){f=x.frame(i,t);f=f.v||f.c;if(f&&!o.some(function(y){return y[1]===f}))o.push([x.t,f])}if(x.hint)o.push([x.t,x.hint])});return o.concat([['عام',W.ok],['عام',W.end]].filter(function(x){return x[1]}))},go:function(a,i,t){begun=true;ui();stop();s=a;it=i;st=t;draw(false)}};
 fit();ui();if(FL)lab();
 // حفظ أصوات الدرس على الجهاز مرة واحدة عند فتحه (قاعدة 0.4)، ويُترك لمن فعّل توفير البيانات
 if(cfg.voice&&'serviceWorker' in navigator&&!(navigator.connection&&navigator.connection.saveData)){var KY='bdv:'+location.pathname+':'+(cfg.ver||1),dn=0;try{dn=localStorage.getItem(KY)}catch(e){}
  if(!dn)navigator.serviceWorker.ready.then(function(){setTimeout(function(){if(!navigator.serviceWorker.controller)return;var L=API.lines().map(function(x){return cfg.voice+hf(x[1])});
   (function nx(){if(!L.length){try{localStorage.setItem(KY,1)}catch(e){}return}fetch(L.shift()).then(function(r){return r.ok?r.blob():Promise.reject()}).then(nx).catch(function(){})})()},4000)}).catch(function(){})}
 return API;
};})();
