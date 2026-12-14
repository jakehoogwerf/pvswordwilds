const {test,expect}=require('@playwright/test');
test('Metropolis access, banking, first catch, eight badges, story and golden trail',async({page:p})=>{
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.route('https://**',r=>r.abort());
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../../index.html')).href);
  expect(await p.evaluate(async()=>{
    save=newSave();save.coins=76;
    if(metroAllowed())throw Error('gate');
    settings.metroAccess=true;if(!metroAllowed())throw Error('override');settings.metroAccess=false;
    save.chapters={u6:true};app.innerHTML=topbar('explore');document.querySelector('[data-act=metro]').click();
    const city=document.querySelector('#metro');
    const find=s=>city.querySelector(s);
    const buttons=()=>[...city.querySelectorAll('button:not(:disabled)')];
    const match=s=>buttons().find(b=>b.innerText.trim()===s)||buttons().find(b=>b.innerText.includes(s));
    const fail=s=>{throw Error(s+' at chapter '+save.metro.chapter+' '+city.innerText.slice(0,750))};
    function click(s){const b=match(s);if(!b)fail('Missing '+s);b.click()}
    function adventure(){click('Menu');click('Adventure')}
    function bank(){adventure();click('Local places');click('WildBank')}
    click('Pennypig');
    const m=save.metro;
    m.speed=2;
    bank();
    if(!city.innerText.includes('on foot'))fail('Undiscovered bank opened');
    m.services=[0,1,2,3,4,5,6,7,8,9];
    bank();find('#amount').value='12.50';click('Deposit');
    if(m.bank!==1250||m.cash!==3750)fail('deposit');
    adventure();click('Money practice');click('Count money');
    function payPractice(v){
      for(const n of [1000,500,200,100,50,20,10,5])while(v>=n){click('$'+(n/100).toFixed(2));v-=n}
      click('Check');
    }
    payPractice(Math.round(Number(find('article').innerText.split('$')[1])*100));
    if(!city.innerText.includes('Correct'))fail('money');
    const data=await decodeSave(await encodeSave());
    if(data.s.metro.bank!==1250||data.s.coins!==76)fail('save');
    // Fixed rolls put correct answers first, guarantee a first catch and
    // make the gym cash amounts deterministic. Use the real game controls.
    Math.random=()=>0;
    click('City');
    async function leaveField(field){
      if(!field)fail('Missing field');
      for(let n=0;n<160&&field.isConnected;n++)await new Promise(resolve=>setTimeout(resolve,50));
      if(field.isConnected)fail('Still on the field');
    }
    function battleStep(){
      const sel=['.battleWin','.battleAnswer','.orbThrow','.battleMove',!m.caught&&find('.duelStatus.rival [role=meter]').getAttribute('aria-valuenow')!==find('.duelStatus.rival [role=meter]').getAttribute('aria-valuemax')?'.battleBag':'.battleFight'];
      for(const selector of sel){
        const b=find(selector+':not(:disabled)');
        if(b){b.click();return}
      }
      fail('Battle control unavailable');
    }
    let forest=false;
    for(let t=0;t<1200&&m.chapter<20;t++){
      const title=find('h2').innerText,field=find('.walk canvas');
      if(field&&m.forest)forest=true;
      if(field&&m.chapter===1&&!m.caught){
        field.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
        await leaveField(field);
      }else if(find('.duelStage'))battleStep();
      else if(title.startsWith('Year')){
        const n={Currency:200,Commerce:1800,Banking:400}[title.split(' · ')[1]];
        if(n)payPractice(n);
        else find('section button').click();
      }
      else if(find('.profitNext,.profitAnswer'))find('.profitNext,.profitAnswer').click();
      else if(find('.gyNext'))find('.gyNext').click();
      else if(title.endsWith(' puzzle'))find('section button').click();
      else if(title==='Choose your trio')click('Start battle');
      else if(title.includes('Gym badges')){
        const challenge=[...city.querySelectorAll('section button')].find(b=>!b.innerText.includes('✓'));
        if(!challenge)fail('No pending licence');
        challenge.click();
      }
      else if(field)click('Continue story');
      else if(title==='The toll gate')click('Challenge them');
      else if(match('Next'))click('Next');
      else if(match('Continue'))click('Continue');
      else fail('Unexpected story screen');
    }
    if(m.chapter!==20||!m.caught||!forest)fail('Story progression');
    if(m.badges.length!==8||m.pets[111])fail('Gym or mythical progression');
    click('Continue');
    if(!find('.walk canvas'))fail('Street after ending');
    for(let i=0;i<4;i++){
      adventure();click('Mythical trail');
      click(m.district===[5,6,8,12][i]?'Find the guide':'Travel to ');
      const field=find('.walk canvas'),r=field.getBoundingClientRect();
      field.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.x+r.width*8.5/15,clientY:r.y+r.height*.5}));
      await leaveField(field);
      if(i<3){
        click('Gather feather');
        find('section button').click();
      }else{
        click('Meet Aureon');click('Start battle');
        for(let t=0;t<80&&find('.duelStage');t++)battleStep();
      }
      if(m.trail!==i+1)fail('Missing feather '+i);
      click('City');
    }
    if(!m.pets[111])fail('Missing Aureon');
    return m.chapter;
  })).toBe(20);
  expect(errors).toEqual([]);
});
