const q = selector => document.querySelector(selector);
const jobs = [
 ['Траншеи и дренаж', ['Длина, м','Ширина, см','Глубина, см'], 'Укажите размеры траншеи для расчёта объёма грунта.', 'trench'],
 ['Котлованы и ямы', ['Длина, м','Ширина, м','Глубина, м'], 'Для прямоугольной ямы укажите размеры по краям и глубину.', 'excavation'],
 ['Планировка участка', ['Длина, м','Ширина, м'], 'Укажите размеры рабочей части участка.', 'grading'],
 ['Бурение лунок', ['Лунок, шт.','Диаметр, см','Глубина, см'], 'Для забора укажите число лунок, диаметр и глубину.', 'drilling'],
 ['Корчевание пней', ['Пней, шт.','Диаметр, см'], 'Укажите количество пней и примерный диаметр самого крупного.', 'stumps'],
 ['Копка колодцев', ['Диаметр, м','Глубина, м'], 'Укажите желаемые размеры, чтобы уточнить возможность работ.']
];
const format = n => new Intl.NumberFormat('ru-RU',{maximumFractionDigits:3}).format(n);
const currency = n => format(n)+' ₽';
const time = q('#time'), message = q('#message'), modal = q('dialog');
const drafts = new Map();
const dimensions = jobs.map(()=>[]);
let current;
const requestedJob = new URLSearchParams(location.search).get('job');
const access = q('#access');
const accessFields = [...access.querySelectorAll('input')];
if(new URLSearchParams(location.search).get('access')==='1') access.open=true;
access.addEventListener('input', update);
const initialJob = Math.max(0, jobs.findIndex(([, , , slug]) => slug === requestedJob));
q('#jobs').innerHTML = jobs.map(([title],i)=>`<label><input type="radio" name="job" value="${i}" ${i===initialJob?'checked':''}><span>${title}</span><small>от ${currency(i===3?20000:14000)}</small></label>`).join('');
function selectJob(){
 const i = +q('[name="job"]:checked').value;
 q('#dimensions').innerHTML = jobs[i][1].map((name,j)=>{
  const control=i===3 && j===1 ?
    '<select><option value="">На выбор</option><option>15</option><option>30</option></select>' :
    '<input type="number" min="0.01" step="any" inputmode="decimal" placeholder="—">';
  return '<label>'+name+control+'</label>';
 }).join('');
 q('#dimensions').querySelectorAll('input,select').forEach((el,j)=>{
  el.value=dimensions[i][j]||'';
  if(j===0&&(i===3||i===4)){el.min='1';el.step='1';el.inputMode='numeric'}
  if(i===3&&j===2)el.max='150';
 });
 update();
}
function update(){
 const index = +q('[name="job"]:checked').value;
 const [title,fields,hint] = jobs[index], hours = +time.value, drill = index===3;
 const extra = Math.max(0,hours-3);
 const drillDelivery = 5000;
 const drillHourly = 5000;
 const total = drill ? (extra ? hours*drillHourly+drillDelivery : 20000) : 14000+extra*3000;
 const controls=Array.from(q('#dimensions').querySelectorAll('input,select'));
 const values=dimensions[index]=controls.map(el=>el.value);
 const numbers=values.map(Number);
 const gate=accessFields.map(el=>el.value);
 const badGate=accessFields.some(el=>!el.validity.valid);
 const invalid=badGate||controls.some(el=>!el.validity.valid);
 let volume='';
 if(!invalid && numbers.every(n=>n>0) && index<3){
  const [a,b,c]=numbers;
  volume=index===2?'Площадь ≈ '+format(a*b)+' м²':'Объём грунта ≈ '+format(a*b*c/(index===0?10000:1))+' м³';
 }
 q('#quantity').textContent=badGate?'Проверьте размеры въезда. Укажите целые сантиметры от 1 до 9999.':invalid?'Проверьте размеры'+(drill?' и количество. Глубина бурения до 150 см.':'.'):volume;
 q('#prepare').disabled=invalid;
 q('#detail').textContent=hint+' Размеры можно пропустить.';
 q('#equipment').textContent=drill?'Гидробур Ø 15 или 30 см. Глубина до 1,5 м.':index===2?'Планировочный ковш шириной 120 см.':'Ковши шириной 30, 35, 40, 50 и 60 см.';
 q('#hours').textContent=hours+' ч';
 q('#total').textContent=currency(total);
 let formula='До 3 часов с доставкой по городу';
 if(extra){
  formula=drill?hours+' ч × '+currency(drillHourly)+' + '+currency(drillDelivery)+' за доставку':
   '14 000 ₽ + '+extra+' ч × 3 000 ₽';
 }
 q('#formula').textContent=formula;
 q('#minimum').textContent=drill?'До 3 часов бурения включительно — 20 000 ₽ с доставкой по Симферополю. С 4 часов — 5 000 ₽ за каждый час работы и 5 000 ₽ за доставку.':'Минимальный заказ — 14 000 ₽. Включены 3 часа работы ковшом и доставка по Симферополю. Каждый следующий час — 3 000 ₽.';
 q('#minus').disabled=hours<=1;
 q('#plus').disabled=hours>=12;
 time.style.setProperty('--done',(hours-1)*100/11+'%');
 current = JSON.stringify([index,hours,values,gate]);
 const details=fields.map((label,j)=>values[j]?label+' — '+values[j]:'').filter(Boolean);
 message.value=drafts.get(current)??[
  'Здравствуйте! Интересует услуга «'+title+'» в Симферополе.',
  'Район или улица — …','Когда нужно — …',...(gate.some(Boolean) ? gate.map((n,j)=>n?['Ширина ворот','Самый узкий проход','Высота проезда'][j]+' — '+n+' см':'') : ['Ширина въезда — …']),
  ...(details.length?details:['Размеры и объём работ — …']),volume,
  'Примерно '+hours+' ч работы. По калькулятору с доставкой — '+currency(total)+'.',
  'Подскажите, свободна ли техника и какая будет итоговая стоимость по этому адресу?'
 ].filter(Boolean).join('\n');
}
q('#jobs').addEventListener('change',selectJob);
q('#dimensions').addEventListener('input',update);
time.addEventListener('input',update);
q('#minus').onclick=()=>{time.stepDown();update()};
q('#plus').onclick=()=>{time.stepUp();update()};
q('#prepare').onclick=()=>{q('#status').textContent='';modal.showModal()};
message.addEventListener('input',()=>{drafts.set(current,message.value);q('#status').textContent=''});
q('#copyBtn').onclick=async()=>{
 let ok=false;
 try{await navigator.clipboard.writeText(message.value);ok=true}
 catch{message.focus();message.select();try{ok=document.execCommand('copy')}catch{}}
 q('#status').textContent=ok?'Скопировано. Вставьте текст в чат на Авито или во ВКонтакте.':'Выделите текст и скопируйте его вручную.';
};
selectJob();
time.disabled = false;
