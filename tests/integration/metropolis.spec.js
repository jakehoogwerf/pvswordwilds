const {test, expect} = require('@playwright/test');
test('Metropolis access, banking, save code and story', async ({page:p})=>{
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../../index.html')).href);
expect(await p.evaluate(async()=>{

save=newSave();save.coins=76;
if(metroAllowed())throw Error('gate');
settings.metroAccess=true;if(!metroAllowed())throw Error('override');settings.metroAccess=false;
save.chapters={u6:true};app.innerHTML=topbar("explore");document.querySelector('[data-act=metro]').click();
const el=()=>document.querySelector('#metro');
function click(s){const b=[...el().querySelectorAll('button,summary')].find(b=>b.innerText.includes(s));if(!b)throw Error(s+' '+el().innerText);b.click()}
click('Pennypig');click('WildPhone');click('WildBank');el().querySelector('input').value='12.50';click('Deposit');
if(save.metro.bank!==1250||save.metro.cash!==3750)throw Error('deposit');
click('City');click('City shortcuts');click('Money practice');click('Count money');
let v=Math.round(Number(el().querySelector('article').innerText.split('$')[1])*100);
for(const n of [1000,500,200,100,50,20,10,5])while(v>=n){click('$'+(n/100).toFixed(2));v-=n}
click('Check');if(!el().innerText.includes('Correct'))throw Error('money');
const data=await decodeSave(await encodeSave());if(data.s.metro.bank!==1250||data.s.coins!==76)throw Error('save');
Math.random=()=>0;
click('City');
const m=save.metro;
for(let t=0;t<400&&m.chapter<20;t++){
const title=el().querySelector('h2').innerText,body=el().innerText;
if(m.chapter===3 && m.district===5 && !m.caught && el().querySelector('.walk canvas')){
  const field=el().querySelector('.walk canvas');
  field.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
  for(let n=0;n<160 && field.isConnected;n++)await new Promise(resolve=>setTimeout(resolve,50));
  if(field.isConnected)throw Error('Walking through grass did not start a battle');
}
else if(title.startsWith('Year')){
const k=title.split(' · ')[1];
const n={Currency:200,Commerce:1800,Banking:400}[k];
if(n){for(let i=0;i<n/100;i++)el().querySelectorAll('.coin')[1].click();click('Check')}
else el().querySelector('section button').click()
}
else if(title.includes('Lv '))el().querySelector('section button').click();
else if(title.includes('City licences'))[...el().querySelectorAll('section button')].find(b=>!b.innerText.includes('✓')).click()
else if(title.includes('Careers'))click(m.jobs[1]?'City':'Hospitality')
else if(title.includes('Fuse with'))el().querySelector('section button').click()
else if(title==='Fusion lab')click('City')
else if(title==='Metropolis')click('Continue')
else if(body.includes('Continue story'))click('Continue story')
else click('Go to ')
}
if(m.chapter!==20)throw Error(m.chapter+' '+el().innerText)
click('Continue');if(!el().querySelector('canvas'))throw Error('street');
return m.chapter;
})).toBe(20);
expect(errors).toEqual([]);
});
