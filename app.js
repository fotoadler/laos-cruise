'use strict';
const $=id=>document.getElementById(id);
const lang=document.documentElement.lang, page=+document.body.dataset.page;
const menu=$('mobile');
function toggle(open){
 menu.hidden=!open;
 $('toggle').setAttribute('aria-expanded',String(open));
}
$('toggle').onclick=()=>toggle(menu.hidden);
menu.onclick=()=>toggle(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
document.addEventListener('click',e=>{if(!e.target.closest('header'))toggle(false)});
$('language').onchange=e=>location.assign(e.target.value+location.search+location.hash);
if($('dates'))init();
else if(location.search){
 const q=new URLSearchParams(location.search),good=new URLSearchParams();
 for(const k of ['a','c','r','d','u','n','h'])if(/^[0-9-]{1,10}$/.test(q.get(k)||''))good.set(k,q.get(k));
 if(good.size)document.querySelectorAll('a[href*=".html#"]').forEach(a=>a.search=good.toString())
}
function init(){
 const t=JSON.parse($('copy').textContent),way=$('way'),pop=$('pop'),inside=$('inside');
 const today=new Date(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Vientiane'}).format(new Date())+'T00:00Z');
 const add=(d,n)=>new Date(+d+n*86400000),format=(d,opts)=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',...opts}).format(d);
 const pretty=d=>format(d,{day:'numeric',month:'short',year:'numeric'}),end=add(today,365);

 const qs=new URLSearchParams(location.search);
 const clamp=(val,lo,hi)=>Math.max(lo,Math.min(hi,Number.isInteger(+val)?+val:lo));
 let adults=clamp(qs.get('a')||2,1,10),kids=clamp(qs.get('c'),0,10-adults),meals=0,slide=0,customer='',contact='';
 const tiers=['eco','lux','own'];
 let young=clamp(qs.get('u'),0,adults);
 let stay=tiers[clamp(qs.get('h'),0,2)],rooms=clamp(qs.get('n'),Math.ceil((adults+kids)/2),adults+kids);
 const count=()=>adults+kids+young,guestText=()=>count()===1?t.one:count()+' '+t.many;
 const fmtDay=d=>d.toISOString().slice(0,10);
 // Local prototype inventory. Both legs must have room for the entire party.
 function runs(d){
  const high=d.getUTCMonth()<3||d.getUTCMonth()>9;
  return (way.selectedIndex?(high?[1,2,4,6,0]:[3,6]):(high?[2,3,4,5,0]:[1,4])).includes(d.getUTCDay());
 }
 function capacity(d){
  if(!(d>today&&d<=end&&runs(d)))return 0;
  let index=Math.floor(+d/86400000)+way.selectedIndex*5;
  return Math.min((index*13+2)%31,(index*7+6)%27);
 }
 function first(d){
  for(let n=0;n<366;n++){let dt=add(d,n);if(capacity(dt)>=count())return dt}
  return null;
 }
 if(!page&&qs.get("r")==="1")way.selectedIndex=1;
 let day=new Date((qs.get('d')||'')+'T00:00Z');
 if(!(day>today&&day<=end)||!runs(day))day=first(add(today,4));
 function params(){return '?d='+fmtDay(day)+'&a='+adults+'&c='+kids+'&u='+young+'&h='+tiers.indexOf(stay)+'&n='+rooms}
 function update(){
  $('day').textContent=pretty(day);$('guests').textContent=guestText();
  document.querySelectorAll('.journey').forEach(div=>div.hidden=+div.dataset.route!==way.selectedIndex);
  const map=document.querySelector('.map');
  map.src='assets/river-'+way.selectedIndex+'.svg';map.alt=way.value+' · Pakbeng · Pak Ou';
  document.querySelectorAll('.articles a,.route-end a.inline,.stay-link').forEach(a=>a.href=a.getAttribute('href').split('?')[0]+params()+'&r='+way.selectedIndex);

  document.querySelectorAll('.route-links a').forEach((link,i)=>{
   link.href=link.getAttribute('href').split('?')[0]+params()+'#trip';
   if(i===way.selectedIndex)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current')
  });
  const dir=way.selectedIndex+1;
  $('lead').textContent=t.lead[page?dir:way.selectedIndex?2:0];
  if(page)$('heroTitle').textContent=t.titles[dir];
 }
 function save(){update();history.replaceState(null,'',location.pathname+params()+(way.selectedIndex&&page===0?"&r=1":"")+location.hash)}
 update();
 way.onchange=()=>{
  day=first(day)||first(add(today,1));
  if(page){location.assign(document.querySelectorAll('.route-links a')[way.selectedIndex].getAttribute('href').split('?')[0]+params()+'#dates');return}
  save();
 };
 $('language').onchange=e=>location.assign(e.target.value+params()+(way.selectedIndex&&page===0?'&r=1':'')+location.hash);
 function open(title,html,light=false){
  pop.classList.toggle('light',light);inside.innerHTML='<h2 id="popTitle" tabindex="-1">'+title+'</h2>'+html;
  fx.display(inside);
  if(!pop.open)pop.showModal();pop.scrollTop=0;$('popTitle').focus({preventScroll:true});
 }
 function close(){pop.close()}
 pop.querySelector('.close').onclick=close;
 pop.addEventListener('click',e=>{let b=pop.getBoundingClientRect();if(e.target===pop&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))close()});
 pop.addEventListener('close',()=>{customer='';contact='';inside.replaceChildren();pop.classList.remove('light')});
 function calendar(month=day){
  let current=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth(),1));
  const move=n=>new Date(Date.UTC(current.getUTCFullYear(),current.getUTCMonth()+n,1));
  open(t.date,`<div class="month"><button aria-label="${t.prev}" id="prev">‹</button><b aria-live="polite" id="monthName"></b><button aria-label="${t.next}" id="next">›</button></div><div class="calendar" id="grid"></div><small>${t.calinfo}</small>`);
  const week=Array.from({length:7},(_,i)=>'<span>'+format(add(new Date(Date.UTC(2026,0,5)),i),{weekday:'short'})+'</span>').join('');
  function render(){
   const next=move(1);
   $('monthName').textContent=format(current,{month:'long',year:'numeric'});
   $('prev').disabled=current<=add(today,1);
   $('next').disabled=next>end;
   const start=add(current,-((current.getUTCDay()+6)%7));
   $('grid').innerHTML=week+Array.from({length:42},(_,i)=>{
    const d=add(start,i);
    if(d<current||d>=next)return '<i aria-hidden="true"></i>';
    return `<button type="button" aria-label="${pretty(d)}" data-date="${fmtDay(d)}" ${capacity(d)>=count()?'':'disabled'} aria-pressed="${+day===+d}">${d.getUTCDate()}</button>`;
   }).join('');
  }
  $('prev').onclick=()=>{current=move(-1);render()};
  $('next').onclick=()=>{current=move(1);render()};
  $('grid').onclick=e=>{
   if(!e.target.dataset.date||e.target.disabled)return;
   day=new Date(e.target.dataset.date+'T00:00Z');save();close()
  };
  render();
 }
 $('day').onclick=()=>calendar();
 $('guests').onclick=()=>{
  const group=[adults,kids,young];
  open(t.people,[t.adults,t.kids,t.young].map((s,i)=>`<div class="row"><span>${s}</span><div class="counter"><button id="minus${i}" aria-label="${s} −">−</button><output id="count${i}"></output><button id="plus${i}" aria-label="${s} +">+</button></div></div>`).join('')+`<small>${t.small}</small><button class="cta" id="done">${t.done}</button>`);
  function draw(){
   group.forEach((v,i)=>{
    $('count'+i).value=v;
    $('plus'+i).disabled=i===2?v>=group[0]:group[0]+group[1]>=10;
    $('minus'+i).disabled=v<=(i?0:Math.max(1,group[2]))
   })
  }
  group.forEach((v,i)=>{$('plus'+i).onclick=()=>{group[i]++;draw()};$('minus'+i).onclick=()=>{group[i]--;draw()}});
  $('done').onclick=()=>{
   if(adults!==group[0]||kids!==group[1])rooms=Math.ceil((group[0]+group[1])/2);
   [adults,kids,young]=group;meals=Math.min(meals,count());save();close()
  };draw();
 };
 const rates=t.rates;
 const fare=()=>rates.adult*adults+rates.child*kids;
 const amount=(kip,mode='single')=>'<span data-kip="'+kip+'" data-mode="'+mode+'"></span>';
 const roomText=()=>rooms+' '+(rooms===1?t.room:t.rooms);
 const overnight=()=>stay==='own'?t.own:t[stay]+' · '+roomText();
 const total=()=>fare()+rooms*rates[stay];
 const totalLine=(checkout=false)=>`<div class="total">${t.total}<b>${amount(total(),checkout?"checkout":"total")}</b></div>`;
 function summary(checkout=false){
  const item=n=>amount(n,checkout?"line":"single");
  return `<h3>${way.value}</h3>${pretty(day)} – ${pretty(add(day,1))}
  <div class="charges">
   <div><span>${t.adults} × ${adults}</span><b>${item(rates.adult*adults)}</b></div>
   ${kids?'<div><span>'+t.kids+' × '+kids+'</span><b>'+item(rates.child*kids)+'</b></div>':''}
   ${young?'<div><span>'+t.young+' × '+young+'</span><b>'+t.free+'</b></div>':''}
   <div><span>Pakbeng · ${overnight()}</span><b>${item(rooms*rates[stay])}</b></div>
  </div>`+totalLine(checkout);
 }
 function nav(next,prev){return '<button id="continue" class="cta">'+next+'</button><button type="button" id="back" class="back">'+prev+'</button>'}
 function check(){
  if(capacity(day)>=count()){hotel();return}
  const next=first(add(day,1));
  if(!next){calendar(first(add(today,1)));return}
  open(t.empty,nav(t.nextfree+' · '+pretty(next),t.datechange));
  $('continue').onclick=()=>{day=next;save();check()};
  $('back').onclick=()=>calendar()
 }
 function hotel(){
  const min=Math.ceil((adults+kids)/2);
  const choices=['eco','lux','own'].map(k=>`
   <label class="stay">
    <input type="radio" name="hotel" value="${k}" aria-label="${t[k]}" ${k===stay?'checked':''}>
    <span><span class="choice"><strong>${t[k]}</strong><b>${rates[k]?amount(rates[k])+' '+t.perRoom:t.noFee}</b></span>
    <span class="detail">${t[k+'Info']}</span></span>
   </label>`).join('');
  const options=Array.from({length:adults+kids-min+1},(_,i)=>`<option value="${i+min}" ${rooms===i+min?'selected':''}>${i+min} ${i+min===1?t.room:t.rooms}</option>`).join('');
  open(t.hotel,`<div class="stayDate">${pretty(day)} – ${pretty(add(day,1))} · ${guestText()}</div>
    <div id="hotels" role="radiogroup" aria-label="${t.lodging}">${choices}</div>
    <div id="roomBlock">
     <div class="roomLine"><label for="rooms">${t.roomCount}</label><select id="rooms">${options}</select></div>
     ${young?'<small>'+t.beds+'</small>':''}
    </div>
    <div id="quote" aria-live="polite"></div>`+nav(t.overview,t.datechange));
  function quote(){
   $('roomBlock').hidden=stay==='own';
   $('quote').innerHTML=`<div class="charges"><div><span>${t.boat}</span><b>${amount(fare())}</b></div><div><span>${overnight()}</span><b>${amount(rooms*rates[stay])}</b></div></div>`+totalLine();
   fx.display($('quote'));
  }
  $('hotels').onchange=e=>{stay=e.target.value;quote();save()};
  $('rooms').onchange=e=>{rooms=+e.target.value;quote();save()};
  $('continue').onclick=review;$('back').onclick=()=>calendar();quote();
 }
 function review(){
  const cancellation=add(day,-14);
  const policy=cancellation<today?t.late:t.policy+pretty(cancellation)+'.';
  open(t.review,summary()+'<p>'+t.incl+'</p><small>'+policy+'</small>'+nav(t.nextstep,t.changeStay));
  $('continue').onclick=book;$('back').onclick=hotel;
 }
 document.querySelector('.stay-link').onclick=e=>{e.preventDefault();check()};
 $('dates').onsubmit=e=>{e.preventDefault();check()};
 function book(){
  open(t.contact,'<p>'+t.account+'</p><form autocomplete="off" id="guestform"><label>'+t.name+'<input autocomplete="off" type="text" required maxlength="100" pattern=".*\\S.*" id="fullname"></label><label>'+t.mail+'<input autocomplete="off" type="email" required maxlength="170" id="mail"></label><label>'+t.meal+'<select id="meal">'+Array.from({length:count()+1},(_,i)=>'<option>'+i+'</option>').join('')+'</select></label>'+nav(t.pay,t.back)+'</form>');
  $('fullname').value=customer;$('mail').value=contact;$('meal').value=meals;
  function retain(){customer=$('fullname').value;contact=$('mail').value;meals=+$('meal').value}
  $('back').onclick=()=>{retain();review()};
  $('guestform').onsubmit=e=>{e.preventDefault();retain();payment()};
 }
 function payment(){
  open(t.checkout,summary(true)+'<p id="traveller"></p><small>'+t.meal+' · '+meals+'</small><div class="cardline"><svg width="30" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="1" width="28" height="20" rx="3"/><path d="M1 7H29 M5 16H13"/></svg>'+t.card+'<b>•••• 4242</b></div><p class="dim">'+t.preview+'</p>'+nav(t.simulate,t.edit));
  $('traveller').textContent=customer+' · '+contact;$('continue').onclick=plan;$('back').onclick=book;
 }
 function plan(){
  customer='';contact='';
  const places=way.value.split(' – '),steps=[places[0]+' – Pakbeng','Pakbeng – '+places[1]];
  open(t.itinerary,'<div class="plan">'+steps.map((leg,i)=>'<div><small>'+pretty(add(day,i))+'</small><h3>'+leg+'</h3></div>').join('')+'</div><p>'+t.night+' · '+overnight()+'</p><p class="dim">'+t.preview+'</p>'+nav(t.saveplan,t.finish));
  $('back').onclick=close;
  $('continue').onclick=()=>{
   const date=d=>fmtDay(d).replaceAll('-','');
   const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Laos Cruise//Travel plan//EN','BEGIN:VEVENT','UID:plan-'+date(day)+'-'+way.selectedIndex+'@laoscruise.invalid','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),'DTSTART;VALUE=DATE:'+date(day),'DTEND;VALUE=DATE:'+date(add(day,2)),'SUMMARY:'+t.example+' · '+way.value,'DESCRIPTION:'+t.night+' · '+overnight()+'\\n'+t.preview,'STATUS:TENTATIVE','TRANSP:TRANSPARENT','END:VEVENT','END:VCALENDAR',''];
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));link.download='Mekong-'+date(day)+'.ics';
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
  };
 }
 function photo(n){
  slide=(n+t.gallery.length)%t.gallery.length;
  const [name,alt]=t.gallery[slide];
  open(alt,'<img alt="'+alt+'" src="assets/'+name+'.webp"><div class="controls"><button aria-label="'+({de:'Vorheriges Foto',en:'Previous photo',fr:'Photo précédente'})[lang]+'" id="earlier">‹</button>'+(slide+1)+' / '+t.gallery.length+'<button aria-label="'+({de:'Nächstes Foto',en:'Next photo',fr:'Photo suivante'})[lang]+'" id="later">›</button></div>',true);
  $('earlier').onclick=()=>photo(slide-1);$('later').onclick=()=>photo(slide+1);
 }
 $('openGallery').onclick=()=>photo(0);
 document.querySelectorAll('.pic').forEach(b=>b.onclick=()=>photo(+b.dataset.slide));
 pop.onkeydown=e=>{if(pop.classList.contains('light')&&['ArrowLeft','ArrowRight'].includes(e.key))photo(slide+(e.key==='ArrowRight'?1:-1))};
 let sx=0;pop.ontouchstart=e=>sx=e.touches[0].clientX;pop.ontouchend=e=>{let dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>55&&pop.classList.contains('light'))photo(slide+(dx<0?1:-1))};
}
