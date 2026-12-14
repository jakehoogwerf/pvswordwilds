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
  await p.evaluate(()=>{
    save=newSave();save.chapters={u6:true};enterMetro();
    save.metro.hatchSteps=59;
    Math.random=()=>.42;
  });
  const city=p.locator('#metro');
  await city.getByText('Pennypig').click();
  const walk=async(x,y)=>{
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
