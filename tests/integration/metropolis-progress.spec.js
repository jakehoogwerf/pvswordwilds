const {test,expect}=require('@playwright/test');
test('Bank ledger, purchases, reversible fusion and school mentor',async({page:p})=>{
  await p.route('https://**',r=>r.abort());
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../../index.html')).href);
  const report=await p.evaluate(async()=>{
    save=newSave();save.coins=76;
    save.chapters={u6:true};save.team.letterpup={exp:expForLv(100),shiny:true,n:1,xp:15};
    const original=JSON.stringify(save.team);
    enterMetro();
    const el=()=>document.querySelector('#metro');
    function click(label){
      const b=[...el().querySelectorAll('button,summary')].find(b=>b.innerText.includes(label));
      if(!b)throw Error(label+' missing from '+el().innerText);
      b.click();
    }
    function adventure(){click('Menu');click('Adventure')}
    function localPlace(name){adventure();click('Local places');click(name)}
    click('Pennypig');localPlace('WildBank');
    if(!el().innerText.includes('on foot'))throw Error('Undiscovered bank opened');
    save.metro.services=[0,1,2,3,4,5,6,7,8,9];
    localPlace('WildBank');
    el().querySelector('input').value='12.50';click('Deposit');
    const m=save.metro;
    click('Receipts');
    if(!el().innerText.includes('Into savings'))throw Error('Missing receipt');
    localPlace('Property');click('Small house');click('Set savings goal');
    if(!el().querySelector('progress'))throw Error('Missing savings goal');
    m.cash=100000;
    click('Visit shop');click('Small house');click('Buy Small house');
    if(m.house!==1||m.cash!==50000||m.goal)throw Error('Incorrect purchase');
    click('🪑');el().querySelector('.room button').click();
    if(m.furniture['1-0']!=='🪑')throw Error('Room tile');
    click('Menu');click('Settings');click('Wardrobe');click('Hat shop');click('👒');click('Buy 👒');
    if(m.outfit!==1||m.cash!==49000||m.assets!==51000)throw Error('Hat');
    click('Menu');click('Creature Guide');click('Team');
    click('City Lv');click('Ascend');
    if(JSON.stringify(save.team)!==original||m.training.letterpup!==1)throw Error('Legacy ascension');
    m.pets[9]={lv:100,v:4};m.pets[10]={lv:18,v:2};m.lead=9;
    const before=JSON.stringify(m.pets);
    localPlace('Lab');click('Tuskarat');
    if(!m.fusion||m.cash!==48500)throw Error('Secret recipe');
    click('Separate');
    if(m.fusion||JSON.stringify(m.pets)!==before)throw Error('Fusion lost data');
    click('Menu');click('Map');click('Profit Tower');
    if(!el().innerText.includes('eight'))throw Error('Tower open early');
    adventure();click('Money practice');click('Count money');
    click('Check');click('Check');click('Check');
    if(!el().innerText.includes('Let’s work it out'))throw Error('Missing hint');
    return [m.discoveries.length,m.bank,save.coins,m.assets];
  });
  expect(report).toEqual([1,1250,76,51000]);
});
test('Partial records recover without changing zero balances',async({page:p})=>{
  await p.route('https://**',r=>r.abort());
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../../index.html')).href);
  expect(await p.evaluate(()=>{
    save=newSave();save.chapters={u6:true};
    save.metro={cash:0,bank:1525,pets:{'9':{lv:30,v:3}},lead:999,stars:{9:999999},district:-1,chapter:20};
    enterMetro();
    for(const label of ['Menu','Adventure','Certificate']){
      const button=[...document.querySelectorAll('#metro button')].find(b=>b.innerText.includes(label));
      if(!button)throw Error('Missing '+label);
      button.click();
    }
    return [save.metro.cash,save.metro.bank,save.metro.lead,save.metro.district,Boolean(document.querySelector('#metro .award svg'))];
  })).toEqual([0,1525,9,0,true]);
});

