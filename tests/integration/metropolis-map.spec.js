const {test,expect}=require('@playwright/test');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {readFileSync}=require('node:fs');
const game = pathToFileURL(resolve(__dirname,'../../index.html')).href;

test('Offline city script is current',()=>{
  const root=resolve(__dirname,'../..');
  const html=readFileSync(resolve(root,'index.html'),'utf8');
  const source=readFileSync(resolve(root,'metropolis.js'),'utf8');
  expect(html.includes('<script id="metropolis-bundle">\n'+source+'</script>'),'Run node scripts/sync-metropolis.cjs').toBe(true);
});

test('Standalone Map and Y open all campuses, then WildMaps handles discovery, travel and fares',async({page})=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().resourceType()==='script'?r.abort():r.fallback());
  await page.route('https://**',r=>r.abort());
  await page.goto(game);
  await page.evaluate(()=>{
    store.set('save',{name:'Alex',buddy:'letterpup',starter:'letterpup',party:['letterpup'],
      seen:{letterpup:true},caught:1,coins:417,team:{letterpup:{n:1,xp:30,exp:0}},
      chapters:{h6:true,u6:true}});
  });
  await page.reload();
  await page.locator('[data-act=pickProfile]').click();
  for(const [id,title] of [['school','School Map'],['high','Wordsworth High'],['uni','Infinity University']]){
    if(id!=='school')await page.evaluate(id=>{save.pos={map:id,x:34,y:62,dir:'up'};W=null;showWorld()},id);
    await page.locator(id==='high'?'.ky[data-act=townmap]':'.tmenu [data-act=townmap]').click();
    await expect(page.locator('#app h2').first()).toContainText(title);
    if(id!=='uni')await page.locator('.top [data-act=explore]').click();
  }
  await page.locator('[data-act=metro]').click();
  const city=page.locator('#metro');
  await city.getByText('Pennypig').click();
  await city.getByText('☰ Menu').click();
  await expect(city.locator('.sixKeys button')).toHaveCount(6);
  await city.getByRole('button',{name:'Map',exact:true}).click();
  await expect(city.locator('.rail button')).toHaveCount(13);
  await city.getByRole('button',{name:/Capital Square/}).click();
  await expect(city).toContainText('on foot first');
  await city.getByRole('button',{name:'Continue',exact:true}).click();
  await city.getByRole('button',{name:'Copperwood Forest',exact:true}).click();
  await expect(city.locator('h2')).toHaveText('Copperwood Forest');
  await city.getByText('🗺 Travel').click();
  await city.getByText('Fare challenge').click();
  const single=city.getByText(/Single tickets ·/),group=city.getByText(/Group pass ·/);
  const price=async b=>Number((await b.innerText()).match(/\$([\d.]+)/)[1]);
  await (2*await price(single)<await price(group)?single:group).click();
  await expect(city.locator('h2')).toHaveText('Good travelling!');
  expect(await page.evaluate(()=>[save.metro.cash,save.coins])).toEqual([6000,417]);
  await city.getByText('🚆 Return').click();
  await expect(page.locator('#app h2').first()).toContainText('Infinity University');
  expect(errors).toEqual([]);
});
