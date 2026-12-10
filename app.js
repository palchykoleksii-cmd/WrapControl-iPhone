'use strict';
const defaults=['Front Package — PPF','Full Body — PPF','Rear Package — PPF','Partial PPF','Chrome Delete — антихром','Full Vinyl Wrap','Partial Vinyl Wrap','Window Tint — тонировка','Film Removal — снятие плёнки','Other — другое'];
const key='wrapcontrol.v1', view=document.querySelector('#view'), tabs=document.querySelector('#tabs');
const $=(id)=>document.getElementById(id);
let data={jobs:[],services:[...defaults],rate:0,start:1,end:31};
function valid(o){return o&&Array.isArray(o.jobs)&&Array.isArray(o.services)&&o.services.length>0&&o.services.every(s=>typeof s==='string'&&s.trim())&&Number.isFinite(o.rate)&&o.rate>=0&&o.rate<=100&&[o.start,o.end].every(n=>Number.isInteger(n)&&n>=1&&n<=31)&&o.jobs.every(j=>j&&typeof j.id==='string'&&typeof j.model==='string'&&typeof j.plate==='string'&&typeof j.year==='string'&&typeof j.note==='string'&&typeof j.done==='boolean'&&typeof j.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(j.date)&&!isNaN(Date.parse(j.date))&&(j.price===null||(Number.isFinite(j.price)&&j.price>=0))&&Array.isArray(j.types)&&j.types.every(s=>typeof s==='string'))}
try{const raw=localStorage.getItem(key);if(raw){const o=JSON.parse(raw);if(!valid(o))throw Error();data=o;}}catch(e){alert('Не удалось прочитать сохранённые данные. Сделайте восстановление из резервной копии.');}
function save(next){try{localStorage.setItem(key,JSON.stringify(next));data=next;return true;}catch(e){alert('Не удалось сохранить данные. Проверьте свободную память и настройки Safari.');return false;}}
const pad=n=>String(n).padStart(2,'0'), localDate=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()), today=()=>localDate(new Date());
const monthOf=s=>Number(s.slice(0,4))*12+Number(s.slice(5,7))-1;
const monthDate=m=>new Date(Math.floor(m/12),m%12,1,12);
function day(m,d){const dt=monthDate(m);dt.setDate(Math.min(d,new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate()));return localDate(dt);}
function range(m){return [day(m,data.start),day(m+(data.end<data.start?1:0),data.end)]}
function contains(j,m){const [a,b]=range(m);return j.date>=a&&j.date<=b;}
function periodFor(d){const m=monthOf(d), j={date:d};return contains(j,m)?m:contains(j,m-1)?m-1:m;}
let month=periodFor(today()), tab='jobs';
const fmt=d=>d.split('-').reverse().join('.');
const money=n=>new Intl.NumberFormat('sv-SE',{style:'currency',currency:'SEK',maximumFractionDigits:2}).format(n);
const name=m=>new Intl.DateTimeFormat('ru',{month:'long',year:'numeric'}).format(monthDate(m));
const complete=m=>data.jobs.filter(j=>j.done&&contains(j,m));
const total=m=>complete(m).reduce((a,j)=>a+(j.price??0),0);
const unpriced=m=>complete(m).filter(j=>j.price===null).length;
const priceText=j=>j.price===null?'Стоимость не указана':money(j.price);
function parsePrice(s){let raw=s.trim().replace(/\s/g,'').replace(/(?:kr|sek)$/i,'');if(!raw)return null;if(!/^\d+(?:[.,]\d{1,2})?$/.test(raw))return NaN;let n=Number(raw.replace(',','.'));return Number.isFinite(n)&&n>=0?n:NaN;}
const income=m=>Math.round(total(m)*data.rate)/100;
function el(tag,txt='',cls=''){const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e;}
function add(p,tag,txt='',cls=''){const e=el(tag,txt,cls);p.append(e);return e;}
function btn(p,txt,fn,cls=''){const b=add(p,'button',txt,cls);b.type='button';b.onclick=fn;return b;}
function panel(){return add(view,'div','','panel');}
function clear(){view.replaceChildren();tabs.hidden=false;for(const b of tabs.children)b.classList.toggle('active',b.dataset.tab===tab);}
function render(){clear();if(tab==='history'){history();return;}const nav=add(view,'div','','row navmonth');btn(nav,'‹',()=>{month--;render()});const mid=add(nav,'div');add(mid,'strong',name(month));add(mid,'small',range(month).map(fmt).join(' — '));btn(nav,'›',()=>{month++;render()});
const p=panel();add(p,'div','Выполнено заказов: '+complete(month).length);add(p,'div','Сумма работ: '+money(total(month)));if(unpriced(month))add(p,'div','Без указанной стоимости: '+unpriced(month),'warning');add(p,'small','Мой заработок · '+data.rate+'%');add(p,'div',money(income(month)),'gold amount');add(p,'small','Расчёт по текущему проценту');
if(tab==='stats'){const counts=new Map();for(const j of complete(month))for(const s of j.types)counts.set(s,(counts.get(s)||0)+1);for(const [s,n] of counts)add(panel(),'div',s+' · '+n);if(!counts.size)add(view,'p','Нет выполненных работ за период','muted');return;}
const js=data.jobs.filter(j=>contains(j,month)||!j.done).sort((a,b)=>b.date.localeCompare(a.date));for(const j of js){const c=btn(view,'',()=>edit(j),'card');add(c,'strong',(j.model||j.plate||'Автомобиль не указан')+(j.year?' · '+j.year:''));add(c,'span',(j.plate?j.plate+' · ':'')+(j.done?'✓ Выполнено':'● В работе'),j.done?'done':'gold');add(c,'span',j.types.join(' · ')||'Вид работ не указан');add(c,'span',fmt(j.date)+' · '+priceText(j),'muted');}
if(!js.length)add(view,'p','Пока нет работ. Добавьте автомобиль.','muted');btn(view,'＋ Добавить автомобиль',()=>edit(),'primary add');}
function history(){add(view,'h2','Расчётные месяцы');const ms=new Set([periodFor(today()),...data.jobs.map(j=>periodFor(j.date))]);for(const m of [...ms].sort((a,b)=>b-a)){const c=btn(view,'',()=>{month=m;tab='jobs';render()},'card');add(c,'strong',name(m),'gold');add(c,'span',range(m).map(fmt).join(' — '),'muted');add(c,'span',complete(m).length+' заказов · '+money(total(m)));add(c,'span','Мой доход: '+money(income(m)),'gold');if(unpriced(m))add(c,'span','Без стоимости: '+unpriced(m),'warning');}}
function form(title){view.replaceChildren();tabs.hidden=true;add(view,'h2',title);const f=add(view,'form');f.onsubmit=e=>e.preventDefault();return f;}
function field(p,label,value='',type='text'){const l=add(p,'label',label),i=add(l,'input');i.type=type;i.value=value;return i;}
function checkbox(p,s,on){const l=add(p,'label'),c=add(l,'input');c.type='checkbox';c.checked=on;l.append(document.createTextNode(s));return c;}
function edit(old){const f=form(old?'Карточка заказа':'Новый заказ');add(f,'p','Заполняйте только то, что известно. Остальное можно дописать позже.','muted');const plate=field(f,'Регномер (необязательно)',old?.plate||'');plate.autocapitalize='characters';const model=field(f,'Марка и модель (необязательно)',old?.model||'');const year=field(f,'Год (необязательно)',old?.year||'');year.inputMode='numeric';
btn(f,'Найти по регномеру',()=>{const norm=s=>s.replace(/[^a-z0-9]/gi,'').toUpperCase(),p=norm(plate.value);if(!p){alert('Введите регномер');return;}const j=[...data.jobs].reverse().find(j=>norm(j.plate)===p&&(j.model||j.year));if(j){if(j.model)model.value=j.model;if(j.year)year.value=j.year;}else if(confirm('Машина не найдена в журнале. Открыть официальный поиск? Модель и год нужно заполнить вручную.'))window.open('https://www.transportstyrelsen.se/sv/vagtrafik/fordon/fordons-agaruppgift/sok-fordons-och-agaruppgifter/','_blank','noopener');});
const fs=add(f,'fieldset');add(fs,'legend','Виды работ (необязательно)');const checks=[...new Set([...data.services,...(old?.types||[])])].map(s=>[s,checkbox(fs,s,old?.types.includes(s)||false)]);
const price=field(f,'Общая стоимость работ, SEK (необязательно)',old?.price==null?'':String(old.price));price.inputMode='decimal';const date=field(f,'Дата выполнения',old?.date||today(),'date');const done=checkbox(f,'Работа выполнена',old?.done??true);
const note=add(add(f,'label','Комментарий'),'textarea');note.value=old?.note||'';const actions=add(f,'div','','actions');
btn(actions,'Сохранить',()=>{const types=checks.filter(x=>x[1].checked).map(x=>x[0]),n=parsePrice(price.value);if(Number.isNaN(n)){alert('Стоимость: введите число, например 2500 или 2500,50, либо оставьте поле пустым.');price.focus();return;}const j={id:old?.id||(crypto.randomUUID?.()||Date.now()+'-'+Math.random()),plate:plate.value.trim().toUpperCase(),model:model.value.trim(),year:year.value.trim(),types,price:n,date:date.value||today(),done:done.checked,note:note.value.trim()};if(save({...data,jobs:old?data.jobs.map(x=>x.id===old.id?j:x):[...data.jobs,j]})){month=periodFor(j.date);tab='jobs';render();}},'primary');
btn(actions,'Отмена',render);if(old)btn(actions,'Удалить',()=>{if(confirm('Удалить этот заказ?')&&save({...data,jobs:data.jobs.filter(x=>x.id!==old.id)}))render();},'danger');}
function settings(){const f=form('Настройки');add(f,'p','Данные хранятся на этом устройстве. Регулярно сохраняйте резервную копию.','muted');const r=field(f,'Мой процент от стоимости работ',String(data.rate),'number');r.min=0;r.max=100;r.step='0.01';const a=field(f,'Начало периода (день месяца)',String(data.start),'number'),b=field(f,'Конец периода (день месяца)',String(data.end),'number');for(const i of [a,b]){i.min=1;i.max=31;i.step=1;}add(f,'p','Если конец раньше начала, он относится к следующему месяцу. 31 — последний день короткого месяца. Дни вне периода не попадают в отчёт. Новый процент применяется ко всем месяцам.','muted');
const services=add(add(f,'label','Услуги — по одной на строку'),'textarea');services.rows=10;services.value=data.services.join('\n');
const actions=add(f,'div','','actions');btn(actions,'Сохранить',()=>{const rate=Number(r.value),start=Number(a.value),end=Number(b.value),ss=[...new Set(services.value.split('\n').map(s=>s.trim()).filter(Boolean))];if(!r.value||!valid({...data,rate,start,end,services:ss})){alert('Процент 0–100, дни 1–31, хотя бы одна услуга.');return;}if(save({...data,rate,start,end,services:ss})){month=periodFor(today());render();}},'primary');btn(actions,'Отмена',render);
add(f,'h2','Резервная копия');btn(f,'Экспорт данных',()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='WrapControl-'+today()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);},'add');
const inp=add(f,'input');inp.type='file';inp.accept='.json,application/json';inp.setAttribute('aria-label','Выберите резервную копию');inp.onchange=async()=>{try{const o=JSON.parse(await inp.files[0].text());if(!valid(o))throw Error();if(confirm('Заменить текущие записи данными из резервной копии?')&&save(o)){month=periodFor(today());render();}}catch(e){alert('Некорректная резервная копия');}inp.value='';};add(f,'p','Чтобы восстановить данные, выберите сохранённый JSON-файл.','muted');}
for(const b of tabs.children)b.onclick=()=>{tab=b.dataset.tab;render();};$('gear').onclick=settings;render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