test('Street doors and pizza slices work with pointer input',async ({page:p})=>{
  await p.route('https://**',r=>r.abort());
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../../index.html')).href);
  await p.evaluate(()=>{save=newSave();save.chapters={u6:true};enterMetro()});
  const city=p.locator('#metro');
  await city.getByText('Pennypig').click();
  await expect(city.locator('.walk canvas')).toBeFocused();
  await city.locator('.walk canvas').click({position:{x:60,y:30}});
  await expect(city.locator('.inside')).toBeVisible({timeout:10000});
  await city.getByRole('button',{name:'Teller'}).click();
  await expect(city.locator('#amount')).toBeVisible();
  await city.getByRole('button',{name:/City$/}).click();
  for(const name of [/Menu/i,/Adventure/i,/Local places/i,/WildBank/i]){
    await city.getByRole('button',{name}).first().click();
  }
  await expect(city.locator('#amount')).toBeVisible();
  await city.getByRole('button',{name:/City$/}).click();
  // Jobs is seven tiles east of the bank. The camera follows the player.
  const box=await city.locator('.walk canvas').boundingBox();
  await city.locator('.walk canvas').click({position:{x:box.width*.94,y:box.height*.32}});
  await city.getByRole('button',{name:'Choose a shift'}).click({timeout:10000});
  await city.getByRole('button',{name:/Hospitality/}).click();
  await city.locator('.pizza g').first().click();
  await expect(city.locator('.pizza span')).toContainText('1 of 4');
});

