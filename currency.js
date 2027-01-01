'use strict';
// Prices and offer data are always integer LAK. Convert only at the display boundary.
const fx=(()=>{
 const selector=document.getElementById('currency');
 const language=document.documentElement.lang;
 const supported=Array.from(selector.options,o=>o.value);
 const preferred='mekong.currency',cacheKey='mekong.rates.v1';
 const hour=3600000;
 const automaticLabel={de:'Automatisch',en:'Automatic',fr:'Automatique'}[language];
 function read(key){try{return localStorage.getItem(key)}catch{return null}}
 function write(key,value){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch{}}
 function defaultCode(){
  const locales=navigator.languages||[navigator.language];
  const match=locales.find(v=>v.toLowerCase().startsWith(language+'-'));
  const region=match?new Intl.Locale(match).region:null;
  if('DE AT BE FR NL IT ES LU PT FI SK SI EE LV LT GR CY HR BG'.split(' ').includes(region))return 'EUR';
  return ({CH:'CHF',LI:'CHF',GB:'GBP',CA:'CAD',AU:'AUD',NZ:'NZD',SG:'SGD',IN:'INR',HK:'HKD',IE:'EUR',MT:'EUR',US:'USD'})[region] || (language==='en'?'USD':'EUR');
 }
 const automatic=defaultCode();
 const choice=read(preferred);
 const autoOption=new Option(automaticLabel+' ('+automatic+')','auto');
 selector.prepend(autoOption);
 selector.value=supported.includes(choice)?choice:automatic;
 const codes=new Intl.DisplayNames([language],{type:'currency'});
 for(const option of selector.options)if(option.value!=='auto')option.title=codes.of(option.value);
 let data=null,busy=false,retry=0;
 const validSample=(quote,now=Date.now())=>quote&&Number.isFinite(quote.time)&&quote.time<=now+600000&&now-quote.time<48*hour&&quote.values?.USD===1&&quote.values.LAK>0&&Number.isFinite(quote.values.LAK);
 try{
  const saved=JSON.parse(read(cacheKey));
  if(validSample(saved)&&saved.next>saved.time&&saved.next<=saved.time+30*hour)data=saved;
 }catch{}
 const lak=n=>n.toLocaleString(language)+' LAK';
 function display(root=document){
  if(!root.querySelector('[data-kip]'))return;
  const code=selector.value;
  const rate=validSample(data)?data.values[code]/data.values.LAK:NaN;
  const converted=code!=='LAK'&&Number.isFinite(rate)&&rate>0;
  const options={style:'currency',currency:code,currencyDisplay:code==='EUR'?'symbol':'code'};
  const rounded=new Intl.NumberFormat(language,{...options,minimumFractionDigits:0,maximumFractionDigits:0});
  const precise=new Intl.NumberFormat(language,options);
  root.querySelectorAll('[data-kip]').forEach(node=>{
   const n=Number(node.dataset.kip),mode=node.dataset.mode;
   if(!converted||mode==='line'){node.textContent=lak(n);return}
   if(mode!=='checkout'){
    node.textContent=(n?'~':'')+rounded.format(n*rate);
    return;
   }
   node.textContent=lak(n);
   const estimate=document.createElement('small');
   estimate.textContent='~'+precise.format(n*rate);
   node.append(estimate);
  });
 }
 let timer;
 function schedule(){
  clearTimeout(timer);
  if(!document.querySelector('[data-kip]'))return;
  const due=Math.max(retry,data?.next||Date.now());
  timer=setTimeout(refresh,Math.min(hour,Math.max(30000,due-Date.now())));
 }
 async function refresh(){
  if(!document.querySelector('[data-kip]')||busy)return;
  if(selector.value==='LAK'||document.hidden)return;
  const now=Date.now();
  if((validSample(data,now)&&now<data.next)||now<retry){display();schedule();return}
  busy=true;
  display();
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),7000);
  try{
   const response=await fetch('https://open.er-api.com/v6/latest/USD',{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error('Rate provider unavailable');
   const raw=await response.json();
   if(raw.result!=='success'||raw.base_code!=='USD')throw Error('Unexpected base');
   const values=Object.fromEntries(supported.map(code=>[code,raw.rates[code]]));
   const next={time:raw.time_last_update_unix*1000,next:raw.time_next_update_unix*1000,values};
   if(!validSample(next)||!Object.values(values).every(n=>Number.isFinite(n)&&n>0)||!Number.isFinite(next.next)||next.next<=next.time||next.next-next.time>30*hour||next.time<(data?.time||0))throw Error('Invalid rates');
   data=next;retry=data.next<=now?now+hour:0;
   write(cacheKey,JSON.stringify(next))
  }catch{retry=now+hour}
  finally{clearTimeout(timeout);busy=false;display();schedule()}
 }
 selector.onchange=()=>{
  const reset=selector.value==='auto';
  if(reset)selector.value=automatic;
  write(preferred,reset?null:selector.value);
  display();refresh();
 };
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){display();refresh()}});
 window.addEventListener('online',()=>{retry=0;refresh()});
 window.addEventListener('pageshow',e=>{if(e.persisted){const choice=read(preferred);selector.value=supported.includes(choice)?choice:automatic;display();refresh()}});
 display();refresh();
 return {display};
})();