test('Walk out of the gate, meet a wild resident and return to the same patch',async({page:p})=>{
  await p.emulateMedia({reducedMotion:'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://**',r=>r.abort());
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../../index.html')).href);
  await p.evaluate(()=>{
    save=newSave();save.chapters={u6:true};save.coins=37;
    Math.random=()=>0;enterMetro()
  });
  const city=p.locator('#metro'),field=city.locator('.walk canvas');
  await city.getByText('Pennypig').click();
  await expect(field).toBeFocused();
  await expect(city.getByRole('button',{name:/Wild encounter/})).toHaveCount(0);
  const pos=()=>p.evaluate(()=>[save.metro.position.x,save.metro.position.y]);
  expect(await pos()).toEqual([17,9]);
  await p.keyboard.press('d');
  await expect.poll(pos).toEqual([18,9]);
  await city.getByRole('button',{name:'Walk right'}).click();
  await expect(city.locator('.duelStage')).toBeVisible();
  expect(await pos()).toEqual([19,9]);
  for(const selector of ['.battleFight','.battleBag','.battleTeam','.battleRun']){
    await expect(city.locator(selector)).toBeVisible();
  }
  await city.locator('.battleBag').click();
  await expect(city).toContainText('Weaken it');
  await expect(city.locator('.orbThrow')).toHaveCount(0);
  await city.locator('.battleFight').click();
  await expect(city.locator('.battleMove')).toHaveCount(4);
  await city.locator('.battleMove').first().click();
  await city.locator('.battleAnswer').first().click();
  await city.locator('.battleBag').click();
  const basic=city.locator('.orbThrow').first();
  await expect(basic).toContainText('100%');
  await basic.click();
  await city.locator('.battleAnswer').first().click();
  await expect(city).toContainText('Befriended');
  await city.getByText('Continue',{exact:true}).click();
  await expect(field).toBeFocused();
  expect(await pos()).toEqual([19,9]);
  await p.keyboard.press('ArrowRight');
  await expect.poll(pos).toEqual([20,9]);
  await p.evaluate(()=>{document.querySelector('#metro').close()});
  await expect(city).toHaveCount(0);
  await p.evaluate(()=>enterMetro());
  await expect(field).toBeFocused();
  expect(await pos()).toEqual([20,9]);
  expect(await p.evaluate(()=>[save.coins,save.metro.caught])).toEqual([37,true]);
  expect(errors).toEqual([]);
});

test('Cross Copperwood using the mini-map and hatch an egg on the way',async({page:p})=>{
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://**',r=>r.abort());
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../../index.html')).href);
  // Simulate a busy tablet with a paint roughly every 250 ms.
  await p.evaluate(()=>{
    const frame=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>setTimeout(()=>frame(fn),250);
    save=newSave();save.chapters={u6:true};enterMetro();
    save.metro.hatchSteps=59;
    Math.random=()=>.42;
  });
  const city=p.locator('#metro');
  await city.getByText('Pennypig').click();
  const walk=async(x,y)=>{
    await city.locator('.trailMap img').scrollIntoViewIfNeeded();
    const box=await city.locator('.trailMap img').boundingBox();
    await p.mouse.click(box.x+box.width*(x+.5)/35,box.y+box.height*(y+.5)/26);
  };
  await walk(34,12);
  await expect(city.locator('h2')).toHaveText('Copperwood Forest',{timeout:14000});
  expect(await p.evaluate(()=>save.metro.eggCount)).toBe(1);
  await walk(34,13);
  await expect(city.locator('h2')).toHaveText('Bargain Boulevard',{timeout:18000});
  await city.getByRole('button',{name:/Menu/}).click();
  await city.getByRole('button',{name:'Creature Guide'}).click();
  await expect(city).toContainText('Hatched!');
  expect(errors).toEqual([]);
});

const stops=[
  'Penny Lane','Bargain Boulevard','Capital Square','Foodie Street','Builder’s Borough',
  'Central Park','Fortune Harbour','Neon Pier','Innovation District','Millionaire Heights',
  'The Underground','Profit Tower','Skyhigh City'
];

async function graduate(p,seed){
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.route('https://**',r=>r.abort());
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../../index.html')).href);
  await p.evaluate(seed=>{
    Math.random=()=>0;
    save=newSave();
    save.chapters={h6:true,u6:true};
    save.metro={chapter:16,district:0,starter:0,lead:0,pets:{0:{lv:50,v:0}},
      caught:true,speed:2,cash:5000,badges:[0,1,2,3,4,5,6,7],...seed};
    enterMetro();
  },seed);
  return p.locator('#metro');
}

async function onStreet(city,index){
  await expect(city.locator('main > h2')).toHaveText(stops[index]);
  await expect(city.locator('.walk canvas')).toBeVisible();
  await expect(city.locator('.trailMap img')).toBeVisible();
}

async function train(city,index){
  await city.getByRole('button',{name:/Travel/}).click();
  await city.locator('.rail button').filter({hasText:stops[index]}).click();
}

// Keep each journey independent on software-rendered CI runners.
for(const first of [1,5,9])test('Street mini-map rescues from '+stops[first]+' to '+stops[first+3],async({page:p})=>{
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const city=await graduate(p,{chapter:20});
  await onStreet(city,0);
  for(let i=first;i<first+4;i++){
    await test.step(stops[i],async()=>{
      await train(city,i);
      await onStreet(city,i);
      expect(await p.evaluate(()=>save.metro.position.district)).toBe(i);
      // The landmark NPC stands at tile (16,7). Project the tile centre
      // onto the actual rendered image so tablet and laptop scaling agree.
      async function talk(){
        const map=city.locator('.trailMap img');
        await map.scrollIntoViewIfNeeded();
        const b=await map.boundingBox();
        await p.mouse.click(b.x+b.width*16.5/35,b.y+b.height*7.5/26);
        await expect(city.locator('.touchScreen .localEvent')).toBeVisible({timeout:10000});
      }
      await talk();
      expect(await p.evaluate(()=>{
        const {x,y}=save.metro.position;
        return Math.abs(x-16)+Math.abs(y-7);
      })).toBe(1);
      await city.locator('.localAnswer').first().click();
      expect(await p.evaluate(()=>save.metro.landmarks)).toEqual(Array.from({length:i-first+1},(_,k)=>k+first));
      await city.locator('.localBack').click();
      await onStreet(city,i);
      if(i===1){
        const cash=await p.evaluate(()=>save.metro.cash);
        await talk();
        await city.locator('.localBack').click();
        await onStreet(city,i);
        expect(await p.evaluate(()=>[save.metro.cash,save.metro.landmarks])).toEqual([cash,[1]]);
      }
      await expect(city.locator('.localEvent')).toHaveCount(0);
    });
  }
  await train(city,0);
  await onStreet(city,0);
  expect(await p.evaluate(()=>save.metro.visited)).toEqual([0,first,first+1,first+2,first+3]);
  expect(errors).toEqual([]);
});

test('Profit Tower needs eight distinct badges on import, by rail and in the story',async({page:p})=>{
  // A duplicate eighth entry in a save must not bypass the tower gate.
  const city=await graduate(p,{district:11,badges:[0,1,2,3,4,5,6,6]});
  await onStreet(city,0);
  expect(await p.evaluate(()=>save.metro.badges.length)).toBe(7);
  await train(city,11);
  await expect(city).toContainText(/eight/i);
  expect(await p.evaluate(()=>save.metro.district)).toBe(0);
  await city.locator('header').getByRole('button',{name:/City$/}).click();
  await city.getByRole('button',{name:'Continue story'}).click();
  await expect(city.locator('main > h2')).toContainText('7/8');
  expect(await p.evaluate(()=>save.metro.visited.includes(11))).toBe(false);

  // Badge collection itself is covered by the campaign test.
  await p.evaluate(()=>save.metro.badges.push(7));
  await city.locator('header').getByRole('button',{name:/City$/}).click();
  await city.getByRole('button',{name:'Continue story'}).click();
  await onStreet(city,11);
  await train(city,0);
  await onStreet(city,0);
  await train(city,11);
  await onStreet(city,11);
  expect(await p.evaluate(()=>save.metro.visited.includes(11))).toBe(true);
});

for(const count of [7,8]){
  test('Walking east from the Underground with '+count+' badges',async({page:p})=>{
    const city=await graduate(p,{
      district:10,badges:Array.from({length:count},(_,i)=>i),
      position:{district:10,x:33,y:12,dir:'right'}
    });
    await onStreet(city,10);
    await city.locator('.walk canvas').press('ArrowRight');
    // At chapter 16 Skyhigh City is also locked without an aircraft.
    await onStreet(city,count===8?11:0);
    expect(await p.evaluate(()=>save.metro.visited.includes(11))).toBe(count===8);
  });
}

test('League checkpoints, rematches, trainer title and one Royal Orb',async({page:p})=>{
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const city=await graduate(p,{chapter:20,orbs:[0,3,1,1]});
  async function play(i){
    return p.evaluate(i=>{
      const name=['Marina','Flint','Lumi','Orion','Sunny'][i];
      const d=document.querySelector('#metro');
      const click=selector=>{
        const b=d.querySelector(selector);
        if(!b)throw Error('Missing '+selector+' '+d.innerText);
        b.click();
      };
      if(!d.querySelector('.leagueStart')?.innerText.includes(name))throw Error(d.innerText);
      click('.leagueStart');click('section button');
      if(d.querySelectorAll('.relayRoster span').length!==[3,3,4,5,6][i])throw Error('Opponent team '+name);
      let warned=false;
      for(let n=0;n<100&&d.querySelector('.duelStage');n++){
        warned=warned||!!d.querySelector('.relayBar.imminent');
        click('.battleFight');click('.battleMove');click('.battleAnswer')
      }
      if(!warned)throw Error('No signature warning');
      return [save.metro.leagueRound,save.metro.orbs[3]];
    },i);
  }
  await city.getByRole('button',{name:'Skyhigh League'}).click();
  for(let i=0;i<5;i++){
    expect(await play(i)).toEqual([i+1,i===4?2:1]);
    if(i===1){
      const code=await p.evaluate(async()=>await encodeSave());
      await city.getByRole('button',{name:/Return/}).click();
      await expect(city).toHaveCount(0);
      await p.evaluate(async code=>{save=(await decodeSave(code)).s;enterMetro()},code);
      await city.getByRole('button',{name:'Skyhigh League'}).click();
    }
  }
  await expect(city.locator('h2')).toHaveText('Hall of Fame');
  await city.getByText('Friendly rematches').click();
  await city.getByRole('button',{name:'Sunny',exact:true}).click();
  expect(await play(4)).toEqual([5,2]);
  await city.getByText('Champion certificate').click();
  await expect(city.locator('h2')).toHaveText('Your certificate');
  await expect(city.locator('.award')).toContainText('Skyhigh Champion');
  await city.locator('header').getByRole('button',{name:/Menu/}).click();
  await city.getByText('Adventure',{exact:true}).click();
  await city.getByText('Trainer card',{exact:true}).click();
  await expect(city.locator('.trainerPass')).toContainText('Skyhigh Champion');
  expect(errors).toEqual([]);
});
