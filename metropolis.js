// City records travel in WW2 save codes. Never trust indices or HTML from an import.
function cityRecord(source) {
  const record=x=>x && typeof x==='object' && !Array.isArray(x) ? x : {};
  const m=record(source);
  const integer=(n,max,fallback=0)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:fallback;
  const indices=(items,count)=>Array.isArray(items)?[...new Set(items.filter(n=>integer(n,count-1,-1)>=0))]:[];
  m.cash=integer(m.cash,Number.MAX_SAFE_INTEGER,source==null?5000:0);
  m.bank=integer(m.bank,Number.MAX_SAFE_INTEGER);
  m.assets=integer(m.assets,Number.MAX_SAFE_INTEGER);
  m.chapter=integer(m.chapter,20);
  m.district=integer(m.district,12);
  m.car=integer(m.car,9);
  m.outfit=integer(m.outfit,3);
  m.badges=indices(m.badges,8);
  m.leagueRound=m.chapter===20&&m.badges.length===8?integer(m.leagueRound,5):0;
  m.landmarks=indices(m.landmarks,13).filter(k=>k>0);
  m.finds=indices(m.finds,13);m.cooldown=integer(m.cooldown,4);
  m.side=indices(m.side,40);
  m.owned=Array.isArray(m.owned)?m.owned.filter(x=>typeof x==='string'&&!/[<>&"]/.test(x)):[];
  for(const key of ['pets','jobs','skills','stars','furniture'])m[key]=record(m[key]);
  for(const key of ['jobs','skills','stars'])for(const id of Object.keys(m[key]))m[key][id]=integer(m[key][id],key==='stars'?5:1e8);
  for(const [id,p] of Object.entries(m.pets)){
    if(!/^(0|[1-9]\d{0,2})$/.test(id)||+id>115||!p||typeof p!=='object'){delete m.pets[id];continue}
    p.lv=integer(p.lv,100)||1;p.v=integer(p.v,5);
  }
  if(integer(m.lead,115,-1)<0||!m.pets[m.lead])m.lead=Object.keys(m.pets).length?Number(Object.keys(m.pets)[0]):null;
  if(m.fusion && (![m.fusion.a,m.fusion.b].every(i=>integer(i,115,-1)>=0 && m.pets[i])||m.fusion.a===m.fusion.b))delete m.fusion;
  m.films=indices(m.films,20);
  m.postcards=indices(m.postcards,13);
  m.visited=indices(m.visited,13);
  m.speed=integer(m.speed,2);
  if(![0,3,6].includes(m.starter))delete m.starter;
  m.forest=m.district===0&&m.forest===true;
  m.sound=m.sound===true;
  m.services=indices(m.services,10);
  m.training=record(m.training);
  m.moveSets=record(m.moveSets);
  m.battleWins=integer(m.battleWins,1e8);
  m.bestStreak=integer(m.bestStreak,1e8);
  for(const id of Object.keys(m.training))m.training[id]=integer(m.training[id],100,100);
  m.discoveries=Array.isArray(m.discoveries)?m.discoveries.filter(x=>typeof x==='string'):[];
  m.receipts=Array.isArray(m.receipts)?m.receipts.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&Number.isSafeInteger(x[1])).slice(0,12):[];
  if(!['car','house','item','outfit'].includes(m.goal?.key)||integer(m.goal.i,15,-1)<0)delete m.goal;
  if(m.fusion&&m.fusion.a!==m.lead)delete m.fusion;
  for(const key of ['tone','wall','top','hair','job'])if(integer(m[key],11,-1)<0)delete m[key];
  if(m.district===11&&m.badges.length<8)m.district=0;
  m.house=integer(m.house,8);
  m.gifts=integer(m.gifts,1e9);
  m.paint=integer(m.paint,360);
  if(typeof m.mentor!=='string'||!Object.hasOwn(save.team,m.mentor))delete m.mentor;
  for(const id of Object.keys(m.furniture))if(typeof m.furniture[id]!=='string'||/[<>&"]/.test(m.furniture[id]))delete m.furniture[id];
  return m;
}
// Word Wilds 4. Keep the campus world paused on its map during city visits.
function metroAllowed() {
  return !!(save?.chapters?.u6 || settings.metroAccess ||
    (['localhost','127.0.0.1'].includes(location.hostname) && location.hash === '#metro'));
}
function enterMetro() {
  if (!save || !metroAllowed() || document.querySelector('#metro')) return;
  const m = save.metro = cityRecord(save.metro);
  const d=document.createElement('dialog');
  d.id='metro';d.setAttribute('aria-label','Metropolis');
  document.body.append(d);
  d.onclose=()=>{persist();silence(); d.remove()};
  d.showModal();
  const districts=['Penny Lane','Bargain Boulevard','Capital Square','Foodie Street','Builder’s Borough','Central Park','Fortune Harbour','Neon Pier','Innovation District','Millionaire Heights','The Underground','Profit Tower','Skyhigh City'];
  const types=['Wealth','Machine','Digital','Crystal','Shadow','Cosmic','Fusion'];
  const jobs=['Retail','Hospitality','Banking','Construction','Veterinary','Space agency','Sport','Technology','Entertainment','Detective','Emergency services','Science'];
  const salaries=[20,50,150,500,1500,5000,25000,100000,500000,2500000];
  const topics=['Currency','Commerce','Banking','Engineering','Hospitality','Transport','Data','Innovation'];
  const licences=['Coin','Market','Vault','Factory','Harvest','Clocktower','Signal','Power'];
  const titles=['An invitation','Your first catch','Into Copperwood','The bridge rival','The Coin Gym','Meet Team Profit','A Friend’s Fortune','The Great Shopping Mystery','Trouble at the Bank','The Fusion Laboratory','Sunny’s Secret','The Price of Power','Locked Out','Dr Nought’s Discovery','The Billionaire’s Ball','Betrayal','The Golden Skyscraper','Best Friends, Worst Enemies','The Creature That Bought the World','Some Things Are Priceless'];
  const scenes=[
    'Graduation day! Dr Nought sends a train ticket. “Creatures are vanishing near Penny Lane. Can you help?”',
    'Meet me by the grass! Weaken a creature with Fight, then use a Wild Orb from your Bag.',
    'Pip saw a Team Profit van in Copperwood. Follow the path east.',
    'Pip is waiting by the forest bridge. Show him how you battle!',
    'Sterling guards the Coin Gym. Win his badge to open the market gate.',
    'Chairman Cash smiles from every screen. “At Team Profit, even friendship earns interest.” His collector blocks the road.',
    'Sunny pulls up in a golden limo. “I got the job! I can buy anything now.” Except the driver won’t let Sunny get out.',
    'A price label changes as you reach for it. Earn the Market badge to prove the shop is overcharging.',
    'Every missing cent goes into one account. The bank needs your Vault badge to trace it.',
    'Professor Dividend has built a machine powered by the missing cents. Find out why the creatures are disappearing.',
    'A familiar signature is on the approval form. Sunny has authorised every experiment.',
    'A fused creature is trying to break free. Earn the Factory badge to stop the conveyor.',
    'Sunny cancels your access pass. “You had your turn being the hero.” A Shadow guard approaches.',
    'Dr Nought calls. “Their account ends in forty zeroes. Even I think that’s excessive! Something ancient is feeding on greed.”',
    'The invitation says catering staff only. Bring a Harvest badge to the ball.',
    'Sunny hands your evidence to Chairman Cash. “I was tired of always coming second.” Stop the getaway train with a Clocktower badge.',
    'Collect all eight badges. The lift rises through Profit Tower. Chairman Cash and Professor Dividend are waiting.',
    'Sunny sends out an old friend. The starter refuses to attack. “You remember us?” Sunny whispers. A shadow takes its place.',
    'Avarion bursts from the vault. Sunny grabs your hand. “Let’s do this together, like we used to.”',
    'Sunny returns every stolen cent. Dr Nought grins. “Your debt to each other? Zero.” A golden infinity symbol lights the sky.']
  const route=[0,0,0,0,1,1,9,1,2,8,8,4,10,8,3,6,11,11,11,0];
  const needs={4:0,7:1,8:2,11:3,14:4,15:5};
  const variants=['','Shiny','Golden','Prismatic','Shadow','Celestial'];
  const starters=['Pennypig','Piggybank','Fortuneboar','Centipent','Cashcobra','Fortunaga','Buckaroo','Coinwing','Millionhawk'];
  const roots=[
    'Nickelnose Trufflet Mintusk Porkfolio Hampercent Snoutlet Bankboar Coppercurl Plumplinth Dimehog',
    'Changeadder Slipcoil Medalisk Tillboa Vipersum Intersting Rattlecash Scalecent Coindaconda Vaultviper',
    'Budgetbudgie Flockbook Gulliverge Kookacoin Owlgebra Coinquet Eaglequity Piechart Wrenvenue Magprice',
    'Taxfox Ledgerlynx Bargainbobcat Tigertally Calicost Cheetahque Stampurr Meowney Felinear Profitiger',
    'Chipbot Geardoor Cylindroid Pocketron Bitbank Servolet Bitmatrix Socketicket Pixelplate Bytekeeper',
    'Wagewallaby Kangacoin Chanceroo Skipjack Hophold Jumpchange Lepuslux Springcent Bonusrabbit Dashdeposit',
    'Tellerfin Loanshark Sailfishy Currentsea Payray Pufferbill Gillt Tidebond Waverate Surplusquid',
    'Crowncub Bushbank Koalculator Growlth Grizzledger Honeyfund Shareteddy Honeybearer Yieldcub Beartender',
    'Sapphirax Rubidrake Opalith Pyritail Gemgross Crystoll Dividendrake Quartzilla Ametwist Glimmerwyrm',
    'Vaultagon Solstara Nebuluxe Moondrake Giltwing Stardebt Reservereign Auralis Novarex Orbitlion',
    'Eclipsar'
  ];
  const myth=['Avarion','Aureon Infinity','Chronora','Nebulark','Quantara','Eternox'];
  const names=[...starters,...roots.flatMap(row=>row.split(' ')),...myth];
  // Preserve all 30 original recipe pairs, including previously fused saves.
  const recipes='Tuskarat Pigmenta Aurumboar Midasnout Giltusk Salvault Crownpork Mintaur Pearlsnout Vipertusk Coilspark Cobraxis Prismadder Regalisk Fortunafang Chequercoil Viperion Goldenloop Electroadder Plumeasp Swiftbill Magpieon Hawkflare Ledgerwing Aquilux Monarchirp Owlumen Skymint Sovereagle Griffincome'.split(' ').map((name,i)=>[9+i,10+i,name]);
  const money=c=>'$'+(c/100).toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2});
  const rand=n=>Math.floor(Math.random()*n);
  const pay=c=>{if(m.cash<c){alert('Earn more at work or withdraw from WildBank.');return false}m.cash-=c;return true};
  // Synthesis starts on an explicit gesture. Disconnect the clock and speakers on exit.
  let handlers=[], audio, timer, beat=0, currentTrack=0;
  const score=[
    ['Penny Lane',60,[0,4,7,12,9,7,4,2,5,9,12,16,14,9,7,4]],
    ['Market morning',65,[7,4,0,2,4,7,9,12,7,4,5,9,7,2,0,4]],
    ['Neon express',53,[0,7,12,15,12,7,3,7,5,12,17,19,17,15,12,7]],
    ['Team Profit',48,[0,12,3,10,0,7,6,3,1,13,5,8,7,6,3,1]],
    ['Sunny’s promise',58,[0,7,12,15,14,12,7,5,3,10,14,17,15,12,10,7]],
    ['Above the vault',62,[0,7,11,14,19,16,14,11,4,11,14,16,21,19,16,14]]
    ,['Copperwood',57,[0,7,12,10,7,5,2,5,3,7,10,14,12,10,7,2]],
    ['Gym showdown',52,[0,7,12,0,15,12,7,5,2,9,14,2,17,14,9,7]],
    ['Skyhigh League',55,[0,7,3,10,12,7,15,14,5,12,8,15,17,12,10,7]],
    ['Champion’s flight',60,[0,4,7,9,12,11,9,7,5,9,12,16,19,16,14,12]]
  ];
  function silence(){clearInterval(timer);audio?.close();audio=null}
  function tone(note,len,gain,shape='sine'){
    if(!audio||document.hidden)return;
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
    o.type=shape;o.frequency.value=440*2**((note-69)/12);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(gain*volume()/100,t+.025);
    g.gain.setTargetAtTime(0,t+.04,len/5);
    o.connect(g).connect(audio.destination);o.start();o.stop(t+len+.1);
  }
  function volume(){return [0,25,50,75,100].includes(m.volume)?m.volume:50}
  function music(){
    if(audio){m.sound=false;silence();return soundDesk()}
    if(!window.AudioContext)return note('Audio is unavailable on this device.');
    m.sound=true;audio=new AudioContext();audio.resume();
    timer=setInterval(()=>{
      const [,base,tune]=score[m.track>=0&&Number.isInteger(m.track)&&m.track<score.length?m.track:currentTrack];
      const i=beat++%16;
      tone(base+tune[i],.48,.08);
      if(i%4===0)tone(base-12+[0,0,5,7][i/4],1,.04,'triangle');
    },245);persist()
  }
  function soundDesk(){
    page('Sound studio',btn(audio?'Mute':'Start music',()=>{music();soundDesk()})+'<p>Volume</p>'+
      [0,25,50,75,100].map(v=>btn(v+'%',()=>{m.volume=v;soundDesk()},v===volume()?'gold':'')).join('')+
      '<p>Choose a track or let the music follow your journey.</p>'+
      list(['Automatic',...score.map(t=>t[0])],(t,i)=>btn(t,()=>{m.track=i-1;if(!audio)music();soundDesk()},(m.track??-1)===i-1?'gold':'')))
  }
  const btn=(label,fn,cls='')=>'<button class="'+cls+'" data-m="'+(handlers.push(fn)-1)+'">'+label+'</button>';
  d.onclick=e=>{const b=e.target.closest('[data-m]');if(b&&d.contains(b)) handlers[b.dataset.m]()};
  function page(title,body){
    currentTrack=m.forest?6:m.district===11?3:m.district>=7?2:m.district>0?1:0;
    persist();
    d.classList.toggle('walking',body.includes('class="walk"'));
    d.innerHTML='<header>'+btn('🏙 City',town)+(m.lead==null?'':btn('☰ Menu',startMenu))+'<strong>'+money(m.cash)+'</strong>'+btn('🚆 Return',()=>d.close())+'</header><main><h2>'+title+'</h2>'+body+'</main>';
    d.style.setProperty('--shell',consoleColour());
    const main=d.querySelector('main'),titleBar=main.querySelector('h2');
    const scene=main.querySelector(':scope > :is(.walk,.inside,.duelStage,.film,.stadium,.localStamp,.questStrip,[data-estate],.rail)');
    const lower=document.createElement('div');
    lower.className='touchScreen';
    while(titleBar.nextSibling)lower.append(titleBar.nextSibling);
    if(scene)main.append(scene);
    main.insertAdjacentHTML('beforeend','<div class="hinge" aria-hidden="true">WORD WILDS &nbsp; ✦ &nbsp; IV</div>');
    main.append(lower);

    d.scrollTop=0;
    // Only the current screen needs callbacks.
    const live=[];
    d.querySelectorAll('[data-m]').forEach(b=>{live.push(handlers[b.dataset.m]);b.dataset.m=live.length-1});
    handlers=live;
  }
  function note(msg,next=town){page('Metropolis',msg+'<p>'+btn('Continue',next,'gold')+'</p>')}
  const list=(items,fn)=>'<section>'+items.map(fn).join('')+'</section>';
  function rollVariant(){
    const roll=Math.random();
    const v=roll<.0004?5:roll<.0024?4:roll<.0124?1:0;
    return v;
  }
  function addPet(id,v=rollVariant()){
    const pet=m.pets[id] ||= {lv:1,v:0};
    pet.v=Math.max(pet.v,v);
    pet.catches=(pet.catches||0)+1;
    return [variants[pet.v],names[id]].filter(Boolean).join(' ');
  }
  function start(){
    if(m.lead!=null)return town();
    page('🚆 Welcome to Metropolis',scenes[0]+btn('Watch arrival',()=>screen(0,start))+'<p>Choose your travelling companion.</p>'+list([0,3,6],i=>btn(sprite(i)+names[i],()=>{
      addPet(i);m.starter=i;m.lead=i;m.chapter=1;town()
    })));
  }
  function sprite(i,partner=i===m.fusion?.a?m.fusion.b:null,variant=null){
    const fused=partner!=null;
    if(fused&&partner<i&&recipes.some(([x,y])=>x===partner&&y===i)) [i,partner]=[partner,i];
    const v=variant??Math.max(m.pets[i]?.v||0,fused?m.pets[partner]?.v||0:0);
    const stars=Math.min(5,Math.max(m.stars[i]||0,fused?m.stars[partner]||0:0));
    // A shared palette ties each starter's three ages together.
    const hue=n=>n<9?[345,159,207][Math.floor(n/3)]+(n%3)*7:(n*137+35)%360;
    const primary=[`hsl(${hue(i)},77%,66%)`,'#80ecec','#ffcd44','#ff85d2','#685399','#4950b4'][v];
    const accent=[`hsl(${(hue(i)+62)%360},82%,54%)`,'#2884eb','#f58a24','#46fff7','#dd7cff','#82defc'][v];
    function kit(primary,accent){
    const ink='#191931',gold='#ffcb44',cream='#fff2c8';
    const style=(f,w,s)=>' fill="'+f+'" stroke="'+(w?s:'none')+'" stroke-width="'+w+'"';
    const P=(d,f=primary,w=2,s=ink)=>'<path d="'+d+'"'+style(f,w,s)+'/>';
    const C=(x,y,r,f=primary,w=2,s=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+style(f,w,s)+'/>';
    const E=(x,y,a,b,f=primary,w=2,s=ink)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'"'+style(f,w,s)+'/>';
    const G=(t,v)=>'<g transform="'+t+'">'+v+'</g>';
    const M=v=>v+G('translate(100 0) scale(-1 1)',v);
    const eye=(x,y,r=5)=>C(x,y,r,ink,0)+C(x-.3*r,y-.34*r,r*.36,'white',0)+C(x+.36*r,y+.34*r,r*.16,'#b6eaff',0);
    const gem=(x,y,r=5,f=gold)=>G('translate('+x+' '+y+') scale('+r/5+')',P('M0-5 1.5-1.5 5 0 1.5 1.5 0 5 -1.5 1.5 -5 0 -1.5-1.5Z',f,0));
    const coin=(x,y,r=7)=>C(x,y,r,gold,1.7)+C(x,y,r*.68,'#ffae30',1,cream)+E(x,y,r*.17,r*.43,cream,0);
      return {P,C,E,G,M,eye,gem,coin,ink,gold,cream};
    }
    const {P,C,E,G,M,eye,gem,coin,ink,gold,cream}=kit(primary,accent);
    function drawSpecies(i,primary,accent){
      const {P,C,E,G,M,eye,gem,coin,ink,gold,cream}=kit(primary,accent);
        if ((i>=0&&i<=8)||(i>=110&&i<=115)){
          const a=accent,p=primary,c=cream,g=gold,w='#fff',k=ink,
            shine=(x,y)=>E(x,y,4,1.6,w,0),
            line=d=>P(d,'none',1.8),
            cheeks=(x,y)=>M(E(x,y,4,2,'#ff987a',0)),
            hoof=(x,y)=>P('M'+x+' '+y+'l-2 9q4 3 11 0l1-8',a),
            snout=(x,y)=>G('translate('+x+' '+y+')',E(0,0,12,8,'#ffb39e')+E(-4,0,2,3,k,0)+E(4,0,2,3,k,0)+shine(-2,-5)),
            tail=P('M72 53C94 64 97 38 86 43S92 60 96 40','none',3),
            fork=P('M45 45L44 54 40 58 46 56 51 58 47 53 49 45','#ff757a',1),
            talons=M(P('M36 67Q20 80 38 77L43 79 46 69Z',g)+line('M35 73L34 77'));
          switch(i){
            case 0: // Pennypig
              return tail+M(hoof(30,68)+P('M26 39Q3 40 10 12Q32 9 36 30Z')+P('M24 33Q13 34 15 19Q28 20 28 29',a,0))+
                E(50,47,34,29)+P('M21 54Q45 80 80 55Q51 89 21 54',a,0)+M(eye(32,44,6))+cheeks(27,52)+snout(50,53)+
                coin(50,25,8)+shine(35,30)+line('M46 64Q50 68 54 64');
            case 1: // Piggybank
              return tail+hoof(27,66)+hoof(65,66)+E(52,47,32,28)+P('M22 48Q41 76 81 51L77 61Q52 90 24 62Z',a,0)+
                coin(58,13,9)+P('M43 23H71',k,4)+
                P('M22 40Q6 28 15 19L33 30')+E(34,48,23,21)+P('M33 32Q35 18 50 20Q56 40 40 40Z')+
                eye(33,46,6)+E(15,55,9,8,'#ffba97')+E(11,54,1,3,k,0)+E(17,54,1,3,k,0)+
                line('M27 59Q31 62 35 56')+shine(23,38)+C(68,46,11,g)+C(68,44,3,k)+P('M67 45L65 52H71L69 45',k,0);
            case 2: // Fortuneboar
              return M(hoof(23,68)+P('M15 66L4 49 16 51 5 26 24 34 27 8 45 23 50 65Z',a))+
                P('M17 52L26 29 50 20 74 29 83 52 71 72 50 79 29 72Z')+M(P('M23 62Q4 57 7 37Q12 48 28 48L30 59Z',c)+
                eye(34,44,6)+P('M20 34L22 27 45 40 41 44Z',g)+P('M30 58L20 50 18 63 27 66Z',g))+
                snout(50,55)+P('M32 27L28 8 42 18 50 4 58 18 72 8 68 27 50 35Z',g)+gem(50,21,7,k)+gem(50,67,5,c);
            case 3: // Centipent
              return P('M56 70Q91 80 90 47Q82 61 61 56Z',a)+coin(88,44,8)+E(46,67,30,11)+E(44,58,24,9,a)+
                P('M28 41Q23 55 39 64Q63 63 57 52L50 40Z')+P('M38 50Q38 61 53 63L55 56Z',c,0)+
                E(38,33,27,21)+eye(22,33,6)+eye(48,33,7)+G('translate(-14 -1)',fork)+P('M21 43Q28 38 39 43L46 48Q37 57 23 50Z',c,0)+
                line('M27 44Q33 48 39 43')+gem(37,21,5,g)+shine(23,22);
            case 4: // Cashcobra
              return E(50,68,33,11,a)+P('M34 59Q23 57 7 33L14 12 43 22H57L86 12 93 33Q77 57 66 59Z',a)+
                M(coin(19,26,7)+line('M11 32L29 51'))+P('M30 35Q43 55 29 68Q50 78 71 68Q57 55 70 35Z')+
                P('M41 42L43 69 57 69 59 42Z',c,0)+line('M42 56H58M42 63H58')+E(50,31,24,19)+
                M(eye(38,32,5)+P('M30 21L43 26 41 28Z',k,1))+gem(50,21,5)+fork+line('M43 42Q49 46 57 42');
            case 5: // Fortunaga
              return M(P('M35 47Q7 40 6 10L21 22 19 9 38 33Z',g)+P('M20 52L3 41 17 40 8 25 37 43Z',a))+
                P('M40 37C6 74 49 80 69 69L89 59Q78 84 38 79C-2 71 12 41 36 31Z')+
                P('M53 35C16 64 58 46 72 50C96 65 73 82 35 69C13 57 36 32 39 28Z',a)+coin(63,63,9)+
                P('M24 26L34 15H66L76 26 64 41 50 49 36 41Z')+M(P('M30 26L45 31Q34 39 30 26Z',c)+P('M28 24L25 4 41 19Z',g))+
                gem(50,22,8)+line('M44 40Q50 37 56 40')+M(P('M37 36Q11 44 9 57','none',2,g));
            case 6: // Buckaroo
              return talons+P('M24 44Q26 26 41 24L36 12 49 18 58 7 62 23Q80 30 76 53Q75 73 50 73Q19 72 24 44Z')+
                M(P('M26 41Q12 51 14 68L24 63 28 67 33 51Z',a))+E(50,58,15,12,c,0)+M(eye(37,39,7))+cheeks(31,47)+
                P('M41 45L50 40 59 45 50 53Z',g)+coin(50,62,6)+shine(42,28);
            case 7: // Coinwing
              return P('M51 55Q37 73 12 73L25 64 11 63 40 48Z',a)+P('M60 40Q72 10 94 7L83 22 94 20 76 42Z')+
                P('M28 50Q58 41 54 28Q62 9 83 22L91 36Q79 36 74 57Q56 78 28 50Z',c)+
                P('M30 57Q24 50 5 47L16 43 4 35 21 36 9 24Q40 27 52 46Z')+P('M14 32L37 42 19 40 36 47',a,0)+coin(44,48,9)+
                E(67,30,15,14)+eye(73,30,6)+P('M80 29L95 35 79 39Z',g)+shine(63,22)+P('M53 60L56 76 62 65 69 71 65 58Z',g);
            case 8: // Millionhawk
              return M(P('M42 51Q21 40 4 6L6 34 14 41 5 39 17 56 10 56 29 66Z')+P('M9 26L36 50 14 40 28 54',a,0)+coin(21,43,6))+
                talons+P('M30 41Q50 26 70 41L61 65 50 78 39 65Z',a)+P('M23 13L46 24 50 9 54 24 77 13 72 39 64 49 50 64 36 49 28 39Z',c)+
                M(eye(39,35,5)+P('M21 20L42 23 46 34 26 29Z'))+P('M40 43L50 36 60 43 50 56Z',g)+gem(50,27,4);
            case 110: { // Avarion, the vault dragon
              const ruby=v?p:'#dc2652',fire=v?a:'#ff742a';
              return M(P('M43 50Q30 7 3 10L14 22 5 20Q16 33 3 55Q20 45 24 62L40 59Z',ruby)+
                P('M41 52L14 21Q24 38 12 48Q26 38 30 54Z',k)+P('M40 50L14 21 24 24Z',fire,0)+
                P('M39 55L20 59 13 73 28 69 35 74Z',ruby)+coin(21,68,7))+
                P('M31 49L50 38 69 49 62 71 50 83 38 71Z',k)+
                M(P('M50 66L30 54 36 68 50 78Z',g)+P('M40 36Q19 23 26 4L46 25Z',g)+P('M38 32L28 13 39 24Z',fire,0))+
                P('M50 17L77 29 68 40 78 44 61 52 57 60 43 60 39 52 22 44 32 40 23 29Z',ruby)+
                M(P('M29 31L47 39Q35 47 29 31Z',c)+E(39,38,1,3,k,0)+P('M35 47L38 57 43 50Z',w,1))+
                P('M39 47L50 43 61 47 56 56 44 56Z',fire)+M(C(45,49,1.6,k,0))+
                P('M35 24L33 10 43 17 50 3 57 17 67 10 65 24 50 31Z',g)+gem(50,20,7,ruby)+gem(50,69,6,w);
            }
            case 111: { // Aureon Infinity, the endless guardian
              const jade=v?p:'#29ceac',light=v?a:'#ffdc6a';
              return E(50,22,22,16,'none',2,light)+M(
                P('M45 49Q20 28 5 5Q2 22 13 33L3 27Q6 44 19 48L9 47Q21 65 44 58Z',c)+
                P('M43 54Q19 43 9 21L24 36 17 22 43 43Z',light,1)+
                P('M45 54L16 39 29 51Z',jade,0)+gem(16,14,4,w))+
                P('M50 82Q27 52 40 35H60Q73 52 50 82Z',jade)+
                M(P('M40 33L27 17 29 32 21 29Q25 42 40 43Z',jade)+P('M42 25L32 5 46 16Z',light))+
                P('M50 12Q76 28 63 43L50 54 37 43Q24 28 50 12Z',c)+
                M(P('M34 30L47 35 43 42Z',jade,1)+eye(42,36,3.5))+gem(50,24,7,jade)+
                P('M46 44H54L50 48Z',k,0)+
                [k,light,w].map((col,n)=>P('M50 64C17 29 9 95 50 64C83 29 91 95 50 64','none',[10,6,1][n],col)).join('')+gem(50,63,8,w);
            }
            case 112: { // Chronora, keeper of the hours
              const plum=v?p:'#8147bf',rose=v?a:'#ff88c9';
              return C(50,37,33,k,2,g)+C(50,37,29,plum,1,c)+
                Array.from({length:12},(_,n)=>G('rotate('+n*30+' 50 37)',P('M50 9V15','none',2,c))).join('')+
                P('M35 22L50 37 69 26','none',3,g)+
                M(P('M44 39L6 16 14 41 4 36 14 55 7 55 29 72 44 58Z',plum)+
                  P('M34 46L12 28 19 44 29 53Z',rose,1)+gem(21,54,5,c))+
                P('M29 26L45 32H55L71 26 67 48 50 62 33 48Z',k)+
                M(C(40,42,9,g,1)+C(40,42,7,c,0)+eye(41,42,5))+
                P('M45 48L50 55 55 48 50 45Z',g,1)+
                P('M36 56H64L55 67 64 80H36L45 67Z',g)+P('M41 59H59L50 67Z M41 77L50 69 59 77Z',rose,1)+gem(50,67,4,w);
            }
            case 113: { // Nebulark, comet phoenix
              const blue=v?p:'#4452da',sky=v?a:'#62f5ff';
              return M(P('M48 59Q31 61 5 5Q1 31 17 43L4 35Q11 60 39 61L18 75Q42 72 48 59Z',blue)+
                P('M42 56Q14 37 9 17L28 39 21 21Q41 35 42 56Z',sky,1)+
                P('M16 45L35 56 23 54Z',w,0)+gem(14,29,4,w)+gem(28,60,3,g))+
                P('M40 48Q55 42 63 33 66 63 45 68L57 72 30 83 38 69 21 70Q39 61 40 48Z',blue)+
                P('M42 52Q62 43 59 34Q65 65 34 75Z',sky,0)+
                P('M61 24L88 26 68 36Z',g)+P('M70 29Q66 15 48 18L26 5 35 21 24 17 39 34 31 35 47 50 63 39Z',sky)+
                P('M37 24L59 28 67 25Q56 43 37 24Z',k,1)+eye(56,30,5)+gem(55,30,3,g)+gem(46,44,6,w)+gem(78,14,6,g);
            }
            case 114: { // Quantara, the twin-orbit stag
              const ice=v?p:'#65fbe8',blue=v?a:'#3368ea';
              return M(G('rotate(32 50 49)',E(50,49,49,15,'none',1.5,ice)+C(2,49,4,g,1))+
                P('M42 34L19 24 11 5 22 16 28 18 25 3 35 18 41 14 37 25 48 30Z',ice)+
                P('M39 44L17 31 21 45 39 52Z',blue))+
                P('M38 44L62 44 68 64 50 82 32 64Z',blue)+
                M(P('M50 75L28 57 36 73Z',ice,1))+
                P('M50 21L70 34 64 49 57 53 56 62 44 62 43 53 36 49 30 34Z',ice)+
                M(P('M31 36L47 43 42 51Z',k,1)+gem(41,44,3,w))+
                P('M50 6L60 24 50 39 40 24Z',blue)+gem(50,24,8,c)+P('M44 55H56L50 60Z',k,0)+gem(50,69,6,w);
            }
            case 115: { // Eternox, living eclipse
              const dusk=v?p:'#7644cb',ember=v?a:'#ff625d';
              return C(50,33,29,k,3,ember)+P('M24 26Q50 -12 76 26Q49 1 24 26Z',c,0)+
                M(P('M49 57Q21 38 12 9Q0 32 16 49L4 42Q10 68 38 67L23 78 46 74Z',dusk)+
                  P('M42 59Q15 48 11 22Q9 48 25 55L16 54Z',ember,0)+gem(19,42,4,c))+
                P('M50 84Q46 71 34 66L41 65Q21 53 30 31L37 40 50 21 63 40 70 31Q79 53 59 65L66 66Q54 71 50 84Z',k,1.4,dusk)+
                M(P('M31 40L47 48Q36 56 31 40Z',ember,0)+gem(40,47,3,w))+
                P('M39 54Q50 70 61 54Q50 79 39 54Z',ember,0)+gem(50,34,6,c)+gem(50,14,4,ember);
            }
          }
        }
        if(i>=9&&i<=28){
          const blush='#ff8992',ivory='#fffaf0',silver='#c6dbf4';
          const move=(x,y,s,art)=>G('translate('+x+' '+y+') scale('+s+')',art);
          const glint=(x,y)=>E(x,y,3,1.5,ivory,0);
          const shade=path=>P(path,'#19193133',0);
          const tusk=P('M22 62Q8 58 10 37Q15 48 27 48Q35 55 22 62Z',cream);
          const pig=(x,y,s,metal=false)=>move(x,y,s,
            E(-17,4,5,2.6,blush,0)+E(17,4,5,2.6,blush,0)+eye(-13,-2,6)+eye(13,-2,6)+
            E(0,9,13,9,metal?silver:blush)+P('M-8 9Q0 16 9 8Q8 17 0 17Q-8 16 -8 9',metal?'#829bbf':'#e85476',0)+
            E(-5,9,2,3.4,ink,0)+E(5,9,2,3.4,ink,0)+glint(-3,4));
          const ear=(x,y,s,r)=>G('translate('+x+' '+y+') rotate('+r+') scale('+s+')',
            P('M-9 5Q-13 -17 -9 -17Q4 -15 10 2Z')+P('M-6 2L-7 -11Q1 -8 5 0',accent,0));
          const foot=(x,y,r=0)=>G('translate('+x+' '+y+') rotate('+r+')',
            P('M-6 -9L-6 1Q-4 6 5 3L7 -9',accent)+P('M-1 4L0 0L2 4',ink,1));
          const tail=P('M72 43C96 49 96 29 87 31C81 32 86 44 95 29','none',3);
          switch(i){
            case 9: // A flying nickel
              return M(P('M36 45Q15 25 5 33Q4 42 14 45Q7 52 21 54Q16 61 34 65',accent)+
                P('M13 38L26 46M16 48L28 52','none',1.4))+foot(35,73,14)+foot(65,73,-14)+
                C(50,45,30)+C(50,45,25,silver)+ear(30,28,1,-7)+ear(70,28,1,65)+
                C(50,46,23)+shade('M28 49Q51 76 72 48Q70 69 50 69Q31 69 28 49')+pig(50,44,1,true)+gem(50,28,5,ivory);
            case 10: // Mushroom piglet carrying a truffle
              return foot(41,74)+foot(63,74)+P('M32 72Q18 59 36 35L65 33Q84 58 71 70Q52 83 32 72')+
                E(52,65,14,10,cream)+ear(30,42,.9,-34)+ear(70,42,.9,86)+E(50,47,24,17)+pig(50,44,.82)+
                P('M14 35C15 1 79 -13 87 33Q82 40 52 33Q20 40 14 35Z',accent)+
                E(36,20,8,5,cream,0)+C(66,26,6,cream,0)+C(54,13,4,cream,0)+glint(25,29)+
                C(61,66,10,'#985849')+P('M57 65L59 61L64 63M65 69L62 72','none',2,cream)+E(73,66,6,5)+E(45,70,7,5);
            case 11: // Charging boar with peppermint leaves
              return tail+foot(28,72,20)+foot(73,70,-42)+P('M26 67L12 42L26 17L59 10L84 26L88 54L68 66L41 70Z')+
                shade('M83 27Q81 54 42 64L59 68L86 54Z')+
                P('M39 31Q37 9 25 6Q51 2 50 18Q58 4 76 7Q71 26 39 31Z',accent)+P('M42 27L64 13','none',2)+
                ear(27,29,1,-12)+ear(62,31,1,83)+E(41,45,25,22)+pig(38,42,.96)+G('translate(-2 3) scale(.76 1)',tusk)+G('translate(79 4) scale(-1 1)',tusk)+coin(74,40,7);
            case 12: // Briefcase courier
              return foot(29,73,15)+foot(66,71,-36)+P('M24 71Q10 39 34 31L63 31Q87 39 66 70Z',accent)+
                P('M27 39L48 65L61 41',ivory)+P('M40 42L51 42L50 49L55 57L48 65L41 56L45 49Z',gold)+
                ear(26,23,.92,7)+ear(61,23,.95,59)+E(44,31,25,20)+pig(44,28,.83)+
                P('M67 54V46H82V54','none',4)+P('M56 51H92V74H56Z','#974f44')+P('M56 52V60L74 65L92 60V52Z','#c97948')+coin(74,63,4)+E(67,48,7,5);
            case 13: // Percent aerobat
              return P('M8 70Q33 24 86 5L65 35L94 23Q75 66 10 75Z',accent)+
                G('rotate(-26 47 47)',foot(28,68)+foot(55,69)+E(44,49,30,23)+ear(26,34,.8,-9)+ear(57,34,.9,75)+pig(39,45,1))+
                P('M62 70L88 38','none',7)+P('M62 70L88 38','none',3,gold)+coin(64,43,7)+coin(86,65,7)+gem(15,21,7);
            case 14: // Tiny outlet
              return P('M62 64C88 75 95 48 83 27','none',5)+P('M76 29L73 16H90L92 26Z',gold)+P('M77 16L76 6M85 16V6','none',4)+
                M(foot(36,74))+P('M19 60V35Q19 23 33 23H61Q74 23 74 38V61Q74 72 61 72H33Q19 72 19 60Z')+
                ear(30,26,.9,-6)+ear(62,26,.9,67)+pig(46,44,1.18,true)+P('M39 28H55','none',3)+gem(19,59,6,accent);
            case 15: // Monumental bank boar
              return M(foot(27,74)+foot(40,74))+P('M10 53L19 22H81L90 53L78 70H22Z')+
                M(P('M17 26V63H28V26Z',cream)+P('M21 35V59','none',2,'#df9736'))+
                P('M9 28L50 5L91 28V32H9Z',accent)+coin(50,20,8)+pig(50,46,1.03)+M(tusk)+M(P('M28 37L41 40','none',3));
            case 16: // Spiral tail
              return C(69,32,26,accent)+P('M64 54C91 47 96 16 69 14C46 12 45 41 65 42C78 42 81 21 65 26C60 27 60 35 67 34','none',4)+
                foot(49,73,8)+foot(75,71,-14)+P('M20 51Q32 30 61 39Q93 44 80 68L31 72Z')+
                ear(18,43,.85,3)+ear(43,39,.88,65)+C(31,54,22)+pig(30,52,.84)+coin(60,58,9)+glint(75,12);
            case 17: // Plinth
              return P('M7 77L13 65H87L93 77Z',accent)+P('M17 65L22 50H78L83 65Z',gold)+
                ear(31,30,1.06,2)+ear(69,30,1.06,55)+P('M18 54Q24 8 50 13Q77 9 82 54Z')+pig(50,35,1)+
                P('M11 48Q50 57 89 48L84 58Q50 65 16 58Z',accent)+M(E(31,53,8,6))+gem(50,66,8);
            case 18: // Dime hedgehog
              return foot(29,74)+foot(69,74)+P('M16 66L5 44L16 45L9 23L28 30L26 10L46 23L57 5L66 24L85 14L80 34L95 30L87 53L94 57L77 70Z',accent)+
                P('M13 63Q17 32 51 31Q80 31 84 60Q82 79 25 73Z')+ear(45,39,.75,72)+pig(33,54,.95,true)+coin(68,50,10)+coin(75,65,6);
          }
          const snake=(d,w=16)=>P(d,'none',w+4)+P(d,'none',w,primary)+P(d,'none',w*.42,accent);
          const face=(x,y,s=1,rot=0)=>G('translate('+x+' '+y+') rotate('+rot+') scale('+s+')',
            P('M-24 0C-23 -24 22 -25 24 0Q26 16 0 17Q-27 16 -24 0Z')+
            P('M-22 4Q0 10 22 4Q19 16 0 16Q-19 16 -22 4',cream,0)+
            eye(-13,-2,6.4)+eye(13,-2,6.4)+E(-3,2,1,1.6,ink,0)+E(3,2,1,1.6,ink,0)+glint(-7,-12)+
            P('M-10 7Q0 13 10 7','none',1.6)+P('M0 10V16M-5 20L0 16L5 20','none',2,blush));
          const pile=E(51,69,34,10)+E(51,60,26,9,accent);
          switch(i){
            case 19:
              return snake('M13 69Q30 50 47 64Q74 79 83 48Q87 19 47 32L39 41',14)+
                coin(81,48,8)+coin(72,62,7)+face(34,37,1.12,-9)+gem(35,23,5);
            case 20:
              return P('M22 73L35 50L61 58L86 15L92 69L83 76L73 68L61 77L50 69L38 78Z',cream)+
                P('M72 51L85 47M68 59L84 55','none',2)+snake('M75 19C51 13 36 23 49 41C74 70 24 77 26 55',14)+face(29,46,1,-19);
            case 21:
              return M(P('M46 63Q6 50 9 16L41 40L46 63Z',accent)+P('M16 29L31 44','none',3,cream))+
                pile+E(50,44,15,23)+face(50,26,1.01)+P('M30 39L50 60L70 39L65 56L50 68L35 56Z','#fd5675')+coin(50,60,12);
            case 22:
              return snake('M86 67C75 47 52 62 62 34Q67 18 49 22',15)+
                P('M14 54L23 33H56L73 54V76H14Z',accent)+P('M14 54H73V74H14Z')+
                P('M20 60H65V69H20Z',ink)+coin(43,65,5)+face(37,27,.98)+M(gem(22,49,4));
            case 23:
              return snake('M84 66Q78 47 66 49C45 50 66 80 31 70C12 65 16 49 34 48Q67 48 60 23',15)+
                face(59,27,1.06,13)+P('M10 24H31M20 14V34','none',8)+P('M10 24H31M20 14V34','none',4,gold)+gem(79,62,5);
            case 24:
              return M(P('M46 44C0 42 2 7 18 11Q36 14 46 44M43 49C14 73 3 44 16 40Z',cream))+
                P('M48 67L79 78L68 61Z',gold)+snake('M62 66Q24 66 48 35',17)+face(51,29,.99)+
                M(P('M43 16L37 7','none',2)+C(37,7,3,accent))+coin(49,55,6);
            case 25:
              return snake('M83 24C95 85 36 84 29 35',14)+coin(85,35,8)+coin(83,23,9)+coin(79,11,7)+
                G('rotate(-19 29 35)',P('M22 20L10 7L12 30M35 20L47 7L46 31',accent)+face(30,37,1.03))+gem(57,56,7);
            case 26:
              return P('M14 52L23 68H80L90 52L77 76H26Z',gold)+
                P('M10 38L19 61L30 38M70 38L81 61L92 38',accent)+snake('M51 60V33',16)+
                P('M8 39H93','none',3)+face(51,24,.89)+coin(20,40,8)+coin(82,40,8)+gem(51,60,6);
            case 27:
              return snake('M45 53C6 75 3 31 30 29C60 28 48 77 78 66C99 54 79 29 58 54Q26 83 37 52',19)+
                face(42,31,1.26,-6)+coin(43,17,7)+gem(78,55,6,ivory);
            case 28:
              return P('M48 72C6 59 3 23 21 12Q50 24 79 12C97 23 94 59 48 72Z',accent)+
                M(P('M16 25L31 31L21 37L35 45','none',4,gold))+pile+face(50,29,1.03)+
                P('M35 15L31 5L44 11L50 4L57 11L69 5L65 15Z',gold)+C(50,61,15,silver)+
                C(50,61,10,ink)+C(50,58,4,gold,0)+P('M50 59V66','none',4,gold);
          }
        }
      if(i>=29&&i<=48){
        const a=accent,p=primary,k=ink,g=gold,w=cream,
          s=d=>P(d,'none',1.7), shine=d=>P(d,'#ffffff70',0),
          feet=(x=38,y=75)=>M(E(x,y,8,4,g)+s('M'+x+' '+(y+1)+'v3')),
          bill=(x,y,r=1)=>G('translate('+x+' '+y+') scale('+r+')',P('M-7 0Q0-6 7 0Q5 6 0 9Q-1 3-7 0Z',g)),
          grin=(x=50,y=46,z=1)=>G('translate('+x+' '+y+') scale('+z+')',P('M-4-2Q0-5 4-2L0 2Z',k,1)+s('M-7 3Q-4 7 0 2Q4 7 7 3')),
          paw=(x,y)=>E(x,y,8,6,w)+s('M'+(x-2)+' '+(y+2)+'v3m4-3v3'),
          blush=(x,y)=>E(x,y,4,2,'#ff8789',0);
        switch(i){
          case 29: // Budgie with scalloped cheeks and a crest
            return P('M58 61L91 66L79 70L89 78Q61 76 52 69Z',a)+feet(41)+
              P('M32 67Q9 45 24 25Q29 15 43 14L37 5Q48 6 53 14L58 6L62 18Q78 29 72 53Q76 73 55 74Q42 75 32 67Z')+
              P('M25 38Q21 24 36 24Q46 25 50 30Q64 21 66 37Q67 54 47 56Q27 54 25 38Z',w,0)+
              P('M64 49Q81 40 80 65L75 62L73 69Q57 62 64 49Z',a)+
              eye(35,37)+eye(57,37)+bill(46,43)+blush(31,46)+blush(61,46)+coin(47,63,6)+shine('M27 24Q32 14 45 18Q34 19 27 24');
          case 30: // Flockbook nestling sits between the open covers
            return M(P('M49 39Q27 32 9 38L12 72L49 79Z',a)+P('M50 40Q34 32 14 32L16 67Q33 66 50 77Z',w))+
              P('M24 36Q23 12 47 14Q52 6 65 6L58 15Q79 21 75 43Q67 60 48 61Q25 57 24 36Z')+
              M(P('M24 40Q4 44 11 59L16 55L18 62Q33 57 32 44Z',a)+eye(39,33,6)+blush(34,43)+s('M26 61L38 65'))+
              bill(50,38)+P('M49 59H57V78L53 74L49 78Z',g);
          case 31: // Gull coasting on ocean swells
            return M(P('M48 44Q28 9 4 11L16 21L5 20L20 32L11 31Q19 46 42 57Z',a)+P('M42 49L13 17Q33 25 42 49',w,0))+
              P('M31 43Q28 22 44 17Q66 11 69 38Q74 55 57 68L47 75L48 68L38 71L40 62Q30 55 31 43Z')+
              E(49,48,15,16,w,0)+eye(42,32)+eye(59,32)+P('M44 40Q62 31 80 45L63 45Q55 51 44 40Z',g)+
              s('M57 43H71')+M(P('M10 74Q21 63 33 73Q22 69 22 80Z','#6ddae7',1.5));
          case 32: // Kookaburra on a branch
            return P('M54 47L92 56L88 63L94 70L48 62Z',a)+P('M12 71L73 68L87 63L79 72L81 78H12Z','#ba7349')+
              P('M34 52Q17 18 51 15L62 6L60 15L78 12L68 22Q82 41 68 56Q59 72 34 65Z')+
              P('M33 28Q49 21 69 31L54 37L34 37Z',a)+P('M10 34Q24 24 38 32L42 40Q20 52 10 34Z',g)+
              s('M12 36Q26 42 39 36')+eye(44,29,7)+P('M58 41Q72 40 80 60Q55 65 58 41Z',a)+
              coin(26,50,8)+E(40,68,6,4,g)+E(54,68,6,4,g);
          case 33: // Owlgebra's round spectacles
            return feet(35)+P('M18 39L12 7L33 19Q50 11 67 19L88 7L82 39Q93 77 50 75Q7 77 18 39Z')+
              M(P('M26 43Q7 40 10 68Q28 61 26 43Z',a)+C(34,38,16,w)+eye(35,38,9)+shine('M21 37Q22 23 34 25L27 31Z')+
                s('M36 59l4 4 4-4M38 66l4 4 4-4'))+bill(50,48)+gem(50,21,6);
          case 34: // Coinquet fans its tail
            return [-60,-30,0,30,60].map(t=>G('rotate('+t+' 50 57)',P('M50 62Q24 5 50 5Q76 5 50 62Z',t%60?a:p)+coin(50,18,8))).join('')+
              feet(42)+P('M37 54Q26 29 50 29Q74 29 63 54Q80 74 50 74Q20 74 37 54Z',w)+
              M(eye(43,42,4)+E(31,60,7,10,a))+bill(50,49,.8)+gem(50,64,5);
          case 35: // Eagle climbs with a swept rising arrow wing
            return P('M49 54L6 17L11 35L6 32L21 50L14 49Q20 62 44 63Z',a)+
              P('M45 50L71 22L63 16L95 5L89 35L82 29L68 55Z',a)+
              P('M48 49Q66 36 70 48Q75 71 40 73L17 78L26 69L17 65Z')+
              P('M32 49L19 39H27Q14 17 43 15Q65 13 66 36L63 50L56 47L49 57L44 49L33 56Z',w)+
              eye(41,32)+eye(58,31)+s('M32 22L46 27M53 26L62 21')+bill(52,38,1.25)+coin(57,67,8);
          case 36: // Pie chart chick
            return feet(39)+C(50,43,31)+P('M50 43V12Q77 12 81 43Z',a)+P('M55 36V5Q84 7 86 36Z',g)+
              M(P('M23 42Q5 52 19 63Q31 56 23 42Z',a)+eye(38,47,6)+blush(34,56))+bill(50,55)+gem(35,26,6);
          case 37: // Wren with vertical striped tail
            return P('M59 57Q82 26 79 5L86 14L93 9Q98 59 65 67Z',a)+s('M79 23L92 28M75 35L89 41')+
              P('M21 50Q6 27 34 20Q54 18 63 43Q83 56 62 68Q28 77 21 50Z')+
              feet(40)+E(37,55,13,11,w,0)+P('M23 37L5 45L23 47Z',g)+eye(33,35,7)+blush(39,43)+
              P('M49 47Q55 37 71 52L64 54L68 59Q52 65 49 47Z',a)+gem(62,25);
          case 38: // Magpie in a top hat with a price tag
            return P('M54 58L95 77L60 75L42 64Z',a)+feet(41)+E(49,56,21,19)+
              P('M28 31Q48 11 66 27Q78 47 60 55Q40 63 25 48Z',w)+
              P('M23 24L32 23L29 6H58L56 23L68 26Q43 32 23 24Z',a)+s('M33 18H55')+
              eye(38,38)+eye(57,38)+P('M45 43L32 53L51 47Z',g)+s('M35 50L20 58')+
              P('M19 53L28 59L18 77L6 69L14 54Z',g)+C(18,59,2,k,0)+P('M60 50Q81 52 80 68Q58 68 60 50Z',a);
          case 39: // Fox with curled brush
            return P('M39 58Q70 70 85 19Q110 74 46 77Z',a)+P('M75 41L85 19L92 49L84 44L83 52Z',w)+
              E(42,58,20,19)+P('M18 35L15 6L35 21H49L68 6L65 36L74 40L43 59L11 42Z')+
              P('M15 42Q34 36 42 48Q56 36 70 41L43 58Z',w,0)+eye(31,36)+eye(53,36)+grin(42,47)+paw(32,73)+paw(54,73)+coin(43,62,6);
          case 40: // Lynx reading a ledger
            return P('M22 32L17 5L34 18Q50 11 66 18L83 5L78 32L91 48L82 47L84 56L51 72L16 56L18 47L9 48Z')+
              M(P('M23 16L29 29L36 24Z',a)+eye(36,36,7)+blush(31,45)+P('M50 58L18 52L20 73L50 79Z',a)+s('M26 61L43 65M26 66L43 70')+paw(17,62))+grin();
          case 41: // Bobcat springs with discount tag
            return C(80,37,10,a)+P('M25 50Q61 12 82 45L90 64L78 66L64 53L37 71L27 59L16 71L11 67Z')+
              P('M15 37L20 10L32 23L49 18L59 7L64 41Q48 62 16 57L9 48Z')+
              eye(27,42)+eye(48,35)+grin(39,45,.85)+paw(16,70)+paw(41,69)+paw(86,64)+
              P('M57 53L70 60L65 78L51 72Z',g)+C(61,59,2,k,0);
          case 42: // Tiger with tally stripes
            return feet(35)+E(50,49,31,27)+M(C(24,25,12)+C(24,25,7,a,0))+E(50,36,30,25)+
              M(P('M22 35L32 40L24 43Z',k)+eye(39,38,6)+paw(24,67))+
              P('M38 14L44 26L45 12L50 28L55 12L56 26L62 14Z',a)+E(50,50,12,8,w,0)+grin(50,48)+s('M43 61V71M48 61V71M53 61V71M58 61V71M39 70L62 62');
          case 43: // Calico tucked into its tail
            return E(54,51,36,23)+P('M19 35L24 12L39 24L52 23L64 13L66 45Q49 68 17 52Z',w)+
              P('M24 15L41 27Q46 49 18 48Z',a,0)+eye(30,39)+eye(53,39)+grin(42,46)+
              P('M85 39Q108 78 45 78Q5 78 9 64Q13 55 26 61Q71 72 85 39Z',a)+coin(64,66,8);
          case 44: // Cheetah mid sprint
            return P('M62 45Q93 43 83 21Q72 4 80 6Q107 19 84 47Z',a)+
              P('M27 46L63 32Q78 28 80 50L92 69L61 53L39 61L10 70Z')+
              C(16,22,9,a)+C(49,22,9,a)+E(32,35,22,19)+eye(22,34)+eye(40,34)+grin(31,43,.8)+paw(12,69)+paw(87,70)+
              C(62,42,3,k,0)+C(70,38,3,k,0)+C(71,48,3,k,0)+s('M20 39L17 44M42 39L46 45');
          case 45: // Stampurr balances on its stamp
            return P('M35 49Q19 39 25 11L40 21H60L75 11Q82 39 65 49L61 63H39Z')+
              M(eye(39,35)+blush(34,43)+P('M38 62L15 65V76H50V62Z',a)+paw(32,59))+
              grin(50,42)+P('M16 73H84V79H16Z',g)+gem(50,19);
          case 46: // Lucky waving cat
            return P('M58 58Q74 48 75 26L88 27Q93 67 58 71Z')+paw(82,24)+E(44,56,25,22)+
              P('M16 34L21 7L36 19H53L66 9L69 34Q66 56 42 54Q15 54 16 34Z')+
              eye(32,34,6)+s('M49 35Q55 28 61 35')+grin(44,42)+coin(45,63,12)+paw(25,60)+paw(25,74)+paw(63,74);
          case 47: // Geometric long cat and ruler
            return P('M51 60L84 61L83 20L92 12L95 74L50 75Z',a)+
              P('M22 41L22 6L39 20H49L64 6L65 41L57 48L64 76H24L30 48Z')+
              eye(34,34)+eye(54,34)+grin(44,42)+paw(31,73)+paw(56,73)+
              P('M11 31H20V77H11Z',g)+s('M12 39H18M12 47H15M12 55H18M12 63H15M12 71H18')+gem(44,58,7);
          case 48: // Royal tiger
            return M(C(23,23,11,a))+P('M20 32Q50 3 80 32L93 59L80 57L81 71L69 66L50 79L31 66L19 71L20 57L7 59Z',a)+
              E(50,44,31,24)+M(eye(37,43,7)+P('M20 46L31 51L24 54Z',k)+paw(26,71)+s('M29 32L43 36'))+
              P('M34 26L28 9L43 17L50 5L57 17L72 9L66 26Z',g)+gem(50,19,5,a)+E(50,56,14,9,w,0)+grin(50,53,1.3)+coin(50,71,7);
        }
      }
      if(i>=49&&i<=68){
        const blush=(x,y)=>E(x,y,4,2,'#ff8790',0), shine=(x,y)=>E(x,y,4,1.7,'#fff',0);
        const screen=(x,y,w,r=5)=>E(x,y,w,r+5,ink,2)+[-1,1].map(k=>E(x+k*w*.45,y,r*.59,r,'#83fff5',0)+C(x+k*w*.45-1,y-2,1.3,'white',0)).join('');
        const bolt=(x,y)=>C(x,y,4,cream,1.5)+P('M'+(x-2)+' '+(y+2)+'l4 -4','none',1.5);
        const shoe=(x,y)=>E(x,y,10,6,accent)+shine(x-3,y-2);
        const tread=(x,y)=>C(x,y,10,ink)+C(x,y,7,accent,1)+bolt(x,y);
        const antenna=(x,y)=>P('M'+x+' '+y+'v-11','none',3)+C(x,y-11,4,gold)+C(x-1,y-12,1,'white',0);
        if(i===49)return M(shoe(35,73)+[26,38,50].map(y=>P('M26 '+y+'h-13v6h13',gold)).join('')+antenna(36,23))+
          P('M21 28Q21 18 32 18H68Q79 18 79 28V59Q79 68 69 68H31Q21 68 21 59Z')+
          P('M22 54Q48 64 78 54V61Q78 68 69 68H31Q22 68 22 60Z',accent)+screen(50,41,24,7)+shine(31,23)+M(bolt(30,59))+gem(50,60,5);
        if(i===50)return M(tread(38,69))+G('translate(50 41)',Array.from({length:10},(_,j)=>G('rotate('+j*36+')',P('M-8 -24L-7 -36H7L8 -24Z',accent))).join('')+C(0,0,30)+C(0,0,23,cream))+
          P('M39 63V36A11 11 0 0 1 61 36V63Z',accent)+screen(50,39,15)+C(55,55,3,gold)+M(bolt(25,42))+shine(40,18);
        if(i===51)return E(50,76,18,3,ink,0)+P('M41 59L45 70L50 76L56 67L59 59',gold)+
          M(P('M30 28Q8 35 18 55L29 49',accent)+bolt(19,43))+
          P('M27 19V57C27 71 73 71 73 57V19Z')+E(50,19,23,11,accent)+E(50,19,14,6,ink)+P('M42 19H58','none',3,gold)+
          screen(50,43,19,6)+M(bolt(36,57))+shine(35,17);
        if(i===52)return M(shoe(37,73)+P('M30 57L13 44Q7 37 15 33L29 41',accent)+bolt(16,39))+
          P('M27 62L18 17Q44 6 77 13L72 64Z',accent)+P('M24 17Q47 11 71 16L65 47H31Z',cream)+screen(49,30,18)+
          P('M16 39Q46 48 84 37L77 64L50 75L23 65Z')+P('M22 46L50 57L79 45','none',2,cream)+coin(50,59,9)+M(bolt(32,61));
        if(i===53)return M(tread(30,68)+P('M19 41H8V60L22 64',accent))+P('M15 62V37Q15 19 37 19H63Q85 19 85 37V62Q85 71 77 71H23Q15 71 15 62Z')+
          coin(50,17,12)+P('M32 26H68','none',5)+screen(50,43,26,6)+M(bolt(24,60))+
          P('M34 58H66V65H34Z',accent)+P('M41 59V64M50 59V64M59 59V64','none',2)+shine(24,31);
        if(i===54)return M(shoe(40,73)+P('M38 46L21 54L12 33','none',8)+C(19,53,7,accent)+bolt(19,53)+P('M10 37Q1 26 14 21L12 29L20 27L23 20Q30 32 17 38Z',accent))+
          P('M33 40L39 67H61L67 40Z',accent)+gem(50,55,8)+antenna(50,19)+
          P('M28 28L35 16H65L72 28L66 44Q50 51 34 44Z')+screen(50,32,17)+shine(39,20);
        if(i===55)return E(50,76,21,3,ink,0)+M(P('M40 46L15 58L11 41L25 25Z',accent)+bolt(18,43)+gem(13,20,7))+
          P('M50 6L82 34L50 72L18 34Z')+P('M18 34L50 46L82 34L50 72Z',accent)+P('M24 34L50 11L41 30Z',cream,0)+screen(50,35,20,6)+
          [0,1,2].map(k=>C(44+6*k,52,2,gold,0)).join('');
        if(i===56)return M(shoe(34,73)+P('M32 22V8H40V22Z',gold))+
          P('M71 56Q89 72 89 44','none',5)+P('M82 45V34H94V45Z',accent)+
          P('M26 19H74V33Q61 39 74 45V67H26V45Q39 39 26 33Z')+screen(50,36,17,6)+
          P('M27 50H73V66H27Z',accent)+[32,37,42,45,53,57,63,68].map(x=>P('M'+x+' 54v8','none',2)).join('')+shine(34,24);
        if(i===57)return M(tread(29,68)+P('M24 42L9 31V20L30 31Z',accent)+bolt(14,29))+
          P('M14 56V34H23V24H32V15H68V24H77V34H86V56H77V65H23V56Z')+
          P('M20 38H80V54H20Z',ink)+M(P('M31 42H42V49H31Z','#97ffeb',0)+P('M31 42H35V45H31Z','white',0)+bolt(29,59))+
          P('M45 18H55V23H60V29H55V34H45V29H40V23H45Z',gold);
        if(i===58)return M(shoe(36,73)+P('M29 36Q6 29 7 51L16 66L31 56Z',accent)+bolt(17,47))+
          P('M27 37L15 10L42 22L50 5L58 22L85 10L73 37Z',gold)+P('M22 32Q50 15 78 32L70 62L50 75L30 62Z')+
          screen(50,40,23,6)+P('M28 51L50 58L72 51L69 62L50 74L31 62Z',accent)+gem(50,61,8)+M(shine(34,31));
        const face=(x,y,r=5)=>[-1,1].map(k=>eye(x+k*10,y,r)+blush(x+k*14,y+6)).join('')+
          E(x,y+5,3,2,ink,0)+G('translate('+x+' '+(y+7)+')',P('M-5 1Q-2 4 0 0Q2 4 5 1','none',1.5));
        const ear=(x,y,angle,length)=>G('translate('+x+' '+y+') rotate('+angle+')',
          E(0,-length/2,7,length/2)+E(0,-length/2,3.5,length/2-5,accent,0)+C(-2,5-length,1.5,cream,0));
        const tail=P('M34 56Q24 73 6 63Q19 82 50 69Z',accent);
        const pouch=(x,y)=>G('translate('+x+' '+y+')',P('M-13 -6Q0 -2 13 -6Q12 8 0 9Q-12 8 -13 -6Z',accent)+gem(0,1,4));
        const head=(x,y)=>E(x,y,21,16)+face(x,y-2)+shine(x-6,y-11);
        if(i===59)return tail+G('rotate(-12 48 60)',E(48,57,20,17))+M(shoe(34,74))+ear(46,30,-35,30)+ear(63,28,20,23)+
          head(55,37)+P('M29 45L63 61','none',4,'#763b32')+P('M41 53H68V71H41Z',accent)+coin(54,61,6)+E(32,51,6,8);
        if(i===60)return P('M56 65Q93 76 91 33Q79 53 55 49Z',accent)+E(51,57,18,19)+shoe(54,74)+shoe(34,70)+ear(34,31,-19,26)+ear(48,28,24,24)+
          head(41,36)+coin(49,56,10)+pouch(49,62)+M(E(33,54,5,7));
        if(i===61)return tail+E(43,48,21,18)+G('rotate(28 52 65)',shoe(52,65))+G('rotate(-28 31 68)',shoe(31,68))+
          ear(50,29,-37,29)+ear(63,28,51,31)+E(72,46,13,5)+head(56,34)+
          G('rotate(-19 33 51)',P('M20 39H46V63H20Z',accent)+C(26,45,3,cream,0)+C(40,57,3,cream,0)+C(33,51,3,cream,0))+E(20,53,5,6)+gem(85,59);
        if(i===62)return M(P('M24 50Q4 61 14 26Q19 7 43 12','none',3,accent)+shoe(27,61))+
          E(50,52,18,18)+E(50,57,10,9,cream,0)+M(E(27,48,8,6)+ear(41,32,-48,25))+head(50,33)+P('M30 41Q47 55 71 41L67 50Q49 60 34 50Z',gold)+gem(50,53);
        if(i===63)return M(shoe(31,73))+E(50,55,29,21)+M(ear(38,33,-66,29))+head(50,34)+
          P('M40 56V48Q50 35 60 48V56','none',4)+P('M34 52H66V73H34Z',gold)+C(50,60,4,ink,0)+P('M50 60V68','none',4)+M(E(33,58,7,8,accent));
        if(i===64)return P('M40 52L12 31Q5 50 25 66Z',accent)+G('rotate(-25 47 51)',E(47,51,23,14)+E(54,55,10,7,cream,0))+
          shoe(23,64)+shoe(66,62)+ear(48,32,-55,38)+ear(57,28,-16,25)+head(58,35)+
          E(75,47,9,5)+coin(87,31,7)+coin(33,72,6)+gem(75,16);
        if(i===65)return M(ear(43,40,-12,36)+P('M44 52L17 42L26 61L18 73L45 66Z',accent)+shoe(38,73))+
          E(50,56,17,20)+E(50,59,12,13,cream,0)+head(50,41)+gem(50,59,8)+P('M40 29L36 17L46 21L50 11L55 21L64 17L60 29Z',gold);
        if(i===66)return E(50,75,19,5,accent)+P('M48 46C0 55 98 55 56 61S34 70 51 72','none',6)+P('M48 46C0 55 98 55 56 61S34 70 51 72','none',3,gold)+
          M(ear(39,29,-40,29)+E(25,44,7,6,accent))+head(50,33)+coin(50,49,7)+gem(14,31)+gem(86,54);
        if(i===67)return M(shoe(31,73)+ear(40,37,-26,34))+E(50,49,28,26)+E(50,55,23,17,cream,0)+face(50,39,6)+
          M(P('M50 23Q24 4 34 29Z',accent))+gem(50,23)+P('M29 56H71V74H29Z',accent)+P('M47 56H53V74H47Z',gold)+M(E(29,57,7,6));
        return C(21,48,10,cream)+E(43,52,24,15)+shoe(23,68)+shoe(72,67)+ear(56,34,-61,45)+ear(64,30,-38,34)+
          P('M46 47Q9 29 5 36L11 41L6 46L43 53Z',accent)+head(64,40)+P('M48 34Q70 20 84 35L94 30Q95 20 72 21Q55 17 48 34Z',gold)+
          E(80,57,10,5)+coin(43,57,9)+gem(13,21);
      }
      if(i>=69&&i<=88){
        const a=accent,k=ink,h=cream,b=primary,g=gold,w='#fff',
          smile=(x,y)=>P('M'+x+' '+y+'q4 5 8 0','none'),
          shine=(x,y,r=4)=>E(x,y,r,1.6,w,0),
          blush=(x,y)=>E(x,y,4,2,'#ff8899',0),
          fin=d=>P(d,a),
          bubble=(x,y,r)=>C(x,y,r,'#98eeff',1.3)+C(x-1,y-1,1,w,0);
        if(i===69)return fin('M43 29Q46 7 67 9L63 16L75 13L66 37M71 46Q94 21 95 29L90 46L95 65Q84 66 71 54M47 60Q51 77 63 77L62 56')+
          P('M10 47Q35 3 79 49Q41 87 10 53Z')+P('M18 56Q39 66 67 54Q41 73 18 56',h,0)+
          P('M47 25Q61 45 47 67L57 64Q69 45 57 29Z',g,1.5)+
          fin('M39 49Q57 45 52 55Q48 60 39 49')+eye(28,43,7)+blush(29,54)+smile(13,51)+shine(36,32)+coin(53,18)+bubble(13,25,4);
        if(i===70)return fin('M38 28Q44 9 63 5Q54 21 60 28M69 43Q85 39 93 18L92 43L84 49L93 61L74 57M44 58L68 77L64 58')+
          P('M7 45Q31 7 65 33L82 51Q68 49 59 62Q34 81 9 55Z')+
          P('M9 52Q35 55 62 44L77 51Q64 51 57 62Q30 78 10 55Z',h,1)+
          P('M13 53L46 50Q29 73 13 53Z',k)+P('M18 53L23 58L26 52L32 58L36 52',w,0)+
          P('M10 40L45 32L43 44Q30 52 27 41Q13 53 10 40Z',k)+P('M18 40L15 44M37 37L32 43','none',2,w)+
          fin('M55 46L73 41L63 58Z')+coin(51,59,6)+shine(46,23);
        if(i===71)return fin('M26 38Q32 9 51 5L49 12L61 8L57 16L71 14L69 23L81 23L72 42M68 44L94 22L87 46L96 64L69 54')+
          P('M35 37L44 16M45 37L54 19M56 37L65 24','none',2,g)+
          P('M4 41L29 36Q52 22 81 46Q52 67 28 49Z')+
          P('M12 42L32 43Q51 52 72 47Q52 65 28 49Z',h,0)+
          eye(39,40,6)+smile(30,48)+fin('M51 49Q55 68 74 76L66 51')+gem(72,15)+shine(52,36)+bubble(13,24,3);
        if(i===72)return P('M46 12L65 5L57 20L75 16L58 34L43 26Z',g)+
          P('M36 47C-5 78 66 94 87 60Q95 49 93 25L82 35L78 20Q72 74 51 53C78 42 60 14 35 16C8 16 2 47 36 47Z')+
          P('M22 41Q37 44 48 38Q47 50 35 55Q25 72 63 72Q15 80 27 54L37 45Z',h,0)+
          fin('M48 36L67 31L63 46Z')+P('M47 60L58 65L61 57L72 64L80 49','none',3,g)+eye(23,30,6)+eye(41,29,6)+smile(27,38)+shine(32,22)+gem(84,15);
        if(i===73)return P('M49 57Q55 91 79 67Q59 78 58 53Z',g)+
          M(fin('M50 27Q30 26 6 11Q1 54 35 60L50 56Z')+P('M12 22Q16 41 31 42L20 32L28 33Z',h,0))+
          P('M25 46Q30 27 40 29L35 20L47 25H53L65 20L60 29Q78 28 75 48Q71 66 50 69Q29 66 25 46Z')+
          E(50,55,19,11,h,0)+M(eye(37,44,6)+blush(36,53))+smile(46,53)+coin(50,33,6)+shine(44,40,2)+bubble(88,61,4);
        if(i===74)return fin('M70 46L94 31L88 46L94 61Z')+
          G('translate(43 43)',Array.from({length:12},(_,j)=>G('rotate('+30*j+')',P('M-8 -25L0 -37L8 -25',j%2?a:g))).join(''))+
          C(43,43,29)+E(41,54,23,16,h,0)+eye(26,39,6)+eye(49,38,7)+E(36,48,7,4,g)+E(36,54,6,3,g)+
          fin('M58 47Q77 37 67 58Q58 56 58 47')+shine(37,22)+C(56,26,3,a,0)+C(33,28,2,a,0)+blush(23,48)+bubble(11,18,4);
        if(i===75)return fin('M52 38Q57 4 90 8Q88 24 70 35Q94 22 95 49L76 46Q94 57 80 77Q67 60 50 56M20 30Q20 7 56 8Q40 20 55 29')+
          P('M54 43Q83 8 81 15Q76 30 54 43M56 49Q76 47 79 69Q65 53 56 49',g,0)+
          P('M11 55Q5 19 36 23Q52 21 67 45Q47 76 18 65Z')+
          E(31,55,17,10,h,0)+eye(25,42,8)+smile(12,56)+blush(26,54)+fin('M37 51Q64 50 53 77Q35 62 37 51')+
          coin(46,37)+shine(30,29)+gem(67,14)+gem(90,63,4);
        if(i===76)return fin('M35 26L26 13L39 17L46 5L54 16L66 9L61 27M52 34L77 29L70 41L80 49L58 55Z')+
          P('M10 35L24 31C28 10 71 13 62 36Q59 43 54 43C56 51 65 67 73 63Q79 61 73 58C94 50 95 79 68 78Q40 78 36 48L12 44Z')+
          P('M36 46Q50 46 50 54Q51 69 66 77Q39 77 36 46Z',h,1)+
          P('M39 54L49 53M42 61L53 60M46 68L57 66','none',1.5)+
          eye(38,30,7)+shine(48,23)+blush(40,41)+E(11,39,4,6,a)+coin(55,46,6)+bubble(9,21,4);
        if(i===77)return fin('M44 28Q40 14 65 7L60 29M67 59Q90 47 94 57L80 67L88 77L62 73')+
          P('M6 39L17 34C27 1 84 19 75 69Q57 43 43 49Q16 57 6 39Z')+
          P('M7 41Q25 48 41 37Q55 34 70 61Q53 45 43 49Q14 57 7 41',h,0)+eye(30,32,6)+
          fin('M38 45Q47 58 30 68Q54 72 56 53')+shine(42,24)+gem(81,17)+
          P('M7 75Q20 57 25 74Q19 70 19 78L54 76Q31 83 7 75Z','#61dcff',1.5)+bubble(15,56,4);
        if(i===78)return M(fin('M40 20L11 40Q7 58 32 48Z')+
            P('M32 46Q37 71 16 58Q2 50 12 68Q30 84 41 60Q41 79 27 75Q49 87 50 58L50 46Z'))+
          P('M23 44Q22 27 50 5Q78 27 77 44L66 59H34Z')+E(50,48,20,12,h,0)+M(eye(37,42,7)+blush(34,51)+C(24,68,2,g,0))+
          smile(46,50)+P('M46 18H54V24H60V32H54V38H46V32H40V24H46Z',g,1.4)+shine(36,27,3);
        const ears=(x,y,r)=>M(C(x,y,r)+C(x,y,r*.6,a,0)+shine(x-2,y-r*.42,2)),
          paws=(x,y,r)=>M(C(x,y,r)+E(x,y+2,r*.6,r*.46,a,0)+C(x-3,y-3,1.5,a,0)+C(x+2,y-4,1.5,a,0)),
          muzzle=(y,koala=false)=>M(eye(36,y-7,5.5)+blush(33,y+1))+E(50,y+3,12,8,h,0)+
            E(50,y,koala?8:5,koala?10:3.5,k,0)+shine(49,y-2,2)+P('M44 '+(y+5)+'q3 4 6 0q3 4 6 0','none',1.5),
          leaf=(x,y)=>G('translate('+x+' '+y+')',P('M0 0Q-2 -16 18 -17Q17 2 0 0Z','#7bd376')+P('M0 0L11 -10','none',1.5)),
          pot=G('translate(50 63)',P('M-15 -6Q-23 15 0 15Q23 15 15 -6Z',a)+P('M-17 -9H17V-4Q12 -6 12 4Q8 8 6 -3L-16 -4Z',g));
        if(i===79)return M(fin('M43 39L26 42L9 70L50 73Z'))+E(50,58,19,20)+paws(29,69,10)+ears(28,24,10)+
          E(50,35,27,20)+muzzle(39)+P('M35 21L32 7L43 13L50 4L58 13L68 7L65 21Z',g)+gem(50,15,4,a)+coin(50,60,6);
        if(i===80)return ears(27,25,13)+E(50,41,29,24)+muzzle(39)+M(P('M50 77H17Q5 73 13 62Q1 49 23 49Q30 56 39 52L50 64Z',a)+leaf(12,48))+
          E(50,66,22,13)+coin(50,66,10)+M(C(21,61,3,g,1))+shine(45,24);
        if(i===81)return ears(23,25,17)+E(50,32,27,22)+muzzle(36,true)+
          P('M23 53L28 76L72 76L77 53Z',a)+M(E(23,63,8,11))+P('M34 53H66V76H34Z',k)+
          P('M37 55H63V61H37Z',h,0)+[39,46,53,60].map(x=>C(x,65,2,g,0)+C(x,71,2,w,0)).join('');
        if(i===82)return M(E(35,69,11,9)+fin('M37 57Q13 53 13 26L26 27L46 46Z'))+E(50,53,18,21)+
          paws(18,23,11)+ears(35,18,10)+E(50,32,22,18)+muzzle(35)+P('M43 64L48 59L52 61L64 52M57 52H64V59','none',3,g)+leaf(50,17);
        if(i===83)return ears(26,18,11)+P('M15 43Q15 7 50 13Q85 7 85 43L91 55L78 52L79 72H21L22 52L9 55Z')+muzzle(35)+
          M(C(36,28,10,'none',2,g)+P('M50 54Q33 44 17 50L18 72L50 78Z',a)+P('M23 54L44 58M23 60L44 64M23 66L44 70','none',1.5,h)+C(15,60,9))+
          P('M46 28H54','none',2,g);
        if(i===84)return M(E(25,32,13,23,'#aee8ff')+E(19,53,12,9,'#aee8ff'))+
          E(50,50,23,26)+ears(32,19,10)+E(50,32,24,20)+muzzle(35)+pot+coin(50,67,7)+M(E(29,57,7,9))+gem(83,19);
        if(i===85)return E(50,58,22,19)+paws(26,67,12)+ears(31,18,13)+E(50,29,25,21)+muzzle(32)+
          P('M50 74C0 45 42 38 50 52C63 35 95 50 50 74Z','#ff647b')+M(C(28,57,8))+shine(39,52,3)+
          P('M53 12L59 22M53 18L61 13','none',2,a);
        if(i===86)return M(E(37,71,9,8))+P('M33 63Q28 41 48 36Q75 36 70 66Z')+
          G('rotate(-15 50 26)',ears(33,15,9)+E(50,29,22,19)+muzzle(32))+
          G('translate(19 -4) scale(.98)',pot)+C(50,55,9)+C(85,54,7)+fin('M22 25L18 63L24 68L31 44Z')+
          C(19,47,8)+coin(76,17,10);
        if(i===87)return ears(27,31,10)+P('M12 65Q5 36 41 32Q80 22 90 60L89 76H10Z')+E(50,46,30,24)+muzzle(48)+
          P('M33 29L50 5L67 29Z',g)+P('M44 25L50 15L56 25Z',a,1)+paws(22,69,10)+M(E(40,73,9,6,h));
        return E(50,55,25,24)+P('M33 42L50 71L67 42Z',h)+M(fin('M50 52L39 46L39 58Z'))+
          ears(31,20,10)+E(50,31,23,17)+muzzle(33)+P('M32 16Q49 -4 68 16L69 21H31Z',a)+coin(50,14,6)+
          P('M5 42H35L32 46H7Z',g)+P('M11 21H26L24 41H13Z',h)+P('M12 27H25L24 39H13Z',a,0)+
          C(29,52,8)+E(75,62,8,12)+P('M29 78H74','none',3);
      }
      if(i>=89&&i<=109){
        const a=accent,w='#fff',s='#19193138',l='#ffffff8c';
        const jewel=(x,y,r=1,t=a)=>G('translate('+x+' '+y+') scale('+r+')',
          P('M-8 0 -5 -8 4 -11 9 0 0 12Z',t)+P('M-8 0H9L0 12Z',s,0)+P('M-5-8 4-11 0-1-8 0Z',l,0)+P('M0-1 0 12',w,1,w));
        const face=(x,y,r=1)=>G('translate('+x+' '+y+') scale('+r+')',
          E(-13,5,4,2,'#ff8498',0)+E(13,5,4,2,'#ff8498',0)+eye(-10,0,5.3)+eye(10,0,5.3)+P('M-4 4 Q0 6 4 4 Q0 13-4 4Z','#ff6884',1.5));
        const boots=M(E(35,72,11,6,a)+P('M32 77v-4m6 4v-4','none',1.5));
        const horns=M(P('M35 36Q19 33 17 11L37 24Z',a)+P('M21 17 30 31 26 23Z',l,0));
        const scales=M(P('M22 48Q11 43 10 31L24 38 26 28 38 50Z',a)+P('M14 36 27 44 21 44Z',l,0));
        const stars=gem(10,23,5)+gem(86,13,4,w)+gem(91,57,4);
        const bat=M(P('M41 52 Q24 11 5 16Q13 35 5 59Q15 48 21 64Q23 54 39 65Z',a)+P('M9 21 Q24 30 32 49L19 38 20 59Q15 39 9 21Z',s,0));
        const plume=M(P('M39 51Q21 41 7 14Q2 35 13 44L5 40Q8 56 22 56L15 61Q27 71 44 58Z',a)+P('M12 29Q16 47 33 51Q22 43 12 29Z',l,0));
        const fins=M(P('M29 55 7 56 17 47 6 34 22 38 20 22 38 35Z',a)+gem(17,44,4,cream));
        const belly=(y=63)=>E(50,y,15,10,cream)+P('M40 '+y+'q10 5 20 0','none',1.6);
        const moon=(x,y,r=1)=>G('translate('+x+' '+y+') scale('+r+')',P('M10-10A15 15 0 1 0 10 10Q-8 0 10-10Z',gold)+P('M-9 2Q-10-9 2-12Q-5-7-9 2Z',w,0));
        switch(i){
          case 89: // sapphire frill
            return fins+boots+E(50,58,24,17)+belly()+M(jewel(31,24,1.22))+jewel(50,21,1.44)+
              P('M19 44 30 30 50 26 70 30 81 44 68 59 32 59Z')+
              P('M21 45 34 55H66L79 45 68 59H32Z',s,0)+face(50,43,1.12)+jewel(50,30,.64,gold);
          case 90: // ruby wyvern
            return bat+P('M45 63Q72 76 89 57Q90 82 49 76Z')+
              P('M31 54 39 35H63Q86 69 54 75Q25 80 31 54Z')+belly()+horns+
              P('M27 35Q50 12 73 35L69 54Q50 66 31 54Z')+face(50,41)+jewel(50,24,1.1,'#ff375c')+boots;
          case 91: // giant opal beetle
            return M(P('M29 51Q10 55 9 72L19 69 29 61 22 75 31 75 40 54Z',a))+
              E(50,45,34,31)+E(50,33,27,25,a)+E(50,31,21,19,'#a5fff3')+
              P('M31 32Q35 11 58 15Z',l,0)+P('M69 25 62 44 47 48Z','#f9a3ff',0)+gem(50,30,10,w)+
              E(50,58,25,17)+face(50,56)+M(jewel(24,37,.7));
          case 92: // pyrite club
            return P('M40 64Q90 80 74 28L86 28Q102 84 38 74Z',a)+
              G('translate(-2 0) rotate(24 76 24)',P('M60 12H88V37H60Z',gold)+P('M60 12 69 6H96L88 12Z',cream)+P('M88 12 96 6V29L88 37Z',a)+gem(72,24,9,w))+
              E(42,60,26,15)+E(24,73,10,5,a)+E(56,73,10,5,a)+
              P('M12 47 13 13 30 29 54 20 50 35Q69 63 32 62Q12 62 12 47Z')+
              P('M17 23 19 38 26 33Z',cream)+face(33,46)+jewel(33,31,.54,gold);
          case 93: // living geode
            return M(jewel(17,32,1.1))+jewel(50,20,1.3)+boots+
              P('M15 65 6 43 28 18 50 25 72 18 94 43 85 65 50 75Z')+
              P('M7 43 26 57 49 74 15 65ZM93 43 74 57 51 74 85 65Z',s,0)+
              P('M29 36 50 30 71 36 79 53 50 68 21 53Z',a)+face(50,47,1.32)+M(gem(20,42,5,w));
          case 94: // troll
            return M(P('M34 44Q6 32 6 64Q7 80 29 69L32 62Z')+jewel(17,42,1.1)+E(17,65,10,9,a))+
              E(50,52,25,23)+boots+P('M26 42V21L38 11 43 18 53 7 59 20 75 13 71 46Q47 63 26 42Z')+
              E(50,45,20,9,cream)+M(P('M36 47 33 37 43 46Z',w))+face(50,33)+jewel(50,62,.9);
          case 95: // twin dividend
            return bat+boots+E(50,61,26,14)+coin(50,60,11)+
              M(P('M43 62Q18 65 22 35L12 16 28 21 43 10 40 24Q58 48 35 50Z')+
              face(30,35,.8)+jewel(29,21,.62))+gem(50,11,5);
          case 96: // quartz dinosaur
            return P('M56 59Q77 70 94 38Q95 73 53 76Z',a)+
              jewel(70,43,1.1)+jewel(81,50,.7)+jewel(59,25,1.48)+
              P('M20 42Q22 18 46 20Q65 20 68 54Q74 80 39 75Q23 71 25 51Z')+
              E(43,60,13,12,cream)+boots+E(31,40,25,15)+face(30,38)+P('M46 57Q53 48 61 53L52 65Z',a);
          case 97: // spiral shell
            return E(53,69,40,10)+C(61,39,31,a)+P('M62 42Q53 37 62 31C81 24 85 61 59 58Q34 55 42 26L51 14',primary,4)+
              jewel(64,37,1.2)+gem(48,21,6,w)+P('M25 50 12 28M37 49 41 28','none',4)+C(12,26,6,a)+C(41,26,6,a)+E(29,56,22,17)+face(29,53);
          case 98: // sky serpent
            return stars+P('M88 25Q102 78 44 78Q15 77 41 48Q59 30 25 29L42 17Q86 24 57 55Q45 74 88 25Z')+
              P('M48 47Q32 78 65 69Q30 85 36 63Z',cream,0)+jewel(86,24,1.1)+
              P('M9 29 8 8 24 18Q39 12 55 25L71 17 59 38Q13 63 9 29Z')+face(32,30)+gem(30,18,6);
          case 99:
            return bat+boots+E(50,53,29,23)+C(50,57,16,a)+coin(50,57,11)+M(C(28,59,6,gold))+horns+E(50,31,24,15)+face(50,29);
          case 100:
            return P('M50 5 60 22 80 11 77 32 95 41 76 52 80 74 58 66 50 80 41 66 19 74 23 52 5 41 23 32 20 11 40 22Z',gold)+
              C(50,42,28,a)+C(50,42,23)+face(50,40,1.3)+gem(50,24,6,w)+M(gem(17,41,4,w));
          case 101:
            return stars+M(P('M47 54C-16 64 11 10 39 30Q59 35 47 54Z',a)+C(23,42,7,cream))+
              P('M41 50C84 67 89 45 86 38Q112 80 60 73L33 75 42 66Q12 63 41 50Z')+
              C(50,40,24)+face(50,40)+moon(49,22,.75)+gem(72,66,6);
          case 102:
            return moon(48,40,2.3)+P('M39 43Q88 74 86 30Q105 74 50 72Q15 69 39 43Z')+
              P('M35 26 35 11 48 19 66 9 62 21 80 25 69 33Q68 57 42 52Q18 45 35 26Z')+face(49,36)+gem(84,24,7,w);
          case 103:
            return plume+P('M48 48 23 76 47 68 50 79 56 68 78 75 53 49Z',gold)+E(50,49,17,17)+
              P('M31 37Q20 22 43 19L63 5 59 18 76 14 68 34Q49 51 31 37Z')+face(50,29)+jewel(50,51,.9);
          case 104:
            return stars+M(P('M40 58 9 76 19 55 5 51 26 36Z',a))+
              P('M50 7 63 29 90 32 70 49 79 77 50 63 21 77 30 49 10 32 37 29Z')+
              face(50,42,1.4)+M(coin(23,36,4))+gem(50,26,6,w);
          case 105:
            return P('M32 28 7 75 93 75 68 28Z',a)+M(C(18,66,8,gold))+E(50,53,22,22)+boots+
              E(50,35,24,18)+face(50,34)+P('M31 23 24 6 43 14 50 4 57 14 76 6 69 23Z',gold)+jewel(50,17,.65)+coin(50,60,8);
          case 106:
            return stars+M(P('M42 43C3 6 12 80 4 73Q36 80 28 46L45 62Z',a))+
              P('M50 78C19 63 47 45 25 19Q43 20 49 5Q56 20 75 19C55 45 80 63 50 78Z')+face(50,41,.8)+gem(50,60,9,w)+gem(50,23,5);
          case 107:
            return stars+P('M37 47Q80 31 93 69L70 61 81 77 56 70 32 76Z',a)+boots+
              P('M15 28 31 9 40 19 55 7 55 21 81 16 69 31 87 37 68 46Q67 72 37 66L24 48Q7 49 15 28Z')+
              P('M21 47 27 56 31 48 38 56 45 45Z',cream)+face(37,33)+gem(62,35,8);
          case 108:
            return P('M58 64Q85 70 85 37','none',5)+gem(86,35,10)+boots+C(46,37,31,a)+
              E(46,38,42,13,'none',4,gold)+C(28,23,9)+C(63,23,9)+C(46,38,21)+face(46,35)+gem(11,43,7)+C(81,31,6);
          case 109:
            return C(50,38,33,gold)+C(53,36,30,ink)+plume+
              P('M24 14 44 27 50 8 56 27 76 14 70 44Q63 63 81 76L50 66 19 76Q37 63 30 44Z')+
              E(50,41,20,13,cream)+face(50,39)+moon(50,58,.65)+M(gem(16,15,7,w));
        }
      }
    }
    // Secret recipes use hand-drawn species. Standard pairs combine two profiles.
    function secretForm(i,primary,accent){
      const {P,C,E,G,M,eye,gem,coin,ink,gold,cream}=kit(primary,accent);
        if(i>=0&&i<10){
          const snout=(x,y,s=1,r=0)=>G('translate('+x+' '+y+') rotate('+r+') scale('+s+')',
            E(-17,3,5,3,'#ff919d',0)+E(17,3,5,3,'#ff919d',0)+eye(-12,-3,6)+eye(12,-3,6)+
            E(0,8,13,9,'#ff989a')+P('M-11 9Q0 16 11 9Q6 21 -7 15Z','#e7577a',0)+
            E(-5,8,2,3,ink,0)+E(5,8,2,3,ink,0)+E(2,3,3,1.4,'#fff',0));
          const legs=M(P('M25 59Q21 72 26 77Q35 81 40 75L42 59Z',accent)+P('M31 78L33 72L35 78',ink,1));
          const wings=M(P('M36 49Q6 38 6 15Q30 19 40 31M29 52Q12 54 7 34Q19 34 25 41',accent));
          const hat=G('translate(50 0)',P('M-31 32C-32 -4 26 -5 31 32Q14 23 0 34Q-14 23 -31 32Z',accent)+
            E(-12,17,6,4,cream,0)+C(12,21,5,cream,0));
          const fangs=M(P('M27 63Q10 59 13 35Q20 48 33 49Q38 60 27 63Z',cream));
          const spiral=(x,y,s)=>G('translate('+x+' '+y+') scale('+s+')',C(0,0,22,accent)+P('M-6 21C-28 6 -6 -26 11 -11C27 2 2 22 -5 9C-11 -3 7 -7 4 2','none',3));
          switch(i){
            case 0: // Tuskarat
              return wings+legs+P('M17 48Q18 17 50 18Q83 17 83 48Q82 77 50 73Q18 77 17 48Z')+
                hat+snout(50,45)+M(P('M34 65L28 54L38 58Z',cream))+coin(50,20,9);
            case 1: // Pigmenta
              return legs+P('M14 61L29 27Q50 8 70 28L86 61Q56 79 14 61Z')+fangs+
                P('M40 26Q21 29 9 8Q33 5 40 26M60 26Q79 29 91 8Q67 5 60 26',accent)+hat+
                snout(50,44,1.04)+gem(50,67,6);
            case 2: // Aurumboar
              return legs+P('M14 64Q9 22 40 18L75 24Q93 40 79 67Z')+
                P('M16 32L10 10L30 21L49 5L54 25L76 11L68 32Z',accent)+
                P('M60 35Q67 10 77 31','none',5)+P('M53 34H92L89 65L53 69Z','#b35739')+
                P('M53 34H92L90 44L76 50L53 47Z',gold)+coin(74,48,6)+
                snout(33,44,.89)+G('translate(-1 7) scale(.69 .88)',fangs);
            case 3: // Midasnout
              return wings+legs+P('M19 66V28Q48 7 81 28V66Q50 76 19 66Z')+
                P('M31 23V11H68V23','none',5)+P('M19 27L50 53L81 27V18H19Z',gold)+
                snout(50,38,.98)+P('M41 69L59 54','none',4,gold)+coin(42,55,5)+coin(59,67,5);
            case 4: // Giltusk
              return P('M7 73L30 45L19 41L50 11L72 24L95 12L73 44L84 49L54 76Z',accent)+
                G('rotate(-24 50 45)',P('M36 20V6M62 20V10','none',6)+P('M23 19H75L80 61L50 72L20 61Z')+
                snout(50,39,1.08)+M(P('M28 58L20 37L38 53Z',gold))+coin(37,62,5)+coin(62,62,5))+gem(13,27,7);
            case 5: // Salvault
              return legs+M(P('M21 32V7H30V32Z',gold))+P('M10 68V25H90V68Z')+
                M(P('M13 30H26V60H13Z',cream)+P('M16 37V56','none',2,'#da994f'))+
                P('M5 30L50 7L95 30Z',accent)+C(50,47,25,'#c4cde2')+snout(50,45)+gem(50,23,7);
            case 6: // Crownpork
              return legs+spiral(25,35,.91)+spiral(75,35,.91)+
                P('M21 53Q21 18 50 26Q79 18 79 53Q78 74 50 73Q22 74 21 53Z')+
                P('M34 30L29 8L44 18L50 4L57 18L71 8L66 30Z',gold)+C(50,22,4,accent)+snout(50,45)+fangs;
            case 7: // Mintaur
              return P('M15 77L20 61H80L85 77Z',gold)+P('M25 61Q10 27 46 22Q87 18 77 61Z')+
                spiral(25,24,.86)+spiral(75,24,.86)+E(50,44,25,20)+snout(50,42)+
                M(P('M24 60H37L41 78H20Z',accent))+coin(50,68,8);
            case 8: // Pearlsnout
              return P('M10 66L16 53L6 29L25 37L23 9L42 23L50 4L63 23L81 11L77 35L94 27L84 62Z',accent)+
                P('M16 60L28 36L51 20L75 37L84 60Z')+snout(50,42,1.08)+
                P('M18 54Q50 66 82 54L91 77H9Z',gold)+M(C(23,67,6,cream)+C(36,70,5,cream))+C(50,68,8,'#d6f6ff')+gem(50,27,4);
            case 9: // Vipertusk
              return P('M87 18C108 87 17 91 31 51L63 49Q46 81 87 18Z')+
                P('M13 53L5 32L20 35L16 11L35 24L48 6L54 25L74 17L66 46L51 64Z',accent)+
                E(36,43,25,19)+snout(34,41,.95,-11)+P('M34 59L33 66L26 69M33 66L39 71','none',2,'#ff4975')+
                coin(75,59,9)+coin(83,45,7)+coin(86,31,6);
          }
        }
        if(i>=10&&i<=19){
          const a=accent,p=primary,k=ink,c=cream,g=gold;
          const coil=(d,n=14)=>P(d,'none',n+4)+P(d,'none',n,p)+P(d,'none',n*.43,a);
          const head=(x,y,r=0,size=1)=>G('translate('+x+' '+y+') rotate('+r+') scale('+size+')',
            P('M-21 0Q-21-14 0-14Q21-14 21 0Q24 14 0 16Q-24 14-21 0')+
            P('M-18 6Q-3 2 0 5Q13 2 18 6Q10 15 0 14Q-12 15-18 6',c,0)+
            eye(-11,0,5.6)+eye(11,0,5.6)+P('M-5 7Q0 10 5 7','none',1.6)+
            P('M-2 9L-1 14-4 18 0 16 4 18 1 14 2 9','#ff688c',1.2)+gem(0,-7,5,a));
          const bolt=(x,y)=>G('translate('+x+' '+y+')',P('M3-14L-9 2H-1L-5 14 10-2H1Z',g,1.6));
          const scale=(x,y)=>G('translate('+x+' '+y+')',P('M0-9 8 0 0 9-8 0Z',g)+gem(0,-2,4,c));
          const receipt=P('M9 51H32L72 24 85 9 91 70 82 66 74 76 64 68 53 76 42 70 31 77 23 68 15 72Z',c)+
            P('M67 49L82 45M69 55L83 52M72 61L84 59','none');
          switch(i){
            case 10: // Coilspark
              return receipt+coil('M78 27C58 5 29 41 53 52C83 66 15 80 26 40')+
                coin(60,19,7)+coin(71,21,7)+bolt(82,19)+head(29,35,-12)+gem(12,14,6);
            case 11: // Cobraxis
              return M(P('M41 60L12 49 5 12 14 17 18 11 23 20 30 17 45 39Z',c)+
                P('M13 25L28 31M16 33L30 39','none')+P('M14 39L37 51 47 61 18 56Z',a))+
                E(50,68,34,10,a)+P('M27 65Q47 55 30 28H70Q53 55 73 65L50 72Z')+
                M(P('M31 38L50 54 46 61 33 50Z','#ff688c'))+coin(50,58,11)+head(50,25,0,1.07);
            case 12: // Prismadder
              return M(P('M40 56L6 18 21 22 18 7 45 35Z',a)+P('M15 24L31 39 22 34Z',c,0))+
                coil('M85 62Q92 44 62 40L49 25')+
                P('M12 56L25 38H64L76 56V75H12Z',a)+P('M12 56H76V75H12Z')+
                M(G('translate(-6 0)',scale(31,60)))+P('M27 45L43 57 60 45','#fb5678')+
                coin(43,61,11)+head(49,23,5);
            case 13: // Regalisk
              return coil('M17 34C8 64 44 69 42 44C40 14 82 18 79 48')+
                P('M29 73V56L37 44H83L89 57V73Z',a)+P('M29 57H89V73H29Z')+
                P('M51 61H67V68H51Z',c)+P('M6 25H28M17 14V36','none',9)+
                P('M6 25H28M17 14V36','none',5,g)+head(52,31,-8)+
                P('M36 22L28 7 43 12 49 4 56 13 67 8 64 20Z',g);
            case 14: // Fortunafang
              return M(P('M44 43C-3 50-4-15 32 21L45 41Q5 29 12 56Q29 64 44 43Z',c)+
                P('M19 17L36 36 24 30Z',a,0))+
                coil('M88 58C29 94 12 56 43 49Q57 45 49 25')+
                P('M70 54H91M81 44V65','none',9)+P('M70 54H91M81 44V65','none',5,g)+
                head(50,24)+M(P('M40 31L43 45 46 32Z',c));
            case 15: // Chequercoil
              return M(P('M43 46Q1 49 5 13Q38 9 43 46Z',c)+P('M11 21L34 35 15 33Z',a,0))+
                coil('M79 51Q20 92 42 36',17)+coin(74,56,8)+coin(81,46,9)+coin(86,35,7)+
                M(P('M30 29L29 5 45 17Z',a))+head(50,30,3)+scale(33,64);
            case 16: // Viperion
              return P('M8 42L21 71H79L93 42 82 78H18Z',g)+coil('M86 28C81 92 25 67 30 31')+
                coin(83,40,8)+coin(85,27,9)+coin(81,14,7)+P('M11 28L9 7 25 17 49 5 48 27Z',a)+
                head(30,29,-8)+P('M33 68L50 52 68 67Z',c)+scale(50,60);
            case 17: // Goldenloop
              return P('M6 43L21 77H79L94 43 77 64H23Z',g)+
                coil('M47 52C9 87 4 28 31 42S77 79 85 49Q87 29 57 42L47 24',15)+
                scale(16,51)+scale(84,51)+head(48,23)+coin(48,11,8);
            case 18: // Electroadder
              return P('M11 11Q50 24 89 11Q98 52 50 77Q2 52 11 11Z',a)+
                coil('M38 47C-5 24 15 89 49 57S100 49 75 65Q60 72 48 27')+
                M(bolt(20,25))+head(50,27)+coin(50,15,8)+gem(75,61,6,c);
            case 19: // Plumeasp
              return M(P('M40 57L17 64 8 49 11 45 4 36 9 35 4 18 44 31Z',a)+
                P('M10 27L25 35 17 40 34 46','none',3,g))+
                coil('M71 60Q76 77 41 69Q20 63 48 40')+
                P('M29 31Q37 20 43 21L34 5 53 16 61 5 61 22 72 38Z')+
                head(50,37)+P('M42 42L51 37 59 43 49 51Z',g)+coin(48,63,8);
          }
        }
      if(i>=20&&i<=29){
        const a=accent,w=cream,g=gold,
          line=d=>P(d,'none',1.6),
          beak=(x,y)=>G('translate('+x+' '+y+')',P('M-7 0Q0-6 7 0L0 9Z',g)),
          foot=M(E(39,75,8,4,g)+line('M39 75v3')),
          face=(y,r=6)=>M(eye(39,y,r)+E(34,y+9,4,2,'#ff8888',0))+beak(50,y+6);
        switch(i){
          case 20: // Swiftbill, curled paper wings
            return G('translate(0 -5)',foot)+M(P('M46 59Q30 35 5 33L10 62Q23 58 49 71Z',a)+P('M47 58Q30 30 8 26L13 56Q24 51 48 67Z',w)+line('M14 34L24 38M15 41L24 45'))+
              P('M28 50Q19 22 43 16L32 7Q47 5 54 15L68 8L62 19Q83 31 68 59L50 74Z')+
              E(50,39,19,16,w,0)+face(37)+coin(50,62,7);
          case 21: // Magpieon, page tips and ocean swell
            return M(P('M42 43Q22 8 5 10L16 23L6 21L16 31L7 32Q16 48 43 56Z',a)+P('M37 37Q19 18 9 16L23 35L40 47Z',w,0))+
              P('M37 44Q23 21 51 15Q73 17 65 48L78 64L51 69L26 61Z')+
              M(P('M50 57Q37 51 30 53L27 65L50 69Z',w)+eye(40,32))+P('M43 40Q63 37 75 46L46 49Z',g)+
              P('M9 78Q32 61 48 74Q65 82 89 65Q84 79 59 80Z','#68c6ff');
          case 22: // Hawkflare, laughing gull
            return P('M57 48L93 32L86 45L95 47L66 62Z',a)+
              P('M33 53Q23 17 49 19L69 8L64 20L84 18L72 29Q84 73 51 73Q27 70 33 53Z')+
              P('M29 33Q39 19 68 31L47 42Z',w)+eye(45,31,7)+
              P('M6 38Q25 28 39 36L47 49Q22 63 6 38Z',g)+line('M7 39Q24 48 43 43')+
              P('M56 48L91 60L79 63L87 72Q52 73 56 48Z',a)+coin(40,71,8);
          case 23: // Ledgerwing, spectacled kookaburra
            return foot+P('M21 28L12 6L36 17L65 15L83 6L77 29Q94 72 49 74Q12 72 21 28Z')+
              M(C(36,35,14,w)+eye(36,35,8)+P('M25 47Q5 40 8 69L20 61L25 67L31 49Z',a))+
              P('M31 49Q43 41 56 44L74 52Q42 63 31 49Z',g)+line('M37 50L67 52')+coin(50,65,7);
          case 24: // Aquilux, owl fan
            return [-56,-28,0,28,56].map(t=>G('rotate('+t+' 50 58)',P('M50 54Q30 5 50 5Q70 5 50 54Z',t%56?a:w)+gem(50,17,8))).join('')+
              foot+P('M25 27L42 35H58L75 27L69 45Q82 75 50 77Q18 75 31 45Z')+
              M(C(39,48,11,w)+eye(39,48,7))+beak(50,55)+coin(50,69,6);
          case 25: // Monarchirp, crowned arrow eagle
            return M(P('M45 59L17 31L8 42L5 8L36 19L27 24L41 31Z',a)+coin(17,21,7))+
              P('M22 39Q50 2 78 39L64 59L70 71L50 77L30 71L36 59Z')+
              P('M28 37L50 43L72 37L56 58H44Z',w,0)+face(40)+
              P('M36 26L30 10L42 17L50 5L58 17L70 10L64 26Z',g)+gem(50,66);
          case 26: // Owlumen, angular pie wings
            return M(P('M37 55L7 52Q7 19 39 11L38 30L20 32L39 35Z',a)+P('M9 48L33 38L34 49Z',g))+
              foot+C(50,48,26)+P('M26 43L35 15L50 22L65 15L74 43L63 60L50 54L37 60Z',w)+
              face(38,7)+M(line('M31 27L44 30'))+gem(50,65,6);
          case 27: // Skymint, quadrant wren
            return P('M51 57L75 7L80 18L92 11Q98 57 61 63Z',a)+line('M72 20L92 28M66 29L90 38')+
              foot+C(43,46,28)+P('M50 40V10Q75 10 79 40Z',g)+
              P('M23 42L6 48L22 53Z',g)+eye(33,39,7)+E(33,50,5,3,'#ff9080',0)+
              P('M50 46H75Q75 68 50 68Z',a)+gem(61,55,6);
          case 28: // Sovereagle, ribbon tail and merchant hat
            return P('M58 59Q82 55 78 7L87 17L93 14Q96 65 61 74Z',a)+line('M80 27L92 31M76 39L91 44')+
              foot+E(44,48,27,26)+P('M20 34Q40 26 61 33L41 49Z',w)+eye(33,38,6)+P('M25 42L5 51L28 54Z',g)+
              P('M15 28L27 23L23 9H52L51 22L69 24L64 30Z',a)+line('M27 19H51')+
              P('M46 52Q63 38 74 65Q55 69 46 52Z',a)+coin(38,63,8);
          case 29: // Griffincome, magpie fox
            return P('M47 55Q77 66 83 14Q113 72 45 76Z',a)+P('M74 44L83 14L92 42L84 36L82 47Z',w)+
              E(45,56,22,20)+P('M32 58Q19 33 4 38L12 47L6 50L16 56L10 59Q27 73 32 58Z',a)+
              P('M21 34L17 9L39 25L53 24L74 10L69 36L77 43L45 58L15 44Z')+
              P('M20 44Q34 35 46 46Q57 34 73 43L45 56Z',w,0)+eye(34,37)+eye(56,37)+beak(45,44)+
              P('M27 25H34L31 6H56L55 23H63V27H27Z',a)+coin(44,16,6)+
              E(35,74,9,5,w)+E(56,74,9,5,w)+gem(46,63,7);
        }
      }
    }
    function chimera(a,b){
      const secret=recipes.findIndex(([l,r])=>a===l&&b===r);
      const form=(a*31+b)%10;
      const second=v?accent:'hsl('+hue(b)+',78%,66%)';
      if(secret>=0)return secretForm(secret,primary,second);
      const metal='#bdeaff';
      const wing=[
        'M39 66Q17 67 3 34L22 46 13 28 40 48Z',
        'M40 63Q6 71 4 39L13 45 8 25Q35 49 40 63Z',
        'M34 64L4 71 14 55 3 50 21 40Z',
        'M39 58Q18 39 2 47Q10 53 9 64Q28 56 18 73Z',
        'M36 60L16 75 5 60 10 44 21 37Z',
        'M37 61Q-2 68 7 28Q10 56 38 47Z',
        'M36 66L10 65 1 51 13 55 5 36 38 54Z',
        'M35 63Q5 67 4 47L10 42 12 52 23 38Z',
        'M36 60Q20 30 4 39L14 46 6 50 18 64 7 71Z',
        'M43 66Q18 69 6 23L25 40 26 24Z'
      ][form];
      const crest=M(P(wing,second)+P('M31 59L12 48 24 62Z',metal,1.2));
      const horns=M(P('M48 39L'+(20+form*2)+' 5 44 15 50 3 50 39Z',metal));
      const legs=M(P('M30 53Q18 58 23 70Q11 80 33 78L42 63Z',primary)+P('M23 71L31 70 33 78 22 78Z',metal,1.4));
      const body=legs+P('M23 42L77 42Q83 71 50 76Q17 71 23 42Z',primary);
      const left=G('translate(0 6) rotate(-9 26 32) scale(.54)',drawSpecies(a,primary,second));
      const right=G('translate(46 6) rotate(9 26 32) scale(.54)',drawSpecies(b,second,primary));
      const shield=P('M24 47L50 55 76 47 69 63 50 76 31 63Z',metal)+P('M32 54L50 59 68 54 50 70Z',ink,0);
      const badge=gem(50,59,7,cream);
      return crest+horns+body+left+right+shield+badge
    }
    const aura=['','#c0ecff',gold,'#ff8aef','#e88eff','#9edaff'][stars||v];
    const rim=aura?M(P('M17 68Q1 52 9 29','none',2,aura)+gem(11,22,5,aura)+gem(5,60,3,cream)):'';
    const particles=v===5?M(gem(17,10,5,'white')+gem(29,19,3,gold)+gem(7,44,3,'white')):'';
    const body=fused?chimera(i,partner):drawSpecies(i,primary,accent);
    const rank=Array.from({length:stars},(_,j)=>gem(50+(j-(stars-1)/2)*10,84,4.7,gold)).join('');
    return '<svg class="pet v'+v+'" viewBox="0 0 100 90" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+
      '<ellipse cx="50" cy="78" rx="32" ry="5" fill="#07112b" opacity=".32"/>'+rim+body+particles+rank+'</svg>'
  }
  function town(){
    if(m.lead==null)return start();
    if(!m.visited.includes(m.district))m.visited.push(m.district);
    if(m.forest&&m.chapter===2)m.chapter=3;
    streets()
  }
  function story(){
    const c=m.chapter;
    if(c>=20)return mythHunt();
    if(c===16&&m.badges.length<8)return badges();
    if(c===1){
      if(!m.caught)return note('Step into tall grass. Choose Fight and land one hit. Then open Bag and choose a Wild Orb.');
      m.chapter=2;
      return screen(1,town)
    }
    if(c===2||c===3&&!m.forest)return forestGate();
    if(c===3){
      const rival=3*((Math.floor((m.starter??m.lead)/3)+1)%3);
      const challenge=()=>battle(rival,()=>{
        m.chapter=4;
        note('Pip points east. “You win! The Coin Gym is just beyond the trees.”')
      },false,'Pip');
      return premiere(3,challenge)
    }
    if(route[c]!==m.district||m.forest)return travel(route[c]);
    if(scripts[c]&&!m.films.includes(c))return premiere(c,story);
    if(needs[c]!=null&&!m.badges.includes(needs[c]))return badges();
    const done=()=>{
      m.chapter++;m.cash+=5000;receipt(titles[c],5000);
      if(c===19){m.owned.push('Celestial Palace');m.house=8;return note('🎆 Master of the Wilds! The Skyhigh League is open! Find the golden trail in Adventure.')}
      town()
    };
    if(c===5&&!m.toll){
      const reply=line=>{m.toll=true;note(line,story)};
      return page('The toll gate','<article>“That’ll be $500 to cross,” says Bill. Penny holds the sign upside down.</article>'+
        btn('Student discount?',()=>reply('“Right! Five dollars off!” Penny turns the sign over. It says FREE.'))+
        btn('Challenge them',()=>reply('“Nobody mentioned a battle in our job interview!”')));
    }
    if([5,10,12,16,17,18].includes(c))return profitScene(c,done);
    if(c===6||c===13)return task(0,done);
    done();
  }

  function task(k,done,shift=null){
    // All currency uses integer cents. Mastery is separate for each activity.
    const hard=(m.skills[k]||0)>=3;
    const a=2+rand(hard?9:4),b=hard?2+rand(8):[2,3,4,5][rand(4)];
    const price=100*a+(hard?5*rand(20):10*rand(10));
    const den=[10000,5000,2000,1000,500,200,100,50,20,10,5];
    const roundedFrom=price+[-2,-1,1,2][rand(4)];
    const receipt=price+100*b;
    const pad=n=>String(n).padStart(2,'0');
    const start=(hard?1:5)*a;
    const pileValue=[200,100,50,20,10,5], handful=Array.from({length:hard?8:5},()=>pileValue[rand(hard?6:5)]);
    const sum=arr=>arr.reduce((x,y)=>x+y,0);
    const visualBars=(x,y)=>'<div style="text-align:left;margin:auto;max-width:15em">'+[x,y].map((v,i)=>
      '<div>'+['A','B'][i]+' <span style="display:inline-block;background:'+['#69e4bc','#ffb959'][i]+';height:.85em;border-radius:3px;width:'+v*7+'%"></span> '+v+'</div>').join('')+'</div>';
    const clock=min=>{
      const angle=min*Math.PI/30;
      return '<svg width="108" height="108" viewBox="-54 -54 108 108" aria-label="9:'+pad(min)+'"><circle r="52" fill="#fff4db"/>'+
        Array.from({length:12},(_,i)=>'<text x="'+40*Math.sin(i*Math.PI/6)+'" y="'+(4-40*Math.cos(i*Math.PI/6))+'" text-anchor="middle" style="font:bold 11px system-ui;fill:#243972">'+(i||12)+'</text>').join('')+
        '<path stroke="#213264" stroke-width="5" stroke-linecap="round" d="M0 0L'+24*Math.sin(1.5*Math.PI+angle/12)+' '+(-24*Math.cos(1.5*Math.PI+angle/12))+'"/><path stroke="#d24a51" stroke-width="3" d="M0 0L'+31*Math.sin(angle)+' '+(-31*Math.cos(angle))+'"/></svg>'
    };
    const job=shift?.id,work=shift?jobs[job]+' · Task '+(shift.step+1)+' of 3':'';
    const unit=hard?50:10, slices=hard?8:4, fraction=hard?3:1;
    const fare=price+100*b,lower=rand(2)?price:price+25,other=lower===price?price+25:price;
    const choose=(text,answer,hint,steps,visual='',format='number')=>({text,answer,hint,steps,visual,format});
    const letters=['A','B'];
    function pizza(){
      const point=(i,r)=>[90+r*Math.sin(i*2*Math.PI/slices),90-r*Math.cos(i*2*Math.PI/slices)].join(' ');
      return '<div class="pizza"><svg viewBox="0 0 180 180" aria-label="Pizza with '+slices+' slices">'+
        Array.from({length:slices},(_,i)=>'<g role="button" tabindex="0" aria-pressed="false" aria-label="Slice '+(i+1)+'"><path fill="#ffce61" stroke="#904723" stroke-width="3" d="M90 90L'+point(i,84)+'A84 84 0 0 1 '+point(i+1,84)+'Z"/><circle fill="#d54535" r="9" transform="translate('+point(i+.5,55)+')"/></g>').join('')+
        '</svg><span aria-live="polite">Select slices to count them</span></div>'
    }
    const exercises=[
      ()=>choose('Make '+money(price),price,'Start with the dollars, then count cents.',money(100*a)+' plus '+(price%100)+' cents.','','cash'),
      ()=>choose('A customer pays $20 for '+money(price)+'. Give change.',2000-price,'Count on to the next dollar, then up to $20.',money(price)+' + '+money(2000-price)+' = $20.00','🧾 '+(job===8?'Cinema tickets':'Checkout'),'cash'),
      ()=>choose('Save '+money(a*100)+' a day for '+b+' days. Deposit the total.',a*b*100,'Add one equal amount per day.',b+' × '+money(a*100)+' = '+money(a*b*100),'🐷'.repeat(b),'cash'),
      ()=>choose('Fence a garden '+a+' m long and '+b+' m wide. How many metres around?',2*(a+b),'Trace the four edges. Opposite edges match.',a+' + '+b+' + '+a+' + '+b+' = '+2*(a+b)+' m','<div style="margin:12px auto;border:4px dashed #eccc76;background:#246c64;width:'+a*17+'px;height:'+b*12+'px"></div>'),
      ()=>choose('Share '+a*b+' pizza slices equally among '+b+' tables. How many per table?',a,'Give each table one slice at a time.',a*b+' ÷ '+b+' = '+a,'🍽️'.repeat(b)),
      ()=>choose((job===10?'A crew leaves':job===5?'Launch':'Departure')+' at 9:'+pad(start)+'. Arrival at 9:45. How many minutes?',45-start,'Each gap between clock numbers is five minutes. Count forwards.', '45 − '+start+' = '+(45-start)+' minutes.',clock(start)+' → '+clock(45)),
      ()=>choose((job===6?'Team points':job===11?'Samples':'Orders')+' in A and B. How many altogether?',a+b,'Add the values at the ends of the bars.',a+' + '+b+' = '+(a+b),visualBars(a,b)),
      ()=>choose((job===9?'Crack the safe code.':'Predict the next output.')+' Which number comes next?',4*a,'Find the step from the first number to the next.',3*a+' + '+a+' = '+4*a,[a,2*a,3*a,'?'].join(' → ')),
      ()=>choose(a+' × '+b+' = ?',a*b,'Count '+b+' groups of '+a+'.',Array(b).fill(a).join(' + ')+' = '+a*b),
      ()=>choose('Round the cash total '+money(roundedFrom)+' to the nearest 5 cents.',price,'Find the two nearest multiples of five and compare the distances.',money(roundedFrom)+' is '+Math.abs(price-roundedFrom)+' cents from '+money(price)+'.','','cash'),
      ()=>choose('Make '+money(price)+' with the fewest notes and coins.',price,'Start with the largest piece that fits, then repeat.','Use a large piece whenever possible.','','cash'),
      ()=>choose('The receipt shows '+money(receipt+50)+'. Enter the correct total.',receipt,'Keep the cents and add the dollars.',money(price)+' + '+money(b*100)+' = '+money(receipt),'🧾 '+money(price)+' and '+money(b*100),'cash'),
      ()=>choose('Count the pile and match its value.',sum(handful),'Group dollars and cents separately.',handful.map(money).join(' + ')+' = '+money(sum(handful)),handful.map(money).join(' • '),'cash'),
      ()=>choose('Which basket costs less?',lower<other?0:1,'Compare dollars first, then cents.','The prices differ by 25 cents. '+money(price)+' is cheaper.','A · '+money(lower)+' &nbsp; B · '+money(other),'letter'),
      ()=>choose('A ticket is '+money(price)+' and a snack is '+money(b*100)+'. Show the change from $20.',2000-fare,'Add both costs before subtracting.',money(price)+' + '+money(b*100)+' = '+money(fare)+'. Take this away from $20.','','cash'),
      ()=>choose('Exchange a $'+(hard?10:5)+' note for coins only.',hard?1000:500,'Two $1 coins equal one $2 coin.',hard?'Five $2 coins make $10.':'Two $2 coins and $1 make $5.','','cash'),
      ()=>choose('Who gave the correct change for a '+money(price)+' sale paid with $20?',lower===price?0:1,'Add each amount to the sale price.',money(price)+' + '+money(2000-price)+' = $20.','A · '+money(2000-lower)+' &nbsp; B · '+money(2000-other),'letter'),
      ()=>choose('Prepare '+fraction+'/4 of the pizza. How many slices?',slices*fraction/4,'Split the slices into four equal groups.',slices+' ÷ 4 × '+fraction+' = '+slices*fraction/4,pizza()),
      ()=>choose('Cut '+b+' planks of '+a+' cm. How many centimetres of timber?',a*b,'Add one length per plank.',b+' × '+a+' cm = '+a*b+' cm','🪵'.repeat(b)),
      ()=>choose('Each of '+a+' '+(job===4?'pets needs ':'flasks holds ')+unit+' mL. How many mL in all?',a*unit,'Count in steps of '+unit+'.',a+' × '+unit+' mL = '+a*unit+' mL',(job===4?'🐾':'🧪').repeat(a)),
      ()=>choose('How much heavier is the full box than the empty one, in grams?',b*unit,'Take the empty weight away from the full weight.',(a+b)*unit+' − '+a*unit+' = '+b*unit+' g','⚖️ '+(a+b)*unit+' g • '+a*unit+' g'),
      ()=>choose('A robot moves '+a+' squares '+b+' times. How far does it go?',a*b,'Add the same distance each time.',a+' × '+b+' = '+a*b,'🤖 '+(' → '+a).repeat(b)),
      ()=>choose('How many more points does the leading team have?',Math.abs(a-b),'Find the gap between bar lengths.',Math.max(a,b)+' − '+Math.min(a,b)+' = '+Math.abs(a-b),visualBars(a,b))
    ];
    const {text,answer,hint,steps,visual,format}=exercises[k]();
    const cash=format==='cash',label=v=>cash?money(v):format==='letter'?letters[v]:v;
    const available=k===15?den.filter(n=>n<500):den;
    const optimal=[];
    let rest=answer;
    if(cash)for(const n of available)while(rest>=n){optimal.push(n);rest-=n}
    let pile=[],wrong=0;
    const choices=format==='letter'?[0,1]:[answer,answer+1,answer+a,answer===0?a+1:answer-1];
    if(format!=='letter')choices.push(...choices.splice(0,rand(4)));
    function check(n){
      if(n===answer&&(k!==10||pile.length===optimal.length)){
        m.skills[k]=Math.min(8,(m.skills[k]||0)+(wrong?0:1));return done()
      }
      wrong++;m.skills[k]=Math.max(0,(m.skills[k]||0)-1);
      if(wrong===3)return note('<b>Let’s work it out</b><p>'+text+'</p>'+visual+'<p>'+steps+'</p>'+(cash?optimal.map(money).join(' + ')+' = ':'')+label(answer)+'. Try a similar task.',()=>task(k,done,shift));
      if(k===10&&n===answer)hintMessage='Correct amount! Can you use fewer pieces?';
      else hintMessage=wrong===1?'Have another go.':hint;
      draw();
    }
    let hintMessage='';
    function draw(){
      page('Year '+(hard?4:3)+' · '+(topics[k]||'Practice'),'<article>'+text+'</article>'+
        (work?'<small>'+work+'</small>':'')+visual+'<div role="status">'+hintMessage+'</div>'+
        (cash?'<article id="counter" style="padding:6px">Drag or tap notes and coins. Practice money only.<div id="pieces"></div><strong aria-live="polite" id="total"></strong> '+btn('Undo',()=>{pile.pop();refresh()})+btn('Clear',()=>{pile=[];refresh()})+btn('Check',()=>check(sum(pile)),'gold')+'</article>'+
        '<div style="display:flex;flex-wrap:wrap;justify-content:center">'+available.map(n=>btn(money(n),()=>{if(pile.length<100)pile.push(n);refresh()},n>=500?'note':'coin')).join('')+'</div>':
        list(choices,n=>btn(label(n),()=>check(n)))));
      if(k===17){
        const pie=d.querySelector('.pizza');
        pie.querySelectorAll('g').forEach(slice=>{
          slice.onclick=()=>{
            slice.setAttribute('aria-pressed',String(slice.getAttribute('aria-pressed')!=='true'));
            pie.querySelector('span').textContent=pie.querySelectorAll('[aria-pressed=true]').length+' of '+slices+' selected'
          };
          slice.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();slice.onclick()}}
        })
      }
      if(!cash)return;
      const counter=d.querySelector('#counter');
      counter.ondragover=e=>e.preventDefault();
      let held;
      d.querySelectorAll('.coin,.note').forEach((el,i)=>{
        const n=available[i],color=['#92cd95','#f2d862','#fca37b','#81d0ff','#eca7dc','#e8c25d','#e8c25d','#cdd6df','#cdd6df','#cdd6df','#cdd6df'][den.indexOf(n)];
        Object.assign(el.style,{background:color,color:'#122947',borderColor:'#ffffff80',width:n>=500?'105px':'66px',height:'60px',padding:'2px',fontSize:'15px',clipPath:n===50?'polygon(36% 0,64% 0,87% 13%,100% 36%,100% 64%,87% 87%,64% 100%,36% 100%,13% 87%,0 64%,0 36%,13% 13%)':''});
        el.draggable=true;el.ondragstart=e=>{held=el;e.dataTransfer.setData('text/plain',money(n))};el.ondragend=()=>held=null;
      });
      counter.ondrop=e=>{e.preventDefault();held?.click()};
      refresh();
    }
    function refresh(){
      d.querySelector('#pieces').textContent=available.filter(n=>pile.includes(n)).map(n=>pile.filter(x=>x===n).length+' × '+money(n)).join('  •  ');
      d.querySelector('#total').textContent=money(sum(pile))+(pile.length>=100?' · Try larger pieces':'');
    }
    draw()
  }
  function practice(){
    const activities=['Count money','Give change','Deposit savings','Round cash','Fewest pieces','Check receipt','Match a pile','Compare prices','Budget a trip','Exchange notes','Check change'];
    page('Money practice',list(activities,(s,i)=>btn(s,()=>task([0,1,2,9,10,11,12,13,14,15,16][i],()=>note('Correct!',practice)))))
  }
  function careers(){
    const shiftsByJob=[[1,9,11],[17,4,8],[2,10,15],[3,18,3],[19,20,19],[5,7,5],[6,22,8],[7,21,7],[0,1,14],[7,16,11],[5,19,5],[6,19,20]];
    const roles=['Checkout assistant','Kitchen hand','Bank teller','Apprentice','Animal carer','Launch assistant','Rookie','Junior coder','Ticket seller','Trainee investigator','Rescue recruit','Lab assistant'];
    const icons=['🛒','🍕','🏦','🪵','🐾','🚀','⚽','💻','🎬','🔎','🚒','🔬'];
    page('Careers · choose a shift','<p>Finish three tasks for payday. Every three shifts earns a promotion up to rank 10. You keep your rank when you switch.</p>'+list(jobs,(name,i)=>{
      const shifts=m.jobs[i]||0,rank=Math.min(9,Math.floor(shifts/3)),salary=typeof metroPay==='function'?metroPay(i,shifts):salaries[rank];
      return btn(icons[i]+' '+name+' · Rank '+(rank+1)+'<br><small>'+(rank?['','Junior','Qualified','Senior','Supervisor','Manager','Executive','Director','Expert','World famous'][rank]:roles[i])+'<br>'+shifts+' shifts · '+money(salary*100)+'</small>',()=>{
        m.job=i;
        const shift=n=>task(shiftsByJob[i][n],()=>{
          if(n<2)return shift(n+1);
          m.jobs[i]=shifts+1;m.cash+=salary*100;receipt(name+' shift',salary*100);const interest=typeof payInterest==='function'?payInterest():0;note('Payday! '+money(salary*100)+(interest?' · Interest '+money(interest):'')+(rank<9&&shifts%3===2?' · Promoted!':''),careers)
        },{id:i,step:n});shift(0)
      },m.job===i?'gold':'')
    }))
  }
  // Gym progress is independent of the district. A loss or a trip home
  // returns the player to the last unlocked stop, including on imported saves.
  const gyms=[
    ['Mint Street','🪙','Mae','Sterling',38,34,'Sort the till','Which handful makes $1?', ['50c + 20c + 20c + 10c','50c + 20c + 10c','50c + 50c + 5c'],'One dollar is 100 cents. Add the 50c and 20c coins first.'],
    ['Lantern Market','🛍️','Kit','Ruby',41,326,'Compare the stalls','Which stall sells three apples for the least money?', ['$2 for all three','$1 each','$2.50 for all three'],'At $1 each you pay $3. Now compare the three totals.'],
    ['The Vault','🏦','Theo','Goldie',12,166,'Open the safe','A key costs $16. Save $4 each week. How many weeks from zero?', ['4 weeks','3 weeks','5 weeks'],'Count up in fours until you reach 16.'],
    ['Rivet Works','⚙️','Ari','Atlas',49,207,'Repair the railing','A 5 m by 3 m rectangle needs a rail all the way around. How long?', ['16 m','8 m','15 m'],'Walk the edges. Count two long sides and two short sides.'],
    ['Orchard Café','🍕','Bea','Basil',80,9,'Serve the tables','A pizza has 8 equal slices. Which plate holds three quarters?', ['6 slices','4 slices','3 slices'],'One quarter is two slices. Count three lots of two.'],
    ['Clockwork Platform','🚋','Lou','Skye',61,192,'Set the clock','The tram leaves at 9:45. It arrives 25 minutes later. When?', ['10:10','10:20','9:55'],'It takes 15 minutes to reach ten o’clock. Spend the remaining minutes.'],
    ['Antenna Gardens','📊','Dot','Vera',76,142,'Read the chart','Each square means two trees. Which count fits the park?<br>🌳 ▪ ▪ ▪ ▪ ▪', ['10 trees','5 trees','7 trees'],'Double the number of small squares.'],
    ['Spark Studio','💡','Remy','Nova',54,270,'Power the antenna','The lights flash in a pattern. What comes next?<br>3 · 6 · 12 · 24 · ?', ['48','36','27'],'Each group has twice as many lights as the last.']
  ];
  m.gymStops=gyms.map((_,i)=>{
    const n=m.gymStops?.[i];
    return Number.isInteger(n)&&n>=0&&n<=4?n:0
  });
  // The vault opens behind the leader. Keep the door and medal as vectors so
  // the same artwork works on the travel screen, gym floor and victory card.
  function gymVault(x,y,scale,lit=false){
    return '<g transform="translate('+x+' '+y+') scale('+scale+')">'+
      '<circle cy="4" r="48" fill="#100f24"/><circle r="46" fill="#422939" stroke="#f4c765" stroke-width="3"/>'+
      '<circle r="38" stroke="#ffdb88" stroke-dasharray="2 7.95" stroke-width="6" fill="#17243d"/>'+
      '<g class="gyWheel"><circle r="29" fill="'+(lit?'#c6812e':'#304666')+'" stroke="#10132c" stroke-width="3"/>'+
      '<circle r="21" fill="#211e38" stroke="#ffda80" stroke-width="2"/>'+
      [0,60,120,180,240,300].map(angle=>'<rect x="-3" y="-28" width="6" height="28" rx="3" fill="#ffce66" transform="rotate('+angle+')"/>').join('')+
      '<circle r="12" fill="#c47428" stroke="#21142e" stroke-width="2"/><circle r="9" fill="#ffe49a"/><path d="M0-6 5 0 0 6-5 0Z" fill="#88432e"/></g></g>'
  }
  // Rosters increase gradually. The last companion earns the gym's badge.
  const gymRosters=[[17,89],[43,90],[28,24,91],[58,52,92],[82,33,65,93],[68,36,73,94],[76,85,30,66,95],[55,48,37,72,57,96]];
  function gymProp(i,x,y,size){
    const p=(d,f,s='#1a1638',w=3)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
    const c=(r,f,x=0,y=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="#1a1638" stroke-width="3"/>';
    const repeat=(n,f)=>Array.from({length:n},(_,j)=>f(j)).join('');
    const spin=(n,f)=>repeat(n,j=>'<g transform="rotate('+360*j/n+')">'+f(j)+'</g>');
    const cream='#fff5cd',gold='#ffbc42',teal='#6ce3ca',red='#f14d63';
    let art;
    switch(i){
      case 1: // Striped fruit stall
        art=p('M-25-10H25V26H-25Z','#873847')+p('M-34-8L-23-27H23L34-8Z',red)+
          repeat(3,j=>'<g transform="translate('+(j*20-20)+' 0)">'+p('M-6-8L-4-26H4L6-8Q0 4-6-8Z',cream)+c(8,j===1?teal:gold,0,9)+'</g>')+p('M-30 13H30V30H-30Z',gold)+p('M-24 18H18','none',cream);
        break;
      case 2: // Bank strongbox
        art=p('M-27-26H23L30-19V27H-25L-31 18Z',teal)+p('M-23-18H21V20H-23Z','#316775')+
          c(15,gold)+c(7,'#353053')+p('M-5 11L0 0 5 11Z','#353053','#353053')+
          p('M-28-11H-18M-28 10H-18','none',cream,6);
        break;
      case 3: // Drive gear
        art=spin(8,()=>p('M-6-22V-33H6V-22',gold))+c(25,gold)+c(17,'#527ba4')+
          spin(4,()=>p('M-3-16H3V-3H-3Z',cream))+c(8,red);
        break;
      case 4: // Tomato basket
        art=p('M-22 9Q-24-40 0-33Q24-40 22 9','none',gold,6)+c(14,red,0,-12)+
          p('M0-19Q-22-17-14-33L-1-24Q9-39 19-30L12-20Z',teal)+
          c(13,'#ff9243',-16,2)+c(13,red,15,3)+p('M-31 5H31L23 29H-23Z',gold)+p('M-15 9L-11 25M0 9V25M15 9L11 25M-28 17H28','none','#b36135');
        break;
      case 5: // Clock with two bells
        art=c(12,red,-20,-20)+c(12,red,20,-20)+p('M-23 31L0 5 23 31','none',gold,6)+c(27,gold)+c(21,cream)+
          spin(12,()=>p('M0-17V-19','none'))+p('M-14 0H0L11 7','none','#342846',4)+c(3,red);
        break;
      case 6: // Rooftop signal dish
        art=p('M-22 29L0-11 22 29Z','#afbbdd')+p('M-28-6L19 22Q-25 42-28-6Z',teal)+
          p('M-5 10L6-10','none',gold,5)+c(6,red,6,-10)+
          p('M7-22Q19-22 20-9M7-32Q29-32 30-9','none',cream,5);
        break;
      case 7: // Power crystal
        art=p('M0-34L30-15 25 20 0 33-25 20-30-15Z','#a778ff')+
          p('M-26-13L0-30 26-13 0-4Z','#cfadff','#cfadff')+p('M-25 17L-13 4-6 25Z','#7345af','#7345af')+
          p('M-4-23H14L4-5H19L-8 27-2 5H-16Z',gold);
        break;
      default:return gymVault(x,y,size*.7,true)
    }
    return '<g transform="translate('+x+' '+y+') scale('+size+')" stroke-linejoin="round" stroke-linecap="round">'+art+'</g>'
  }
  function gymHat(i){
    const shapes=['',
      '<path fill="#ff7182" d="M33 49Q46-25 71 23Q98-10 106 20Q152-15 141 51Z"/><path d="M73 25L52 10 51 36ZM97 26L122 10V37Z" fill="#ffdd86"/>',
      '<path d="M35 37L45 6H131L145 37 165 49H19Z" fill="#325966"/><path d="M44 28H134" stroke="#70f4c4" stroke-width="9"/>',
      '<path fill="#ffbf39" d="M32 46Q35 5 89 6Q141 5 146 46H155V56H23V46Z"/><path d="M79 38V5H99V38M50 46H127" fill="#ffdf87"/>',
      '<path d="M38 47C5 28 27 2 57 16Q92-10 119 16C146 2 177 30 139 47L138 54H39Z" fill="#fff7dc"/><path d="M40 43H137" stroke="#d68954" stroke-width="6"/>',
      '<path d="M43 44L23 23Q92-15 151 22L138 46 111 53H63Z" fill="#326093"/><path d="M40 38H140L121 50H57Z" fill="#212347"/><circle cx="90" cy="24" r="10" fill="#ffcb44"/>',
      '<path d="M34 72V49C34-11 146-11 146 49V72" fill="none" stroke="#83e2af" stroke-width="9"/><rect x="22" y="54" width="24" height="40" rx="9" fill="#2aa580"/><rect x="134" y="54" width="24" height="40" rx="9" fill="#2aa580"/>',
      '<path d="M37 43L23 11 62 31 90 4 117 31 155 11 142 43Z" fill="#b576fb"/><path d="M90 14L106 33 90 53 74 33Z" fill="#91eeff"/>'
    ];
    return shapes[i]
  }
  function gymTry(i,n){
    const examples=[
      [50,70,90,100], [1,2,3], [4,8,12,16], [5,8,13,16],
      [2,4,6], ['9:50','9:55','10:00','10:05','10:10'], [2,4,6,8,10],[3,6,12,24,48]
    ][i];
    const actions=['Add a coin','Scan one apple at $1','Save another $4','Walk one side','Serve one quarter','Advance 5 minutes','Read one square','Follow the flashes'];
    const current=examples[n-1];
    const result=n?[
      current+' cents',n+' apples · $'+current,'Week '+n+' · $'+current,
      n+' sides · '+current+' m',n+' quarters · '+current+' slices',current,
      n+' squares · '+current+' trees',current+' flashes'
    ][i]:'';
    const visual=Array.from({length:examples.length},(_,j)=>
      '<g opacity="'+(j<n?1:.2)+'">'+gymProp(i,45+80*j,34,.79)+'</g>').join('');
    return {label:n===examples.length?'Reset':actions[i],next:n===examples.length?0:n+1,body:
      '<div class="gyDemo"><svg viewBox="0 0 '+(10+80*examples.length)+' 70" aria-hidden="true">'+visual+'</svg><strong aria-live="polite">'+(result||'Need a hint? Try the model.')+'</strong></div>'}
  }
  function gymMedal(i){
    return '<svg class="gyMedal" viewBox="0 0 90 90" aria-hidden="true"><path d="M24 33L11 85 33 76 42 88 45 54 50 88 63 76 80 85 66 32" fill="hsl('+gyms[i][5]+' 70% 46%)" stroke="#141a39" stroke-width="3"/>'+
      '<circle cx="45" cy="37" r="33" fill="#d78529" stroke="#141a39" stroke-width="4"/><circle cx="45" cy="34" r="31" fill="#ffe284"/>'+
      '<circle cx="45" cy="34" r="24" fill="#502945" stroke="#a8571e" stroke-width="3"/>'+
      gymProp(i,45,34,.53)+
      '<path d="M19 4L22 13 31 16 22 19 19 28 16 19 7 16 16 13Z" fill="white"/></svg>'
  }
  function gymPortrait(i){
    const tint='hsl('+gyms[i][5]+' 68% 46%)';
    const skin=['#965337','#efbc8a','#b17652','#613d38'][i%4];
    const hair=['#f8ead1','#551a31','#3b2432','#1e1930'][i%4];
    return '<svg class="gyLeader" viewBox="0 0 180 188" aria-hidden="true">'+
      '<g stroke="#18172f" stroke-width="4" stroke-linejoin="round"><path d="M33 190L40 140Q43 117 70 114H110Q138 117 144 143L151 190" fill="'+tint+'"/>'+
      '<path d="M59 118L90 175 120 118" fill="#fffbdf"/><path d="M74 120L90 129 106 120 102 141 90 136 78 141Z" fill="'+tint+'"/>'+
      '<path d="M46 57Q23 58 35 86L48 91M134 57Q157 58 145 86L132 91" fill="'+skin+'"/><rect x="42" y="24" width="96" height="94" rx="37" fill="'+skin+'"/>'+
      '<path d="M42 81Q24 51 36 28L28 17Q53 23 64 8L69 16Q127-14 145 36L139 77 122 44Q82 70 51 50Z" fill="'+hair+'"/>'+
      '<path d="M51 35Q64 43 86 33M103 27Q122 20 129 39" fill="none" stroke="#ffffff7a"/>'+
      '<path d="M55 61L76 65M104 65L125 61" fill="none" stroke-linecap="round"/>'+
      '<path d="M79 99Q94 108 103 96" fill="none" stroke-linecap="round"/>'+
      [67,113].map(x=>'<g transform="translate('+x+' 78)"><ellipse rx="5" ry="8" fill="#18172f" stroke="none"/><circle cx="1" cy="-3" r="2" stroke="none" fill="white"/></g>').join('')+
      (i===2||i===0?'<circle cx="113" cy="79" r="15" fill="#fff3" stroke="#ffdc67" stroke-width="3"/><path d="M128 78Q148 110 119 128" fill="none" stroke="#ffdc67" stroke-width="2"/>':'')+gymHat(i)+
      '<path d="M39 131L56 114 69 148 48 173 19 152Z" fill="'+tint+'"/><path d="M22 139Q4 128 16 114Q13 86 30 94L41 107 51 101Q67 102 57 118L43 141Z" fill="'+skin+'"/>'+
      '<path d="M16 114L31 124M40 108L46 116" fill="none" stroke-width="3"/></g>'+gymProp(i,19,76,.51)+'</svg>'
  }
  function gymEntrance(i,first,second,onStart){
    const name=gyms[i][3],hue=gyms[i][5];
    const quote=[
      'A single coin can tip the scales. Let’s see what you’re made of!',
      'My market runs on fair trades. Can your team strike a deal?',
      'Small savings add up. One careful move at a time!',
      'A good team stands as strong as a bridge.',
      'Today’s special? Four companions with a spicy finish!',
      'Tickets ready? Our express team is leaving the station!',
      'I can count every leaf in the garden. But can I predict your next move?',
      'I’ve built a new circuit. Let’s see if you can break the pattern!'
    ][i];
    const scene='<div class="inside gyIntro" style="--gymHue:'+hue+'"><svg viewBox="0 0 560 240" aria-hidden="true">'+
      '<path fill="#ffffff11" d="M0 0H65L225 240H175ZM100 0H120L285 240H254ZM470 0H560L415 240H323Z"/>'+
      (i?gymProp(i,71,57,1.25)+gymProp(i,489,57,1.25)+gymProp(i,280,108,3.2):gymVault(280,118,2.14,true))+'<path d="M0 215H560V240H0Z" fill="#201832"/><path d="M0 216H560" stroke="#ffde8e" stroke-width="3"/></svg>'+
      gymPortrait(i)+'<div class="gyLeft">'+sprite(first,null)+'</div><div class="gyRight">'+sprite(second,null)+'</div></div>';
    page('Leader '+name+' · '+licences[i]+' Gym',scene+
      '<div class="gySpeech"><b>“'+quote+'”</b><br>'+gymRosters[i].length+' companions · '+gymRosters[i].map(id=>names[id]).join(' • ')+'</div>'+
      btn('Battle '+name,onStart,'gold gyNext')+btn('Back to gym',()=>gymFloor(i)))
    currentTrack=3;
    tone(52,.88,.1,'triangle');tone(59,.6,.06);tone(68,.38,.04);
    d.querySelector('.gyNext').focus({preventScroll:true})
  }
  function badges(){
    const recommended=needs[m.chapter];
    page('Gym badges · '+m.badges.length+'/8',
      '<p>Choose a gym. Each station saves your progress.</p>'+list(licences,(s,i)=>{
        const [place,icon]=gyms[i],earned=m.badges.includes(i),urgent=i===recommended&&!earned;
        return btn(gymMedal(i)+s+(earned?' ✓':'')+'<br><small>'+place+'<br>'+(earned?'Meet '+names[89+i]:urgent?'Story objective':m.gymStops[i]+' of 5 stops')+'</small>',()=>{
          if(!earned)return gymFloor(i);
          page(s+' badge',gymMedal(i)+sprite(89+i,null)+'<p>You beat '+gyms[i][3]+' and befriended '+names[89+i]+'.</p>'+btn('Practice',()=>task(i,badges))+btn('All gyms',badges))
        },urgent?'gold':'')
      }))
  }
  function gymFloor(i){
    const [place,icon,trainee,boss,rival,hue,challenge,question,answers,clue]=gyms[i];
    const k=m.gymStops[i],name=licences[i],leader=89+i;
    const stations=[i?'Warm up':'The coin chute',challenge,'Trainer '+trainee,i?'Final puzzle':'The vault lock','Leader '+boss];
    const messages=[
      i?['','Give the customers their change to open the market.','Make your deposit to open the strongbox.','Measure the workshop garden before you fit the railing.','Share the harvest fairly between tables.','Calculate the journey time to catch the next tram.','Read the order chart to tune the antenna.','Decode the pattern to charge the first crystal.'][i]:'Count out the coins to start the vault machinery.',
      i?challenge+'. Use the model if you need a hand.':'Pick the handful worth exactly one dollar.',
      trainee+' has brought '+names[rival]+' for a friendly battle.',
      'Solve one more '+name.toLowerCase()+' problem to reach the podium.',
      boss+' and '+names[leader]+' are ready! Win to earn your badge.'
    ];
    const layout=[
      [31,29,15,19,12,10],[28,30,23,25,18,16],[28,21,19,12,10,3],[28,26,19,16,9,11],
      [28,25,22,15,18,11],[28,30,16,18,11,9],[28,26,12,10,17,15],[28,21,19,17,15,8]
    ][i];
    // Seven columns with a continuous carpet connecting all five stops.
    const width=7,cols=n=>n%width,row=n=>Math.floor(n/width);
    const xy=n=>[cols(n)*80+40,row(n)*66+35];
    const path=layout.map(n=>xy(n).join(',')).join(' ');
    const step=()=>{m.gymStops[i]=k+1;gymFloor(i)};
    function puzzle(attempt=0){
      const demo=gymTry(i,0);
      const choices=[0,1,2];choices.push(...choices.splice(0,rand(3)));
      page(name+' puzzle','<article><b>'+icon+' '+challenge+'</b><p>'+question+'</p>'+
        (attempt?'<p>'+clue+'</p>':'')+(attempt>1?'<p>Try '+answers[0]+'.</p>':'')+'</article>'+
        '<div class="gyTest">'+demo.body+'<button type="button">'+demo.label+'</button></div>'+list(choices,j=>btn(answers[j],()=>j?puzzle(attempt+1):step()))+btn('Back to gym',()=>gymFloor(i)))
      const panel=d.querySelector('.gyTest'),trigger=panel.querySelector('button');
      let model=demo;
      trigger.onclick=()=>{
        model=gymTry(i,model.next);
        panel.firstElementChild.outerHTML=model.body;trigger.textContent=model.label;
        tone(60+model.next*3,.25,.06)
      }
    }
    function activate(){
      if(k===1)return puzzle();
      if(k===2)return battle(rival,step,false,trainee);
      if(k===4){
        const [first,...backup]=gymRosters[i];
        return gymEntrance(i,first,leader,()=>battle(first,()=>{
          if(m.badges.includes(i))return badges();
          m.badges.push(i);const friend=addPet(leader);
          tone(72,.7,.08);tone(76,.6,.06);tone(79,.8,.05);
          note('<div class="gyPrize">'+gymMedal(i)+sprite(leader,null)+'</div><h3>'+name+' badge earned!</h3><p>'+boss+' pins your badge on. '+friend+' joins your team.</p>'+m.badges.length+' of 8 badges earned.')
        },false,boss,0,backup))
      }
      task(i,step)
    }
    function treasure(x,y,n){
      let stacks='';
      for(let j=0;j<3;j++){
        const left=x-20+j*19,h=3+(j*5+n)%7;
        for(let v=0;v<h;v++)stacks+='<ellipse cx="'+left+'" cy="'+(y+13-v*4)+'" rx="12" ry="5" fill="'+(v===h-1?'#ffe18a':'#d58e28')+'" stroke="#63322a" stroke-width="1.7"/>';
      }
      return stacks+'<path d="M'+x+' '+(y-32)+'l3 8 7 2-7 2-3 8-2-8-8-2 8-2Z" fill="#fff6be"/>'
    }
    const mapTiles=Array.from({length:35},(_,n)=>{
      const [x,y]=xy(n);
      if(i===0){
        return '<rect x="'+(x-39)+'" y="'+(y-32)+'" width="78" height="64" rx="4" fill="'+(n%2?'#413253':'#503b54')+'"/>'+
          '<path d="M'+(x-34)+' '+(y+26)+'v-52h68" fill="none" stroke="#b79682" opacity=".38"/>'+
          ([0,6,7,13,21,23,24,25,27,28,34].includes(n)?treasure(x,y,n):'')
      }
      const floor=[
        '',
        '<path d="M-40-32H40V-18Q20-4 0-18Q-20-4-40-18Z" fill="#ffd2aa" opacity=".35"/>',
        '<rect x="-29" y="-25" width="58" height="50" rx="6" stroke="#a4e9d2" fill="none" opacity=".35"/>',
        '<path d="M-24-12L0 9 24-12" stroke="#95bade" stroke-width="9" opacity=".28" fill="none"/>',
        '<path d="M-40-22H40M-40 0H40M-40 22H40" stroke="#efa762" stroke-width="6" opacity=".32"/>',
        '<path d="M-39 0H39" stroke="#ddeaff" stroke-dasharray="7 9" stroke-width="28" opacity=".25"/>',
        '<path d="M-30 12Q-12-3 0 12T31 12" fill="none" stroke="#6ddd8b" stroke-width="7" opacity=".34"/>',
        '<path d="M-40 9H0V-8H40" fill="none" stroke="#e4a0ff" stroke-width="4" opacity=".4"/><circle r="6" fill="#eabbfe"/>'
      ][i];
      return '<g transform="translate('+x+' '+y+')"><rect x="-39" y="-32" width="78" height="64" rx="5" fill="hsl('+hue+' 42% '+(n%2?26:30)+'%)"/>'+floor+
        (layout.includes(n)||n%7!==6&&n%7!==0&&n>6?'':gymProp(i,0,0,.8))+'</g>'
    }).join('');
    const vault=i?'':'<path d="M0 0H560V27H0Z" fill="#1b1b2d"/><path d="M0 28H560" stroke="#daa040" stroke-width="4"/>'+
      gymVault(280,54,1.1,k>=4)+[132,428].map(x=>'<rect x="'+x+'" y="3" width="12" height="35" rx="3" fill="#fff6ce"/><path d="M'+x+' 12h12l50 163H'+(x-50)+'Z" fill="#facc641f"/>').join('');
    const marks=layout.slice(1).map((n,j)=>{
      const [x,y]=xy(n);
      return '<g transform="translate('+x+' '+y+')">'+(j===k?'<circle class="gyGlow" r="34" fill="none" stroke="#ffe585" stroke-width="3"/>':'')+'<circle r="29" fill="'+(j===k?'#ffcd56':j<k?'#55deb1':'#162b52')+'" stroke="'+(j===k?'white':'#7592ae')+'" stroke-width="3"/>'+
        '<text y="7" font-size="26">'+(j<k?'✓':[icon,'🔐','🧢','🧩','👑'][j])+'</text><text y="22" font-size="13" fill="'+(j<=k?'#162b52':'white')+'">'+(j+1)+'</text></g>'
    }).join('');
    const room='<div tabindex="0" class="inside gyBoard" role="group" aria-label="Gym floor. Use arrow keys to move and Enter to play the gold station.">'+
      '<svg viewBox="0 0 560 334" aria-hidden="true">'+mapTiles+vault+'<polyline points="'+path+'" stroke="#efb656" stroke-width="36" fill="none" stroke-linejoin="round"/><polyline points="'+path+'" stroke="'+(i?'hsl('+hue+' 75% 21%)':'#822849')+'" stroke-width="29" fill="none" stroke-linejoin="round"/>'+
      '<polyline points="'+path+'" stroke="#f3dd91" stroke-width="4" stroke-dasharray="8 6" fill="none"/>'+marks+'</svg><div class="walker">'+metroAvatar()+'</div></div>';
    page(name+' gym · '+place,room+'<div class="gyBrief">'+sprite(k<3?rival:leader,null)+'<div><b>Stop '+(k+1)+' / 5 · '+stations[k]+'</b><br>'+messages[k]+'</div></div>'+
      btn('Play · '+stations[k],activate,'gold gyNext')+btn('All gyms',badges)+'<small class="gyTip">Tap the gold station, or use arrows and Enter.</small>');
    const board=d.querySelector('.gyBoard'),hero=board.querySelector('.walker');
    let tile=layout[k];
    function move(n){
      if(i===0&&!([31,30,29,22,15,16,17,18,19,12,11,10].includes(n)))return;
      tile=n;const [x,y]=xy(n);
      hero.style.left=x/5.6+'%';hero.style.top=(y+26)/3.34+'%';
    }
    move(tile);board.focus({preventScroll:true});
    board.onclick=e=>{
      const b=board.getBoundingClientRect();
      const n=Math.min(6,Math.floor(7*(e.clientX-b.left)/b.width))+7*Math.min(4,Math.floor(5*(e.clientY-b.top)/b.height));
      move(n);if(n===layout[k+1])activate()
    };
    board.onkeydown=e=>{
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:7,ArrowUp:-7}[e.key];
      if(!delta&&e.key!=='Enter')return;
      e.preventDefault();e.stopPropagation();
      if(e.key==='Enter'){
        if(!e.repeat&&tile===layout[k+1])activate();
        return
      }
      const n=tile+delta;
      if(n>=0&&n<35&&Math.abs(cols(n)-cols(tile))<=1)move(n)
    }
  }
  // Previous saves that received Aureon at graduation keep their companion.


  const goldenTrail=[
    [5,'Leaf','Where city birds hide in the trees, a feather grows beside a silver stream.','A feather catches the sunlight. Dr Nought needs a count of the trees to pinpoint the next signal.',6],
    [6,'Tide','Follow the ferries to a bell that rings at high tide.','A second feather is caught in the rigging. Work out the tide window to retrieve it.',5],
    [8,'Spark','Shine the feathers through a lens in the home of new inventions.','Professor Dividend has left a code in the lens. Complete the sequence to reveal a map.',7],
    [12,'Sky','Follow the map to the city above the clouds.','The three feathers join into a golden loop. Sunny reaches for your hand. “Ready, Doctor?”',null]
  ];
  m.trail=m.pets[111]?4:Number.isInteger(m.trail)&&m.trail>=0&&m.trail<4?m.trail:0;
  function mythHint(){
    if(m.chapter<20)return 'Finish the story to unlock the golden trail.';
    if(m.trail===4)return 'Aureon Infinity has joined your team!';
    return 'Visit the ∞ guide in '+districts[goldenTrail[m.trail][0]]+'.'
  }
  function mythHunt(){
    if(m.chapter<20)return note(mythHint());
    if(m.trail===4)return page('The golden trail',sprite(111,null)+mythHint()+'<p>'+btn('My team',team)+btn('Certificate',certificate)+'</p>');
    const [place,name,riddle]=goldenTrail[m.trail];
    page('The golden trail · '+(m.trail+1)+' of 4',
      '<div class="gyTrail">'+goldenTrail.map(([,s],i)=>'<span class="'+(i<=m.trail?'lit':'')+'">'+(i<m.trail?'✓ ':'')+s+'</span>').join('')+'</div>'+
      '<article><h3>'+name+'</h3>'+riddle+'<p>'+mythHint()+'</p></article>'+
      btn(place===m.district?'Find the guide':'Travel to '+districts[place],()=>travel(place),'gold')+btn('Certificate',certificate))
  }
  function mythStep(){
    if(m.chapter<20||m.trail===4||m.district!==goldenTrail[m.trail][0])return mythHunt();
    const [,name,,storyText,topic]=goldenTrail[m.trail];
    page('∞ · '+name+' guide','<article>'+storyText+'</article>'+
      (topic===null?sprite(111,null)+btn('Meet Aureon Infinity',()=>battle(111,()=>{
        if(!m.pets[111])addPet(111);
        m.trail=4;
        note(sprite(111,null)+'<p>Aureon Infinity folds its golden wings and bows. You have earned its trust!</p>',mythHunt)
      },false,'Golden guardian'),'gold'):btn('Gather feather '+(m.trail+1),()=>task(topic,()=>{
        m.trail++;tone(84,.6,.08);
        note('You found the '+name+' feather! '+mythHint(),mythHunt)
      }),'gold'))+btn('Trail journal',mythHunt))
  }

  const scripts={
    1:['A new friend','Sunny','Your first catch! Look at those tiny footprints. They lead east.','Pip saw a Team Profit van in Copperwood. Let’s follow it!'],
    3:['The bridge rival','Pip','Team Profit just put a price tag on this forest. Even the squirrels owe rent!','If we want to stop them, we’ll need practice. Ready to battle?'],
    0:['Platform four','Sunny','Two graduates on a mission! Dr Nought says creatures are disappearing.','I kept our school photo. Here, you take the window seat.'],
    5:['A golden offer','Chairman Cash','We round every purchase up. Who will miss five cents?','A million customers, though… that’s fifty thousand dollars for us.'],
    6:['Behind the glass','Sunny','They gave me the keys to the penthouse!','I thought the lift went both ways. Why is there no button for the ground floor?'],
    9:['Double exposure','Professor Dividend','Two creatures can share one form without losing themselves.','Cash wants me to remove the switch that lets them separate. I hid it in your lab.'],
    12:['Blackout','Sunny','Every time we won, the photo in the paper was of you.','I just wanted someone to see me. So I signed the order.'],
    13:['A missing zero','Dr Nought','Look at the dates! Those payments started before Team Profit even existed.','That thing under the tower has been hungry for a very long time.'],
    15:['The last train','Sunny','Cash promised me a place at the top if I gave him your evidence.','The doors are closing. Please don’t follow me.'],
    16:['Floor 100','Chairman Cash','I bought this tower. I bought the bank. I even bought your best friend.','Why does the vault still say I owe it more?'],
    17:['An old friend','Sunny','Go on, use your strongest move! Why are you bringing me that picture?','Our school photo… You kept it too? I’m sorry. Let’s get everyone out.'],
    18:['The debt collector','Avarion','I was born the first time someone said “just one more”.','Your city is mine until you give back what you stole.'],
    19:['The view from home','Sunny','We paid back every customer. I sold the penthouse.','Hey, remember the train? I saved two seats for us.']
  };
  function certificate(){
    const name=String(save.name||'Explorer').slice(0,36);
    const card='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">'+
      '<rect width="960" height="640" fill="#112349"/><rect x="24" y="24" width="912" height="592" rx="20" fill="#fffae5" stroke="#dba84d" stroke-width="10"/>'+
      '<g font-family="Georgia,serif" text-anchor="middle" fill="#142653">'+
      '<text x="480" y="100" font-size="23" letter-spacing="6">WORD WILDS · METROPOLIS</text>'+
      '<text x="480" y="185" font-size="63">'+(m.leagueRound===5?'Skyhigh Champion':'Master of the Wilds')+'</text>'+
      '<text x="480" y="255" font-size="26">Presented to</text>'+
      '<text x="480" y="330" font-size="'+Math.min(47,1150/name.length)+'">'+esc(name)+'</text>'+
      '<text x="480" y="398" font-size="24">'+(m.leagueRound===5?'For defeating the four masters and Sunny at Skyhigh Stadium.':'For earning eight city badges and bringing Sunny home.')+'</text>'+
      '<text x="480" y="465" font-size="22" fill="#765624">Professor P · Infinity University</text></g>'+
      '<g transform="translate(417 470)">'+sprite(m.leagueRound===5?m.lead:111).replace('<svg ','<svg width="126" height="120" ')+'</g></svg>';
    page('Your certificate','<div class="award">'+card+'</div>'+btn('Save certificate',()=>{
      const a=document.createElement('a');
      a.download='Metropolis-certificate.svg';a.href=URL.createObjectURL(new Blob([card],{type:'image/svg+xml'}));
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
    },'gold'))
  }
  // Each district hosts eight residents. The field guide also shows the next
  // available fusion pair so collectors never have to guess how to start.
  // City collection records only use species or district numbers, never imported labels.
  const forestIDs=[29,31,32,69,70,76,89,90];
  function outbreak(){
    if(m.chapter<20)return null;
    const period=Math.floor(Date.now()/900000),district=period%13;
    return {district,id:districtIDs(district)[period%8]}
  }
  const guideIDs=names.map((_,i)=>i);
  const districtIDs=k=>Array.from({length:8},(_,n)=>9+(8*k+n)%101);
  const caughtCity=i=>!!m.pets[i];
  const uniqueEntries=(items,limit)=>[...new Set(Array.isArray(items)?items:[])].filter(i=>Number.isInteger(i)&&i>=0&&i<limit);
  m.showcase=uniqueEntries(m.showcase,names.length).filter(caughtCity).slice(0,6);
  m.districtPrizes=uniqueEntries(m.districtPrizes,districts.length);
  m.guidePrize=m.guidePrize===true;
  const eggDistance=60;
  if(!Number.isInteger(m.hatchSteps)||m.hatchSteps<0||m.hatchSteps>=eggDistance)m.hatchSteps=0;
  if(!Number.isSafeInteger(m.eggCount)||m.eggCount<0)m.eggCount=0;
  if(!guideIDs.includes(m.hatchNotice)||!caughtCity(m.hatchNotice))delete m.hatchNotice;
  function eggStep(){
    if(++m.hatchSteps<eggDistance)return;
    m.hatchSteps=0;
    const area=districtIDs(m.district),missing=area.filter(i=>!caughtCity(i));
    const startersLeft=[0,3,6].filter(i=>!caughtCity(i));
    const pool=startersLeft.length&&m.eggCount%3===0?startersLeft:missing.length?missing:area;
    const id=pool[rand(pool.length)];
    addPet(id);
    m.hatchNotice=id;
    m.eggCount++;
  }
  function trainerCard(){
    const owned=guideIDs.filter(caughtCity);
    const rare=owned.filter(i=>m.pets[i].v>0).length;
    const pins=m.showcase.length?m.showcase:[...new Set([m.lead,...owned])].slice(0,6);
    const badgeRow=licences.map((s,i)=>'<span class="'+(m.badges.includes(i)?'earned':'')+'">'+(m.badges.includes(i)?'✓ ':'○ ')+s+'</span>').join('');
    page('Trainer card','<article class="trainerPass"><div class="trainerPortrait">'+metroAvatar()+'<div><h3>'+esc(String(save.name||'Explorer').slice(0,32))+'</h3>'+
      (m.leagueRound===5?'🏆 Skyhigh Champion':m.guidePrize?'✦ City naturalist':m.chapter===20?'Master of the Wilds':'Metropolis explorer')+
      '<p>'+owned.length+' / '+names.length+' companions · '+rare+' rare variants<br>'+m.badges.length+' badges · '+m.eggCount+' eggs hatched · '+m.landmarks.length+' / 12 rescues</p></div></div>'+
      '<div class="trainerBadges">'+badgeRow+'</div></article>'+
      '<h3>Showcase</h3>'+list(pins,i=>btn(sprite(i,null)+'<small>'+names[i]+' · Lv '+m.pets[i].lv+'</small>',()=>guideEntry(i,trainerCard)))+
      '<p>Pin up to six favourites in the field guide.</p>'+btn('Field guide',guide,'gold')+btn('Menu',startMenu))
  }
  const fieldNotes=[
    'Hears a dropped coin from three streets away.|Keeps spare change behind a tiny brass lock.|Guards the oldest vault in the city.',
    'Leaves a winding trail like a string of cents.|Fans out a hood shaped like a banknote.|Ties a lucky knot around its golden treasure.',
    'Sings two notes for every coin it finds.|Flashes its wing to signal a bargain.|Keeps watch over the city from the highest rooftop.',
    'Glides on silver wings.|Hides truffles under its spotted cap.|Fresh mint grows between its tusks.|Delivers sealed envelopes before breakfast.|Turns somersaults in the shape of a percent sign.|Charges its tail at a wall socket.|Sorts coins by the sound they make.|Its curls shine brightest after rain.|Balances treasures on its flat back.|Burrows beneath old ticket machines.',
    'Counts loose change while it coils.|Sheds strips of paper like long receipts.|Awards itself a medal after every race.|Sleeps curled around a shop till.|Draws plus signs in the dust.|Finds the missing number in a trail of sums.|Shakes a stack of coins like a rattle.|Balances two treasures with its tail.|Knots its body into a golden loop.|Stores sparks behind its hood.',
    'Chirps when a shopper stays under budget.|Records each flock that flies past.|Spots ferry tickets from the pier.|Laughs like coins falling into a jar.|Solves number puzzles after dark.|Repeats the last price it hears.|Divides its catch into equal shares.|Cuts circular nests into even slices.|Counts the takings on market day.|Decorates its nest with price tags.',
    'Sniffs out a missing receipt.|Keeps neat columns of paw prints.|Waits for a sale before it pounces.|Adds a stripe for every fifth mark.|Compares prices before choosing a snack.|Races the last train to the bank.|Presses a paw print onto letters.|Makes a different sound for each coin.|Walks a perfectly straight line.|Guards the shop after closing time.',
    'Builds nests from spare circuit boards.|Turns a hidden cog to open doors.|Rolls uphill on a tiny motor.|Sleeps inside old coat pockets.|Stores its favourite numbers in pairs.|Fixes broken toys while the city sleeps.|Sorts flashing lights into rows.|Collects tickets from charging stations.|Lines its shell with tiny glowing squares.|Remembers every code it has heard.',
    'Hops home with its weekly pay.|Keeps coins safe inside its pouch.|Changes direction with a flip of a coin.|Counts each second leap aloud.|Guards a tiny savings pouch.|Can clear a checkout counter in one jump.|Follows the glow of city lights.|Bounces once for every cent it collects.|Shares extra carrots with friends.|Races to the bank before the doors close.',
    'Counts bubbles behind the bank.|Lends shells to smaller fish.|Races the ferries at sunrise.|Finds lost coins in the current.|Glides along the harbour floor on payday.|Puffs up when the bill arrives.|Wears bright gold scales.|Returns to the same rock each tide.|Measures waves with its fins.|Saves spare shells in its den.',
    'Balances a crown between its ears.|Hides its savings in a hollow tree.|Counts gum leaves before lunch.|Measures growing saplings every week.|Leaves a record of honey jars on bark.|Saves a drop of honey every day.|Always leaves a share for a friend.|Carries honey to the market.|Counts the fruit on each branch.|Runs a tiny juice stall at dusk.',
    'Its blue scales glow near running water.|Hides rubies beneath warm stones.|Changes colour as the sun moves.|Strikes sparks from the cavern floor.|Collects twelve groups of twelve gems.|Charges one crystal to cross its bridge.|Divides gems equally among hatchlings.|Sleeps under towers of quartz.|Twists purple stones into spirals.|Leaves a sparkling trail in the dark.',
    'Listens for the click of a vault door.|Only sings at the longest sunset.|Builds a nest from scattered starlight.|Circles the moon in a dream.|Reflects sunlight off golden feathers.|Returns borrowed stars before dawn.|Guards the last seed of every harvest.|Paints a ribbon of light across the sky.|Roars when a new star appears.|Circles its den like a little planet.',
    'Unfolds its wings when the moon hides the sun.|Once fed on the city’s greed.|Its looping tail glows when friends share.|Keeps the station clocks in time.|Carries songs between distant stars.|Counts the smallest sparks of light.|Watches over the city until sunrise.'
  ].join('|').split('|');
  function cityHabitat(i){
    if(i<9)return i%3?'Train '+names[i-1]+' to level '+(i%3*20)+' in battle.':'Choose at arrival, hatch an egg or search tall grass in any district.';
    if(i<110)return (forestIDs.includes(i)?'Copperwood Forest or ':'')+districts.filter((_,k)=>districtIDs(k).includes(i)).join(' or ')+' · search the tall grass.';
    if(i===110)return 'Face Avarion at Profit Tower in chapter 19.';
    if(i===111)return mythHint();
    return 'Help '+(i-111)*10+' neighbours around the city.';
  }
  function guideEntry(i,back){
    const owned=caughtCity(i),pet=m.pets[i],pinned=m.showcase.includes(i);
    const chain=i<9?names.slice(i-i%3,i-i%3+3).join(' → '):'';
    function toggle(){
      if(pinned)m.showcase=m.showcase.filter(j=>j!==i);
      else if(m.showcase.length<6)m.showcase.push(i);
      guideEntry(i,back)
    }
    page(names[i],'<article class="guideBio">'+sprite(i,null)+'<b>#'+String(i+1).padStart(3,'0')+' · '+types[typeOf(i)]+'</b>'+
      '<p>'+fieldNotes[i]+'</p><p>'+cityHabitat(i)+'</p>'+
      (chain?'<p>'+chain+'<br>Stages unlock at levels 20 and 40.</p>':'')+
      (owned?'<strong>'+variants[pet.v]+' · Level '+pet.lv+' · '+(m.stars[i]||0)+' stars</strong>':'Still in the wild')+'</article>'+
      (owned?(pinned||m.showcase.length<6?btn(pinned?'Unpin':'Pin to card',toggle,'gold'):'<p>Unpin a favourite to free a slot.</p>'):'')+
      btn('Back',back)+btn('Trainer card',trainerCard))
  }
  function guide(view='Nearby',offset=0){
    const area=m.forest?forestIDs:districtIDs(m.district),found=area.filter(caughtCity).length,owned=guideIDs.filter(caughtCity);
    const groups={Nearby:area,All:guideIDs,Missing:guideIDs.filter(i=>!caughtCity(i)),Starters:guideIDs.slice(0,9),Mythical:guideIDs.slice(110),Variants:owned.filter(i=>m.pets[i].v)};
    const entries=groups[view],visible=entries.slice(offset,offset+8);
    const trail=recipes.find(r=>!m.discoveries.includes(r[2]));
    const target=trail?trail.slice(0,2).map(i=>names[i]+' · '+districts[Math.floor((i-9)/8)]).join('<br>'):'Every secret fusion discovered!';
    const back=()=>guide(view,offset);
    const prize=!m.forest&&found===8&&!m.districtPrizes.includes(m.district)?btn('Collect $100 district prize',()=>{
      if(m.districtPrizes.includes(m.district))return;
      m.districtPrizes.push(m.district);m.cash+=10000;receipt('District collection',10000);back()
    },'gold'):'';
    const crown=owned.length===names.length&&!m.guidePrize?btn('Claim City naturalist title and $1,000',()=>{
      if(m.guidePrize)return;
      m.guidePrize=true;m.cash+=100000;receipt('Field guide complete',100000);trainerCard()
    },'gold'):'';
    const hatch=m.hatchNotice;
    page('Field guide · '+(m.forest?'Copperwood Forest':districts[m.district]),'<p>'+found+' / 8 local friends · '+owned.length+' / '+names.length+' citywide</p>'+
      btn('Menu',startMenu)+btn('Team',team)+btn('Trainer card',trainerCard)+prize+crown+
      '<article>'+(hatch!=null?btn('Hatched! '+names[hatch],()=>{delete m.hatchNotice;guideEntry(hatch,back)},'gold'):'')+
      ' 🥚 '+(eggDistance-m.hatchSteps)+' steps to hatch <progress max="'+eggDistance+'" value="'+m.hatchSteps+'"></progress></article>'+
      Object.keys(groups).map(k=>btn(k,()=>guide(k),k===view?'gold':'')).join('')+
      '<p>'+(offset?btn('Previous',()=>guide(view,offset-8)):'')+
      (entries.length?(offset+1)+'–'+(offset+visible.length)+' of '+entries.length:'No entries yet')+
      (offset+8<entries.length?btn('Next',()=>guide(view,offset+8)):'')+'</p>'+
      list(visible,i=>btn(sprite(i,null)+names[i]+'<br><small>'+types[typeOf(i)]+' · '+(m.pets[i]?'✓ '+(variants[m.pets[i].v]||'Friend'):'Wild')+'</small>',()=>guideEntry(i,back)))+
      '<article><b>Next fusion clue</b><p>'+target+'</p>'+btn('Fusion lab',shortcut(4,lab))+'</article>'+
      '<p>Each type deals extra damage to the next one.</p>'+types.join(' → ')+' → '+types[0])
  }

  function theatre(){
    page('City cinema',list(Object.keys(scripts).map(Number).filter(i=>i<=m.chapter),i=>btn(scripts[i][0],()=>screen(i,theatre))))
  }
  function screen(i,next){
    const [title,actor,first,last]=scripts[i];
    const gold=actor==='Chairman Cash',night=i>=12&&i<19;
    const coat=gold?'#efae24':actor==='Sunny'?(night?'#654695':'#e75f37'):'#74dac6';
    const stars=Array.from({length:32},(_,j)=>'<circle cx="'+(j*157%640)+'" cy="'+(j*41%129)+'" r="'+(j%3+1)+'" fill="#fff3aa"/>').join('');
    const train='<g class="train"><rect x="-160" y="70" width="910" height="86" rx="23" fill="#f5e7cd"/><path stroke="#ca4a35" stroke-width="12" d="M-150 136H740"/>'+Array.from({length:14},(_,j)=>'<rect x="'+(j*68-140)+'" y="81" width="50" height="39" rx="7" fill="#254261"/>').join('')+'</g>';
    const art='<svg viewBox="0 0 640 200" aria-hidden="true"><rect width="640" height="200" fill="'+(night?'#28214f':'#f09866')+'"/>'+stars+
      '<circle cx="503" cy="80" r="55" fill="#ffdf93"/>'+Array.from({length:18},(_,j)=>'<rect x="'+j*37+'" y="'+(47+j*33%83)+'" width="36" height="170" fill="#403864"/>').join('')+
      (i===0||i===15||i===19?train:'')+'<rect y="154" width="640" height="46" fill="#172544"/>'+
      '<g class="actor"><path d="M187 202Q196 134 260 134Q324 134 333 202" fill="'+coat+'"/><path fill="#ffe29b" d="M234 145L287 145L259 175Z"/><rect x="209" y="44" width="100" height="97" rx="36" fill="#d99367"/><path fill="#392649" d="M202 95Q181 35 224 32L211 15Q306 2 313 49L315 92L294 67L240 54L249 71L213 65Z"/><g fill="#302344"><circle cx="238" cy="90" r="5"/><circle cx="281" cy="90" r="5"/></g><path fill="none" stroke="#663844" stroke-width="4" d="M246 114 Q260 '+(night?104:129)+' 274 114"/>'+
      (gold?'<path stroke="#ffd453" fill="#302741" stroke-width="5" d="M213 80h40v22h-40zM264 80h40v22h-40zM253 88h11"/>':'')+'</g></svg>';
    function frame(part){
      page('Metropolis','<div class="film">'+art+(i===18?sprite(110):i===19?sprite(111):'')+'</div><article><b>'+title+' · '+actor+'</b><p>'+(part?last:first)+'</p></article>'+btn('Continue',part?next:()=>frame(1),'gold')+btn('Skip scene',next));
      currentTrack=i===19?5:night?3:4;
    }frame(0)
  }
  function premiere(i,next){
    if(!scripts[i]||m.films.includes(i))return next();
    m.films.push(i);screen(i,next)
  }
  function side(){
    const i=m.side.length;
    if(i>=40)return note('All forty neighbours helped! The four guardians are back together.');
    const [person,goal]=[
      ['Mina at the ferry','count the ticket float'],['Jax the grocer','give a customer change'],['Pip at the shelter','save for a new habitat'],['Ash the builder','fence a community garden'],
      ['Jo the chef','share lunch fairly'],['Lee the conductor','time a journey'],['Zara at the nursery','count plant orders'],['Cam the engineer','decode a lift sequence']
    ][i%8];
    const place=(i*7)%11;
    page('Neighbour '+(i+1)+' of 40','<article>'+person+' needs help to '+goal+' in '+districts[place]+'.<p>Reward · $100'+(i%10===9?' and a Mythical companion':'')+'</p></article>'+btn('Help',()=>{
      m.district=place;task(i%8,()=>{m.side.push(i);m.cash+=10000;receipt('Neighbour reward',10000);note('Thank you! $100 earned.'+(i%10===9?addPet(112+Math.floor(i/10)):''))})
    }))
  }
  function wild(id,variant=rollVariant()){
    battle(id,()=>{
      m.caught=true;
      const visitor=addPet(id,variant);
      page('New friend!',sprite(id,null,variant)+'<h3>Befriended '+visitor+'!</h3>'+btn('Continue',town,'gold')+btn('Guide entry',()=>guideEntry(id,town)))
    },true,'',variant)
  }
  // Four equipped slots per companion. Save stable slot indices, never copies of
  // artwork, stat objects or move labels. Evolution and fusion can change type.
  function moveBook(f){
    const t=f.type;
    const seed=Array.from(String(f.species??f.key)).reduce((n,c)=>n+c.charCodeAt(0),0);
    const sig=['Mint','Gear','Byte','Prism','Dusk','Nova','Twin'];
    const op=(n,lv,type,force,detail,effect='')=>({name:n,lv,type,force,detail,effect});
    const second=(t+1+seed%6)%7,third=(second+1)%7===t?(second+2)%7:(second+1)%7;
    return [
      op(sig[t]+' Strike',1,t,1,'Quick hit'),
      op(sig[second]+' Shell',1,second,.72,'Block most of the reply','guard'),
      op(sig[t]+' Bloom',1,t,.65,'Recover 20% HP','heal'),
      op(sig[t]+' Burst',1,t,1.6,'Harder question','power'),
      op(sig[third]+' Echo',5,third,1.1,'Charge your next hit','charge'),
      op(sig[second]+' Pulse',12,second,1.25,'Ignores defence','pierce'),
      op(sig[third]+' Shield',20,third,1,'Block most of the reply','guard'),
      op(sig[second]+' Comet',35,second,1.9,'Harder question','power'),
      op(sig[third]+' Tide',50,third,1,'Recover 20% HP','heal'),
      op(sig[t]+' Supernova',75,t,2.1,'Harder question','power')
    ];
  }
  function equipped(f){
    const book=moveBook(f);
    const saved=m.moveSets?.[f.key];
    return Array.from(new Set([...(Array.isArray(saved)?saved:[]),0,1,2,3]))
      .filter(n=>Number.isInteger(n)&&book[n]?.lv<=f.lv).slice(0,4);
  }
  function learnMoves(f,back=team){
    const options=moveBook(f);
    let selected=-1;
    function draw(){
      const slots=equipped(f);
      const card=n=>'<b>'+options[n].name+'</b><br><small>'+types[options[n].type]+' · '+options[n].force+'×<br>'+options[n].detail+'</small>';
      page('Learn moves',f.art+'<h3>'+esc(f.name)+' · Lv '+f.lv+'</h3>'+
        '<p>Choose one equipped move, then choose its replacement. You can relearn moves for free.</p>'+
        list(slots,(n,j)=>btn(card(n),()=>{selected=j;draw()},selected===j?'gold':'battleMove type'+options[n].type))+
        '<h3>'+(selected<0?'Move library':'Replace '+options[slots[selected]].name)+'</h3>'+
        list(options.map((_,n)=>n).filter(n=>!slots.includes(n)),n=>{
          if(options[n].lv>f.lv)return '<article>🔒 Lv '+options[n].lv+'<br>'+card(n)+'</article>';
          if(selected<0)return '<article>'+card(n)+'</article>';
          return btn(card(n),()=>{
            slots[selected]=n;
            if(!m.moveSets||typeof m.moveSets!=="object"||Array.isArray(m.moveSets))m.moveSets={};
            m.moveSets[f.key]=slots;
            selected=-1;draw();
          },'battleMove type'+options[n].type)
        })+btn('Done',back,'gold'));
    }
    draw();
  }
  function orbTypes(){
    return [
      ['Wild Orb',0,0,'#57e9ae'],
      ['Super Orb',2500,17,'#56c7ff'],
      ['Ultra Orb',12500,35,'#e997ff'],
      ['Royal Orb',250000,100,'#ffd555']
    ];
  }
  function orbStock(){
    if(!Array.isArray(m.orbs))m.orbs=[0,3,1,0];
    m.orbs=orbTypes().map((_,i)=>i&&Number.isSafeInteger(m.orbs[i])&&m.orbs[i]>0?Math.min(m.orbs[i],999):0);
    return m.orbs;
  }
  function orbArt(index){
    const fill=orbTypes()[index][3];
    return '<svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style="vertical-align:middle"><circle cx="24" cy="24" r="21" stroke="#121632" stroke-width="3" fill="'+fill+'"/><path d="M7 31Q15 45 32 41Q43 37 43 20Q32 40 7 31Z" fill="#122654" opacity=".4"/><path d="M9 20Q12 9 23 8" stroke="white" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M24 11L28 21L38 24L28 28L24 38L20 28L10 24L20 21Z" fill="#fffce0" stroke="#23315a" stroke-width="2"/>'+
      (index===3?'<path d="M11 13L9 3L18 8L24 1L30 8L39 3L37 13Z" fill="#ffcf54" stroke="#1c2046" stroke-width="2"/>':'')+'</svg>';
  }
  function orbBag(back=town,feedback=''){
    const stock=orbStock();
    page('Wild Orbs','<p>Weaken a wild creature before you throw. Answer correctly to activate the orb. An incorrect answer never costs an orb.</p>'+
      '<div role="status">'+feedback+'</div>'+list(orbTypes(),([name,price,bonus],i)=>{
        const card=orbArt(i)+' '+name+' · '+(i?stock[i]:'∞')+'<br><small>'+(i===3?'Guaranteed after a correct answer':i?'Adds '+bonus+' percentage points':'Unlimited')+'</small>';
        if(!i)return '<article>'+card+'</article>';
        return btn(card+'<br>Buy one · '+money(price),()=>{
          if(stock[i]>=999)return orbBag(back,'Your bag is full.');
          if(m.cash<price)return orbBag(back,'You need '+money(price-m.cash)+' more.');
          m.cash-=price;m.orbs[i]++;receipt(name,-price);orbBag(back,name+' added.');
        },'buyOrb');
      })+btn('Back',back,'gold'));
  }
  function orbFlight(index,caught,done){
    const stage=d.querySelector('.duelStage');
    if(!stage||m.speed===2||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return done();
    const ball=document.createElement('div'),actor=stage.querySelector('.duelActor.rival');
    ball.innerHTML=orbArt(index);
    ball.style.cssText='position:absolute;z-index:8;left:77%;top:41%;margin:-16px;pointer-events:none';
    stage.append(ball);
    const duration=m.speed===1?480:1250;
    actor.animate([{opacity:1},{offset:.36,opacity:1},{offset:.49,opacity:0,transform:'scale(.12)'},{offset:.88,opacity:0},{opacity:caught?0:1}],{duration,fill:'forwards'});
    const frames=[
      {left:'24%',top:'67%',transform:'scale(.6)'},
      {offset:.23,left:'53%',top:'7%',transform:'rotate(190deg)'},
      {offset:.45,left:'77%',top:'41%',transform:'rotate(360deg) scale(1.5)'},
      ...[1,-1,1,-1].map((n,i)=>({offset:.55+i*.1,transform:'rotate('+(360+24*n)+'deg) scale(1.5)'})),
      {transform:'rotate(360deg) scale('+(caught?1.8:.2)+')',filter:caught?'drop-shadow(0 0 12px gold) brightness(1.7)':'none'}
    ];
    ball.animate(frames,{duration,easing:'ease-in-out',fill:'forwards'});
    tone(69,.25,.06);
    setTimeout(()=>{if(stage.isConnected&&d.open){tone(caught?88:50,.26,.07);done()}},duration);
  }
  function battle(id,win,isWild=false,trainerName='',variant=0,lineup=[]){
    if(isWild)return begin(cityParty());
    selectTrio(begin);
    function begin(fighters){
      if(!fighters.length)return note('Choose a companion to battle.',team);
      const party=fighters.map(f=>({...f})),opponents=isWild?[id]:[id,...lineup];
      let mine=party[0],round=0,foe,title,streak=0,best=0,charged=false,finished=false;
      let message=isWild?'Choose Fight. Land one hit, then open Bag to catch.':'Three correct in a row land a critical hit.';
      const difficulty=isWild?0:opponents.some(who=>who>=98)?2:1;
      const relay=opponents.length>1;
      // The last word selects a matching trajectory in animateBattle.
      const signatures=[
        ['Sterling','Coin Shower Burst',0,'●'],
        ['Ruby','Lantern Echo',4,'◆'],
        ['Goldie','Vault Pulse',0,'◎'],
        ['Atlas','Rivet Comet',1,'⚙'],
        ['Basil','Pepper Burst',6,'✹'],
        ['Skye','Express Pulse',2,'➜'],
        ['Vera','Forest Echo',6,'❧'],
        ['Nova','Circuit Supernova',2,'ϟ'],
        ['Marina','Harbour Tide',3,'≈'],
        ['Flint','Caldera Burst',0,'▲'],
        ['Lumi','Frost Pulse',3,'❄'],
        ['Orion','Meteor Comet',5,'☄'],
        ['Sunny','Golden Supernova',0,'☀']
      ];
      const [leader,special,element,emblem]=signatures.find(([name])=>String(trainerName).split(/[^a-z]+/i).includes(name))
        ||['','Starlight Burst',5,'★'];
      const baseLevel=isWild?mine.lv:Math.min(100,Math.ceil((mine.lv+Math.max(...party.map(f=>f.lv)))/2)+difficulty*2);
      let level=baseLevel,phase='',replies=0;
      const ace=()=>round===opponents.length-1;
      // Every opponent telegraphs their special on the second reply.
      // The captain leads with it. Opening menus never advances the countdown.
      const warning=()=>relay&&!finished&&(replies+(ace()?1:0))%3===1;
      const rally=()=>relay&&round>0&&!ace()&&round%2===1;
      function relayBar(){
        if(!relay||finished)return '';
        const ready=warning();
        const guard=equipped(mine).map(n=>moveBook(mine)[n]).find(move=>move.effect==='guard');
        const defence=guard?'Block with '+guard.name:'Correct answers soften the hit';
        return '<div class="relayBar type'+element+(ready?' imminent':'')+'" role="status">'+
          '<b>'+emblem+' '+phase+'</b><span>'+(ready?'Incoming · '+special+'! '+defence:
            rally()?'Bonus round · correct answers restore HP':
            (replies===0?special+' charges after this turn':'Recovering · build your streak'))+'</span></div>';
      }
      const rare=variant>0||id>=89,first=isWild&&!m.caught;
      function sendOut(){
        replies=0;
        if(relay){
          phase=ace()?'Final ace':round===0?'Opening':rally()?'Recharge':'Power play';
          // Scale against the active fighter to keep a low-level reserve viable.
          level=Math.min(100,mine.lv+1+Math.floor(round/2)+(ace()?2:0));
        }
        const weight=relay?(ace()?1.32:rally()?0.88:1.04):1+difficulty*.25+variant*.03;
        const who=opponents[round],maxHp=Math.round((26+level*2.4)*weight);
        foe={name:names[who],type:typeOf(who),lv:level,hp:maxHp,maxHp,art:sprite(who,null,variant),attack:10+level,defence:5+Math.floor(level/2)};
        title=(isWild?'Wild ':'')+(variant?variants[variant]+' ':'')+foe.name+' · Lv '+level+(opponents.length>1?' · '+(round+1)+'/'+opponents.length:'');
        creatureCry(who);
        turn();
        if(variant&&m.speed===0){
          d.querySelector('.duelStage').classList.add('rareArrival');
          [76,83,88].forEach((n,i)=>setTimeout(()=>{if(d.open)tone(n,.3,.07)},i*90))
        }
      }
      function pageBattle(body){
        page(title,battleScene(mine,foe,trainerName||(isWild?'':'Challenger'),variant)+relayBar()+body);
        if(relay){
          const stage=d.querySelector('.duelStage');
          const panel=stage.querySelector('.duelStatus.rival');
          const roster=opponents.map((species,index)=>{
            const state=index<round?'cleared':index===round?'current':'waiting';
            const label=esc(names[species]+' · '+state);
            return '<span title="'+label+'" aria-label="'+label+'" role="img" class="'+state+' type'+typeOf(species)+'">'+
              (index<round?'✓':index===opponents.length-1?'★':index+1)+'</span>'
          }).join('');
          panel.insertAdjacentHTML('beforeend','<div class="relayRoster" aria-label="Opponent team">'+roster+'</div>');
          if(warning()){
            const actor=stage.querySelector('.duelActor.rival');
            actor.classList.add('relayCharge','type'+element);
            if(m.speed!==2)actor.classList.add('relayPulse');
          }
        }
        currentTrack=lineup.length>=2&&league.some(t=>t[0]===leader)?(leader==='Sunny'?9:8):opponents.length>1?7:difficulty===2?3:2;
      }
      const bonus=t=>(t+1)%7===foe.type;
      const status=()=>'<div role="status">'+message+'</div><small>Correct streak '+streak+(charged?' · Next hit boosted':'')+'</small>';
      function turn(){
        pageBattle(status()+'<section style="grid-template-columns:1fr 1fr">'+
          btn('Fight',fight,'battleFight gold')+btn('Bag',bag,'battleBag')+
          btn('Team',swap,'battleTeam')+btn('Run',town,'battleRun')+'</section>');
      }
      function swap(){
        pageBattle(list(party,f=>f===mine||f.hp===0?'<article>'+esc(f.name)+(f.hp?' · Active':' · Resting')+'</article>':
          btn('Swap to '+esc(f.name)+' · '+f.hp+' HP',()=>{
            mine=f;charged=false;message='Go, '+esc(f.name)+'!';turn()
          },'battleSwap'))+btn('Learn moves',()=>learnMoves(mine,swap))+btn('Back',turn));
      }
      function fight(){
        const book=moveBook(mine);
        pageBattle('<section style="grid-template-columns:1fr 1fr">'+equipped(mine).map(n=>{
          const move=book[n];
          return btn('<b>'+move.name+'</b><small>'+types[move.type]+' · '+move.force+'×'+(bonus(move.type)?' · Advantage!':'')+'<br>'+(warning()&&move.effect==='guard'?'Perfect block':move.detail)+'</small>',
            ()=>question(move),'battleMove type'+move.type+(warning()&&move.effect==='guard'?' relayBlock':''));
        }).join('')+'</section>'+btn('Back',turn));
      }
      function odds(index){
        if(first||index===3)return 100;
        const weak=1-foe.hp/foe.maxHp;
        return Math.min(96,Math.max(5,Math.round(36+54*weak-(rare?20:0)-Math.min(10,level/10)+orbTypes()[index][2])));
      }
      function bag(){
        if(isWild&&foe.hp===foe.maxHp)return pageBattle('<p>Weaken it with one hit first.</p>'+btn('Fight',fight,'gold battleFight')+btn('Back',turn));
        if(!isWild)return pageBattle('<p>Orbs only work with wild creatures. Choose a healing move from Fight to recover HP.</p>'+btn('Back',turn));
        const stock=orbStock();
        pageBattle('<p>'+(foe.hp===0?'Last chance! One final throw. ':first?'Your first correct throw always works. ':'')+'Answer correctly to throw.</p>'+
          list(orbTypes(),([name],i)=>{
            const card=orbArt(i)+' '+name+' · '+(i?stock[i]:'∞')+'<br>'+odds(i)+'%';
            if(i&&!stock[i])return '<div style="opacity:.6">'+card+'</div>';
            return btn(card,()=>question({name,orb:i}),'orbThrow');
          })+(foe.hp?btn('Back',turn):btn('Let it go',town)));
      }
      function question(move){
        const finance=rand(5)===4,skill=finance?1:8;
        const advanced=move.effect==='power'||(m.skills[skill]||0)>=3;
        const a=rand(advanced?9:4)+2,b=advanced?2+rand(9):[2,3,4,5][rand(4)];
        const x=a*(advanced?100:10)+b,y=b*2;
        const price=a*100+(advanced?5:10)*rand(10),tender=advanced?2000:1000;
        const visual='<div style="margin:5px auto;font-size:.9em;color:#fff2a7">';
        const [expr,answer,hint,diagram]=finance?[
          'Change from '+money(tender)+'?',tender-price,'Count up from the ticket price.',
          '🎟 Ticket '+money(price)+' · Paid '+money(tender)
        ]:[
          [a+' × '+b,a*b,'Count equal groups.',Array(a).fill('●'.repeat(b)).join(' ')],
          [a*b+' ÷ '+b,a,'Share equally between the boxes.',a*b+' stars → '+'▢ '.repeat(b)],
          [x+' + '+y,x+y,'Break the second number into tens and ones.',x+' → +'+(y-y%10)+' → +'+y%10],
          [x+' − '+y,x-y,'Jump backwards in tens, then ones.',x+' → −'+(y-y%10)+' → −'+y%10],
          ['How many minutes until 10 o’clock?',60-a*5,'Count the remaining 5-minute jumps.','9:'+String(a*5).padStart(2,'0')+' → 10:00'],
          ['How many shaded parts out of '+b+'?',Math.min(a,b-1),'Count the filled squares.','■ '.repeat(Math.min(a,b-1))+'□ '.repeat(b-Math.min(a,b-1))]
        ][rand(6)];
        const label=n=>finance?money(n):String(n);
        const options=[answer,answer+(finance?100:a),answer-(finance?10:1)];options.push(...options.splice(0,rand(3)));
        pageBattle('<div class="battleOptions">'+move.name+' · '+hint+visual+diagram+'</div><h3>'+expr+(expr.endsWith('?')?'':' = ?')+'</h3>'+
          list(options,n=>btn(label(n),()=>resolve(n===answer,move,expr+' → '+label(answer),skill),'battleAnswer'))+'</div>');
      }
      function resolve(correct,move,solution,skill){
        // Ignore callbacks from an encounter the player left during an effect.
        const panel=d.querySelector('.battleOptions');
        if(!panel||panel.dataset.resolved)return;
        panel.dataset.resolved='yes';
        panel.querySelectorAll('button').forEach(el=>el.disabled=true);
        const incoming=warning();
        const animate=(ally,type,damage,next)=>animateBattle(ally,type,damage,()=>{
          if(panel.isConnected&&d.open)next();
        },ally?move:incoming?{name:special}:{});
        m.skills[skill]=Math.min(8,Math.max(0,(m.skills[skill]||0)+(correct?1:-1)));
        streak=correct?streak+1:0;
        best=Math.max(best,streak);
        message=correct?'Correct! ':solution+'. Try again! ';
        function reply(){
          const heavy=relay?incoming:Math.random()<.25;
          const replyType=incoming?element:foe.type;
          const edge=(replyType+1)%7===mine.type;
          const amount=calcDmg({atk:foe.attack},heavy?'power':'quick',edge);
          const blocking=correct&&move.effect==='guard';
          const scale=(correct ? (relay ? .20 : .32) : relay ? .72 : .95)*(1+.10*difficulty)*(blocking ? .22 : 1);
          // Even an unlucky match-up allows at least three attempts from full HP.
          const cap=relay?Math.max(1,Math.floor(mine.maxHp*(correct ? .14 : .32))):mine.hp;
          const damage=Math.min(cap,mine.hp,Math.max(1,Math.round((amount-mine.defence*.18)*scale)));
          replies++;
          if(incoming&&blocking){
            tone(82,.26,.06);
            message+=special+' blocked!';
            return turn()
          }
          if(incoming)message+=special+'! ';
          animate(false,replyType,damage,()=>{
            mine.hp-=damage;
            message+='Lost '+damage+' HP.';
            if(mine.hp<=0){
              mine=party.find(f=>f.hp>0);
              charged=false;
              if(!mine){
                m.battleWins=0;
                return healCentre(true);
              }
              message+=' Go, '+esc(mine.name)+'!';
            }
            turn();
          });
        }
        if(!correct){
          tone(48,.45,.06);
          if(first&&move.orb!=null){
            return pageBattle(message+' Your orb is safe.'+btn('Try again',bag,'retryOrb'));
          }
          if(!foe.hp)return note(solution+'. '+foe.name+' got away. You kept your orb.');
          return reply();
        }
        if(move.orb!=null){
          const tier=move.orb,stock=orbStock();
          if(tier&&!stock[tier])return bag();
          if(tier){m.orbs[tier]--;persist()}
          const caught=100*Math.random()<odds(tier);
          return orbFlight(tier,caught,()=>{
            if(caught)return victory();
            if(!foe.hp)return note(foe.name+' escaped the final orb.');
            message='It broke free. Lower its HP or try a stronger orb. ';
            reply()
          })
        }
        const strong=bonus(move.type);
        const base=calcDmg({atk:mine.attack},move.effect==='power'?'power':'quick',strong);
        const multiplier=move.force/(move.effect==='power'?1.6:1);
        const critical=streak%3===0;
        const boosts=(critical?1.5:1)*(charged?1.5:1)*(1+Math.min(4,streak-1)*.1)*(1+mine.power*.05);
        const damage=Math.min(foe.hp,Math.max(1,Math.round(base*multiplier*boosts-(move.effect==='pierce'?0:foe.defence*.16))));
        charged=move.effect==='charge';
        tone(79,.34,.09);
        animate(true,move.type,damage,()=>{
          foe.hp-=damage;
          message+=(critical?'Critical hit! ':'')+(strong?'Type advantage! ':'')+damage+' damage. ';
          if(move.effect==='heal'||rally()){
            const fraction=(move.effect==='heal' ? .2 : 0)+(rally() ? .10 : 0);
            const heal=Math.min(mine.maxHp-mine.hp,Math.ceil(mine.maxHp*fraction));
            mine.hp+=heal;if(heal)message+='Recovered '+heal+' HP. ';
          }
          if(foe.hp>0)return reply();
          if(isWild){
            if(rare||first)return bag();
            return note(foe.name+' slipped away. Use Bag before its HP reaches zero.');
          }
          if(++round<opponents.length){
            // Bring back tired companions as well. Keep charges and answer streaks.
            for(const f of party)f.hp=Math.min(f.maxHp,f.hp+Math.ceil(f.maxHp*.65));
            message=foe.name+' rests. Your team heals up to 65%!';
            tone(76,.24,.06);
            return sendOut();
          }
          victory();
        });
      }
      function victory(){
        if(finished)return;
        finished=true;
        const run=(Number.isSafeInteger(m.battleWins)&&m.battleWins>0?m.battleWins:0)+1;
        const prize=100*(5+level+10*difficulty+5*variant+Math.min(run,10)*2+best+10*(opponents.length-1));
        let claimed=false;
        function collect(){
          if(claimed)return;
          claimed=true;
          d.removeEventListener('cancel',onCancel);
          m.battleWins=run;
          m.cash+=prize;
          receipt(isWild?'Wild rescue':'Battle win',prize);
          m.bestStreak=Math.max(best,Number.isSafeInteger(m.bestStreak)?m.bestStreak:0);
          awardPartyXP(party);
          if(!isWild&&id===110)addPet(id);
          win();
        }
        function onCancel(event){
          event.preventDefault();
          collect();
        }
        if(isWild||(lineup.length>=2&&['Marina','Flint','Lumi','Orion','Sunny'].includes(leader)))return collect();
        // Award the prize and quest step together, even if Escape is used.
        pageBattle('<b>Victory! '+money(prize)+'</b> · Best streak '+best+' · Win streak '+run+
          '<section>'+btn('Continue',collect,'battleWin gold')+'</section>');
        d.querySelectorAll('header button').forEach(b=>b.disabled=true);
        d.addEventListener('cancel',onCancel);
        d.querySelector('.battleWin').focus({preventScroll:true});
      }
      sendOut();
    }
  }


  function typeOf(i){
    if(i===m.fusion?.a)return 6;
    if(i<9)return [0,0,3,4,4,4,2,2,5][i];
    if(i>=110)return i===110?4:5;
    return [0,4,2,0,1,2,3,0,3,5][Math.floor((i-9)/10)]??4;
  }
  function blend(a,b){
    const recipe=recipes.find(([x,y])=>x===Math.min(a,b)&&y===Math.max(a,b));
    return recipe?.[2]||names[a].slice(0,4)+names[b].slice(3);
  }
  function leadName(){return m.fusion?blend(m.fusion.a,m.fusion.b):names[m.lead]}
  function mentorPower(){
    if(!m.mentor||!save.team[m.mentor])return 0;
    return 1+Math.floor((m.stars['legacy-'+m.mentor]||0)/2);
  }
  function advanceCompanions(){
    if(mentorPower()){
      const id=m.mentor;
      m.training ||= {};
      m.training[id]=Math.min(100,(m.training[id]??100)+5);
    }
    const i=m.lead,p=m.pets[i];
    if(i>=9||i%3===2||p.lv<(i%3+1)*20||m.fusion)return;
    addPet(i+1);
    const next=m.pets[++m.lead];
    next.lv=Math.max(p.lv,next.lv);
    next.v=Math.max(p.v,next.v);
    m.stars[i+1]=Math.max(m.stars[i]||0,m.stars[i+1]||0);
  }
  function team(){
    const companions=Object.keys(m.pets);
    const mentors=Object.keys(save.team).filter(id=>SPECIES[id]&&lvOf(id)===100);
    const body='<article>'+sprite(m.lead)+'<b>'+leadName()+'</b> · '+types[typeOf(m.lead)]+'<br>'+companions.length+' / '+names.length+' companions · '+(m.discoveries||[]).length+' / 30 secret fusions<br>'+btn('Battle party',()=>partyMenu())+btn('Fusion lab',shortcut(4,lab))+'</article>';
    const cards=list(companions,key=>{
      const i=+key,p=m.pets[i];
      return btn(sprite(i,null)+names[i]+'<br><small>'+variants[p.v]+' Lv '+p.lv+' ★'+(m.stars[i]||0)+'</small>',()=>{
        if(m.fusion)return lab();
        m.lead=i;
        m.carried=['city:'+i,...(Array.isArray(m.carried)?m.carried:[]).filter(k=>k!=='city:'+i)].slice(0,6);
        if(p.lv===100)return ascend(i,()=>p.lv=1);
        town()
      },m.lead===i?'gold':'')
    });
    const academy=mentors.length?'<h3>University mentors</h3><p>Level 100 friends can train again here. Each victory adds five city levels. Their original levels stay safe.</p>'+list(mentors,id=>{
      const key='legacy-'+id,level=m.training?.[id]??100;
      return btn(SPECIES[id].name+'<br>City Lv '+level+' ★'+(m.stars[key]||0),()=>{
        m.mentor=id;
        if(level===100)return ascend(key,()=>{m.training ||= {};m.training[id]=1});
        town()
      },m.mentor===id?'gold':'')
    }):'<p>Reach level 100 with a school companion to train a mentor.</p>';
    page('Companions',body+cards+academy)
  }
  function ascend(id,reset){
    if(m.stars[id]>=5)return town();
    page('Ascension','Return to city level 1 for a permanent star? Your original school team stays intact.<p>'+btn('Ascend',()=>{reset();m.stars[id]=(m.stars[id]||0)+1;team()})+btn('Keep level',town)+'</p>')
  }
  function fusionShow(x,y){
    return '<div class="fuseShow">'+sprite(x,null)+'<span>+</span>'+sprite(y,null)+'<span>→</span>'+sprite(x,y)+'</div>'
  }
  function lab(){
    const a=m.lead;
    if(m.fusion){
      const {a:x,b}=m.fusion;
      return page('Fusion lab',fusionShow(x,b)+'<b>'+blend(x,b)+'</b><p>'+names[x]+' + '+names[b]+' · +1 battle power</p>'+btn('Separate',()=>{delete m.fusion;lab()})+btn('Keep together',town))
    }
    const options=Object.keys(m.pets).map(Number).filter(i=>i!==a);
    if(!options.length)return page('Fusion lab','Befriend another companion first. '+btn('Return to the trails',town));
    page('Fuse with '+names[a],'<p>Both companions keep their levels and variants. Fuse for +1 battle power. Separate for free.</p>'+list(options,b=>{
      const name=blend(a,b),secret=recipes.some(r=>r[2]===name);
      return btn(sprite(a,b)+name+'<br><small>With '+names[b]+' · $5</small>',()=>{
        if(!pay(500))return;
        receipt('Fusion lab',-500);m.fusion={a,b,name};m.fused=true;
        m.discoveries ||= [];
        if(secret&&!m.discoveries.includes(name))m.discoveries.push(name);
        lab()
      },secret?'gold':'')
    }))
  }
  const cars=['Walking','Bicycle','Scooter','Hoverboard','Hatchback','Supercar','Helicopter','Yacht','Private jet','UFO'];
  const properties=['Studio','Small house','Suburban home','Luxury apartment','Mansion','Penthouse','Private island','Floating fortress','Celestial Palace'];
  const decor=['🚽','🛝','🛏️','🎥','🎢','🦖','🐠','🚇','🦁','🏰','🪸','☁️','🛰️','🌕','🪐','🌌'];
  const luxury=['Golden toilet','Indoor waterslide','Diamond bed','Cinema','Rollercoaster','Dinosaur','Aquarium','Subway','Zoo','Golden mansion','Underwater palace','Floating castle','Space station','Moon','Planet','Pocket dimension'];
  const hats=['🎓','👒','🎩','👑'];
  const tops=['#12aeae','#ad74fc','#ee5964','#ffc851','#80caff','#4bd390'];
  const hairColours=['#3d2a31','#eb982e','#a2503c','#602aa9','#0c7893','#f9d792'];
  const skins=['#edb286','#78452b','#fae0b9','#a0613e'];
  const floors=['#e6b781','#8ddeb8','#f4b7c6','#99adf2','#f4cf6d'];
  const wallpaper=['#176963','#3a2878','#1b4876','#80365c'];
  const standard=['🪴','🛋️','🪑','🪟','🧱','🛌','🪞','🚪','📺','🧸','🕹️','🖼️','💡','📚','🪵','🌳','🛁','🍽️'];
  const catalog={
    car:[cars,[0,100,500,2500,10000,250000,1e6,1e7,1e8,1e9]],
    house:[properties,[0,500,2500,10000,50000,250000,1e6,1e7,0]],
    item:[luxury,[1e5,25e4,5e5,1e6,5e6,1e7,25e6,5e7,1e8,25e7,5e8,1e9,5e9,1e10,1e11,1e12]],
    outfit:[hats,[0,10,100,10000]]
  };
  // Salaries are dollars. Transactions, goals and interest always use integer cents.
  function metroPay(job,shifts){
    const level=Math.floor(shifts/3);
    const payRate=level<10?salaries[level]:Math.min(5e10,25e5*2**(level-9));
    return Math.max(0,Math.min(payRate,Math.floor((8e15-m.cash-m.bank-(m.assets||0))/100)));
  }
  function payInterest(){
    const earned=Math.min(5000,Math.floor(m.bank/1000)*100);
    m.bank+=earned;
    if(earned)receipt('Savings bonus',earned);
    return earned;
  }
  function receipt(label,cents){
    m.receipts=[[label,cents],...(m.receipts||[])].slice(0,12);
  }
  function metroAvatar(){
    const tint=skins[m.tone]||skins[0],hair=hairColours[m.hair]||hairColours[0],coat=tops[m.top]||tops[0];
    const hat=hats[m.outfit]||hats[0];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 128" width="100" height="128" role="img" aria-label="My city explorer">'+
      '<ellipse cx="50" cy="118" rx="33" ry="6" fill="#111939" opacity=".4"/><g stroke="#21213e" stroke-width="3" stroke-linejoin="round">'+
      '<path fill="#344974" d="M32 91H68V116H54L50 100L46 116H32Z"/><path fill="'+coat+'" d="M30 96L27 91L17 85L28 68Q50 58 72 68L83 85L73 91L70 96Z"/>'+
      '<circle cx="22" cy="88" r="6" fill="'+tint+'"/><circle cx="78" cy="88" r="6" fill="'+tint+'"/>'+
      '<rect x="24" y="28" width="52" height="44" rx="19" fill="'+tint+'"/><path fill="'+hair+'" d="M22 52Q9 12 49 18Q84 12 78 50L64 33L52 42L51 34Q42 45 26 44Z"/>'+
      '<path d="M38 49v5m24-5v5m-17 5q5 6 10 0" stroke-linecap="round" fill="none"/></g>'+
      '<text x="50" y="34" text-anchor="middle" font-size="35">'+hat+'</text><text x="50" y="90" text-anchor="middle" font-size="14">'+(m.uniform?['🛍️','🍕','🏦','🔨','🐾','🚀','⚽','💻','🎬','🔎','🚒','🔬'][m.job]||'⭐':'⭐')+'</text></svg>';
  }
  function chooseColour(title,key,palette,next){
    return '<div>'+title+' '+palette.map((colour,i)=>btn('<span aria-label="'+title+' '+(i+1)+'" style="display:inline-block;border:1px solid white;border-radius:50%;width:20px;height:20px;background:'+colour+'">'+((m[key]||0)===i?'✓':'')+'</span>',()=>{m[key]=i;next()})).join('')+'</div>';
  }
  function wardrobe(){
    page('Wardrobe',metroAvatar()+chooseColour('Hair','hair',hairColours,wardrobe)+chooseColour('Skin','tone',skins,wardrobe)+chooseColour('Top','top',tops,wardrobe)+
      (m.job!=null?btn(m.uniform?'Wear star badge':'Wear '+jobs[m.job]+' badge',()=>{m.uniform=!m.uniform;wardrobe()}):'')+
      btn('Hat shop',()=>storeView('Hat shop','outfit'))+btn('Home',home));
  }
  function storeView(title,key){
    const [items,prices]=catalog[key];
    const back=()=>storeView(title,key);
    const wear=i=>{
      m[key]=i;
      if(key==='item')m.selected=decor[i];
      if(key==='car')map();else if(key==='outfit')wardrobe();else home();
    };
    page(title,list(items,(s,i)=>{
      const cents=prices[i]*100,owned=m.owned.includes(s);
      if(key==='house'&&i===8&&!owned)return '<article>🔒 Finish Sunny’s story for the palace.</article>';
      const prefix=key==='item'?decor[i]+' ':'';
      if(!cents||owned)return btn(prefix+s+'<br>Use',()=>wear(i),m[key]===i?'gold':'');
      return btn(prefix+s+'<br>'+money(cents),()=>{
        const canBuy=m.cash>=cents;
        page('Review purchase','<article>'+prefix+s+'<h3>'+money(cents)+'</h3>Wallet '+money(m.cash)+'<br>'+
          (canBuy?'Left after buying '+money(m.cash-cents):'Still needed '+money(cents-m.cash))+'</article>'+
          (canBuy?btn('Buy '+s,()=>{
            if(m.owned.includes(s)||!pay(cents))return;
            m.owned.push(s);m.assets=(m.assets||0)+cents;receipt(s,-cents);
            if(m.goal?.key===key&&m.goal.i===i)delete m.goal;
            wear(i)
          },'gold'):'')+
          btn('Set savings goal',()=>{m.goal={key,i};bank()})+btn('Cancel',back));
      });
    }));
  }
  function garage(){storeView('Garage','car')}
  function housing(){storeView('Property','house')}
  function shop(){storeView('Room shop','item')}
  function home(){
    const house=m.house||0,size=4+house,floor='floor'+house;
    const tools=[...new Set([...standard,...decor.filter((s,i)=>m.owned.includes(luxury[i]))])];
    const current=tools.includes(m.selected)?m.selected:tools[0];
    const put=(key,value)=>{if(value)m.furniture[key]=value;else delete m.furniture[key];home()};
    page(properties[house],btn('Walk around',visitHome,'gold')+btn('Property',housing)+btn('Furniture',shop)+btn('Wardrobe',wardrobe)+
      chooseColour('Floor',floor,floors,home)+'<p>Tap a piece, then tap a square. Tap a filled square to clear it. Drag between squares to swap pieces.</p>'+
      tools.map(s=>btn(s,()=>{m.selected=s;home()},current===s?'gold':'')).join('')+
      '<div class="room" style="grid-template-columns:repeat('+size+',1fr);padding:5px;border-radius:12px">'+Array.from({length:size*size},(_,i)=>{
        const k=house+'-'+i,here=m.furniture[k];
        return btn(tools.includes(here)?here:'·',()=>put(k,here?null:current))
      }).join('')+'</div>');
    let source;
    d.querySelectorAll('.room button').forEach((b,i)=>{
      b.style.background=floors[m[floor]]||floors[0];
      b.style.minWidth='0';b.style.fontSize='clamp(12px,'+(48/size)+'vw,30px)';
      b.setAttribute('aria-label','Square '+(i+1)+' '+b.innerText);
      const k=house+'-'+i;
      b.draggable=!!m.furniture[k];b.ondragstart=()=>source=k;
      b.ondragover=e=>e.preventDefault();b.ondragend=()=>source=null;
      b.ondrop=e=>{e.preventDefault();if(!source||source===k)return;
        const piece=m.furniture[source];
        if(m.furniture[k])m.furniture[source]=m.furniture[k];else delete m.furniture[source];
        put(k,piece)
      }
    });
  }
  function goalCard(){
    const g=m.goal;
    if(!g||!Object.hasOwn(catalog,g.key)||!Number.isInteger(g.i))return '<p>Choose a shop item to set your first savings goal.</p>';
    const [names,prices]=catalog[g.key],target=prices[g.i]*100;
    if(!(target>0))return '';
    return '<article>Saving for '+names[g.i]+' · '+money(target)+'<br><progress style="width:85%;accent-color:#41e6ac" max="'+target+'" value="'+Math.min(target,m.bank)+'"></progress><br>'+
      (target>m.bank?money(target-m.bank)+' more to save.':'Goal met! Withdraw your savings before buying.')+
      '<br>'+btn('Visit shop',()=>storeView(names[g.i],g.key))+btn('Clear goal',()=>{delete m.goal;bank()})+'</article>';
  }
  function bank(){
    page('WildBank · '+money(m.bank),'<article>Wallet '+money(m.cash)+'<p>Each shift earns $1 extra per $10 in savings, up to $50.</p>'+
      '<input id="amount" aria-label="Dollars" inputmode="decimal" type="number" min="0.01" step="0.01" placeholder="Dollars"><br>'+[1,-1].map(sign=>btn(sign===1?'Deposit':'Withdraw',()=>{
        const field=d.querySelector('#amount'),n=Math.round(field.valueAsNumber*100);
        if(!/^\d+(\.\d{1,2})?$/.test(field.value)||!field.checkValidity()||!Number.isSafeInteger(n)||n<=0||n>(sign===1?m.cash:m.bank))return note('Use an amount within your balance, such as 2.50.',bank);
        m.bank+=sign*n;m.cash-=sign*n;
        receipt(sign===1?'Into savings':'Into wallet',n);bank()
      })).join('')+btn('Donate $5',()=>{if(pay(500)){m.gifts=(m.gifts||0)+1;receipt('Park restoration',-500);note('Thank you! You’ve given '+money(m.gifts*500)+' to restore Central Park.',bank)}})+'</article>'+
      goalCard()+btn('Receipts',receipts)+btn('Work a shift',careers))
  }
  function receipts(){
    page('Last 12 transactions',(m.receipts||[]).map(([s,n])=>'<article>'+esc(String(s))+' · '+(n<0?'−':'')+money(Math.abs(n))+'</article>').join('')||'Visit a shop or WildBank to start your ledger.');
  }
  function shortcut(id,open){
    return knownService(id)?open:()=>note('Visit this building on foot first. Its door will unlock your shortcut.')
  }
  // The six case files follow each existing film. Keep episode progress local.
  // A retreat or a reload leaves the story at the same chapter with no extra payments.
  function profitScene(c,next){
    const file={
      5:{
        title:'A bill for a burrow',foe:51,rival:'Bill & Penny',
        line:['Bill','“We’ve got orders to collect rent in Copperwood. I knocked on twelve burrows. Nobody answered.”'],
        reply:['Penny','“You knocked on the wrong end of the tunnel.” A tiny paw pushes a bill under the gate.'],
        ask:'The bill charges $2 for each of 12 burrows. What is the total?',
        choices:['$24','$14','$22'],
        hint:'Ten burrows cost $20. Add the rent for two more.',
        answer:['Bill','“$24! Hold on. The return address is our van. Who’s been putting burrows in the van?” A guard rolls down the ramp.']
      },
      10:{
        title:'The missing passengers',foe:75,rival:'Lab security',
        line:['Penny','“Cash buys every home that falls behind on rent. Then he sells the land, right down to the last tree.”'],
        reply:['Bill','“I counted 18 creatures getting into that van, but the lab says it delivered nine!”'],
        ask:'The lab paired up the 18 creatures. How many pairs are there?',
        choices:['9 pairs','16 pairs','36 pairs'],
        hint:'Try putting two friends in every seat. How many seats would 18 friends fill?',
        answer:['Penny','“Nine pairs. They’re all still here!” Penny slips you the passenger list. “Quick, get past the lab guard.”']
      },
      12:{
        title:'Platform zero',foe:84,rival:'Tunnel guard',
        line:['Bill','“Team Profit fired us for helping you. They even took back my company socks.”'],
        reply:['Penny','“Keep walking, Bill. I found an old tunnel to the tower. Its lift opens with a time code.”'],
        ask:'The first train leaves at 8:40 am. It takes 25 minutes. Enter the arrival time.',
        choices:['9:05 am','8:55 am','9:15 am'],
        hint:'It takes 20 minutes to reach 9 o’clock. How many minutes are left?',
        answer:['Bill','“9:05. The gate is open! Oh, there’s the guard. You go first. My feet are cold.”']
      },
      16:{
        title:'The last green block',foe:101,rival:'Chairman Cash',
        line:['Chairman Cash','“A tower on every block! Why keep a pond when I can sell the view?”'],
        reply:['Penny','“Look at the plans. That last bit of green is the only path between the creek and Copperwood.”'],
        ask:'Cash marked 3 rows of 4 blocks. He has sold 9 blocks. How many are left?',
        choices:['3 blocks','4 blocks','1 block'],
        hint:'Count the 12 blocks on the plan. Cross out nine of them.',
        answer:['Chairman Cash','“Those three are worth a fortune!” Professor Dividend slides the deeds across to Penny. Cash sends out his champion.']
      },
      17:{
        title:'Two signatures',foe:109,rival:'Sunny’s shadow',
        line:['Sunny','“I signed those bills. I can sign the land back to Copperwood. Will you be my witness?”'],
        reply:['Penny','“We’ll take the papers down to the station. Bill, you’re in charge of the stamps.”'],
        ask:'There are 12 deeds. Sunny has signed one quarter of them. How many are signed?',
        choices:['3 deeds','4 deeds','8 deeds'],
        hint:'Share the deeds equally among four piles. Count just one pile.',
        answer:['Sunny','“Three done, nine to go. Stay with me.” As Sunny signs, a shadow peels off the wall and rushes towards the deeds.']
      },
      18:{
        title:'The return journey',foe:110,rival:'Avarion',
        line:['Sunny','“The land belongs to the creatures again. I’ve opened the lab doors. Let’s get them home.”'],
        reply:['Bill','“We brought the van! Penny made me wash out all the mud. I thought they liked mud.”'],
        ask:'The van seats six creatures. How many trips will bring all 18 creatures home?',
        choices:['3 trips','6 trips','12 trips'],
        hint:'Count by sixes until you reach 18. Each group is one trip.',
        answer:['Sunny','“Three trips. I’ll drive the last one myself. First, let’s show Avarion what we can do together!”']
      }
    }[c];
    const portraits={
      Bill:['#e2a570','#653d36','#5a69a9'],
      Penny:['#914e39','#312241','#34a89d'],
      Sunny:['#d99367','#392649','#e75f37'],
      'Chairman Cash':['#d99367','#392649','#efae24']
    };
    function portrait(who){
      const [skin,hair,coat]=portraits[who];
      const bill=who==='Bill',penny=who==='Penny',cash=who==='Chairman Cash';
      const head=penny?'<circle cx="66" cy="78" r="37"/><circle cx="160" cy="77" r="35"/><circle cx="145" cy="39" r="29"/>':'';
      const fringe=bill?'M59 83Q51 32 110 31Q171 32 168 84L145 68L73 76Z':
        penny?'M53 94Q37 36 103 30Q175 30 170 94L150 67Q119 85 99 62Q83 82 53 94Z':
        'M53 92Q35 41 73 40L64 22Q170 6 168 59L170 91L148 68L93 53L100 70L66 65Z';
      return '<g stroke="#1c2044" stroke-width="4" stroke-linejoin="round">'+
        '<g fill="'+hair+'">'+head+'</g><path d="M27 214Q31 144 90 139H132Q190 144 198 214Z" fill="'+coat+'"/>'+
        '<path fill="#fff3d5" d="M74 143L111 188L148 143Z"/><path d="M98 159L111 188L123 159Z" fill="#f9bd42"/>'+
        '<rect x="55" y="42" width="112" height="107" rx="'+(bill?28:45)+'" fill="'+skin+'"/>'+
        '<path d="'+fringe+'" fill="'+hair+'"/>'+
        (bill?'<path fill="#42528b" d="M53 58Q56 12 115 14Q163 17 171 46L167 62Z"/><path fill="#ffc348" d="M55 56L183 46L195 56L158 67Z"/><circle cx="110" cy="37" r="13" fill="#ffcb44"/>':'')+
        (penny?'<path stroke="#ffdc68" stroke-width="7" d="M58 53Q112 10 163 52" fill="none"/><circle cx="62" cy="122" r="7" fill="#ffd965"/>':'')+
        (cash?'<path d="M61 81H102V107H61ZM119 81H160V107H119ZM102 92H119" stroke="#ffc651" fill="#1b2548"/>':
        '<g fill="#1b2145"><circle cx="85" cy="93" r="5"/><circle cx="137" cy="93" r="5"/></g>'+
        (penny?'<g fill="none"><circle cx="85" cy="93" r="18"/><circle cx="137" cy="93" r="18"/><path d="M103 91H119"/></g>':''))+
        '<path d="'+(cash?'M93 125Q111 109 129 125':bill?'M102 124a10 8 0 1 0 20 0a10 8 0 1 0-20 0':'M96 119Q111 133 126 119')+'" stroke-linecap="round" fill="'+(bill?'#8d3952':'none')+'"/></g>';
    }
    function evidence(){
      const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
      const at=(x,y,body)=>'<g transform="translate('+x+' '+y+')">'+body+'</g>';
      const tree='<rect x="-5" y="-5" width="10" height="18" fill="#854c34"/><path d="M0-19L-16 4H16Z" fill="#227563"/>';
      const squares=repeat(12,i=>at(40+i%4*58,38+Math.floor(i/4)*48,
        '<rect x="-25" y="-21" width="50" height="42" rx="6" fill="'+(c===17?'#fff8d7':c===16&&i<9?'#d98461':'#aee081')+'"/>'+
        (c===17?'<path d="M-15-11H17M-15-4H15M-14 13H14" stroke="#b69c6c" stroke-width="3"/>':
         c===5?'<path d="M-20 10Q0-28 20 10Z" fill="#bb7546"/><path d="M-9 10Q0-12 9 10Z" fill="#472e38"/>':
         i<9?'<path d="M-11 10V-13H9V10Z" fill="#544568"/><path d="M-6-6H5M-6 1H5" stroke="#ffdb72" stroke-width="3"/>':tree)));
      const paw='<g fill="#f0b545"><ellipse rx="7" ry="5"/><circle cx="-6" cy="-7" r="2.5"/><circle cy="-10" r="2.5"/><circle cx="6" cy="-7" r="2.5"/></g>';
      const van='<path d="M15 114V34Q15 18 29 18H163V42H205L235 84V127H15Z" fill="#56b7ac" stroke="#18254a" stroke-width="5"/>'+
        '<path d="M175 54H199L218 83H175Z" fill="#d3f4ff"/><rect x="26" y="32" width="125" height="79" rx="10" fill="#293558"/>'+
        repeat(6,i=>at(48+i%3*40,58+Math.floor(i/3)*34,paw))+
        '<g fill="#daeaff" stroke="#242044" stroke-width="13"><circle cx="56" cy="129" r="17"/><circle cx="188" cy="129" r="17"/></g>';
      const clock=at(126,84,'<circle r="75" fill="#fff2d5" stroke="#ea9c52" stroke-width="7"/>'+
        repeat(12,i=>'<path transform="rotate('+i*30+')" d="M0-56V-65" stroke="#29385e" stroke-width="4"/>')+
        '<path d="M-40 7L0 0L-46 26" fill="none" stroke="#29385e" stroke-linecap="round" stroke-width="7"/><circle r="6" fill="#ed7045"/>');
      const pairs=repeat(9,i=>at(44+82*(i%3),38+Math.floor(i/3)*47,'<rect x="-36" y="-21" width="72" height="40" fill="#625588" rx="10"/>'+at(-15,4,paw)+at(15,4,paw)));
      return c===10?pairs:c===12?clock:c===18?van:squares;
    }
    function panel(actor,text,buttons){
      const art='<svg viewBox="0 0 640 200" aria-hidden="true"><rect width="640" height="200" fill="'+(c>=12?'#302753':'#356280')+'"/>'+
        '<path d="M48 0H181L69 200H0ZM218 0H252L136 200H105Z" fill="#ffffff12"/>'+
        '<g transform="translate(42 0)">'+portrait(actor)+'</g>'+
        '<g transform="translate(327 13) rotate(2 125 83)"><rect width="255" height="171" rx="12" fill="#1d2c4c" stroke="#ffcc63" stroke-width="5"/>'+
        evidence()+'</g></svg>';
      page(file.title,'<div class="film">'+art+'</div><article aria-live="polite"><b>'+actor+'</b><p>'+text+'</p></article>'+buttons);
      currentTrack=c===18?3:4;
    }
    const advance=(label,fn)=>btn(label,fn,'gold profitNext');
    const order=[0,1,2];order.push(...order.splice(0,rand(3)));
    function puzzle(retry=false){
      panel(file.reply[0],(retry?file.hint:file.reply[1])+'<br><strong>'+file.ask+'</strong>',
        list(order,i=>btn(file.choices[i],()=>{
          if(i!==0)return puzzle(true);
          tone(77,.3,.06);
          panel(...file.answer,advance('Start battle',()=>battle(file.foe,next,false,file.rival)))
        },'profitAnswer')));
    }
    panel(...file.line,advance('Look closer',()=>puzzle()));
  }

  function stadium(i,ace,backdrop=false){
    const [name,theme,ink,light,skin,hair]=[
      ['Marina','Harbour','#0a577c','#64f6e8','#985632','#163460'],
      ['Flint','Volcano','#80253a','#ff974a','#a46744','#511d28'],
      ['Lumi','Frost','#365598','#9cecff','#ffd2b3','#e9f8ff'],
      ['Orion','Sky','#422c83','#d6abff','#75422f','#26273c'],
      ['Sunny','Champion','#943e17','#ffdc57','#e6a365','#392649'],
      ['League champion','Metropolis','#453079','#ffe56d','','']
    ][i];
    const victory=i===5,night='#101531',white='#fffbec',gold='#ffd555';
    const path=(d,f='none',w=3,s=night)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
    const circle=(x,y,r,f,w=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+night+'" stroke-width="'+w+'"/>';
    const group=(t,svg)=>'<g transform="'+t+'">'+svg+'</g>';
    const mirror=svg=>svg+group('translate(720 0) scale(-1 1)',svg);
    const many=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('');
    const star=path('M0-18 5-6 19-5 9 4 12 18 0 11-12 18-9 4-19-5-5-6Z',gold,2);
    const symbol=[
      path('M-21 4Q-14-24 15-15Q-2-14 0-5T21 3Q6 23-21 4Z',white,0),
      path('M0-22Q23 5 11 13Q-8 25-14 6L-13-9-6 1Z',gold,0)+path('M3-4L9 9 1 16-7 9Z',white,0),
      many(6,n=>group('rotate('+(n*60)+')',path('M0 0V-20M-5-17L0-12 5-17','none',3,white))),
      star+path('M-22 10Q22-2 21-13','none',3,white),
      path('M-17-11L-7-4 0-17 7-4 17-11 12 12H-12Z',gold,1),star
    ][i];
    const stands=mirror(
      path('M0 76L360 126V195H0Z','#152346',0)+
      many(3,n=>path('M0 '+(84+n*31)+'L360 '+(132+n*24),'none',5,ink))+
      many(110,n=>{
        const x=n*79%360,y=80+x/7+n*31%73;
        return circle(x,y,2+n%3,[light,'#657dbe',white,'#375180','#3e638c'][n%5])
      })+
      group('translate(42 25) rotate(13)',path('M-32-13H32V13H-32Z','#293659')+many(6,n=>circle(-21+n%3*21,n<3?-5:5,4.5,white)))+
      path('M86 4H150V98L118 117 86 98Z',ink,2,light)+
      group('translate(118 55)',symbol)
    );
    const field=path('M0 161Q360 209 720 161V282H0Z',night,0)+
      path('M0 168Q360 217 720 168V282H0Z',ink,0)+
      '<ellipse cx="360" cy="247" rx="314" ry="54" fill="#161d46" stroke="'+light+'" stroke-width="4"/>'+
      '<ellipse cx="360" cy="249" rx="295" ry="42" fill="'+ink+'" stroke="'+light+'"/>'+
      path('M360 206V279M70 244H646','none',2,light)+
      '<ellipse cx="360" cy="244" rx="48" ry="15" fill="'+ink+'" stroke="'+light+'" stroke-width="3"/>';
    const lighting='<g opacity=".12">'+mirror(path('M24 34L66 37 412 253 209 233Z',white,0)+path('M245 0L262 0 193 219 86 230Z',light,0))+'</g>';
    if(backdrop)return '<svg aria-hidden="true" style="position:absolute;inset:0;width:100%;height:48%;background:linear-gradient(#101531,'+ink+')" viewBox="0 0 720 184" preserveAspectRatio="none">'+stands+lighting+group('translate(360 60) scale(2)',symbol)+'</svg>';
    function portrait(){
      const coat=i===4?'#ff8129':ink;
      const behind=[
        path('M46 55Q0 44 16 91Q35 122 3 135Q56 162 67 100Z',hair),
        path('M30 59L24 16 47 20 52 4 83 16 103 2 115 21 137 13 129 59Z',hair),
        path('M27 72C4 89 30 118 6 144Q71 172 76 98Q131 176 153 141Q126 111 140 88L119 49Z',hair),
        many(6,n=>circle(41+16*n,38+Math.abs(2-n)*7,25,hair,3)),
        path('M30 61L14 41 29 33 15 15 61 18 69 0 92 16 127 6 120 28 146 35 128 63Z',hair)
      ][i];
      const fringe=[
        path('M28 79Q13 24 67 19Q136 5 130 74L115 51Q74 70 45 47Z',hair)+
        path('M28 42Q29-12 84 9Q131 4 131 43Z',white)+path('M28 37H132Q112 59 28 48Z',ink)+group('translate(83 23) scale(.65)',symbol.replaceAll(white,ink)),
        path('M27 77L24 36 53 17 48 0 86 18 108 4 136 27 126 72 111 51 91 54 70 43 45 51Z',hair)+
        path('M38 37L54 18 52 9 82 26 106 14 99 31 62 35Z',light,0),
        path('M28 98Q12 57 32 29Q79-18 123 26Q148 55 124 105L110 51 96 61 91 40 69 61 68 42 46 54Z',hair)+
        group('translate(119 46) scale(.84)',circle(0,0,19,ink,2)+symbol),
        path('M26 66Q8 28 59 17Q104-1 136 42L124 66 108 47 75 55 83 41 45 55Z',hair)+
        path('M20 52Q73 27 133 44L132 56Q67 43 23 65Z',light)+group('translate(50 50) scale(.62)',star),
        path('M29 78L18 46 38 36 24 21 57 27 76 9 92 23 125 15 116 30 138 38 124 78 111 51 81 62 86 43 51 59 43 51Z',hair)+
        path('M45 37L73 23 97 30 113 26 95 37Z','#8a5741',0)
      ][i];
      const body=path('M43 131Q5 137 3 200L22 212 39 177 34 221H129L123 178 142 205 160 193Q150 129 110 131Z',coat)+
        path('M49 130L61 152 45 161 78 217 102 165 96 157 117 128Z',light)+
        path('M59 129L80 177 105 129Z',white)+
        path('M79 177V220','none',4,night)+
        group('translate(111 179) scale(.75)',circle(0,0,20,ink,3)+symbol)+
        path('M49 188Q9 173 0 138L25 121 67 156Z',coat)+
        path('M1 144L-3 128Q-9 110 6 106Q14 95 22 106L31 116 30 131Z',skin)+
        path('M4 119L19 112M12 125L25 119')+path('M-2 143L33 125 41 136 5 155Z',light);
      const eyes=group('translate(59 80)',eyePart())+group('translate(104 80) scale(-1 1)',eyePart());
      function eyePart(){return circle(0,0,8,night)+circle(-2,-3,3,white)+circle(3,4,1.5,light)+path('M-10-16L8-12','none',4)}
      return behind+body+circle(34,84,13,skin,3)+circle(126,84,13,skin,3)+
        path('M31 57C29 2 136-3 130 63L126 95Q119 130 81 132Q37 131 33 97Z',skin)+
        path('M35 94Q75 148 124 95Q119 127 81 130Q45 128 35 94','#321329',0).replace('fill=', 'opacity=".16" fill=')+
        eyes+path('M65 105Q78 111 98 102Q86 123 65 105Z',white,2)+fringe;
    }
    const trophy=mirror(path('M305 71H252Q249 138 340 144','none',18,night)+path('M305 71H252Q249 138 340 144','none',10,gold))+
      path('M347 143L333 205H387L373 143Z',gold)+path('M289 52H431Q428 160 360 170Q292 160 289 52Z',gold)+
      path('M393 62H422Q418 156 354 163Q399 143 393 62Z','#e88c2f',0)+
      path('M308 72Q309 105 326 126','none',9,white)+
      path('M281 44H439V62H281Z',gold)+group('translate(360 108) scale(1.7)',circle(0,0,22,night)+star)+
      path('M314 196H406L423 229H297Z',night)+path('M320 200H400V214H320Z',gold);
    const confetti=many(56,n=>'<rect x="'+(n*79%720)+'" y="'+(n*61%250)+'" width="6" height="11" fill="'+[white,gold,'#ff7b97','#66f7fa'][n%4]+'" style="animation-delay:-'+(n%13*.2)+'s"/>');
    const label=group('translate(360 248)',path('M-129-19H129L144 0 129 19H-129L-144 0Z',night,2,light)+
      '<text text-anchor="middle" y="8" fill="'+white+'" font-family="system-ui,sans-serif" font-weight="850" font-size="23">'+name+'</text>');
    return '<div class="stadium" style="background:linear-gradient(#141c41,'+ink+')"><svg viewBox="0 0 720 282" role="img" aria-label="'+name+' · '+theme+'" stroke-linejoin="round" stroke-linecap="round">'+
      stands+field+lighting+(victory?trophy+'<g class="leagueConfetti">'+confetti+'</g>':group('translate(158 11)',portrait()))+
      label+'</svg>'+(victory?'':'<div class="leagueAce">'+sprite(ace,null)+'</div>')+'</div>'
  }

  // The league uses city training only. Each cleared round survives a trip home.
  const league=[
    ['Marina','Tide pool',[69,73,78],'The tide turns fast. Use a guarding move when a big hit is coming.'],
    ['Flint','Ember ring',[49,92,90],'A good streak can melt stone. Three correct answers in a row!'],
    ['Lumi','Ice garden',[91,93,97,89],'Take your time. Even a giant crystal grows one layer at a time.'],
    ['Orion','Star deck',[31,35,103,106,108],'Swap companions if one needs a rest. The whole team got you here.'],
    ['Sunny','Summit final',[17,48,88,58,105,8],'Remember the train ride? I kept the school photo. Let’s give our friends a match to remember!']
  ];
  function leagueOpen(){return m.chapter===20&&m.badges.length===8}
  function championship(replay=-1){
    if(!leagueOpen())return note(m.badges.length<8?'Earn all eight badges to enter the Skyhigh League.':'Finish the Team Profit story to open the Skyhigh League.',adventure);
    if(m.district!==12||m.forest){delete m.position;m.forest=false;m.district=12}
    if(!m.visited.includes(12))m.visited.push(12);
    const won=m.leagueRound===league.length;
    if(won&&replay===-1)return hallOfFame();
    const index=won?replay:m.leagueRound;
    const [name,venue,roster,line]=league[index],ids=roster.slice();
    // Sunny's first companion evolved while you were away.
    if(index===4)ids[ids.length-1]=((m.starter??0)+6)%9+2;
    const ladder='<ol class="leaguePath">'+league.map(([rival],j)=>
      '<li class="'+(index===j?'now':j<m.leagueRound?'cleared':'')+'">'+(j<m.leagueRound?'✓ ':j+1+' ')+rival+'</li>').join('')+'</ol>';
    const begin=()=>battle(ids[0],()=>{
      if(!won&&m.leagueRound===index){
        m.leagueRound++;
        if(m.leagueRound===league.length){
          const stock=orbStock();
          m.orbs[3]=Math.min(999,stock[3]+1);
          tone(88,.74,.08);
          return hallOfFame(true)
        }
      }
      if(won)return hallOfFame();
      championship()
    },false,name,0,ids.slice(1));
    page('Skyhigh League · '+venue,stadium(index,ids[ids.length-1])+ladder+
      '<div class="leagueLine"><b>'+name+'</b> “'+line+'”</div>'+
      btn((won?'Rematch ':'Face ')+name+' · '+ids.length+' companions',begin,'gold leagueStart')+
      btn('Team',()=>partyMenu(()=>championship(replay)))+btn('Back to town',town)+
      '<small class="leagueNote">Your team heals after each match. Every win is saved.</small>');
    currentTrack=index===4?9:8
  }
  function hallOfFame(first=false){
    if(!leagueOpen()||m.leagueRound!==5)return adventure();
    page('Hall of Fame',stadium(5,m.lead)+
      '<h3>'+esc(String(save.name||'Explorer').slice(0,32))+' · Skyhigh Champion</h3>'+
      (first?'<p>Sunny takes a new photo. This time, both of you are in it! You earned a Royal Orb.</p>':'')+
      btn('Champion certificate',certificate,'gold')+btn('Trainer card',trainerCard)+btn('Back to town',town)+
      '<details><summary>Friendly rematches</summary>'+list(league,([name],i)=>btn(name,()=>championship(i)))+'</details>');
    currentTrack=9
  }

  // Each diamond on the street is a local rescue. IDs match the train map.
  const landmarks=[null,
    ['Market mix-up','Porkfolio needs both baskets. How much will they cost together?',['$7.50','$6.50','$8.50'],'Add $4 and $3. Then count two lots of 25 cents.',12,'#a44151','#ffc773',['$4.25','$3.25']],
    ['Chimes at noon','Owlgebra has a meeting at noon. How many minutes are left?',['15 min','45 min','25 min'],'Count by fives from the long hand to the top.',33,'#275980','#76dafa',[]],
    ['Lantern feast','One lantern for each guest. How many can sit down?',['12','7','16'],'There are three rows of four.',29,'#9b3841','#ffe77c',['✦✦✦✦','✦✦✦✦','✦✦✦✦']],
    ['Crane crew','The crane can lift 20 kg. How much more can it lift?',['6 kg','14 kg','8 kg'],'Add the two loads. Count on from there to 20.',50,'#915132','#ffc042',['8 kg','6 kg']],
    ['Gumtree nursery','Each leaf stands for two saplings. How many saplings can Growlth plant?',['10','5','12'],'Count the leaves in twos.',82,'#206451','#abf07d',['5 leaves']],
    ['Lighthouse watch','The beacon flashes every 6 seconds. When is the next flash?',['24 s','21 s','30 s'],'Count on six from 18.',69,'#225383','#8bf6ee',['6 s','12 s','18 s','?']],
    ['The last gondola','Half the seats are reserved. How many seats are still free?',['4','6','2'],'There are eight seats. Split them into two equal groups.',61,'#602e84','#ff93bd',[]],
    ['Orbit lab','Three satellites each need four batteries. How many batteries in total?',['12','7','16'],'Add 4 three times.',55,'#235185','#7aefe9',['4','4','4']],
    ['Pearl auction','The twins share this price equally. What does each pay?',['$15','$20','$10'],'Think of two equal amounts that add to $30.',95,'#7c4378','#ffe0a1',['$30']],
    ['Tunnel signals','The lights repeat. What colour comes next?',['Green','Red','Amber'],'Read the first three lights again.',98,'#36467c','#8fe0ef',['R','A','G','R','A','?']],
    ['Tower repairs','Each floor needs a window. How many windows are missing from the 10 floors?',['3','7','4'],'Count the dark windows.',105,'#683d60','#ffe089',[]],
    ['Sky traffic','The airship takes 25 minutes. When does it land?',['10:10','10:00','10:20'],'15 minutes to ten, then 10 more minutes.',103,'#415a9e','#b6f6fc',['9:45','+25 min']]
  ];
  function localRescue(k,attempt=0){
    const [name,question,choices,hint,id,shade,light,marks]=landmarks[k],done=m.landmarks.includes(k);
    const repeat=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('');
    const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
    const card=(x,y,w,h,col)=>'<rect x="'+x+'" y="'+y+'" rx="9" width="'+w+'" height="'+h+'" fill="'+col+'"/>';
    const text=(x,y,str,col='#19223f')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+col+'" font-family="system-ui" font-size="22" font-weight="bold">'+str+'</text>';
    function exhibit(){
      switch(k){
        case 2:return circle(0,0,85,light)+circle(0,0,80,'#fff9de')+repeat(12,j=>'<path transform="rotate('+j*30+')" d="M0 -68v-8" stroke="#193654" stroke-width="3"/>')+
          '<path d="M-58 0H0L-6 -41" fill="none" stroke="#193654" stroke-width="7" stroke-linecap="round"/>'+circle(0,0,6,shade);
        case 3:return repeat(12,j=>'<g transform="translate('+((j%4-1.5)*52)+' '+((Math.floor(j/4)-1)*50)+')">'+card(-8,-22,16,44,'#582742')+circle(0,0,17,light)+circle(-4,0,9,'#fff5b4')+'</g>');
        case 5:return '<path stroke="#76553c" stroke-width="15" d="M0 82V-30"/>'+repeat(5,j=>'<g transform="rotate('+(j-2)*47+')"><path d="M0 -82Q-38 -56 0 -22Q38 -56 0 -82" fill="'+light+'"/><path d="M0 -8V-68" stroke="#3e894e" stroke-width="4"/></g>');
        case 7:return circle(0,0,69,'#ffdf9c')+circle(0,0,63,shade)+repeat(8,j=>'<g transform="rotate('+j*45+')"><path d="M0 0V-67" stroke="#ffdf9c" stroke-width="3"/>'+circle(0,-67,15,j<4?light:'#fff9de')+'</g>')+circle(0,0,11,light);
        case 10:return repeat(6,j=>circle(-115+j*46,0,21,['#fe9393','#ffce54','#73e997','#fe9393','#ffce54','#fff'][j])+text(-115+j*46,8,marks[j]));
        case 11:return card(-58,-88,116,176,'#211d43')+repeat(10,j=>card(-44+(j%2)*48,-78+Math.floor(j/2)*33,40,26,j<7?light:'#494367'));
        default:return marks.map((s,j)=>{
          const w=256/marks.length,x=(j-(marks.length-1)/2)*w;
          return card(x-w/2+3,-29,w-6,58,light)+text(x,8,s)
        }).join('')
      }
    }
    const scene='<svg class="localStamp" viewBox="0 0 600 200" role="img" aria-label="'+name+'">'+card(0,0,600,200,shade)+
      '<path fill="#ffffff12" d="M0 0H300L180 200H0Z"/>'+circle(146,100,91,'#ffffff26')+
      sprite(id,null).replace('<svg ','<svg x="58" y="16" width="176" height="165" ')+
      '<g transform="translate(435 100)">'+exhibit()+'</g></svg>';
    const order=[0,1,2];order.push(...order.splice(0,rand(3)));
    const answers=done?'':list(order,j=>btn(choices[j],()=>{
      if(j!==0)return localRescue(k,attempt+1);
      if(!m.landmarks.includes(k)){
        m.landmarks.push(k);m.cash+=1000;receipt(name,1000);
        tone(81,.28,.07)
      }
      localRescue(k)
    },'localAnswer'));
    page(name,scene+'<article class="localEvent"><strong>'+districts[k]+' · '+names[id]+'</strong>'+
      (done?'<p>Rescue complete! $10 earned · '+m.landmarks.length+' / 12</p>':
      '<p>'+question+'</p>'+(attempt?'<p>'+hint+(attempt>1?' Try '+choices[0]+'.':'')+'</p>':'')+answers)+'</article>'+
      (done?btn('Meet '+names[id],()=>wild(id),'gold'):'')+btn('Street',town,'localBack'))
  }

  function objective(){
    const c=m.chapter;
    if(c>=20)return leagueOpen()&&m.leagueRound<5?'Skyhigh League · Face '+league[m.leagueRound][0]+'.':mythHint();
    if(c===1&&!m.caught)return 'Walk into tall grass. Weaken a creature, then use Bag.';
    if(c===1)return 'Show Sunny your first catch.';
    if(c===2)return 'Follow the east path into Copperwood.';
    if(c===3)return m.forest?'Meet Pip at the forest bridge.':'Find Pip in Copperwood Forest.';
    if(c===16&&m.badges.length<8)return 'Earn all eight badges.';
    if(m.forest||route[c]!==m.district)return 'Head to '+districts[route[c]]+'.';
    if(needs[c]!=null&&!m.badges.includes(needs[c]))return 'Win the '+licences[needs[c]]+' Gym badge.';
    return titles[c]+' · Talk to the ! guide.';
  }
  function startMenu(){
    if(m.lead==null)return start();
    const tiles=[
      ['Team','M16 21Q6 23 7 16Q9 11 12 10Q16 6 20 10Q26 15 25 19Q24 24 16 21ZM6 9a2 3 0 1 0 0-.01M12 5a2 3 0 1 0 0-.01M20 5a2 3 0 1 0 0-.01M26 9a2 3 0 1 0 0-.01',()=>partyMenu(startMenu)],
      ['Bag','M12 8V4H20V8M6 26V13Q6 8 11 8H21Q26 8 26 13V26ZM10 26V17H22V26M14 17V20',()=>orbBag(startMenu)],
      ['Creature Guide','M16 9Q10 5 4 7V25Q10 23 16 27Q22 23 28 25V7Q22 5 16 9V27M8 12L12 13M20 13L24 12M20 17L24 16',guide],
      ['Map','M3 8L12 5L20 8L29 5V24L20 27L12 24L3 27ZM12 5V24M20 8V27',map],
      ['Adventure','M16 3L20 11L29 12L22 19L24 28L16 24L8 28L10 19L3 12L12 11Z',adventure],
      ['Settings','M5 8H27M5 16H27M5 24H27M11 5V11M21 13V19M14 21V27',preferences]
    ];
    page('Menu','<div class="questStrip">'+sprite(m.lead)+'<div><b>'+(m.forest?'Copperwood Forest':districts[m.district])+'</b><br>'+objective()+'</div></div>'+
      '<section class="sixKeys">'+tiles.map(([label,path,action])=>btn('<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+path+'"/></svg>'+label,action)).join('')+'</section>');
  }
  function adventure(){
    const event=outbreak();
    page('Adventure','<article><b>'+ (titles[m.chapter]||'The golden trail')+'</b><p>'+objective()+'</p>'+
      btn(m.chapter<20?'Continue story':'Mythical trail',story,'gold')+(m.chapter>=20?btn('Certificate',certificate):'')+'</article>'+
      (m.badges.length===8||m.chapter>=20?btn(m.leagueRound===5?'Hall of Fame':'Skyhigh League · '+m.leagueRound+'/5',()=>championship(),'gold leagueDoor'):'')+
      (event?btn('Outbreak · '+names[event.id]+' at '+districts[event.district]+' · Double rare rolls',()=>travel(event.district),'gold'):'')+
      list([['WildPhone',phone],['Trainer card',trainerCard],['Gym badges',badges],['Local places',placesMenu],['Money practice',practice],['Story replay',theatre]],([label,fn])=>btn(label,fn)));
  }
  function placesMenu(){
    const stops=[['WildBank',bank],['Career',careers],['Property',housing],['Gym',badges],['Lab',lab],['Home',visitHome],['Shop',shop],['Garage',garage],['Help neighbours',side]];
    page('Local places','<p>Visit a building to open its shortcut.</p>'+list(stops,([label,fn],i)=>{
      const id=i===5?2:i;
      return btn((knownService(id)?'':'🔒 ')+label,shortcut(id,fn));
    })+btn('Back',adventure))
  }
  function phone(){
    page('WildPhone','<article class="messageCard"><b>Sunny</b><p>'+ (scenes[m.chapter]||'We did it! Follow the golden feathers.')+'</p></article>'+btn('Back',adventure));
  }
  function preferences(){
    page('Settings','<h3>Battle animations</h3>'+['Normal','Fast','Instant'].map((name,i)=>btn(name,()=>{m.speed=i;preferences()},m.speed===i?'gold':'')).join('')+
      '<h3>Personalise</h3>'+btn('Sound settings',soundDesk)+btn('Console skins',consoleShop)+btn('Wardrobe',wardrobe)+btn('Back',startMenu))
  }
  function healCentre(blackout=false){
    if(blackout){
      if(m.forest){m.district=0;m.forest=false}
      delete m.position;
    }
    page('Healing Centre','<article><h3>'+(blackout?'Good effort! Your team has recovered.':'Your team is ready!')+'</h3><div class="healed">'+cityParty().map(f=>f.art).join('')+'</div>'+
      (blackout?'Your money and progress are safe.':'Rest here for free or choose your team.')+'</article>'+btn('Continue',town,'gold')+btn('Creature storage',()=>partyMenu(()=>healCentre())))
  }
  function forestGate(){
    m.district=0;m.forest=true;
    m.position={district:0,x:1,y:12,dir:'right'};
    town()
  }

  function weather(){return ['Clear','Rain','Sunset'][Math.floor(Date.now()/120000)%3]}
  function travel(i){if(i!==m.district||m.forest)delete m.position;m.forest=false;m.district=i;town()}
  function visitRoom(id,label,service){
    const [icon,counter,alt,activity,line]=[
      ['🏦','Teller','Receipts',receipts,'Save a little each payday and watch your balance grow.'],
      ['💼','Choose a shift','Wardrobe',wardrobe,'Every three successful shifts earn a promotion up to rank ten.'],
      ['🛋️','Walk around','Property',housing,'The studio is yours. Pick out some furniture and make it feel like home.'],
      ['🏅','Enter gym','Practice',practice,'Follow the gold path through five stops to earn a licence.'],
      ['🧬','Fusion lab','Field guide',guide,'A fusion borrows both partners. Separate them here for free.'],
      ['🌳','Field guide','Postcard',postcard,'Try the field guide to see who lives in this district.'],
      ['🛒','Browse shop','WildBank',bank,'Too expensive? Pick a savings goal before you leave.'],
      ['🚘','View vehicles','WildMaps',map,'A yacht gets you out to Beacon Island.'],
      ['📬','Help a neighbour','Postcards',postcard,'Every tenth favour brings a new guardian to town.'],
      ['🚉','Choose a stop','Postcards',postcard,'Look for a landmark stamp at every station.']
    ][id];
    const colours=['#236f74','#836035','#9d4e52','#4e5089','#24567a','#326e46','#ae524e','#3c4f68','#734474','#315882'];
    const colour=colours[id];
    const tile=Array.from({length:40},(_,i)=>'<rect x="'+(i%10*64)+'" y="'+(120+Math.floor(i/10)*55)+'" width="63" height="54" fill="'+(id===5?'#6dab66':'#ebbd86')+'" opacity="'+((i+Math.floor(i/10))%2?.94:.82)+'"/>').join('');
    const room='<div class="inside" tabindex="0" role="group" aria-label="Explore '+label+'">'+
      '<svg viewBox="0 0 640 340" aria-hidden="true"><rect width="640" height="340" fill="'+colour+'"/>'+tile+
      '<rect x="233" y="15" width="174" height="81" rx="10" fill="#131e3e"/><text x="320" y="48" font-size="24">'+icon+'</text><text x="320" y="77" font-size="22" fill="white">'+label+'</text>'+
      [0,1].map((n)=>'<g transform="translate('+(26+n*382)+' 0)"><rect y="22" width="205" height="78" rx="9" fill="#b6ecff"/><path d="M0 75h205v25H0z" fill="#468894"/><path d="M100 22v78M0 68h205" stroke="#fff" stroke-width="6"/><text x="102" y="95" font-size="48">'+(n?icon:'🧑‍💼')+'</text><rect x="4" y="100" width="196" height="50" rx="5" fill="#403049"/><rect y="99" width="204" height="10" fill="#ffdd97"/><text x="102" y="135" font-size="19" fill="white">'+(n?alt:counter)+'</text></g>').join('')+
      '<path fill="'+colour+'" d="M217 170h206v100H217z"/><rect x="223" y="176" width="194" height="88" fill="none" stroke="#f8d496" stroke-width="3"/><text x="320" y="237" font-size="52">'+icon+'</text>'+
      '<text x="45" y="300" font-size="54">🪴</text><text x="595" y="300" font-size="54">🪴</text><rect x="242" y="301" width="156" height="39" rx="5" fill="#172549"/><text x="320" y="327" font-size="17" fill="#fff">Street ↓</text></svg>'+
      '<div class="walker">'+metroAvatar()+sprite(m.lead)+'</div></div>';
    page(label,room+'<p>'+line+'</p>'+btn(counter,service,'gold')+btn(alt,activity)+btn('Street',streets)+'<p>Tap a counter to visit it, or use the arrow keys and Enter.</p>');
    const scene=d.querySelector('.inside'),walker=scene.querySelector('.walker');
    const keys=new Set();
    let x=320,y=282,goal=null,last=0;
    function action(){
      if(y<=191&&x<235)service();
      else if(y<=191&&x>405)activity();
      else if(y>287&&Math.abs(x-320)<80)streets()
    }
    scene.focus({preventScroll:true});
    scene.onpointerdown=e=>{
      const bounds=scene.getBoundingClientRect();
      const xx=(e.clientX-bounds.left)*640/bounds.width,yy=(e.clientY-bounds.top)*340/bounds.height;
      goal={x:Math.max(35,Math.min(605,xx)),y:Math.min(320,Math.max(164,yy))};
    };
    scene.onkeydown=e=>{
      if(!e.key.startsWith('Arrow')&&e.key!=='Enter')return;
      e.preventDefault();goal=null;keys.add(e.key);
      if(e.key==='Enter'&&!e.repeat)action()
    };
    scene.onkeyup=e=>keys.delete(e.key);
    scene.onblur=()=>keys.clear();
    function tick(t){
      if(!scene.isConnected||!d.open)return;
      const step=Math.min(40,t-last)*.26;last=t;
      const dx=goal?goal.x-x:keys.has('ArrowRight')-keys.has('ArrowLeft');
      const dy=goal?goal.y-y:keys.has('ArrowDown')-keys.has('ArrowUp');
      const dist=Math.hypot(dx,dy);
      const scale=dist?Math.min(goal?1:Infinity,step/dist):0;
      x=Math.max(35,Math.min(605,x+dx*scale));y=Math.max(164,Math.min(320,y+dy*scale));
      walker.style.left=x/6.4+'%';walker.style.top=y/3.4+'%';
      if(goal&&dist<=step){goal=null;action()}
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  // A tile is 16 world units, just as on campus. Keep the city grid separate
  // so a return trip never changes the campus map, NPCs or player position.
  function streets(cavern=false,trail=-1){
    const k=m.district, c=m.chapter, width=35,height=26,cols=15,rows=11;
    const forest=k===0&&m.forest===true&&!cavern, village=k===0&&!forest&&!cavern;
    const region=forest?'Copperwood Forest':cavern?districts[k]+' · Crystal grotto':districts[k];
    const labels=['WildBank','Jobs','Home','Gyms','Fusion lab','Ranger','Shop','Garage','Neighbours','Station','Healing Centre'];
    const actions=[bank,careers,visitHome,badges,lab,guide,shop,garage,side,map];
    const floor=forest?'g':['.','q','p','q','r','g','s','s','p','q','k','m','q'][k];
    const doors=[],tiles=Array.from({length:height},()=>Array(width).fill('.'));
    function fill(x,y,w,h,t){
      for(let r=y;r<y+h;r++)for(let j=x;j<x+w;j++)tiles[r][j]=t;
    }
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      if(!x||!y||x===width-1||y===height-1)tiles[y][x]='T';
      else if(hash(x+k,y)<.115)tiles[y][x]='F';
    }
    // Safe east-west avenue and two shopping lanes. Bridges cross the harbour.
    fill(0,12,35,2,'=');
    fill(1,6,33,1,'=');fill(1,20,33,1,'=');
    for(const x of [3,17,31])fill(x,6,1,18,'=');
    const patches=[[10,8,6,3],[19,8,6,3],[4,15,4,4],[26,15,4,4],[9,22,7,3],[19,22,7,3]];
    // The open plaza stays familiar. Side paths vary by habitat.
    if(k===5)patches.push([8,15,6,4],[20,15,6,4]);
    if(k===7||k===9)patches.push([1,21,3,4],[31,21,3,4]);
    for(const p of patches)fill(...p,',');
    for(const x of [1,27]){
      fill(x,8,7,3,k===6||k===7||k===12?'W':'T');
      fill(x+2,8,1,3,'=');
    }
    for(const x of [9,16,23]){
      fill(x,15,3,4,k===5? ',':k===6||k===8?'W':'T');
      fill(x+1,15,1,4,'=');
    }
    const lake=k%3===0?4:27;
    if(k===10||k===11)for(const a of [6,13,20,27])fill(a,1,2,4,'T');
    if(k===1||k===3||k===4)for(const a of [2,6,10,24,28,32])fill(a,7,1,1,'T');
    fill(lake,21,4,4,'W');
    if(k===6||k===7){fill(1,11,33,1,'W');for(const x of [3,17,31])tiles[11][x]='d'}
    // District paths branch from the same accessible north and south roads.
    if([1,2,3,9].includes(k)){
      fill(8,7,1,8,'=');fill(26,7,1,8,'=');
      if(k===2||k===9)for(const a of [8,25])fill(a,21,1,4,'=')
    }
    if([4,8,10,11].includes(k)){
      for(const a of [3,17,31])fill(a-1,14,3,2,'=');
      for(const a of [8,26])fill(a,7,1,5,'=')
    }
    if(k===5){fill(3,21,1,4,'=');fill(4,21,5,1,'=')}
    if(k===12){fill(1,11,33,1,'=');fill(10,21,15,1,'=')}
    // North bank and jobs are near the station arrival point.
    const order=[2,0,1,3,4,6,7,9,8,5];
    const focus=[1,6,0,1,2,5,9,8,4,7,5,3,9][k],slot=order.indexOf(focus);
    [order[2],order[slot]]=[order[slot],order[2]];
    for(let n=0;n<10;n++){
      const x=3+7*(n%5),y=n<5?5:19,id=order[n];
      fill(x-2,y-3,5,4,'#');tiles[y][x]='D';
      doors.push({x,y,id});
    }
    const exits=[-1,1].map(delta=>{
      let i=k;
      do{i=(i+delta+districts.length)%districts.length}while(lockedRoute(i));
      return i
    });
    // The west and east exits always line up with the two avenues. The
    // northern bridge offers a safe path while the southern trail has grass.
    if(forest){
      doors.length=patches.length=0;
      fill(0,0,width,height,'T');
      for(let u=2;u<width-2;u++){
        const rise=3+Math.floor(hash(u,17)*3);
        for(let v=rise;v<height-rise;v++)tiles[v][u]=hash(u,v)<.21?'F':'.'
      }
      for(const [u,v,w,h] of [[6,4,2,6],[9,12,4,3],[11,14,2,3],[4,17,3,4],[21,10,4,4],[24,12,3,3],[29,5,2,4],[26,18,3,3],[12,20,3,4]])fill(u,v,w,h,'T');
      for(let v=0;v<height;v++)fill(v<5||v>20?15:16,v,3,1,'W');
      fill(14,10,6,6,'W');
      fill(0,12,6,2,'=');fill(29,12,6,2,'=');
      for(const u of [5,29])fill(u,10,1,6,'=');
      fill(5,10,4,1,'=');fill(8,7,1,4,'=');
      fill(8,7,19,1,'=');fill(26,7,1,4,'=');fill(26,10,4,1,'=');
      fill(5,15,4,1,'=');fill(8,15,1,4,'=');fill(8,18,16,1,'=');
      fill(23,16,1,3,'=');fill(23,16,7,1,'=');fill(29,15,1,2,'=');
      for(const v of [7,18])fill(15,v,5,1,'d');
      for(const patch of [[2,6,4,4],[9,8,5,3],[20,4,5,3],[27,6,2,4],[6,16,4,4],[20,17,3,4]]){
        patches.push(patch);fill(...patch,',')
      }
      fill(30,16,3,5,'=');fill(26,21,7,1,'=');
      fill(13,12,1,3,'.');fill(19,11,1,2,'W');
      fill(23,13,1,3,'=');tiles[5][11]='T';
    }
    if(village){
      // The clinic has its own entrance on the eastern avenue.
      fill(27,8,5,4,'#');tiles[11][29]='D';
      doors.push({id:10,x:29,y:11})
    }
    // A pocket cave keeps its own coordinates. The main save always remembers
    // the safe landing outside, including when a battle ends inside the cave.
    if(cavern){
      doors.length=0;patches.length=0;
      fill(0,0,width,height,'T');fill(10,4,15,11,'.');
      fill(17,14,1,1,'d');
      for(const u of [13,17,21]){
        const top=(u+k)%3;
        fill(u,5+top,1,6,'T');
        fill(u+1,10-top,1,2,'W')
      }
      for(const patch of [[10,5,3,5],[22,5,3,5],[15,6,2,3],[19,6,2,3]]){patches.push(patch);fill(...patch,',')}
    }
    const walkable=(x,y)=>'.F=,dD'.includes(tiles[y]?.[x]||'!');
    const pos=m.position;
    const valid=!cavern&&pos?.district===k&&Number.isInteger(pos.x)&&Number.isInteger(pos.y)&&walkable(pos.x,pos.y)&&tiles[pos.y][pos.x]!=='D';
    let x=valid?pos.x:forest?1:17,y=cavern?13:valid?pos.y:forest?12:9,dir=valid&&Object.hasOwn(DIRS,pos.dir)?pos.dir:'down';
    let rustled=-500;
    let bx=walkable(x-1,y)&&x>1?x-1:x,by=y,step=null,path=[],last=0,frameNo=0,cameraX=0,cameraY=0,grass=0,paused=false;
    const held=new Set(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const remember=()=>{if(!cavern)m.position={district:k,x,y,dir}};
    remember();
    const goal=objective();
    if(!Array.isArray(m.services))m.services=[];
    const normalise=(a,n)=>Array.isArray(a)?[...new Set(a.filter(j=>Number.isInteger(j)&&j>=0&&j<n))]:[];
    m.fieldWins=normalise(m.fieldWins,28);
    m.trailMarks=normalise(m.trailMarks,65);
    page(region,
      '<div class="walk"><canvas tabindex="0" width="720" height="528" aria-label="Explore '+region+'. Walk with arrows or WASD, Shift to run, Enter to interact. Tap the ground to walk."></canvas>'+
      '<div class="walkHUD"><span id="terrain" role="status"></span><span>'+m.badges.length+'/8 badges</span></div></div>'+
      '<div class="walkRow"><div class="walkPad">'+['left','up','down','right'].map((a,i)=>'<button aria-label="Walk '+a+'" data-dir="'+a+'">'+['◂','▴','▾','▸'][i]+'</button>').join('')+'</div>'+
      btn('A · Talk',interact,'gold')+btn('🗺 Travel',map)+(cavern?btn('Exit cave',town):btn('Trail signs',trails))+'</div><small hidden></small>'+
      '<div class="trailMap"><img width="210" height="156" alt="Local map. Tap to walk. White marks your position, gold marks the guide.">'+
      '<div><b>'+goal+'</b>'+(c>=20?(leagueOpen()&&m.leagueRound<5?btn('Skyhigh League',()=>championship(),'gold'):btn('Mythical trail',mythHunt)):btn('Continue story',story))+'</div></div>');
    const canvas=d.querySelector('.walk canvas'),ctx=canvas.getContext('2d'),status=d.querySelector('#terrain');
    const updateHint=text=>{if(status.textContent!==text)status.textContent=text};
    const active=()=>d.open&&canvas.isConnected;
    canvas.focus({preventScroll:true});
    const npcs=cavern?[]:[{x:18,y:7,label:'!',fn:story},{x:13,y:14,label:'?',fn:side},{x:21,y:21,label:'★',fn:postcard}];
    if(forest){
      npcs.splice(0,npcs.length,
        {x:14,y:6,label:'!',hint:'Meet your rival',fn:story},
        {x:6,y:11,label:'?',hint:'Ask Fern about the forest',fn:()=>note('Fern · Follow the lanterns north across Copper Creek for a quiet walk. The southern bridge leads to the nesting grounds. Keep an eye out for a hidden box beyond the twin pines.')},
        {x:20,y:8,label:'+',hint:'Visit the forest medic',fn:healCentre})
    }
    if(!cavern&&k>0){
      npcs.push({x:16,y:7,label:m.landmarks.includes(k)?'✓':'◆',hint:landmarks[k][0],fn:()=>localRescue(k)});
      if(k===12&&leagueOpen())npcs.push({x:19,y:6,label:'Cup',hint:'Skyhigh League',fn:()=>championship()})
    }
    if(!forest&&!cavern&&c>=20)Object.assign(npcs[0],{fn:mythStep,label:'∞',hint:'Ask about the Mythical trail'});
    const spots=forest?[
      [14,12,'Fish','Fish in Copper Creek'],[29,20,'Dig','Dig near the pines'],
      [11,5,'Fruit','Shake a copper tree'],[31,13,'Bin','Sort recycling'],[23,12,'Cave','Enter the hillside cave']
    ]:[
      [lake+1,21,'Fish','Cast a line'],[15,11,'Dig','Dig for tracks'],
      [k===6||k===7||k===12?16:7,k===6||k===7||k===12?15:9,'Fruit','Shake the tree'],
      [21,7,'Bin','Sort recycling'],[k%2?25:9,15,'Cave','Explore the grotto']
    ];
    if(!cavern)spots.forEach(([a,b,label,hint],id)=>{
      npcs.push({x:a,y:b,label,hint,spot:true,fn:()=>explore(id)})
    });
    function explore(id){
      const key=k*5+id;
      if(!forest&&!m.trailMarks.includes(key))m.trailMarks.push(key);
      if(id===4)return streets(true);
      const type=['Fishing hole','Buried tracks','Fruit tree','Recycling bin'][id];
      const r=rand(3),chances=[79,9,29,49],who=chances[id]+(k+3*r)%10;
      const clues=[
        ['Pick the lure with '+(r+1)+' bright spots.',['🔵','🟢🟢','🟠🟠🟠']],
        ['Follow the trail of '+(r+2)+' paw prints.',['••','•••','••••']],
        ['A creature is hiding under the '+['red','green','purple'][r]+' fruit.',['🍎','🍏','🍇']],
        ['Find the '+['paper','glass','aluminium'][r]+' item.',['Newspaper','Jam jar','Drink can']]
      ];
      const [clue,choices]=clues[id];
      function look(retry=false){
        page(type,'<article>'+clue+(retry?'<p>Look carefully and have another try.</p>':'')+'</article>'+
          list(choices,(s,j)=>btn(s,()=>{
            if(j!==r)return look(true);
            m.cooldown=4;persist();wild(who,rollVariant())
          }))+btn('Leave',town))
      }
      look()
    }
    function paintSpot(n,bob){
      const a=n.x*16,b=n.y*16;
      const box=(col,u,v,w,h)=>rect(ctx,col,a+u,b+v,w,h);
      if(n.label==='Fish'){
        box('#ccefff',1,10,14,1);box('#fff',5,5+bob,6,5);box('#fa433c',5,3+bob,6,4)
      }else if(n.label==='Bin'){
        box('#192f3c',2,2,12,13);box('#258653',3,3,10,11);box('#93edaa',1,1,14,3);box('#fff',6,6,4,4)
      }else if(n.label==='Dig'){
        box('#76422a',1,6,14,7);box('#b67643',4,3,8,6);
        for(let i=0;i<2;i++)for(let j=0;j<4;j++)box('#ffe684',5+(i?j:3-j)*2,5+j*2,2,2)
      }else if(n.label==='Fruit'){
        for(let j=0;j<3;j++)orb(ctx,'#ff533a',a+3+5*j,b+3+j%2*4,2.4)
      }else if(n.label==='Cave'){
        box('#444158',-1,2,18,14);box('#746987',1,0,14,5);
        box('#151429',3,6,10,10);box('#9df7ff',3,3,2,5);box('#86d4ff',13,5,2,4)
      }
      label(ctx,n.label,a+8,b-3+bob,'#adffba')
    }
    const rivals=['Kit','Sam','Pia','Noah','Ali','Finn','Tilly','Ollie','Ren','Max','Tess','Zoe','Ari'];
    const patrols=[];
    if(!cavern)for(let j=0;j<2;j++){
      const index=forest?26+j:k*2+j;
      const name=forest?['Gum','Hazel'][j]:rivals[(k+6*j)%13],id=forest?[32,70][j]:9+(k*8+3*j+1)%101;
      const done=m.fieldWins.includes(index);
      const n={x:j?26:8,y:j?14:7,left:j?22:4,sign:1,next:0,label:done?'✓':'VS',hint:'Challenge '+name,fn:()=>{
        page('Trainer '+name,sprite(id,null)+'<article>Fancy a friendly match against '+names[id]+'? '+(done?'Ready for a rematch?':'Earn $20 for your first win.')+'</article>'+
          btn('Battle',()=>battle(id,()=>{
            if(!done){m.fieldWins.push(index);m.cash+=2000;receipt('Trainer '+name,2000)}
            note('Good match! '+(done?'':'You earned $20. ')+m.fieldWins.length+' / 28 trainers defeated.')
          },false,name),'gold')+btn('Later',town))
      }};
      if(forest)Object.assign(n,{x:j?25:11,y:j?15:6,left:j?21:9});
      patrols.push(n);npcs.push(n)
    }
    function patrol(now){
      if(reduced||path.length||step||held.size)return;
      for(const n of patrols){
        if(now<n.next||Math.abs(x-n.x)+Math.abs(y-n.y)<=2)continue;
        n.next=now+1200;
        const a=n.x+n.sign;
        if(forest&&a===14||a<n.left||a>n.left+6||!walkable(a,n.y)||npcAt(a,n.y))n.sign*=-1;
        else n.x=a
      }
    }
    function trails(){
      page('Trail signs','<article>'+goal+'</article>'+
        '<p>'+m.trailMarks.length+' / 65 sites visited · '+m.fieldWins.length+' / 28 trainers defeated</p>'+
        (k>0&&!cavern?btn('◆ '+landmarks[k][0],()=>streets(false,5),'gold'):'')+
        '<p>Choose a trail to walk there. A sparkle marks a rare visitor. Step onto it for an encounter.</p>'+
        list(spots,([a,b,name,hint],id)=>btn((m.trailMarks.includes(k*5+id)?'✓ ':'')+hint,()=>streets(false,id)))+
        btn('Return',town))
    }

    const npcAt=(u,v)=>npcs.find(n=>n.x===u&&n.y===v);
    const doorAt=(u,v)=>doors.find(n=>n.x===u&&n.y===v);
    const nearby=()=>npcAt(x+DIRS[dir][0],y+DIRS[dir][1])||npcs.find(n=>Math.abs(n.x-x)+Math.abs(n.y-y)===1);
    function enterDoor(b){
      if(b.id===10){x=b.x;y=b.y+1;dir='down';remember();return healCentre()}
      if(!knownService(b.id))(m.services ||= []).push(b.id);
      x=b.x;y=b.y+1;dir='down';remember();
      visitRoom(b.id,labels[b.id],actions[b.id]);
    }
    function interact(){
      if(paused||step)return;
      if(nearby()?.spot)return nearby().fn();
      const b=doorAt(x,y-1);
      if(b)return enterDoor(b);
      if(nearby())return nearby().fn();
      if(cavern&&x===17&&y>=13)return town();
      if(!forest&&!cavern&&(y===12||y===13))return map();
      updateHint('Walk up to a door or someone with a ! or ?')
    }
    const buddies=new Map();
    function icon(id,isBuddy=false,v=0){
      const key=isBuddy?'lead':id+'-'+v;
      if(!buddies.has(key)){
        const image=new Image();
        image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sprite(id,isBuddy?undefined:null,isBuddy?undefined:v).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="96" height="86" '));
        buddies.set(key,image)
      }
      return buddies.get(key)
    }
    const swarm=outbreak();
    const activeSwarm=swarm&&swarm.district===k&&!forest&&!cavern;
    const woodland=forestIDs;
    const resident=n=>{
      if(activeSwarm&&rand(2)===0)return swarm.id;
      const local=forest?woodland:districtIDs(k);
      // Rain and night favour different residents without excluding the others.
      if(weather()!=='Clear'&&rand(4)===1)return local[weather()==='Rain'?6:7];
      return local[n%local.length];
    };
    const fieldVariant=()=>activeSwarm?Math.max(rollVariant(),rollVariant()):rollVariant();
    const roam=patches.slice(0,6).map(([u,v,w,h],i)=>({
      x:u+(i%2?1:w-2),y:v+1,u,v,w,h,id:cavern?99+(k+i)%11:resident((i+rand(3))%8),variant:fieldVariant(),next:1400+i*330
    }));
    const treasure=forest?{x:30,y:20}:{x:lake===4?30:4,y:23};
    const chestHere=()=>!cavern&&(forest?!m.copperCache:!m.finds.includes(k));
    function encounter(id,now,variant=fieldVariant()){
      paused=true;held.clear();path=[];m.cooldown=4;remember();persist();
      updateHint('Something is moving in the grass!');
      if(audio)tone(51,.12,.045,'triangle');
      draw(now);
      setTimeout(()=>{if(active())wild(id,variant)},reduced?0:360);
    }
    function arrive(now){
      eggStep();
      remember();
      const b=doorAt(x,y);
      if(b)return enterDoor(b);
      if(cavern&&y===14&&x===17)return town();
      if(x===0||x===width-1){
        const left=x===0;
        m.forest=!forest&&((k===0&&!left)||(k===1&&left));
        m.district=m.forest?0:forest?(left?0:1):exits[left?0:1];m.position={district:m.district,x:left?width-2:1,y,dir};
        return town()
      }
      if(chestHere()&&x===treasure.x&&y===treasure.y){
        if(forest){
          m.copperCache=true;m.cash+=5000;receipt('Copper Creek cache',5000);
          return note('A copper box! You found $50 hidden among the pines.')
        }
        m.finds.push(k);m.cash+=2500;receipt('Hidden city cache',2500);
        return note('You found the '+districts[k]+' cache! $25 earned · '+m.finds.length+' / 13 discovered.')
      }
      if(m.cooldown>0)m.cooldown--;
      if(tiles[y][x]===',')rustled=now;
      if(tiles[y][x]===','){
        grass++;
        const friend=roam.find(a=>a.x===x&&a.y===y);
        if(friend?.targeted||!m.cooldown&&(friend||grass>=9||Math.random()<.16))return encounter(friend?.id??(!m.caught||rand(10)?resident(rand(8)):rand(3)*3),now,friend?.variant)
      }
      if(frameNo%8===0)persist()
    }
    // Breadth-first routes let a tap go around walls and ponds. A door
    // only terminates a route when explicitly chosen.
    function navigate(tx,ty){
      if(paused)return;
      if(!step)last=performance.now();
      const b=doors.find(n=>Math.abs(n.x-tx)<=2&&ty<=n.y&&ty>=n.y-3);
      if(b){tx=b.x;ty=b.y}
      const npc=npcAt(tx,ty);
      const sighting=roam.find(a=>a.x===tx&&a.y===ty);
      if(sighting){sighting.next=performance.now()+12000;sighting.targeted=true}
      const sx=step?.x??x,sy=step?.y??y;
      const queue=[[sx,sy,[]]],seen=new Set([sy*width+sx]);
      for(let i=0;i<queue.length;i++){
        const [u,v,route]=queue[i];
        if(npc?Math.abs(tx-u)+Math.abs(ty-v)===1:u===tx&&v===ty){
          path=route;if(npc)path.push(npc.fn);return
        }
        for(const [direction,[dx,dy]] of Object.entries(DIRS)){
          const a=u+dx,h=v+dy,key=h*width+a;
          if(seen.has(key)||!walkable(a,h)||npcAt(a,h))continue;
          if((b||npc||forest&&tiles[ty]?.[tx]!==',')&&tiles[sy][sx]!==','&&tiles[h][a]===',')continue;
          if((tiles[h][a]==='D'||a===0||a===width-1)&&(a!==tx||h!==ty))continue;
          seen.add(key);queue.push([a,h,route.concat(direction)])
        }
      }
      path=[];updateHint('Try the path around it.')
    }
    canvas.onpointerdown=e=>{
      canvas.focus({preventScroll:true});held.clear();
      const r=canvas.getBoundingClientRect();
      navigate(Math.floor(cameraX+(e.clientX-r.left)*cols/r.width),Math.floor(cameraY+(e.clientY-r.top)*rows/r.height))
    };
    canvas.onkeydown=e=>{
      if(e.key==='m'||e.key==='M'){e.preventDefault();if(!e.repeat)startMenu();return}
      const key=KEYMAP[e.key];
      if(key||e.key==='Shift'){
        e.preventDefault();if(!e.repeat){path=key&&!step?[key]:[];held.add(e.key)}
      }else if(['Enter',' ','z','Z'].includes(e.key)){e.preventDefault();if(!e.repeat)interact()}
    };
    canvas.onkeyup=e=>held.delete(e.key);
    canvas.onblur=()=>{held.clear();path=[]};
    for(const button of d.querySelectorAll('[data-dir]')){
      const direction=button.dataset.dir,code='Arrow'+direction[0].toUpperCase()+direction.slice(1);
      button.onpointerdown=e=>{
        e.preventDefault();canvas.focus({preventScroll:true});button.setPointerCapture(e.pointerId);
        held.add(code);path=[direction]
      };
      button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>held.delete(code);
      button.onclick=e=>{if(!e.detail){canvas.focus({preventScroll:true});path=[direction]}}
    }
    function advance(dt,now){
      // A tapped route may span several tiles between paints. Process arrivals
      // in order, stopping immediately on a door, battle or scene change.
      const duration=held.has('Shift')?82:m.car?100:155;
      let remaining=Math.min(dt,path.length&&!held.size?750:duration);
      while(remaining>0&&active()&&!paused){
        if(!step){
          const next=path.shift()||Array.from(held).reverse().map(key=>KEYMAP[key]).find(Boolean);
          if(typeof next==='function')return next();
          if(!next)return;
          dir=next;
          const [dx,dy]=DIRS[dir],u=x+dx,v=y+dy;
          if(!walkable(u,v)||npcAt(u,v))return;
          step={x:u,y:v,t:0};frameNo++
        }
        const needed=(1-step.t)*duration;
        if(remaining<needed){step.t+=remaining/duration;return}
        remaining-=needed;
        bx=x;by=y;x=step.x;y=step.y;step=null;
        arrive(now)
      }
    }
    function rect(c,fill,a,b,w,h){c.fillStyle=fill;c.fillRect(a,b,w,h)}
    function orb(c,fill,a,b,r){c.fillStyle=fill;c.beginPath();c.arc(a,b,r,0,2*Math.PI);c.fill()}
    function person(px,py,t,shirt,skin){
      rect(ctx,'#0b1b4488',px-9,py-2,18,5);
      for(const sign of [-1,1])rect(ctx,'#202c46',px+sign*4-2,py-8+sign*Math.sin(t/80)*2,5,9);
      rect(ctx,shirt,px-7,py-18,14,13);orb(ctx,skin,px,py-22,8);
      rect(ctx,'#46243f',px-8,py-30,16,6);rect(ctx,'#38243b',px-4,py-22,2,3);rect(ctx,'#38243b',px+3,py-22,2,3)
    }
    function vehicle(px,py,type,colour,flip=false){
      ctx.save();ctx.translate(px,py);ctx.scale(flip?-1:1,1);
      const r=(...args)=>rect(ctx,...args);
      r('#14284688',-20,4,41,6);
      if(type===1||type===2||type===3){
        r(colour,-14,0,30,4);r(colour,12,-10,3,11);
        for(const u of [-12,12])orb(ctx,'#1c2342',u,5,type===1?7:4);
        person(0,0,0,colour,'#efbd8c')
      }else{
        r('#16203c',-24,-9,48,15);r(colour,-22,-9,44,12);r('#16203c',-14,-18,26,10);r('#b1e7fb',-11,-16,19,7);
        r('#fff699',17,-5,5,4);r('#fc6562',-22,-5,5,4);
        if(type<6){
          for(const u of [-14,14]){orb(ctx,'#172441',u,4,6);orb(ctx,'#bbc9da',u,4,3)}
          if(type===5)r(colour,-24,-14,11,5)
        }else if(type===6){r('#203145',-1,-23,3,6);r('#24304f',-24,-24,48,3)}
        else if(type===7)r('#fff',-20,2,40,5);
        else if(type===8){r('#ecf7ff',-8,-23,8,37);r(colour,-22,-18,6,10)}
        else {for(let u=-19;u<21;u+=8)orb(ctx,'#bdfda8',u,0,2)}
      }
      ctx.restore()
    }
    const bg=document.createElement('canvas');
    const density=2;
    bg.width=width*16*density;bg.height=height*16*density;
    const g=bg.getContext('2d');g.scale(density,density);
    function label(context,text,u,v,colour='#fff'){
      context.save();context.font='bold 6px sans-serif';context.textAlign='center';
      const w=context.measureText(text).width+5;
      context.fillStyle='#172340';context.fillRect(u-w/2,v-7,w,10);
      context.fillStyle=colour;context.fillText(text,u,v);
      context.restore()
    }
    // Local materials: façade, eaves, lamp light, paving. The same swatches
    // carry through to the paths, shopfronts and animated landmark.
    const material=cavern?null:[
      null,
      ['#fcce7d','#e84e63','#fff3c9','#dea670'],
      ['#faefd1','#34577c','#fccc4f','#a2bdc6'],
      ['#fe9658','#a93556','#ffe38b','#d97654'],
      ['#848b99','#c85a31','#ffd041','#c4b590'],
      ['#975838','#23785e','#c4e970','#c9995e'],
      ['#faf3e2','#14688d','#ff5843','#b6875e'],
      ['#312663','#df4cc2','#67faff','#50447d'],
      ['#9ae7e5','#216082','#68ffe1','#699ba7'],
      ['#faf1e1','#a35283','#ffcd60','#e3bfc0'],
      ['#554767','#282746','#ff934d','#66536e'],
      ['#282c42','#b2781b','#ffe684','#61475b'],
      ['#b3edff','#526ac7','#fff9d8','#b5c8eb']
    ][k];
    function pave(u,v,tile){
      const [wall,roof,light,paving]=material;
      const B=(color,x,y,w,h)=>rect(g,color,u*16+x,v*16+y,w,h);
      if(tile==='='){
        B(paving,0,0,16,16);
        if(k===6||k===5){
          for(let j=0;j<16;j+=4){B('#50283480',0,j,16,1);B('#fff4',2,j+1,12,1)}
        }else{
          B('#18233133',0,0,16,1);B('#18233133',0,0,1,16);
          B('#fff4',1,1,14,1);B('#fff3',1,1,1,14);
          if([7,8,10,11].includes(k)){
            B(light,0,7,16,1);B(roof,6,6,4,4);B(light,7,7,2,2)
          }else if(k===3||k===1){
            for(let j=0;j<2;j++)B((j+v+u)%2?'#fff2':'#0001',8*j,8*j,8,8)
          }else if(k===12)B('#ffffffa6',6,6,4,4);
        }
      }
      if(tile==='T'&&[4,7,8,10,11,12].includes(k)){
        B(roof,0,0,16,16);
        for(let n=0;n<3;n++){
          const sz=4+n*2;
          B(k===12?'#fff':wall,1+n*5,14-sz,4,sz);
          B(light,1+n*5,14-sz,4,2)
        }
        B('#050a2c65',0,14,16,2)
      }
      if(tile==='.'||tile==='F'){
        B(paving+'55',0,0,16,16);
        if([7,8,10,11,12].includes(k))B(roof+'a8',0,0,16,16);
        if(u%3===0&&v%2===0){B(light,6,7,4,1);B(light,7,6,1,3)}
      }
    }
    function facade(b){
      const [wall,roof,light]=material,X=b.x*16+8,Y=(b.y-3)*16;
      const glass=[7,8,10,11].includes(k)?'#1c2143':'#69bde3';
      const dark='#1c213a',B=(color,x,y,w,h)=>rect(g,color,X+x,Y+y,w,h);
      const pill=(x,y,r,color)=>orb(g,color,X+x,Y+y,r);
      B('#15213d44',-38,8,82,60); B(dark,-40,4,80,60); B(wall,-39,6,78,56);
      B('#0002',-39,54,78,7);B(dark,-10,42,20,21);
      for(const x of [-35,-22,12,25]){
        B(dark,x,33,11,19);B(glass,x+1,34,9,17);
        B('#ffffff80',x+2,35,2,9);B('#ffffff66',x+5,35,1,4);
        B(roof,x+5,33,1,19);B(roof,x,41,11,1);
        B(roof,x-1,52,13,2);
        if([7,8,10,11].includes(k))B(light,x+2,46,7,2)
      }
      B(roof,-40,4,80,23);B(light,-39,5,78,2);
      if(k===1||k===3){
        for(let j=0;j<14;j++){
          const band=j%2?light:roof;
          const drop=3+Math.abs(j-6.5)*.5;
          B(band,-42+j*6,20,6,drop+5);pill(-39+j*6,25+drop,3,band)
        }
        for(const x of [-27,26]){
          B('#934731',x-8,53,17,9);B('#ffc274',x-7,56,15,2);
          for(let j=-1;j<=1;j++)pill(x+j*5,53,3,[light,'#72c652','#fd604a'][j+1])
        }
      }else if(k===2||k===9||k===11){
        for(const x of [-39,-11,7,35]){
          B(roof,x,27,5,34);B(light,x,27,3,34);B(light,x-1,27,7,3);B(light,x-1,59,7,3)
        }
        for(let j=0;j<5;j++)B(light,-42+j*7,10-j*2,84-14*j,2);
        B(light,-42,25,84,2);
        if(k===9)for(const x of [-31,31]){
          pill(x,13,10,'#843668');pill(x,11,8,roof);pill(x-3,9,3,'#ffbac3');B(light,x-1,0,2,5)
        }
      }else if(k===4||k===10){
        for(let i=-40;i<40;i+=8){
          B('#0003',i,5,2,21);B(light,i,24,4,4);B(dark,i+4,24,4,4)
        }
        for(const x of [-39,35]){B(dark,x,4,4,60);for(let i=8;i<60;i+=10)B(light,x+1,i,2,2)}
      }else if(k===5||k===6){
        for(let j=0;j<5;j++)B(roof,-43+j*4,24-j*5,86-j*8,6);
        for(let j=0;j<5;j++)B('#ffffff33',-43+j*4,24-j*5,86-j*8,1);
        for(const x of [-34,34]){
          if(k===5)for(let j=0;j<6;j++){pill(x+(j%2)*4,23+j*4,4,j%2?'#5dae57':'#40834f');pill(x,22+j*4,1,light)}
          else {pill(x,21,6,light);pill(x,21,3,'#fff');pill(x,21,2,dark)}
        }
      }else{
        for(let j=0;j<4;j++)B(roof,-42+3*j,23-j*7,84-6*j,8);
        for(let j=0;j<4;j++)B(light,-42+3*j,27-j*7,84-6*j,1);
        for(const x of [-39,36])B(light,x,31,3,32)
      }
      label(g,labels[b.id],X,Y+18,light)
    }
    function landmark(time){
      const [wall,roof,light]=material;
      // Hand-drawn details sit on either side of the central doorway,
      // leaving the NPC lane immediately below it free.
      const B=(color,x,y,w,h)=>rect(ctx,color,336+x,32+y,w,h);
      const O=(color,x,y,r)=>orb(ctx,color,336+x,32+y,r);
      const line=(colour,x,y,a,b,w=1)=>{
        ctx.strokeStyle=colour;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x+336,y+32);ctx.lineTo(a+336,b+32);ctx.stroke()
      };
      const ink='#18203a',wave=Math.sin(time/560);
      B('#17213255',-13,55,28,5);
      if(k===1||k===3){
        for(const side of [0,-112]){
          B(ink,side-2,18,4,40);
          for(let j=0;j<3;j++){
            const x=side+wave*(3-j),y=11+14*j;
            if(k===3){
              O('#fff58953',x,y,11);O(roof,x,y,8);B(light,x-2,y-6,4,12);B(ink,x-4,y-8,8,2)
            }else{
              B(ink,x-10,y-6,20,13);B(j===1?roof:light,x-9,y-5,18,11);O(ink,x-5,y,2);B(ink,x,y-2,7,1);B(ink,x,y+1,5,1)
            }
          }
        }
      }
      if(k===2){
        B(roof,-9,21,18,37);B(wall,-6,21,12,35);B(ink,-13,53,26,6);
        O(ink,0,21,17);O(light,0,21,15);O('#fff9e2',0,21,13);
        for(let a=0;a<6.2;a+=Math.PI/6)O(ink,11*Math.sin(a),21+11*Math.cos(a),.8);
        line(ink,0,21,6,24,2);line(ink,0,21,9*Math.sin(time/2000),21-9*Math.cos(time/2000),1.8)
      }
      if(k===4){
        B(ink,-6,5,12,54);B(light,-4,5,8,52);
        for(let j=5;j<48;j+=8)line(roof,-4,j,4,j+8,2);
        B(ink,-19,6,58,8);B(light,-19,7,58,5);
        line(ink,21,12,21,29+wave*7,1);
        B(roof,14,27+wave*7,16,9);B(light,16,28+wave*7,12,2)
      }
      if(k===5){
        B('#562833',-5,25,10,34);B('#a05632',-4,25,4,32);
        for(let j=0;j<6;j++){
          const x=Math.sin(j)*12+2*wave,y=20+Math.cos(j)*10;
          O('#14684d',x,y,11);O('#45a55b',x,y-3,10);O('#9dcd56',x-2,y-5,6)
        }
      }
      if(k===6){
        for(let j=0;j<6;j++)B(j%2?wall:light,-12+j,51-j*7,24-j*2,7);
        B(roof,-10,3,20,14);B('#fffd96',-6,6,12,8);
        line('#ffff9266',0,10,55*Math.cos(time/1200),10+12*wave,7)
      }
      if(k===7){
        line(wall,-14,58,0,26,4);line(wall,14,58,0,26,4);
        O(roof,0,26,23);O(wall,0,26,21);
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4+time/4400,x=22*Math.cos(a),y=26+22*Math.sin(a);
          line(roof,0,26,x,y);O(j%2?light:'#ffea58',x,y,4);B(ink,x-2,y-1,4,2)
        }
        O(light,0,26,5)
      }
      if(k===8){
        B(roof,-6,26,12,31);O(ink,0,25,16);O(light,0,25,10);
        for(let j=0;j<3;j++){
          const a=time/700+j*2.09;O('#fc70b0',18*Math.sin(a),25+18*Math.cos(a),3)
        }
      }
      if(k===9||k===11){
        for(let j=0;j<6;j++)B(j%2?light:roof,-14+j*2,54-j*8,28-j*4,6);
        O(light,0,10,6+wave);O('#fff',-2,8,2)
      }
      if(k===10){
        B(ink,-14,15,28,41);O(ink,0,15,14);B(light,-12,42,24,8);
        B('#b23223',-5,5,10,8);B(wave>0?light:wall,-4,17,8,5);
        for(let j=0;j<3;j++)B('#eee',-8+j*6,28,3,6)
      }
      if(k===12){
        B(roof,-6,17,12,40);B(wall,-4,19,8,38);
        B(ink,-15,9,30,14);B('#78dbff',-14,10,28,11);
        for(let j=-9;j<11;j+=6)B(roof,j,10,2,11);
        B(roof,-1,2,2,7);O(wave>0?'#ff6246':light,0,3,2)
      }
    }

    tiles.forEach((line,v)=>line.forEach((tile,u)=>{
      const variant=Math.floor(hash(u+k,v)*4)%4;
      const base=tile==='T'?treeTile(floor,variant):tile==='='?pathTile(variant,0,floor):groundTile(floor,variant);
      g.drawImage(base,u*16,v*16,16,16);
      if(forest){
        const ox=u*16,oy=v*16;
        const block=(col,a,b,w,h)=>rect(g,col,ox+a,oy+b,w,h);
        if(tile==='T'){
          block('#224f40',0,0,16,16);
          block('#542a27',6,9,5,7);block('#a24d2d',7,9,2,6);
          const copper=hash(u+3,v+5)>.25;
          const tones=copper?['#703137','#be452b','#e9712c','#ffc453']:['#173e3d','#22605a','#339263','#88c857'];
          for(let z=0;z<3;z++){
            const dy=z*4;
            block(tones[0],0,dy+3,16,3);block(tones[0],2,dy,12,5);
            block(tones[1],1,dy+2,14,3);block(tones[1],4,dy,8,3);
            block(tones[2],3,dy+1,6+variant,3);block(tones[3],3+variant,dy+1,3,1)
          }
          block(tones[0],0,0,16,2);block(tones[1],5,0,6,3);block(tones[2],6,0,3,2)
        }else if(tile==='d'){
          block('#53352c',0,0,16,16);
          for(let j=0;j<16;j+=4){block('#c97139',j,1,3,14);block('#f5bb61',j,1,1,12)}
          for(const a of [0,13]){block('#9f482f',0,a,16,2);block('#ffba64',0,a,16,1);block('#5f352c',3,a,2,3)}
        }else if(tile!=='W'){
          block('#eda33c40',0,0,16,16);
          for(let j=1;j<=3;j++)block(j===1?'#ffca4a':'#bc5f32',Math.floor(hash(u+j,v)*14),Math.floor(hash(u,v+j)*15),2,1)
        }
      }

      if(material)pave(u,v,tile);
      if(tile===',')g.drawImage(tallGrass(),u*16,v*16,16,16);
      if(!forest&&tile==='d')paintTile(g,'d',u,v,0);
      if(tile==='F')for(let j=0;j<3;j++){
        const xx=u*16+3+j*5,yy=v*16+3+(j*7+variant)%10;
        g.fillStyle='#337544';g.fillRect(xx,yy,1,4);
        g.fillStyle=['#fff6b4','#ffa5bf','#fff'][j];g.fillRect(xx-1,yy-1,3,2)
      }
      if(material&&tile===',')rect(g,material[1]+'36',u*16,v*16,16,16);
      if(!forest&&!cavern&&(v===12||v===13)){
        g.fillStyle='#4a5570';g.fillRect(u*16,v*16,16,16);
        g.fillStyle='#ffe493';g.fillRect(u*16,v*16+(v===12?15:0),9,1);
        if([3,17,31].includes(u))for(let j=1;j<16;j+=4){g.fillStyle='#eee9cf';g.fillRect(u*16+1,v*16+j,14,2)}
      }
    }));
    const palette=['#329bb6','#ce5541','#599553','#b06bc1','#477bd2','#339475','#db8251','#5c648a','#c54870','#387799'];
    palette.push('#d24355');
    const windowCount=WINDOWS.length;
    for(const b of doors){
      if(material)facade(b);
      else       paintBuilding(g,{kind:'city',id:'metro'+b.id,x:b.x-2,y:b.y-3,w:5,h:4,doorOff:2,roof:palette[(b.id+k)%10],label:labels[b.id]});
      const u=b.x*16,v=b.y*16;
      g.fillStyle='#573831';g.fillRect(u,v-3,16,19);g.fillStyle='#a25d36';g.fillRect(u+2,v-1,12,16);
      g.fillStyle='#a6e1ef';g.fillRect(u+3,v,10,6);g.fillStyle='#ffee93';g.fillRect(u+11,v+8,2,2);
      g.fillStyle='#ad3947';g.fillRect(u-1,v+15,18,3)
    }
    if(village){
      for(const {id,x:a,y:b} of doors){
        const X=a*16+8,Y=b*16;
        const block=(col,u,v,w,h)=>rect(g,col,X+u,Y+v,w,h);
        for(const s of [-1,1]){
          block('#7b493a',s*32-4,8,9,7);block('#d58853',s*32-3,10,7,4);
          orb(g,'#3b7d46',X+s*32,Y+6,5);
          for(let j=-3;j<=3;j+=3)orb(g,j?'#ffdd69':'#ff8379',X+s*32+j,Y+4+Math.abs(j),1.6)
        }
        if(id===10){
          block('#faeef2',-13,-32,26,16);block('#d22a56',-3,-32,6,16);block('#d22a56',-9,-27,18,6)
        }else if([1,6,8].includes(id)){
          for(let j=-40;j<40;j+=5){const col=(j/5)%2?'#ffedcf':palette[id];block(col,j,-20,5,6);orb(g,col,X+j+2.5,Y-14,2.5)}
        }else if([3,0].includes(id)){
          for(const n of [-28,28]){block('#fdebce',n-3,-14,6,30);block('#d6b487',n+1,-14,2,30);block('#aa845f',n-5,-14,10,3)}
          orb(g,'#513839',X,Y-20,8);orb(g,'#ffefc1',X,Y-20,6);block('#372845',-1,-24,1,5);block('#372845',0,-20,4,1)
        }else{
          block('#582f32',25,-54,9,13);block('#9a4933',26,-54,6,13);block('#e29863',24,-54,11,3)
        }
      }
      for(const [u,v] of [[14,7],[20,7],[1,11],[12,11],[24,11],[30,15],[6,21],[26,21]]){
        const a=u*16+8,b=v*16+14;
        rect(g,'#364157',a-1,b-16,2,16);rect(g,'#364157',a-3,b-3,6,3);
        orb(g,'#ffca6d55',a,b-17,9);orb(g,'#49374a',a,b-17,5);orb(g,'#ffec9e',a,b-17,4);orb(g,'#fffad8',a-1,b-18,2)
      }
    }
    if(forest){
      for(const [u,v] of [[5,9],[8,6],[13,7],[21,7],[25,9],[29,11]]){
        const a=u*16+8,b=v*16;
        rect(g,'#46223c',a-1,b-5,2,14);rect(g,'#46223c',a-4,b-5,8,8);
        rect(g,'#ffad34',a-3,b-4,6,6);rect(g,'#fff8b4',a-1,b-3,2,4)
      }
      label(g,'Copper Creek',278,162,'#ffdd91')
    }

    WINDOWS.length=windowCount;
    if(!cavern)label(g,'◀ '+(forest?districts[0]:k===1?'Copperwood':districts[exits[0]]),52,193);
    if(!cavern)label(g,(forest?districts[1]:village?'Copperwood':districts[exits[1]])+' ▶',width*16-52,193);
    const mini=d.querySelector('.trailMap img'),chart=document.createElement('canvas');
    chart.width=210;chart.height=156;
    const mg=chart.getContext('2d');
    let lastCell=-1;
    mini.style.touchAction='none';
    mini.ondragstart=()=>false;
    mini.onpointerdown=event=>{
      event.preventDefault();
      const r=mini.getBoundingClientRect();
      canvas.focus({preventScroll:true});held.clear();
      navigate(Math.floor((event.clientX-r.left)*width/r.width),Math.floor((event.clientY-r.top)*height/r.height))
    };
    function minimap(){
      const cell=y*width+x;
      if(cell===lastCell)return;
      lastCell=cell;
      const colours={T:forest?'#784637':'#25584d',W:'#368fb6','#':'#74727f',D:'#ffefa0','=':'#f6d78b',d:'#c1934c',',':'#58a466'};
      tiles.forEach((row,b)=>row.forEach((tile,a)=>rect(mg,colours[tile]||'#90c490',6*a,6*b,6,6)));
      for(const door of doors){
        const a=door.x*6+3,b=door.y*6-6;
        rect(mg,palette[door.id],a-13,b-9,26,14);
        if(door.id===10){rect(mg,'white',a-6,b-4,12,4);rect(mg,'white',a-2,b-8,4,12)}
      }
      if(!cavern&&k>0){
        mg.fillStyle=m.landmarks.includes(k)?'#95ffce':'#fff5cb';
        mg.fillRect(16*6,7*6,6,6);
      }
      if(npcs[0]){orb(mg,'#462145',npcs[0].x*6+3,npcs[0].y*6+3,8);orb(mg,'#ffd635',npcs[0].x*6+3,npcs[0].y*6+3,5)}
      if(chestHere())rect(mg,'#6a372a',treasure.x*6,treasure.y*6,7,7);
      orb(mg,'#162340',x*6+3,y*6+3,8);orb(mg,'white',x*6+3,y*6+3,5);mini.src=chart.toDataURL();
    }

    const stride=(a,b,t)=>a+(b-a)*t;
    const colours=['orange','pink','green'];
    const friends=colours.map(colour=>trainerCanvas('down',0,colour));
    function draw(now){
      const t=step?.t||0,px=stride(x,step?.x??x,t),py=stride(y,step?.y??y,t);
      const ux=stride(bx,x,t),uy=stride(by,y,t);
      cameraX=Math.max(0,Math.min(width-cols,px-7));
      cameraY=Math.max(0,Math.min(height-rows,py-5-Math.max(0,Math.min(2,11-py))));
      ctx.setTransform(3,0,0,3,-Math.round(cameraX*48),-Math.round(cameraY*48));
      minimap();
      ctx.drawImage(bg,0,0,width*16,height*16);
      for(let j=0;j<height;j++)for(let i=0;i<width;i++){
        if(tiles[j][i]==='W')ctx.drawImage(waterTile(Math.floor(now/500)%2,hash(i,j)<.16),i*16,j*16,16,16)
      }
      if(forest){
        ctx.fillStyle='#ffbe3918';ctx.fillRect(cameraX*16,cameraY*16,240,176);
        const time=reduced?0:now;
        for(let a=0;a<4;a++){
          const baseX=cameraX*16+a*82+6*Math.cos(a+time/1700),baseY=cameraY*16;
          ctx.fillStyle='#ffec9430';ctx.beginPath();ctx.moveTo(baseX,baseY);ctx.lineTo(baseX+20,baseY);
          ctx.lineTo(baseX-50,baseY+176);ctx.lineTo(baseX-99,baseY+176);ctx.fill()
        }
        for(let n=0;n<44;n++){
          const ax=cameraX*16+(n*71+time/93+5*Math.sin(n+time/800))%240;
          const ay=cameraY*16+(n*37+time/120)%176;
          rect(ctx,['#ffc963','#f47729','#ffe5a0'][n%3],ax,ay,2+Math.sin(time/100+n),1.3)
        }
        for(const [u,v] of [[5,9],[8,6],[13,7],[21,7],[25,9],[29,11]]){
          orb(ctx,'#ffce5244',u*16+8,v*16,8+Math.sin(time/250+u))
        }
      }

      if(cavern||weather()==='Sunset'||k===10){
        ctx.fillStyle='#30246542';ctx.fillRect(0,0,width*16,height*16)
      }
      if(material){
        const t=reduced?0:now;
        landmark(t);
        if([5,7,8,10,11,12].includes(k)){
          for(let i=0;i<25;i++){
            const u=cameraX*16+(i*47+t/90)%244,v=cameraY*16+(i*23+t/180)%176;
            if(k===12&&i%6===0){orb(ctx,'#ffffff4a',u,v,9);orb(ctx,'#ffffff4a',u+11,v+1,7)}
            else rect(ctx,material[2]+'bf',u,v,1+Math.sin(i+t/380),1.2)
          }
        }
      }
      if(!reduced&&!forest&&!cavern){
        const carX=((now/55+k*37)%600)-18;
        ctx.save();ctx.translate(carX,208);ctx.scale(.54,.54);
        vehicle(0,0,4,'#f6ab49');ctx.restore()
      }
      if(chestHere()){
        const a=treasure.x*16,b=treasure.y*16;
        ctx.fillStyle='#673c25';ctx.fillRect(a+1,b+4,14,11);
        ctx.fillStyle='#ffcd40';ctx.fillRect(a+2,b+6,12,3);ctx.fillRect(a+7,b+8,3,4);
        label(ctx,'✦',a+8,b,'#ffdf60')
      }
      const bob=reduced?0:Math.sin(now/230);
      npcs.forEach((n,i)=>{
        if(n.spot)return paintSpot(n,bob);
        ctx.drawImage(friends[i%friends.length],n.x*16,n.y*16-5,16,20);
        label(ctx,n.label,n.x*16+8,n.y*16-9+bob,'#ffe16d')
      });
      function companion(id,a,b,isBuddy=false,v=0){
        const im=icon(id,isBuddy,v);
        dropShadow(ctx,a*16,b*16);
        if(v){
          const colour=['','#8eefff','#ffd034','#ff8ed9','#eaaaff','#75fff8'][v];
          orb(ctx,colour+'55',a*16+8,b*16+5,12);
          label(ctx,'✦ '+variants[v],a*16+8,b*16-10+bob,colour);
        }
        if(im.naturalWidth)ctx.drawImage(im,a*16-3,b*16-6+bob,22,21)
      }
      for(const a of roam){
        if(now>a.next&&!reduced){
          const nx=a.x+(Math.random()<.5?-1:1),ny=a.y+(Math.random()<.5?-1:1);
          a.next=now+1700+rand(1600);
          const oldX=a.x,oldY=a.y;
          if(nx>=a.u&&nx<a.u+a.w)a.x=nx;
          if(ny>=a.v&&ny<a.v+a.h)a.y=ny;
          if(tiles[a.y][a.x]!==','||(a.x===x&&a.y===y)||(a.x===step?.x&&a.y===step?.y)){a.x=oldX;a.y=oldY}
          a.fromX=oldX;a.fromY=oldY;a.start=now
        }
        const f=Math.min(1,(now-(a.start??-1000))/400);
        companion(a.id,stride(a.fromX??a.x,a.x,f),stride(a.fromY??a.y,a.y,f),false,a.variant)
      }
      if(ux!==px||uy!==py){
        companion(m.lead,ux,uy,true);
        ctx.fillStyle='#ffdf62';ctx.beginPath();ctx.arc(ux*16+8,uy*16-7,1.7,0,Math.PI*2);ctx.fill()
      }
      dropShadow(ctx,px*16,py*16);
      if(m.car&&!forest&&!cavern&&[12,13].includes(y)){
        ctx.save();ctx.translate(px*16+8,py*16+10);ctx.scale(.65,.65);
        vehicle(0,0,m.car,'hsl('+(m.paint||210)+' 85% 65%)',dir==='left');ctx.restore()
      }else ctx.drawImage(pFrame(dir,step?1+frameNo%2:0),px*16,py*16-5,16,20);
      if(tiles[Math.round(py)][Math.round(px)]===',')ctx.drawImage(tallGrass(),0,18,32,14,px*16,py*16+9,16,7);
      const age=(now-rustled)/300;
      if(age>=0&&age<1&&!reduced)for(const sign of [-1,1]){
        ctx.fillStyle='#d4ff7b';ctx.fillRect(x*16+8+sign*(5+age*7),y*16+11-9*Math.sin(age*Math.PI),2,1.5)
      }
      if(paused)label(ctx,'!',px*16+8,py*16-10,'#fff05a');
      if(weather()==='Rain'&&!reduced&&k!==10&&!cavern){
        ctx.fillStyle='#ffffff77';
        for(let i=0;i<80;i++)ctx.fillRect(cameraX*16+(i*71)%240,cameraY*16+(i*31+now/6)%176,.5,3)
      }
    }
    let lastPaint=0,paintedStep=-1;
    function loop(now){
      if(!active()||paused)return;
      if(document.hidden){last=now;requestAnimationFrame(loop);return}
      const dt=Math.max(0,now-last);last=now;
      const moving=!!step;advance(dt,now);
      if(!active()||paused)return;
      patrol(now);
      const shop=doorAt(x,y-1);
      updateHint(shop?'Enter '+labels[shop.id]:nearby()?(nearby().hint||'Press Enter to talk'):cavern?'Explore the crystals · south to exit':tiles[y][x]===','?'🌿 Tall grass · listen for rustling':forest?'West · Penny Lane   /   East · Bargain Boulevard':y===12||y===13?'Follow the road to the next district':'Walk through tall grass to find creatures');
      // Avoid continuously repainting the full scene while reading a sign.
      if(moving||step||frameNo!==paintedStep||now-lastPaint>=(reduced?250:32)){
        draw(now);lastPaint=now;paintedStep=frameNo
      }
      requestAnimationFrame(loop)
    }
    if(trail===-2)return trails();
    if(trail===5&&k>0)navigate(16,7);
    else if(trail>=0&&trail<spots.length)navigate(spots[trail][0],spots[trail][1]);
    draw(0);last=performance.now();requestAnimationFrame(loop)
  }


  function knownService(id){return id===5||id===9||!!(Array.isArray(m.services)&&m.services.includes(id))}

  function lockedRoute(i){
    if(i===11&&m.badges.length<8)return 'Collect all eight city badges.';
    if(i===12&&![6,8,9].includes(m.car)&&m.chapter<20)return 'Choose an aircraft in the garage or finish the story.';
    return ''
  }
  function postcard(){
    const i=m.district;
    const tour=borough(i), has=m.postcards?.includes(i);
    const blocked=i===6&&m.car!==7?'Board a yacht for the harbour cruise.':i===5&&![1,2,3].includes(m.car)?'Ride a bike, scooter or hoverboard for the park trail.':'';
    page(tour.name,skyline(i)+'<article>'+tour.tip+'</article>'+
      (has?'✓ Stamp collected':blocked?blocked+' '+btn('Garage',garage):btn('Solve for a stamp',()=>{
        task(i%8,()=>{
          m.postcards ||= [];
          if(!m.postcards.includes(i)){m.postcards.push(i);m.cash+=2500;receipt('Postcard reward',2500)}
          note('✉ '+districts[i]+' stamped! $25 earned. '+m.postcards.length+' / '+districts.length,streets)
        })
      },'gold'))+'<p>'+btn('Back to the street',streets)+'</p>')
  }
  function map(){
    const target=route[m.chapter];
    const stops=[[14,84],[14,56],[38,56],[38,84],[14,31],[38,31],[86,84],[62,84],[62,56],[62,31],[86,56],[86,31],[50,10]];
    const symbols=['🏡','🛒','🏦','🍕','🏗️','🌳','⚓','🎡','🧬','💎','🚇','🏢','☁️'];
    function ride(i){
      const reason=lockedRoute(i);
      if(reason)return note(reason,map);
      if(!m.visited.includes(i)&&i!==target&&m.chapter<20)return note('Explore this stop on foot first. Follow the road east or west to discover new places.',map);
      travel(i)
    }
    const line=(ids,colour,dash='')=>'<polyline fill="none" stroke="'+colour+'" stroke-width="5" stroke-linejoin="round" stroke-dasharray="'+dash+'" points="'+ids.map(id=>stops[id][0]*6+','+stops[id][1]*4).join(' ')+'"/>';
    const grid='<div class="rail" role="group" aria-label="Metropolis transit map">'+
      '<svg aria-hidden="true" viewBox="0 0 600 400" preserveAspectRatio="none"><defs><pattern id="cityBlocks" width="42" height="32" patternUnits="userSpaceOnUse"><rect x="2" y="2" rx="4" width="38" height="28" fill="#294871"/></pattern></defs>'+
      '<rect width="600" height="400" fill="url(#cityBlocks)"/><path d="M0 0H212L272 60L210 125H0Z" fill="#287268"/>'+
      '<path d="M440 0Q400 150 482 240T360 400H600V0Z" fill="#196e98"/>'+

      line([0,1,4,5,9,11],'#72e7b4')+line([0,3,7,6,10,11],'#ffb764')+line([1,2,8,10],'#bdabff')+
      line([3,2,5],'#bdabff')+line([7,8,9],'#72e7b4')+line([5,12,9],'#fff','7 7')+'</svg>'+
      stops.map(([x,y],i)=>{
        const mark=lockedRoute(i)||(!m.visited.includes(i)&&i!==target&&m.chapter<20)?'🔒':i===m.district?(i===target?'● ★':'●'):i===target?'★':m.postcards.includes(i)?'✓':'';
        return '<div style="left:'+x+'%;top:'+y+'%">'+btn('<span>'+symbols[i]+' '+mark+'</span>'+districts[i],()=>ride(i),i===m.district?'gold':i===target?'nextStop':'')+'</div>'
      }).join('')+'</div>';
    page('WildMaps · '+cars[m.car],'<div class="railkey">● '+districts[m.district]+
      (target!=null?' &nbsp; ★ Story · '+districts[target]:'')+' &nbsp; ✓ Stamped</div>'+grid+
      btn('Copperwood Forest',forestGate)+btn('Postcard · '+m.postcards.length+' / 13',postcard)+btn('Fare challenge',fareChallenge)+
      '<p>Travel free to places you know or your next story stop. Walk along the main road to discover more.</p>')
  }
  function fareChallenge(){
    const start=m.district;
    const options=districts.map((_,i)=>i).filter(i=>i!==start&&!lockedRoute(i));
    const end=options[rand(options.length)];
    const hard=(m.skills.fares||0)>=3;
    const fare=(2+rand(4))*100+(hard?25*rand(4):0);
    const riders=hard?3:2,pass=fare*riders+(rand(2)?100:-100);
    const saving=Math.abs(pass-fare*riders);
    let tries=0;
    function answer(single){
      if(single===(fare*riders<pass)){
        m.skills.fares=Math.min(8,(m.skills.fares||0)+(tries?0:1));
        m.cash+=1000;receipt('Fare challenge',1000);
        page('Good travelling!',explain()+'<p>You earned $10. No fare was charged.</p>'+btn('Travel to '+districts[end],()=>travel(end),'gold')+btn('Back to map',map));
      }else{
        tries++;m.skills.fares=Math.max(0,(m.skills.fares||0)-1);
        if(tries===3)return note(explain(),fareChallenge);
        draw()
      }
    }
    function explain(){return riders+' × '+money(fare)+' = '+money(riders*fare)+'. The group pass costs '+money(pass)+'. '+(pass<fare*riders?'The pass saves ':'Single tickets save ')+money(saving)+'.'}
    function draw(){
      page('Fare challenge','<article>'+districts[start]+' → '+districts[end]+'<h3>'+riders+' friends need tickets</h3>Which costs less for everyone?'+
        (tries===1?'<p>Try again. Everyone needs a ticket.</p>':tries===2?'<p>Add the singles first. '+Array(riders).fill(money(fare)).join(' + ')+'</p>':'')+'</article>'+
        btn('Single tickets · '+money(fare)+' each',()=>answer(true))+btn('Group pass · '+money(pass)+' total',()=>answer(false))+'<p>Practice only. Your wallet stays safe.</p>'+btn('Back to map',map))
    }
    draw()
  }
  function borough(i){
    const [name,hue,tip]=[
      ['Sunrise Terrace',16,'The roofs here collect rainwater for the street gardens.'],
      ['Market Arcade',338,'Compare unit prices before picking the biggest packet.'],
      ['Clock Exchange',202,'The bank clock rings every quarter of an hour.'],
      ['Spice Market',28,'Twelve slices feed four people if each gets three.'],
      ['Crane Point',42,'A perimeter measures the whole way around a site.'],
      ['Gumtree Trail',117,'Only small wheels fit through the gates on this trail.'],
      ['Beacon Island',190,'Count the containers on a cruise round the lighthouse.'],
      ['Starlight Wheel',268,'Look for reflections below the wheel at sunset.'],
      ['Orbit Labs',175,'Every experiment starts by asking a question.'],
      ['Pearl Palace',37,'A high price does not guarantee better value.'],
      ['Tunnel Nine',242,'Follow the lamps back to the old tram stop.'],
      ['Golden Spire',48,'The biggest vault in town has the smallest key.'],
      ['Cloud Terminal',214,'Clouds float past the runway high above the harbour.']
    ][i];
    return {name,hue,tip}
  }
  function skyline(i){
    const night=weather()==='Sunset'||[7,10,11].includes(i),rain=weather()==='Rain'&&i!==10;
    const {hue}=borough(i), accent='hsl('+hue+' 73% 58%)';
    const repeat=(n,f)=>Array.from({length:n},(_,k)=>f(k)).join('');
    const landmark=[
      repeat(3,k=>'<path d="M'+(k*44-67)+' 108v-32l22-19 22 19v32" fill="#fff2bc"/><path d="M'+(k*44-71)+' 76l26-22 26 22" stroke="#df6258" stroke-width="6" fill="#df6258"/>'),
      '<path d="M-64 112V64Q0 4 64 64V112" fill="#ffc184"/><circle cy="60" r="16" fill="#b64572"/><text text-anchor="middle" y="68" fill="#fff" font-size="22">$</text>',
      '<path d="M-18 112V33L0 8 18 33V112" fill="#365373"/><circle cy="45" r="14" fill="#fff6cc"/><path d="M0 34V45L10 50" stroke="#224764" stroke-width="3" fill="none"/>',
      '<path d="M-68 80L0 22 68 80" fill="#fff2ce"/><path d="M-45 80L0 22 -18 80H18L0 22 45 80" fill="#e25455"/>',
      '<path d="M0 112V18M-40 33H76M-37 33L0 18 76 33M54 33V74" stroke="#f4b536" stroke-width="6" fill="none"/><rect x="39" y="69" width="30" height="20" fill="#825643"/>',
      repeat(8,k=>'<circle cx="'+(18*k-65)+'" cy="'+(65+k*19%32)+'" r="22" fill="hsl(140 54% '+(32+k%3*9)+'%)"/>'),
      '<path d="M-19 111L-9 45H9L19 111" fill="#fff9ed"/><path d="M-13 66H13L16 81H-16M-18 45L0 22 18 45" fill="#e34855"/><rect x="-7" y="42" width="14" height="13" fill="#ffcf53"/>',
      '<path d="M-24 112L0 62 24 112" stroke="#ffae94" stroke-width="5" fill="none"/><circle cy="62" r="45" stroke="#ffdada" stroke-width="3" fill="none"/>'+repeat(12,k=>'<g transform="rotate('+k*30+' 0 62)"><path d="M0 62V17" stroke="#ebaeff"/><circle cy="17" r="6" fill="'+(k%2?'#ffd772':'#78fcff')+'"/></g>'),
      '<circle cy="62" r="36" fill="#157580"/>'+repeat(3,k=>'<ellipse cy="62" rx="59" ry="17" stroke="#9efff4" stroke-width="3" fill="none" transform="rotate('+k*60+' 0 62)"/>'),
      '<path d="M-56 110V60L-42 22 -28 60H-18V42L0 8 18 42V60H28L42 22 56 60V110" fill="#fff6c8"/>',
      '<path d="M-55 111Q-55 -23 0 16Q55 -23 55 111" fill="#15192c" stroke="#9866cc" stroke-width="10"/>',
      '<path d="M-40 112V58H-26V34H-12L0 2 12 34H26V58H40V112" fill="#ffbd38"/><path d="M-15 48H15V98H-15" fill="#34243d"/>',
      '<path d="M-27 112L-9 56H9L27 112" fill="#f6e5ca"/><path d="M-46 44H46L20 66H-20" fill="#7351a8"/><ellipse cy="43" rx="45" ry="12" fill="#baecff"/>'
    ][i];
    return '<div class="city" style="background:linear-gradient('+(night?'#171843,#845db6':rain?'#6590b4,#c4d1cc':'#50bdeb,#ffe4a9')+')">'+
      '<svg aria-hidden="true" viewBox="0 0 600 176"><defs><pattern id="metroWindows" width="12" height="15" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="6" height="8" fill="'+(night?'#ffe292':'#d2f0ff')+'"/></pattern></defs><circle cx="465" cy="39" r="23" fill="#fff6cd"/>'+
      repeat(24,k=>'<rect x="'+25*k+'" y="'+(35+(k*29+i*11)%60)+'" width="24" height="89" fill="#31578a" opacity=".35"/>')+
      repeat(14,k=>'<g transform="translate('+k*44+' '+(56+(k*59+i*37)%42)+')"><rect width="41" height="90" fill="'+(k%3?night?'#242454':'#3b6186':accent)+'"/><rect width="41" height="76" fill="url(#metroWindows)" opacity=".69"/></g>')+
      '<g transform="translate(140 0)">'+landmark+'</g><rect y="104" width="600" height="34" fill="'+([6,7].includes(i)?'#2982ab':'#458266')+'"/>'+
      repeat(9,k=>'<g transform="translate('+(k*73)+' 101)"><path d="M0 0V18" stroke="#58493c" stroke-width="5"/><circle r="14" fill="#23645b"/><circle cy="-5" r="12" fill="#61a36f"/></g>')+
      '<path fill="#e6c6a3" d="M0 120H600V140H0Z"/><path stroke="#39415a" stroke-width="38" d="M0 157H600"/><path stroke="white" stroke-dasharray="15 12" d="M0 157H600"/><text class="traffic" y="163" font-size="28">🚕</text><text x="206" y="140" font-size="29">'+['','🚲','🛴','🛹','🚗','🏎️','🚁','🛥️','✈️','🛸'][m.car]+'</text>'+
      (rain?repeat(60,k=>'<path stroke="#ffffff80" d="M'+k*10+' '+(k*67%160)+'l-3 11"/>'):'')+'</svg>'+
      (typeof metroAvatar==='function'?'<div style="position:absolute;left:41%;width:12%;bottom:19%">'+metroAvatar()+'</div>':'')+sprite(m.lead)+'</div>'
  }
  // Keep the city training record separate from school levelling, health and active party.
  function partyKeys(){
    const school=id=>typeof id==='string' && Object.hasOwn(SPECIES,id) &&
      Object.hasOwn(save.team,id) && !!save.team[id] && typeof save.team[id]==='object';
    const city=id=>'city:'+id;
    const original=id=>'school:'+id;
    const guests=[save.buddy,...(Array.isArray(save.party)?save.party:[]),...Object.keys(save.team)];
    const roster=[...new Set([
      city(m.lead), ...guests.filter(school).map(original),
      ...Object.keys(m.pets).map(Number).filter(id=>id!==m.fusion?.b).map(city)
    ])];
    const saved=Array.isArray(m.carried)?m.carried:[];
    m.carried=[...new Set([...saved.filter(key=>roster.includes(key)),...roster])].slice(0,6);
    return roster;
  }
  function cityFighter(key){
    const local=key.startsWith('city:');
    const species=local?Number(key.slice(5)):key.slice(7);
    const fused=local&&species===m.fusion?.a;
    const sp=local?null:SPECIES[species];
    const stars=m.stars[local?species:'legacy-'+species]||0;
    const schoolLevel=local?0:Math.max(1,Math.min(100,lvOf(species)||1));
    const lv=local?m.pets[species].lv:Math.max(1,m.training[species]||0,stars?1:schoolLevel);
    const stage=local&&species<9?species%3:0;
    const profile=sp||{stage:stage===2||species>=69?2:1,type:species>=110?'mega':species>=98||fused?'legend':''};
    const st=statsFor(profile,lv);
    const maxHp=st.hpMax+stars*4;
    const legacyTypes={spelling:2,homophones:4,punctuation:1,wordclass:3,grammar:1,affixes:0,vocab:5,
      muddle:4,legend:5,mega:6,mfacts:0,mplace:0,mfrac:3,mmeasure:1,mshape:3,mpattern:2};
    const type=local?typeOf(species):(legacyTypes[sp.type]??2);
    const name=fused?leadName():local?names[species]:sp.name;
    const art=local?sprite(species):creatureSVG(sp,{shiny:!!save.team[species].shiny}).replace('class="sprite','class="pet sprite');
    return {key,species,lv,stars,name,type,art,hp:maxHp,maxHp,attack:st.atk+stars*2,
      defence:5+Math.floor(lv/2)+stars,power:Math.min(5,stars+Number(fused)+mentorPower()),moves:[]};
  }
  function cityParty(){
    partyKeys();
    return m.carried.map(cityFighter);
  }
  function awardPartyXP(fighters){
    const trained=new Set();
    for(const f of fighters){
      if(trained.has(f.key))continue;
      trained.add(f.key);
      const id=f.species;
      const next=Math.min(100,f.lv+5);
      if(typeof id==='string'){m.training[id]=next;continue}
      m.pets[id].lv=next;
      if(id===m.lead||id>=9||id%3===2||next<(id%3+1)*20)continue;
      if(m.fusion&&id+1===m.fusion.b)continue;
      if(!m.pets[id+1])addPet(id+1);
      const evolved=m.pets[id+1];
      evolved.lv=Math.max(evolved.lv,next);
      evolved.v=Math.max(evolved.v,m.pets[id].v);
      m.stars[id+1]=Math.max(m.stars[id+1]||0,m.stars[id]||0);
      m.carried=m.carried.map(k=>k===f.key?'city:'+(id+1):k);
    }
    const old=m.lead;
    if(trained.has('city:'+old)){
      const prior=m.training[m.mentor];
      advanceCompanions();
      if(trained.has('school:'+m.mentor))m.training[m.mentor]=prior;
      if(m.lead!==old)m.carried=m.carried.map(k=>k==='city:'+old?'city:'+m.lead:k);
    }else if(mentorPower()&&!trained.has('school:'+m.mentor)){
      m.training[m.mentor]=Math.min(100,(m.training[m.mentor]??100)+5)
    }
    partyKeys();
    persist();
  }
  function partyCard(f){
    return f.art+'<b>'+f.name+'</b><br><small>'+types[f.type]+' · Lv '+f.lv+(f.stars?' ★'+f.stars:'')+
      '<br>HP '+f.maxHp+' · ATK '+f.attack+' · DEF '+f.defence+'</small>';
  }
  function partyMenu(back=team){
    const roster=partyKeys();
    function show(offset=0,filter='All'){
      const bench=roster.filter(key=>!m.carried.includes(key)&&(filter==='All'||key.startsWith(filter.toLowerCase()+':')));
      const start=Math.min(Math.max(0,offset),Math.floor(Math.max(0,bench.length-1)/12)*12);
      const refresh=()=>show(start,filter);
      const details=key=>{
        const f=cityFighter(key);
        const active=m.carried.includes(key);
        const local=typeof f.species==='number';
        const ascendHere=()=>{
          const id=f.species;
          ascend(local?id:'legacy-'+id,()=>{
            if(local)m.pets[id].lv=1;else m.training[id]=1;
          })
        };
        const actions=btn('Learn moves',()=>learnMoves(f,()=>details(key)))+
          (f.lv===100&&f.stars<5?btn('Ascend',ascendHere):'')+btn('Back to party',refresh);
        const order=active?btn('Lead battles',()=>{
          m.carried=[key,...m.carried.filter(k=>k!==key)];refresh()
        },'gold'):'<p>Choose who rests on the bench.</p>'+list(m.carried,k=>btn(cityFighter(k).name,()=>{
          m.carried[m.carried.indexOf(k)]=key;refresh()
        }));
        page('Battle card','<article>'+partyCard(f)+'</article>'+actions+order)
      };
      const cards=keys=>list(keys,key=>btn(partyCard(cityFighter(key)),()=>details(key),key===m.carried[0]?'gold':''));
      page('Battle party',btn('Done',back,'gold')+
        '<p>Carry up to six. The gold card leads wild battles. Choose any card to learn moves or change places. City levels stay separate from school levels.</p>'+
        cards(m.carried)+'<h3>Bench · '+bench.length+'</h3>'+
        ['All','City','School'].map(s=>btn(s,()=>show(0,s),s===filter?'gold':'')).join('')+
        (start?btn('Previous',()=>show(start-12,filter)):'')+
        (start+12<bench.length?btn('Next',()=>show(start+12,filter)):'')+
        cards(bench.slice(start,start+12)))
    }
    show()
  }
  function selectTrio(callback){
    const fighters=cityParty(),count=Math.min(3,fighters.length);
    let picks=fighters.slice(0,count);
    function draw(){
      const ready=picks.length===count;
      const actions=(ready?btn('Start battle',()=>callback(picks),'gold'):'')+
        btn('Edit party',()=>partyMenu(()=>selectTrio(callback)))+btn('Cancel',town);
      page('Choose your trio','<section>'+actions+'</section><p>Pick '+count+' in battle order. Tap a gold card to take it out.</p>'+
        list(fighters,f=>{
          const rank=picks.indexOf(f);
          return btn((rank>=0?'#'+(rank+1)+' ':'')+partyCard(f),()=>{
            if(rank>=0)picks.splice(rank,1);
            else {if(picks.length===count)picks.pop();picks.push(f)}
            draw()
          },rank>=0?'gold':'')
        }))
    }
    draw()
  }

  // Metropolis battle art uses the same district silhouettes as the travel map.
  function battleScene(mine,foe,trainerName,variant){
    const match=league.findIndex(([name])=>trainerName===name);
    const loc=m.district, rain=match<0&&weather()==='Rain'&&loc!==10;
    const late=weather()==='Sunset'||[7,10,11].includes(loc);
    const [ground,line,light]=match>=0?[
      ['#164667','#317d9a','#8afbe4'],['#612c45','#a0523b','#ffc878'],['#374870','#6087a4','#b1f6ff'],
      ['#2b2658','#653e88','#fdb7ff'],['#432c42','#965d38','#ffdd6e']
    ][match]:late?['#252148','#494477','#f893ff']:
      rain?['#344f75','#527288','#a6eeff']:
      loc===5?['#27685a','#3f8774','#c1ff81']:['#34537c','#517299','#91f6ff'];
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    function pad(x,y,scale,tint){
      return '<g transform="translate('+x+' '+y+') scale('+scale+')">'+
        '<ellipse cy="5" rx="95" ry="17" fill="#14152a"/>'+
        '<ellipse cy="3" rx="94" ry="17" fill="'+tint+'"/>'+
        '<ellipse rx="94" ry="17" fill="#253357" stroke="#10182f" stroke-width="2"/>'+
        '<ellipse rx="80" ry="14" fill="'+tint+'" fill-opacity=".22" stroke="'+tint+'" stroke-width="1.5"/>'+
        '<ellipse rx="49" ry="8" fill="#11162b" opacity=".7"/></g>';
    }
    const floor='<svg class="duelFloor" aria-hidden="true" viewBox="0 0 600 204" preserveAspectRatio="none">'+
      '<path d="M0 96H600V204H0Z" fill="'+ground+'"/>'+
      '<g stroke="'+line+'" stroke-width="1.2">'+repeat(15,n=>'<path d="M'+(90+30*n)+' 96L'+(-400+n*100)+' 204"/>')+
      [104,117,138,166,201].map(y=>'<path d="M0 '+y+'h600"/>').join('')+'</g>'+
      '<path d="M0 92H600" stroke="#14233d" stroke-width="9"/><path d="M0 91H600" stroke="'+light+'" stroke-width="2" stroke-dasharray="45 5"/>'+
      '<g fill="none" stroke="'+light+'" stroke-width="2" opacity=".62"><ellipse cx="300" cy="141" rx="219" ry="46"/><path d="M0 141H600M300 96V203M262 141L300 127L338 141L300 155Z"/></g>'+
      pad(461,114,.84,'#ffae9f')+pad(144,174,1.06,'#69f5c4')+'</svg>';
    const conditions=rain?'<svg class="duelRain" viewBox="0 0 600 408" preserveAspectRatio="none" aria-hidden="true">'+
      repeat(2,j=>'<g transform="translate(0 '+204*j+')" stroke="#e5f9ff" stroke-width="1.6" opacity=".56">'+
        repeat(58,n=>'<path d="M'+(n*47%600)+' '+(n*37%204)+'v'+(6+n%7)+'"/>')+'</g>')+'</svg>':'';
    function status(f,who){
      const pct=Math.min(100,Math.max(0,100*f.hp/f.maxHp));
      const hp=Math.max(0,f.hp),title=who==='ally'?'Your team':trainerName||'Wild';
      const rarity=who==='rival'&&variant?variants[variant]:'';
      return '<div class="duelStatus '+who+' type'+f.type+'"><div class="duelMeta"><span>'+esc(title)+'</span><span>'+esc(types[f.type])+'</span></div>'+
        '<div class="duelName"><b>'+esc([rarity,f.name].filter(Boolean).join(' '))+'</b><span>Lv '+f.lv+'</span></div>'+
        '<div class="duelHealth"><div role="meter" aria-label="'+esc(f.name)+' HP" aria-valuemin="0" aria-valuemax="'+f.maxHp+'" aria-valuenow="'+hp+'">'+
        '<div style="width:'+pct+'%;background-color:'+(pct>50?'#5af6b7':pct>25?'#ffdc68':'#ff8379')+'"></div></div>'+
        '<span>'+hp+'/'+f.maxHp+' HP</span></div></div>';
    }
    const actor=(f,who)=>'<div class="duelActor '+who+'" aria-hidden="true"><div>'+f.art+'</div></div>';
    return '<div class="duelStage">'+(match<0?skyline(loc):stadium(match,null,true))+floor+conditions+
      actor(foe,'rival')+actor(mine,'ally')+
      '<div class="duelPlace">'+esc(match<0?districts[loc]:league[match][1])+'</div>'+
      status(foe,'rival')+status(mine,'ally')+'</div>';
  }

  // Attach the effect to one turn. A player can leave the battle mid-animation.
  // Two short, pitched calls per companion. Reuse the music bus and its mute state.
  function creatureCry(id){
    if(!audio||audio.state==='closed'||!volume()||document.hidden)return;
    const seed=Array.from(String(id)).reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0);
    const root=150+seed%29*13,interval=[1.5,.75,1.25,1.33,1.125][seed%5];
    const span=m.speed===1?.085:.145;
    for(let j=0;j<2;j++){
      const t=audio.currentTime+j*span,o=audio.createOscillator(),gain=audio.createGain();
      const freq=root*(j?interval:1);
      o.type=seed%3===0?'sine':'triangle';
      o.frequency.setValueAtTime(freq*(j?1.15:.83),t);
      o.frequency.exponentialRampToValueAtTime(freq*1.15,t+span*.36);
      o.frequency.exponentialRampToValueAtTime(freq*(.75+seed%6*.09),t+span);
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(.09*volume()/100,t+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,t+span);
      o.connect(gain).connect(audio.destination);o.start(t);o.stop(t+span+.01);
    }
  }

  // The move determines the path, the element supplies its shape and secondary motion.
  function animateBattle(sourceIsPlayer,moveType,damage,done,move={}){
    const stage=d.querySelector('.duelStage');
    if(!stage)return done();
    const from=sourceIsPlayer?'ally':'rival',to=sourceIsPlayer?'rival':'ally';
    const attacker=stage.querySelector('.duelActor.'+from),defender=stage.querySelector('.duelActor.'+to);
    const meter=stage.querySelector('.duelStatus.'+to+' [role=meter]');
    function applyHit(){
      if(!meter)return;
      const next=Math.max(0,+meter.getAttribute('aria-valuenow')-damage),max=+meter.getAttribute('aria-valuemax');
      meter.firstElementChild.style.width=(100*next/max)+'%';
      meter.nextElementSibling.textContent=next+'/'+max+' HP';
      meter.setAttribute('aria-valuenow',next);
    }
    if(!attacker||!defender||m.speed===2||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){
      applyHit();return done();
    }
    const element=Number.isInteger(moveType)?moveType:types.indexOf(moveType);
    const kind=element>=0&&element<7?element:5;
    const moveName=String(move?.name||'Strike').split(' ').pop();
    const guard=moveName==='Shell'||moveName==='Shield',heal=moveName==='Bloom'||moveName==='Tide';
    const heavy=moveName==='Supernova'||moveName==='Comet'||moveName==='Burst';
    const speed=m.speed===1?.42:1;
    const flight=(heavy?395:300)*speed,after=(heavy?355:292)*speed;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    if(!ctx||!window.Path2D){applyHit();return done()}
    canvas.setAttribute('aria-hidden','true');
    canvas.className='attackTrail';
    canvas.dataset.move=moveName;
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    const bounds=stage.getBoundingClientRect(),w=Math.max(1,bounds.width),h=Math.max(1,bounds.height);
    const ratio=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.scale(ratio,ratio);ctx.lineJoin='round';ctx.lineCap='round';
    stage.append(canvas);
    const centre=node=>{
      const b=node.getBoundingClientRect();
      return [b.left-bounds.left+b.width*.5,b.top-bounds.top+b.height*.51];
    };
    const [sx,sy]=centre(attacker),[tx,ty]=centre(defender);
    const step=sourceIsPlayer?1:-1,unit=Math.min(1.35,w/495),tau=Math.PI*2;
    const tint=['#ffd44e','#b6d3ff','#56fadd','#80e2ff','#c695ff','#ff9fdb','#b2ff76'][kind];
    const edge=['#bc5d0a','#416599','#03888c','#3f76cf','#6534b6','#c53589','#229051'][kind];
    const icon=new Path2D([
      'M0-11a11 11 0 1 0 .1 0M-2-6h4V6h-4Z',
      'M-3-13H3V-9L7-7L11-8L14-2L10 1L9 6L11 9L5 13L2 10H-2L-5 13L-11 9L-9 6L-10 1L-14-2L-11-8L-7-7L-3-9ZM4 0A4 4 0 1 1 3.99 0',
      'M-12-11H-2V-1H-12ZM2 1H12V11H2ZM3-10H10V-3H3ZM-10 3H-3V10H-10Z',
      'M0-14L10 0L0 14L-10 0ZM0-7L4 0L0 7L-4 0Z',
      'M6-12Q-4 3 11 6Q-2 18-11 3Q-14-9 6-12Z',
      'M0-14L4-4L13 0L4 4L0 14L-4 4L-13 0L-4-4Z',
      'M-4-13H8L3-3H11L-6 14L-1 3H-10Z'
    ][kind]);
    function stamp(x,y,size,angle=0,alpha=1){
      ctx.save();ctx.translate(x,y);ctx.rotate(kind===2?0:angle);
      ctx.scale(unit*size,unit*size);ctx.globalAlpha=alpha;
      ctx.strokeStyle=edge;ctx.lineWidth=4;ctx.stroke(icon);
      ctx.fillStyle=tint;ctx.fill(icon,'evenodd');
      ctx.strokeStyle='white';ctx.lineWidth=1.3;ctx.stroke(icon);ctx.restore();
    }
    function path(points,colour,width,alpha=1){
      ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
      ctx.strokeStyle=colour;ctx.lineWidth=width*unit;ctx.globalAlpha=alpha;ctx.stroke();ctx.globalAlpha=1;
    }
    function ring(x,y,r,flat=1,alpha=1,colour=tint){
      ctx.beginPath();ctx.ellipse(x,y,r*unit,r*unit*flat,0,0,tau);
      ctx.globalAlpha=alpha;ctx.lineWidth=3*unit;ctx.strokeStyle=colour;ctx.stroke();ctx.globalAlpha=1;
    }
    function halo(x,y,r,alpha){
      const grad=ctx.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,'white');grad.addColorStop(.38,tint);grad.addColorStop(1,tint+'00');
      ctx.globalAlpha=alpha;ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1;
    }
    function point(p){
      const arch=Math.sin(Math.PI*p);
      let x=sx+(tx-sx)*p,y=sy+(ty-sy)*p;
      if(moveName==='Comet')y=ty-(1-p)*ty;
      else if(moveName==='Tide')y+=Math.sin(tau*p*1.6)*arch*29*unit;
      else if(moveName==='Bloom')y-=arch*47*unit;
      else if(moveName==='Supernova')y-=arch*28*unit;
      else if(moveName==='Echo')x-=step*14*unit*Math.sin(tau*p*2)*arch;
      else if(moveName!=='Pulse')y+=unit*arch*[-26,12,0,-14,24,-36,0][kind];
      return [x,y];
    }
    function cast(p){
      const [x,y]=point(p);
      if(guard){
        const r=48*unit*Math.min(1,p*3),offset=sx+step*r*.38;
        if(moveName==='Shell'){
          for(let k=0;k<3;k++)ring(sx,sy+(k-1)*14*unit,r/unit,.65,.68);
        }else{
          const shield=[[0,-1],[.8,-.7],[.66,.55],[0,1.15],[-.66,.55],[-.8,-.7],[0,-1]].map(([a,b])=>[offset+a*r,sy+b*r]);
          path(shield,tint,6);path(shield,'white',2);ctx.fillStyle=tint+'55';ctx.fill();
        }
      }
      if(heal){
        for(let j=0;j<6;j++){
          const a=j*tau/6+p*1.6;
          stamp(sx+Math.cos(a)*40*unit,sy+Math.sin(a)*30*unit-p*20,.55,a,p);
        }
      }
      if(moveName==='Pulse'){
        path([[sx,sy],[x,y]],edge,16,.8);path([[sx,sy],[x,y]],tint,12);path([[sx,sy],[x,y]],'white',4);
        ring(x,y,24,1,.85);
      }else if(moveName==='Burst'||moveName==='Supernova'){
        const rays=moveName==='Burst'?5:9;
        for(let j=0;j<rays;j++){
          const a=j*tau/rays+p*4,r=Math.sin(Math.PI*p)*unit*(rays===9?64:35);
          stamp(x+r*Math.cos(a),y+r*Math.sin(a),.74,a)
        }
      }else if(moveName==='Echo'){
        for(let j=0;j<4;j++){const [a,b]=point(Math.max(0,p-j*.12));ring(a,b,12+j*6,1,1-j*.2)}
      }else if(moveName==='Tide'){
        for(let j=0;j<6;j++){const [a,b]=point(Math.max(0,p-j*.07));ring(a,b,30-j*2,.55,1-j*.13)}
      }else if(moveName==='Comet'){
        path([[x-42*step*unit,y-74*unit],[x,y]],edge,22,.8);
        path([[x-42*step*unit,y-74*unit],[x,y]],tint,12);
        path([[x-42*step*unit,y-74*unit],[x,y]],'white',4);
      }else{
        const tail=Array.from({length:10},(_,j)=>point(Math.max(0,p-j*.031)));
        path(tail,tint,8,.78);path(tail,'white',2);
      }
      halo(x,y,unit*(heavy?51:31),.85);
      stamp(x,y,heavy?1.7:1.2,step*tau*p);
    }
    function impact(p){
      const n=heavy?14:8,radius=heavy?97:68;
      halo(tx,ty,unit*radius,.75*(1-p));
      ring(tx,ty,10+radius*p,1,1-p);
      for(let j=0;j<n;j++){
        const a=tau*j/n+(kind===1?p*1.4:0);
        const r=unit*(8+radius*(1-(1-p)**2))*(j%2?.7:1);
        stamp(tx+r*Math.cos(a),ty+r*Math.sin(a)+p*p*12,.72-.39*p,a+p*2,1-p)
      }
      if(heal||guard)ring(sx,sy,42+12*p,.93,1-p,heal?'#62ff9c':tint);
    }
    const live=()=>stage.isConnected&&d.open;
    const start=performance.now();
    let hitAt=null;
    function paint(t){
      if(!live()||!canvas.isConnected)return;
      ctx.clearRect(0,0,w,h);
      if(hitAt==null)cast(Math.min(1,(Math.max(0,t-start)/flight)**1.35));
      else impact(Math.min(1,Math.max(0,t-hitAt)/after));
      requestAnimationFrame(paint);
    }
    requestAnimationFrame(paint);
    attacker.animate([{transform:'none'},{transform:'translateX('+(-9*step)+'%) rotate('+(-6*step)+'deg)'},{transform:'translateX('+((guard?6:23)*step)+'%)'},{transform:'none'}],{duration:flight,easing:'ease-out'});
    tone(62+kind*2,.21,.055,'triangle');
    setTimeout(()=>{
      if(!live()||!canvas.isConnected)return;
      applyHit();hitAt=performance.now();
      tone(heavy?40:48,.18,.065,'triangle');
      defender.animate([{filter:'brightness(1.55)',transform:'none'},{transform:'translateX('+(13*step)+'%) rotate('+(8*step)+'deg)'},{transform:'translateX('+(-6*step)+'%)'},{filter:'brightness(1)',transform:'none'}],after*.88);
      const label=document.createElement('strong');
      label.className='duelDamage';label.textContent='−'+damage;
      label.style.left=tx+'px';label.style.top=ty+'px';label.style.animationDuration=after+'ms';
      stage.append(label);
      setTimeout(()=>{canvas.remove();label.remove();if(live())done()},after);
    },flight);
  }

  // Keep the palette private to the shop. Only a known entry can affect the shell.

  function consoleSkins(){
    return [
      ['Midnight','#394f9b',0],['Cherry soda','#be355a',15],['Lagoon','#087b86',25],
      ['Apricot','#d46b30',50],['Moonberry','#814cb8',100],['Emerald','#117d56',250],
      ['Black opal','#252439',500],['Sun king','#b58117',1000]
    ];
  }
  function consoleColour(){
    const options=consoleSkins(),id=m.consoleSkin;
    return Number.isInteger(id)&&options[id]&&m.owned.includes('Shell '+options[id][0])?options[id][1]:options[0][1];
  }
  function consoleShop(){
    const picture=c=>'<svg viewBox="0 0 168 96" aria-hidden="true" style="width:140px;max-width:100%;display:block;margin:auto"><rect x="4" y="9" width="160" height="80" rx="18" fill="'+c+'" stroke="#10162c" stroke-width="4"/><rect x="39" y="17" width="90" height="64" rx="7" fill="#11203b"/><path d="M44 22H124V76H44Z" fill="#72d7fa"/><path d="M44 53L68 39L101 62L124 36V76H44Z" fill="#368684"/><circle cx="97" cy="36" r="8" fill="#fff799"/><path fill="#172142" d="M18 36H26V44H34V52H26V60H18V52H10V44H18Z"/><circle cx="141" cy="54" r="6" fill="#ffcb48"/><circle cx="154" cy="43" r="6" fill="#f68cae"/></svg>';
    page('Console skins','<p>Try a new colour on your handheld. Once you own a shell, switching is free.</p>'+list(consoleSkins(),([name,c,dollars],i)=>{
      const key='Shell '+name,price=dollars*100,got=!price||m.owned.includes(key);
      const equip=()=>{m.consoleSkin=i;consoleShop()};
      return btn(picture(c)+name+'<br>'+(consoleColour()===c?'Equipped':got?'Equip':money(price)),()=>{
        if(got)return equip();
        page('Try '+name,picture(c)+'<p>Price '+money(price)+' · Wallet '+money(m.cash)+'</p>'+
          (m.cash>=price?btn('Buy and equip',()=>{
            if(!m.owned.includes(key)){
              if(!pay(price))return;
              m.owned.push(key);m.assets+=price;receipt(key,-price)
            }
            equip()
          },'gold'):'Save '+money(price-m.cash)+' more. '+btn('WildBank',bank))+btn('Back',consoleShop));
      },consoleColour()===c?'gold':'')
    })+btn('Back home',visitHome));
  }
  // Domestic scenes use map-local coordinates. Campus and city positions stay intact.
  function visitHome(){
    const house=m.house||0,style=house%4;
    const places=['Lounge','Bedroom','Garden','Pool','Garage','Basement','Pets'];
    const colours=['#c7916b','#a48cce','#8bc979','#efcb91','#8f9bb4','#605779','#d3bb86'];
    const repeated=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
    const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
    const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
    const label=(x,y,caption,size=16,c='white')=>'<text x="'+x+'" y="'+y+'" font-family="system-ui,sans-serif" font-size="'+size+'" font-weight="bold" text-anchor="middle" fill="'+c+'">'+caption+'</text>';
    const move=(x,y,body)=>'<g transform="translate('+x+' '+y+')">'+body+'</g>';
    const pet=(id,x,y,size)=>move(x,y,sprite(id).replace(/class="pet v\d+"/,'x="'+(-size/2)+'" y="'+(-size*.9)+'" width="'+size+'" height="'+size*.9+'"'));
    const tree=(x,y)=>move(x,y,rect(-7,-42,14,46,'#895444',3)+dot(0,-47,26,'#245f55')+dot(-17,-36,17,'#288055')+dot(16,-38,19,'#379454')+dot(-6,-59,17,'#7dc948')+dot(8,-59,5,'#fedf67')+dot(-16,-39,6,'#f98456'));
    const floorId=m['floor'+house];
    const board=Number.isInteger(floorId)&&floors[floorId]||floors[0];
    const listPets=[m.lead,...Object.keys(m.pets).map(Number).filter(i=>i!==m.lead)];
    const ids=cars.map((c,i)=>i&&m.owned.includes(c)?i:0).filter(Boolean);
    let room=0,petPage=0;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function render(){
      const next=i=>{room=i;render()};
      const garden=room===2,pool=room===3,basement=room===5;
      const walls=['#48688c','#4a8280','#a8656e','#655b99'][style];
      let art=rect(0,0,660,380,!room?board:colours[room]);
      for(let y=84;y<380;y+=28){
        art+=rect(0,y,660,2,'#17263c20');
        for(let x=y%84;x<660;x+=108)art+=rect(x,y,2,28,'#17263c18');
      }
      if(garden||pool){
        art+=rect(0,0,660,82,'#75d6ed')+dot(590,32,23,'#fffbaa')+repeated(12,i=>dot(i*60,83,36,'#31835b'))+
          repeated(34,i=>rect(20*i,64,16,38,'#ffedbc',4))+rect(0,73,660,6,'#e2b884');
      }else{
        art+=rect(0,0,660,94,basement?'#292447':walls)+repeated(34,i=>rect(i*20,0,7,92,'#ffffff0a'))+rect(0,86,660,10,'#392d46');
        if(!basement)for(const x of [56,515]){
          art+=rect(x,9,86,66,'#392d46',7)+rect(x+5,14,76,55,'#96e3f2',4)+dot(x+58,31,11,'#ffffcb')+
            repeated(6,i=>rect(x+6+i*12,47+(i%3)*4,12,21-(i%3)*4,'#5687a0'))+rect(x+39,10,7,60,'#fff4dc')+rect(x+3,38,80,5,'#fff4dc')+rect(x-3,70,92,8,'#fff4dc');
        }
      }
      const links=room?[0]:[1,2,3,4,5,6];
      const doors=links.map((id,i)=>({x:room?330:55+i*110,y:99,id}));
      for(const door of doors)art+=move(door.x,0,rect(-47,8,94,89,'#21213e',9)+rect(-42,13,84,80,'#b56744',6)+rect(-34,39,68,46,'#d28955',5)+dot(25,62,5,'#ffe47b')+label(0,31,places[door.id])+rect(-47,92,94,7,'#fff4dc',2));
      let actionText,action;
      if(!room){
        art+=rect(150,164,360,153,'#a85d50',34)+rect(158,172,344,137,'#f2cc85',30)+rect(164,178,332,125,'#3e8c89',27);
        const n=4+house;
        let count=0;
        for(let j=0;j<n*n;j++){
          const value=m.furniture[house+'-'+j];
          if(!standard.includes(value)&&!decor.includes(value))continue;
          const x=24+612*((j%n)+.5)/n,y=132+235*(Math.floor(j/n)+.5)/n;
          art+=label(x,y,value,Math.min(48,260/n));count++;
        }
        if(!count)art+=rect(212,150,236,60,'#773f5c',16)+rect(216,146,228,38,'#c6687e',14)+repeated(3,i=>rect(226+i*70,175,68,26,'#ffac9c',7))+rect(44,178,85,42,'#603e36',9)+label(86,186,'🪴',45)+label(577,200,'📚',48);
        actionText='Decorate';action=home;
      }else if(room===1){
        art+=rect(48,131,172,194,'#4d3241',14)+rect(56,139,156,168,'#fff2da',11)+rect(71,148,126,37,'#e1ccdd',12)+rect(57,193,154,120,'#5265b8',9)+repeated(4,i=>label(90+i*30,257,'✦',26,'#ffdf82'))+
          rect(435,136,164,113,'#503647',8)+repeated(2,i=>rect(444+i*74,144,70,96,'#ce8c68',5)+dot(490+i*42,195,6,'#ffe06e'))+label(520,293,'Wardrobe',18,'#32264e');
        actionText='Change clothes';action=wardrobe;
      }else if(garden){
        const plants=Math.min(8,Number.isInteger(m.plants)&&m.plants>0?m.plants:0);
        for(const x of [44,606])for(const y of [163,259,351])art+=tree(x,y);
        art+=repeated(8,i=>move(108+(i%4)*118,159+Math.floor(i/4)*124,rect(0,0,86,55,'#80533b',9)+rect(5,6,76,41,'#533e35',6)+label(43,33,i<plants?['🌷','🌸','🌻','🌹'][i%4]:'🌱',42)));
        actionText=plants<8?'Water a plant':'Pick a bouquet';
        action=()=>{m.plants=plants<8?plants+1:0;if(!m.plants)m.bouquets=(Number.isSafeInteger(m.bouquets)?m.bouquets:0)+1;render()};
      }else if(pool){
        art+=rect(76,129,510,211,'#fff7d9',40)+rect(86,139,490,191,'#2ba2ce',33)+rect(94,148,474,174,'#66d9ea',28)+
          repeated(5,j=>repeated(7,i=>rect(120+i*62+(j%2)*18,176+j*27,26,4,'#ddffff',2)))+
          dot(158,252,35,'#ec6465')+dot(158,252,20,'#66d9ea')+dot(488,209,21,'#fcee96')+dot(482,201,7,'white');
        actionText='Pool maths';action=()=>task(3,()=>note('Nice work measuring the pool!',render));
      }else if(room===4){
        const icons=['','🚲','🛴','🛹','🚗','🏎️','🚁','🛥️','✈️','🛸'];
        art+=repeated(9,i=>move(59+i%3*192,126+Math.floor(i/3)*79,rect(0,0,156,72,'#35415a',8)+rect(4,4,148,64,'#485d7e',6)+label(78,42,icons[ids[i]]||'·',44)+label(78,63,cars[ids[i]]||'Free bay',14)));
        actionText='Choose vehicle';action=garage;
      }else if(basement){
        art+=repeated(8,i=>move(42+i%4*150,143+Math.floor(i/4)*115,rect(0,0,127,86,'#201e38',9)+rect(6,6,115,72,'#343357',7)+label(64,49,m.badges.includes(i)?'🏆':'🔒',38)+label(64,70,licences[i],14)+rect(-4,83,135,9,'#b67b51',4)));
        actionText='View badges';action=badges;
      }else{
        const visible=listPets.slice(petPage*8,petPage*8+8);
        visible.forEach((id,i)=>{
          const x=94+(i%4)*155,y=198+Math.floor(i/4)*118;
          art+=rect(x-65,y-30,130,54,'#5b8d95',18)+pet(id,x,y,84)+label(x,y+16,names[id],14);
        });
        actionText=listPets.length>8?'Next companions':'Team';
        action=()=>{if(listPets.length<=8)return team();petPage=(petPage+1)%Math.ceil(listPets.length/8);render()};
      }
      const hero=metroAvatar().replace('width="100" height="128"','x="-23" y="-55" width="46" height="59"');
      page(properties[house]+' · '+places[room],
        '<svg data-estate tabindex="0" role="application" aria-label="Walk with arrows or tap a doorway" style="width:100%;max-height:54vh;display:block;touch-action:manipulation;border-radius:14px" viewBox="0 0 660 380">'+art+
        '<g data-buddy>'+pet(m.lead,0,0,42)+'</g><g data-hero>'+hero+'</g></svg>'+
        '<div role="status" data-hint>Tap a door or use the arrow keys. Enter opens a nearby door.</div>'+
        btn(actionText,action,'gold')+(room?btn('Lounge',()=>next(0)):btn('Console skins',consoleShop))+btn('Street',streets)+
        (garden?'<small> Bouquets '+(Number.isSafeInteger(m.bouquets)?m.bouquets:0)+'</small>':'')+
        '<details><summary>Room shortcuts</summary>'+places.map((p,i)=>btn(p,()=>next(i))).join('')+'</details>');
      const svg=d.querySelector('[data-estate]'),hint=d.querySelector('[data-hint]');
      const heroNode=svg.querySelector('[data-hero]'),buddy=svg.querySelector('[data-buddy]');
      let x=330,y=350,tx=x,ty=y,queued=null,animating=false,previous=0;
      const nearest=()=>doors.find(door=>Math.abs(door.x-x)<50&&y<144);
      function draw(){
        const swimming=pool&&x>90&&x<570&&y>148&&y<321;
        heroNode.setAttribute('transform','translate('+x+' '+y+')');
        buddy.setAttribute('transform','translate('+(x>64?x-35:x+35)+' '+(y-5)+')');
        const door=nearest(),msg=door?'Enter '+places[door.id]:swimming?'Splash! Swim to the edge to climb out.':'Tap a door or use the arrow keys. Enter opens a nearby door.';
        if(hint.textContent!==msg)hint.textContent=msg;
      }
      function step(t){
        if(!svg.isConnected||!d.open)return;
        const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy);
        const travel=reduced?len:Math.min(len,Math.min(40,t-previous)*.56);previous=t;
        if(len>travel){x+=travel*dx/len;y+=travel*dy/len;draw();requestAnimationFrame(step);return}
        animating=false;x=tx;y=ty;draw();
        if(queued!==null)next(queued)
      }
      function walk(a,b,target=null){
        tx=Math.max(26,Math.min(634,a));ty=Math.max(104,Math.min(363,b));queued=target;
        if(!animating){animating=true;previous=performance.now();requestAnimationFrame(step)}
      }
      svg.onclick=e=>{
        const matrix=svg.getScreenCTM();if(!matrix)return;
        const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
        const door=doors.find(q=>Math.abs(p.x-q.x)<51&&p.y<107);
        if(door)walk(door.x,110,door.id);else walk(p.x,p.y)
      };
      svg.onkeydown=e=>{
        const v={ArrowUp:[0,-28],ArrowDown:[0,28],ArrowLeft:[-28,0],ArrowRight:[28,0]}[e.key];
        if(!v&&e.key!=='Enter')return;
        e.preventDefault();e.stopPropagation();
        if(v)walk(tx+v[0],ty+v[1]);
        else if(nearest())next(nearest().id);
        else action()
      };
      draw();svg.focus({preventScroll:true});
    }
    render();
  }

  if(m.sound&&window.AudioContext)music();
  start()
}
document.head.insertAdjacentHTML('beforeend',`<style>
#metro{width:min(760px,96vw);max-height:94vh;padding:0;border:3px solid #6175be;background:#172452;color:#fff;border-radius:24px;font:600 17px/1.5 system-ui}
#metro::backdrop{background:#091128de}
#metro header{display:flex;align-items:center;justify-content:space-between;background:#101937;flex-wrap:wrap;padding:8px;position:sticky;top:0;z-index:2}
#metro main{padding:18px;text-align:center}
#metro h2,#metro h3{color:#ffe292;margin:6px}
#metro article{background:#243972;padding:16px;margin:12px 0;border-radius:14px}
#metro section{display:grid;grid-template-columns:repeat(auto-fit,minmax(144px,1fr));gap:6px}
#metro button,#metro input{font:inherit;color:white;border:1px solid #5779bd;border-bottom-width:4px;border-radius:14px;padding:10px;margin:3px;background:#344f92;cursor:pointer}
#metro button:hover{filter:brightness(1.25)}
#metro .gold,#metro .coin{background:#ffd365;color:#362513;border-color:#c88a2b}
#metro .coin{border-radius:50%;width:84px;height:84px;justify-self:center}
#metro .note{background:#197665}
#metro .room{display:grid;background:#b3785b;margin-top:12px}
#metro .room button{padding:0;margin:1px;aspect-ratio:1;background:#f8d594}
#metro .city{position:relative;border-radius:18px;overflow:hidden}
#metro .city svg{display:block}
#metro .pet{width:90px;display:block;margin:auto}
#metro .city .pet{position:absolute;bottom:20%;left:53%;width:9%}
#metro .traffic{animation:drive 7s linear infinite}
#metro .v1{filter:drop-shadow(0 0 4px #b9fbff)}
#metro .v2{filter:drop-shadow(0 0 6px gold)}
#metro .v3{animation:shine 3s linear infinite}
#metro .v4{filter:drop-shadow(0 0 8px #bd76f6)}
#metro .v5{filter:drop-shadow(0 0 9px #679fff)}
#metro .rail{position:relative;height:clamp(370px,49vh,480px);margin:10px 0;overflow:hidden;border-radius:18px;background:#193450}
#metro .rail>svg{width:100%;height:100%}
#metro .rail>div{position:absolute;width:23%;transform:translate(-50%,-50%)}
#metro .rail button{width:100%;max-width:145px;margin:0;font-size:clamp(12px,1.65vw,15px);line-height:1.08;padding:5px 2px;background:#132948;border:2px solid #9fc1df}
#metro .rail button span{display:block;font-size:18px}
#metro .rail button.gold{background:#ffdc76;border-color:#fff2af}
#metro .rail button.nextStop{border-color:#ffe498;color:#ffe498}
#metro .railkey{font-size:15px;color:#fce7a0}
#metro .inside{position:relative;overflow:hidden;border-radius:16px;cursor:pointer;touch-action:manipulation}
#metro .inside>svg{display:block;text-anchor:middle}
#metro .walker{position:absolute;transform:translate(-50%,-100%);width:9%;pointer-events:none}
#metro .walker>svg:first-child{width:100%;height:auto;display:block}
#metro .walker .pet{width:70%;position:absolute;right:-55%;bottom:0}
#metro .pizza svg{display:block;width:min(180px,50vw);margin:auto}
#metro .pizza g{cursor:pointer}
#metro .pizza g[aria-pressed=true] path{fill:#72f3cb;stroke:#194b41}
#metro .award>svg{width:100%;height:auto}
#metro .city>div>svg{width:100%;height:auto}
#metro .city{margin-bottom:10px}
@keyframes drive{from{transform:translateX(600px)}to{transform:translateX(-45px)}}
@keyframes shine{50%{filter:hue-rotate(180deg) drop-shadow(0 0 7px gold)}}
#metro{width:min(860px,96vw);color-scheme:dark;background:radial-gradient(ellipse at top,#2b4274,#101b3e 85%);border:1px solid #7085ad;box-shadow:0 28px 80px #050b27aa;font:600 17px/1.42 'Atkinson Hyperlegible',sans-serif}
#metro h2,#metro h3{font-family:'Baloo 2',system-ui;line-height:1.12;margin:12px;color:#fff1c3}
#metro header{box-shadow:0 2px 15px #070e27aa;padding:8px 16px}
#metro header strong{color:#94f7cf;font-size:1.1em;overflow-wrap:anywhere}
#metro button{transition:background .15s,transform .15s;overflow-wrap:anywhere}
#metro button:focus-visible,#metro canvas:focus-visible{outline:3px solid #74f6de;outline-offset:2px}
#metro button:active{transform:translateY(2px)}
#metro article{text-wrap:pretty;border:1px solid #536e9b;background:#192e57}
#metro article p{margin:.55em 0}
#metro .film{position:relative;overflow:hidden;border-radius:16px;border-block:10px solid #0a1232}
#metro .film svg{display:block}
#metro .film .pet{position:absolute;bottom:3%;right:18%;width:23%}
#metro .actor{animation:metroActor .8s ease-out}
#metro .train{animation:metroTrain 4s ease-out}
#metro .fuseShow{display:flex;align-items:center;justify-content:center;font-size:22px}
#metro .fuseShow svg.pet{width:21%;margin:0}
#metro .fuseShow svg.pet:last-child{width:34%}
#metro .arena{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;background:linear-gradient(#295187,#723976 68%,#362251 69%);border-radius:20px;padding:12px;overflow-wrap:anywhere}
#metro .arena .pet{width:min(150px,90%);animation:metroActor .45s ease-out}
#metro .arena meter{max-width:65%}
#metro .arena b{color:#ffda7a;font-size:1.5em;font-style:italic}
@keyframes metroActor{from{transform:translateY(55px);opacity:0}}
@keyframes metroTrain{from{transform:translateX(-650px)}}
@media(max-width:550px){#metro header{padding:4px;font-size:14px}#metro main{padding:10px}#metro section{grid-template-columns:repeat(2,minmax(0,1fr))}#metro button{padding:8px}}

#metro.walking main{padding:4px 12px 12px}
#metro.walking h2{font-size:21px;margin:4px}
#metro .walk{position:relative;margin:auto;width:min(100%,77vh);overflow:hidden;border-radius:14px;box-shadow:0 0 0 2px #57729f}
#metro .walk canvas{display:block;width:100%;cursor:crosshair;touch-action:none}
#metro .walkHUD{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-between;gap:4px;pointer-events:none;padding:5px 9px;background:#101c3ae6;color:white;font-size:14px}
#metro .walkRow,#metro .walkPad{display:flex;align-items:center;justify-content:center;flex-wrap:wrap}
#metro .walkRow{margin-top:6px}
#metro .walkRow button{padding:6px 10px;min-height:42px}
#metro .walkPad button{touch-action:none;user-select:none;min-width:44px}
#metro .walkPad button:active{background:#128878}
#metro .mission{padding:10px}
#metro .mission p{margin:4px}
#metro .mission b,#metro summary{color:#ffe69f}
#metro summary{cursor:pointer;padding:7px}
@media(prefers-reduced-motion:reduce){#metro *{animation:none!important}}
#metro .type0{--element:#ffcf57}
#metro .type1{--element:#bdccff}
#metro .type2{--element:#66f5e0}
#metro .type3{--element:#8ad7ff}
#metro .type4{--element:#d2adff}
#metro .type5{--element:#ffa4d7}
#metro .type6{--element:#b5f576}
#metro .duelStage{position:relative;isolation:isolate;overflow:hidden;aspect-ratio:600/204;min-height:216px;max-height:330px;width:100%;background:#415477;border-radius:18px;border:2px solid #738acc;container-type:inline-size}
#metro .duelStage .city{position:absolute;inset:0;margin:0;border-radius:0;pointer-events:none}
#metro .duelStage .city>:not(:first-child),#metro .duelStage .city text{display:none}
#metro .duelStage .city>svg:first-child{position:absolute;top:0;left:0;width:100%}
#metro .duelFloor,#metro .duelRain{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#metro .duelRain{height:200%;animation:duelDrizzle .7s linear infinite}
#metro .duelActor{position:absolute;width:24%;left:12%;bottom:8%;pointer-events:none}
#metro .duelActor.rival{left:67%;width:20%;bottom:39%}
#metro .duelActor>div{animation:duelFloat 2.5s ease-in-out infinite;transform-origin:50% 94%}
#metro .duelActor.rival>div{animation-delay:-1.15s}
#metro .duelActor svg,#metro .duelActor .pet{width:100%;display:block;height:auto;max-height:160px;filter:drop-shadow(0 4px 1px #0b143638)}
#metro .duelActor.ally svg{transform:scaleX(-1)}
#metro .duelPlace,#metro .duelStatus{position:absolute;background:#101c39f5;box-shadow:0 3px 0 #0913327a;border:1px solid #829ec7}
#metro .duelPlace{bottom:4%;left:2%;font-size:clamp(11px,1.8cqw,14px);padding:2px 10px;border-radius:16px;color:#f6f7ff}
#metro .duelStatus{box-sizing:border-box;text-align:left;display:grid;gap:3px;padding:7px 11px;border-radius:13px;width:41%;font-size:clamp(12px,2cqw,16px);line-height:1.12;border-left:5px solid var(--element)}
#metro .duelStatus.ally{bottom:5%;right:2%}
#metro .duelStatus.rival{top:5%;left:2%}
#metro .duelMeta,#metro .duelName,#metro .duelHealth{display:flex;justify-content:space-between;align-items:center;gap:6px;min-width:0}
#metro .duelName b{font:800 1.35em/1.03 "Baloo 2",system-ui;overflow-wrap:anywhere}
#metro .duelName span,#metro .duelHealth span{white-space:nowrap}
#metro .duelHealth span{font-variant-numeric:tabular-nums;font-size:.92em}
#metro .duelMeta{color:#dae6ff;font-size:.93em}
#metro .duelMeta span:last-child{color:var(--element);font-weight:800}
#metro .duelHealth [role=meter]{background:#051127;border:1px solid #91a0be;flex:1;height:9px;border-radius:9px;overflow:hidden}
#metro .duelHealth [role=meter]>div{height:100%;transition:width .21s ease-out;box-shadow:inset 0 -3px #0002}
#metro button.battleMove{background:linear-gradient(150deg,#344f86,#1b2e56);border-left:5px solid var(--element);text-align:left;line-height:1.17}
#metro button.battleMove b{display:block;color:var(--element);font-size:1.1em}
#metro button.battleMove small{display:block;margin-top:5px}
#metro .duelFx{position:absolute;width:8%;aspect-ratio:1;margin:-4%;color:var(--element,#fff);filter:drop-shadow(0 0 9px currentColor);pointer-events:none}
#metro .duelFx i{position:absolute;left:45%;top:45%;width:10px;height:10px;border-radius:40%;background:currentColor;border:1px solid white}
#metro .duelDamage{position:absolute;color:#fff8b1;text-shadow:0 2px 2px #000,0 0 8px #400;font:bold 32px/1 system-ui;pointer-events:none;animation:duelNumber .32s ease-out both}
@keyframes duelNumber{from{transform:translate(-50%,-50%) scale(.6)}to{transform:translate(-50%,-160%) scale(1.16)}}
@keyframes duelFloat{50%{transform:translateY(-4px) scale(.99,1.02)}}
@keyframes duelDrizzle{to{transform:translateY(0)}from{transform:translateY(-50%)}}
@media(max-width:680px){
  #metro .duelStage .city>svg:first-child{width:730px;left:50%;transform:translateX(-50%)}
  #metro .duelStatus{width:50%;padding:6px;gap:4px}
  #metro .duelActor{width:28%;left:10%}
  #metro .duelActor.rival{width:26%;left:64%}
}
@media(max-width:475px){
  #metro .duelStage{min-height:244px}
  #metro .duelStatus{width:55%}
  #metro .duelActor{width:35%;left:5%}
  #metro .duelActor.rival{width:34%;left:60%}
  #metro .duelName b{font-size:1.08em}
  #metro .duelMeta{flex-wrap:wrap;gap:2px}
}
@media(prefers-reduced-motion:reduce){#metro .duelStage *{animation:none!important;transition:none!important}}

#metro .gyBoard{max-width:600px;margin:auto;border:3px solid #95bce4;background:#101d34}
#metro .gyBoard:focus-visible{outline:3px solid #ffe296;outline-offset:2px}
#metro .gyBoard .walker{width:10%;transition:top .1s linear,left .1s linear}
#metro .gyBrief,#metro .gyTrail{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin:10px auto}
#metro .gyBrief .pet{width:70px;margin:0}
#metro .gyBrief>div{max-width:460px;text-align:left;flex:1 1 190px}
#metro .gyTrail span{border:1px solid #8eaed7;padding:6px 12px;border-radius:25px}
#metro .gyTrail .lit{color:#172452;background:#ffcd56}
@media(prefers-reduced-motion:reduce){#metro .gyBoard .walker{transition:none}}

#metro{width:min(860px,98vw);max-height:98dvh;box-sizing:border-box;background:linear-gradient(120deg,#ffffff26,transparent 35%,#020a332b),var(--shell);border:2px solid #ffffff55;box-shadow:inset 0 3px 2px #ffffff40,inset 0 -6px 2px #0004,0 16px 60px #05091bcc;scrollbar-width:thin}
#metro header{padding:3px 16px;background:#111a36;z-index:10}
#metro header button{padding:5px 10px;font-size:15px}
#metro main,#metro.walking main{margin:10px 20px 18px;padding:6px;background:#101934;border-radius:18px;box-shadow:0 2px 1px #fff4,0 -2px 1px #0006}
#metro main h2{margin:2px 0 7px;font-size:21px}
#metro .hinge{background:linear-gradient(#0005,#fff4 22%,transparent 48%,#0006),var(--shell);margin:8px -26px;padding:3px 0;box-shadow:0 3px 6px #0008;color:white;font:bold 11px/1.4 system-ui;letter-spacing:3px;text-shadow:0 2px 2px #0008}
#metro .hinge:before,#metro .hinge:after{content:'';display:inline-block;width:12%;height:6px;border-inline:3px solid #0006;margin:0 7%;background:repeating-linear-gradient(90deg,#0006 0 3px,transparent 3px 7px)}
#metro .touchScreen{padding:10px;background:linear-gradient(145deg,#243963,#132346);border-radius:12px;box-shadow:inset 0 2px 5px #0006}
#metro .walk{width:min(100%,72vh);border-radius:8px}
#metro.walking .touchScreen{display:grid;grid-template-columns:150px 1fr 160px;align-items:center;padding:4px}
#metro .walkRow{display:contents}
#metro .walkPad{display:grid;grid-template-columns:repeat(3,46px);grid-template-rows:repeat(3,46px);background:radial-gradient(circle,#090f25 28%,transparent 29%)}
#metro .walkPad button{margin:0;border-radius:8px;background:#222b43;box-shadow:inset 0 2px 3px #fff3,0 3px 3px #0005}
#metro [data-dir=left]{grid-area:2/1}
#metro [data-dir=right]{grid-area:2/3}
#metro [data-dir=up]{grid-area:1/2}
#metro [data-dir=down]{grid-area:3/2}
#metro .faceKeys{grid-area:1/3/3/4;display:grid;justify-items:stretch}
#metro .faceKeys button{font-size:14px;min-height:36px;margin:2px;padding:4px;border-radius:18px}
#metro.walking .mission{grid-area:1/2;margin:0;font-size:15px;padding:6px}
#metro.walking details{grid-column:1/-1}
#metro.walking .touchScreen>small{grid-area:2/2;font-size:12px}
#metro .walkPad{grid-area:1/1/3/2}
#metro .duelStage{aspect-ratio:2.55}
#metro .battleMove{padding:7px}
@media(max-width:710px){
#metro main,#metro.walking main{margin:6px 6px 12px}
#metro .hinge{margin-inline:-12px}
#metro.walking .touchScreen{grid-template-columns:1fr 1fr;justify-items:center}
#metro.walking .mission{grid-area:2/1/3/3;width:100%;box-sizing:border-box}
#metro .walkPad{grid-area:1/1}
#metro .faceKeys{grid-area:1/2;width:100%}
#metro.walking .touchScreen>small{grid-area:3/1/4/3}
#metro header{padding:3px}
#metro header button{font-size:13px;padding:5px;margin:1px}
#metro header strong{font-size:14px}
}
#metro.walking main{position:relative}
#metro.walking main:before,#metro.walking main:after{content:"";position:absolute;top:clamp(115px,25vh,310px);left:6%;width:5%;height:60px;background:repeating-linear-gradient(0deg,#05091c 0 5px,#273559 6px,transparent 7px 13px);border-radius:5px}
#metro.walking main:after{left:auto;right:6%}
@media(max-aspect-ratio:1/1){#metro.walking main:before,#metro.walking main:after{display:none}}
@media(max-height:800px) and (min-width:711px){
#metro.walking .walk{width:min(100%,68vh)}
#metro.walking .mission{font-size:14px}
#metro .mission button{padding:6px 12px}
#metro.walking main{margin-block:6px 10px}
}

#metro .sixKeys{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:6px}
#metro .sixKeys button{display:flex;align-items:center;gap:14px;min-height:70px;text-align:left;background:linear-gradient(#354d87,#233866);border-color:#5076a6;box-shadow:0 3px 0 #0a1b38;font-size:clamp(15px,2vw,20px)}
#metro .sixKeys button:hover,#metro .sixKeys button:focus-visible{border-color:#ffe780;background:#34538f}
#metro .sixKeys svg{flex:none;width:38px;height:38px;padding:7px;border-radius:13px;background:#162a51;stroke:#ffcf74;stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round}
#metro .sixKeys button:nth-child(3n+1) svg{stroke:#79f4d0}
#metro .sixKeys button:nth-child(3n) svg{stroke:#c9bdff}
#metro .questStrip{display:flex;align-items:center;justify-content:center;gap:22px;text-align:left;padding:15px 20px;background:linear-gradient(150deg,#1d4865,#1c2858);border-radius:12px;min-height:116px}
#metro .questStrip .pet{width:110px;margin:0;flex:none}
#metro .questStrip b{color:#ffdb79;font-size:1.3em}
#metro .healed{display:flex;justify-content:center}
#metro .healed svg{max-width:16%;margin:0}
#metro .touchScreen .battleFight,#metro .touchScreen .battleBag,#metro .touchScreen .battleTeam,#metro .touchScreen .battleRun{font-size:20px;min-height:52px}
#metro .battleBag{background:#207266;border-color:#399989}
#metro .battleTeam{background:#59458e;border-color:#8166bb}
#metro .rareArrival .duelActor.rival{animation:rareRise .9s ease-out}
@keyframes rareRise{0%{filter:brightness(3);transform:scale(.4)}60%{filter:drop-shadow(0 0 20px #fff2ad);transform:scale(1.12)}}
@media(prefers-reduced-motion:reduce){#metro .rareArrival .duelActor.rival{animation:none}}
@media(max-width:520px){#metro .sixKeys button{flex-direction:column;gap:5px;text-align:center;padding:8px 2px}#metro .questStrip{gap:8px;padding:8px}#metro .questStrip .pet{width:74px}}

#metro .gyBoard{border-color:#f3c374;max-width:min(100%,82vh);box-sizing:border-box;box-shadow:0 0 0 3px #27142d}
#metro .gyBoard .walker{filter:drop-shadow(1px 3px 2px #11071d75)}
#metro .gyBoard .gyGlow{animation:gyPulse 1.3s ease-in-out infinite alternate}
#metro .gyIntro{max-width:760px;margin:auto;border:2px solid #f3c374;background:radial-gradient(ellipse at 50% 115%,hsl(var(--gymHue) 90% 62%),hsl(var(--gymHue) 72% 24%) 59%,#161732)}
#metro .gyIntro>svg:first-child{display:block;width:100%}
#metro .gyIntro .gyWheel{animation:gyTurn 1.5s ease-out both}
#metro .gyLeader,#metro .gyLeft,#metro .gyRight{position:absolute;bottom:0;animation:gyRise .5s ease-out both}
#metro .gyLeader{left:33%;width:34%;animation-delay:.22s}
#metro .gyLeft,#metro .gyRight{width:28%;bottom:5%;filter:drop-shadow(0 6px 2px #19122b80)}
#metro .gyLeft{left:4%;animation-delay:.35s}
#metro .gyRight{right:4%;animation-delay:.48s}
#metro .gyIntro .pet{width:100%}
#metro .gySpeech{margin:6px 0 12px}
#metro .gyMedal{width:56px;display:block;margin:auto}
#metro .gyPrize .gyMedal{width:122px;animation:gyRise .5s ease-out both}
#metro .gyPrize{display:flex;justify-content:center;align-items:center;gap:12px}
#metro .gyPrize .pet,#metro .gyPrize .gyMedal{margin:0}
#metro .gyPrize .pet{width:128px}
#metro .gyBrief{margin:4px auto}
#metro .gyTip{display:block;font-size:13px;color:#c2defb}
@keyframes gyPulse{from{opacity:.45}to{opacity:1}}
@keyframes gyRise{from{opacity:0;transform:translateY(40%)}to{opacity:1;transform:translateY(0)}}
@keyframes gyTurn{from{transform:rotate(-125deg)}to{transform:rotate(0)}}
@media(prefers-reduced-motion:reduce){#metro .gyIntro *,#metro .gyPrize *,#metro .gyBoard .gyGlow{animation:none!important}}

#metro .trainerPass{background:linear-gradient(125deg,#14264c,#17466c);border:2px solid #fddc74;color:#fff}
#metro .trainerPortrait{display:flex;justify-content:center;align-items:center;gap:12px;overflow-wrap:anywhere}
#metro .trainerPortrait svg{flex:none;width:85px}
#metro .trainerBadges{display:grid;grid-template-columns:repeat(auto-fit,minmax(114px,1fr));gap:6px}
#metro .trainerBadges span{border:1px solid #7191ab;border-radius:16px;color:#bcd5e8;font-size:14px;padding:3px}
#metro .trainerBadges .earned{background:#ffda7a;color:#15315c;border-color:#fff1b9}
#metro .guideBio .pet{width:142px}

#metro.walking .touchScreen{display:grid;grid-template-columns:146px minmax(0,1fr);align-items:center;gap:6px}
#metro .walkRow{display:contents}
#metro.walking .walkPad{grid-area:1/1/4/2;display:grid;grid-template-columns:repeat(3,46px);grid-template-rows:repeat(3,46px)}
#metro .walkRow>button{grid-column:3;min-width:114px;font-size:14px;padding:4px 10px;margin:0}
#metro .trailMap{grid-area:1/2/4/3;display:flex;align-items:center;text-align:left;gap:12px;font-size:14px;padding:4px}
#metro .trailMap img{border:2px solid #72889f;width:43%;max-width:174px;height:auto;cursor:pointer;border-radius:10px}
#metro .trailMap button{display:block;font-size:14px;padding:5px 8px;margin:7px 0 0}
@media(max-width:710px){
#metro.walking .touchScreen{grid-template-columns:1fr 1fr;justify-items:center}
#metro .walkRow>button{grid-column:2;width:90%;min-width:0}
#metro .trailMap{grid-area:4/1/5/3;font-size:13px}
}

#metro .leaguePath{list-style:none;display:flex;justify-content:center;flex-wrap:wrap;padding:0;gap:4px;margin:2px auto 10px}
#metro .leaguePath li{background:#0f2045;color:#b1c7ed;border-radius:20px;padding:5px 12px;font-size:15px}
#metro .leaguePath .cleared{background:#12635e;color:#eaffee}
#metro .leaguePath .now{background:#ffe09a;color:#412644}
#metro .leagueLine{max-width:590px;margin:0 auto 8px}
#metro .leagueLine b{color:#ffe09a}
#metro .leagueNote{display:block;color:#bad4ff;margin-top:8px}
#metro .leagueStart{font-weight:800}
#metro .localEvent{font-size:18px;margin:6px auto;max-width:620px}
#metro .localEvent p{margin:6px}
#metro .localEvent strong{color:#ffe8a6}
#metro .localStamp{width:100%;max-height:245px;display:block;border-radius:12px}
#metro .localAnswer{font-size:18px}
#metro .award{width:min(100%,72vh);aspect-ratio:3/2;margin:0 auto;contain:strict}
#metro .award>svg{width:100%;height:100%;display:block}

#metro .stadium{position:relative;overflow:hidden;border-radius:14px;border:2px solid #7b8abf}
#metro .stadium>svg{width:100%;height:auto;display:block}
#metro .stadium .leagueAce{position:absolute;left:56%;width:31%;bottom:17%;filter:drop-shadow(0 5px 3px #10133180);animation:leagueFloat 2.4s ease-in-out infinite}
#metro .stadium .leagueAce .pet{display:block;width:100%;height:auto}
#metro .leagueConfetti rect{animation:leagueRain 2.6s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes leagueRain{0%{transform:translateY(-65px) rotate(0);opacity:0}22%,80%{opacity:1}100%{transform:translateY(60px) rotate(270deg);opacity:0}}
@keyframes leagueFloat{50%{transform:translateY(-4px)}}
@media(prefers-reduced-motion:reduce){#metro .leagueConfetti rect,#metro .stadium .leagueAce{animation:none}}

#metro .relayRoster{display:flex;gap:4px;margin-top:1px}
#metro .relayRoster span{font:bold 11px/16px system-ui;text-align:center;border-radius:8px;min-width:16px;color:var(--element);border:1px solid currentColor}
#metro .relayRoster .cleared{background:#215755;color:#98ffdc;border-color:transparent}
#metro .relayRoster .current{background:var(--element);color:#131a3a;box-shadow:0 0 0 1px #fff}
#metro .relayBar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 12px;border-radius:10px;padding:5px 8px;margin-bottom:5px;background:#0c1c3a;font-size:14px;line-height:1.25;color:#eef7ff}
#metro .relayBar b{color:var(--element)}
#metro .relayBar.imminent{background:#472439;box-shadow:inset 0 0 0 1px var(--element)}
#metro .relayCharge::before{content:'';position:absolute;inset:0;aspect-ratio:1;background:radial-gradient(circle,transparent 45%,var(--element) 66%,transparent 71%);opacity:.7;border-radius:50%;filter:drop-shadow(0 0 7px var(--element))}
#metro button.relayBlock{outline:2px solid #78ffe5;background:#154650}
@media(prefers-reduced-motion:no-preference){
 #metro .relayPulse::before{animation:relayWarning 1.1s ease-in-out infinite alternate}
}
@keyframes relayWarning{from{transform:scale(.92);opacity:.45}to{transform:scale(1.15);opacity:.95}}

#metro .gyTest{display:flex;justify-content:center;align-items:center;gap:14px;flex-wrap:wrap;margin:10px 0}
#metro .gyDemo{color:#ffe4a1;font-size:.92em}
#metro .gyDemo svg{display:block;margin:0 auto;height:58px;max-width:100%}
#metro .gySpeech{font-size:clamp(14px,2vw,17px)}

</style>`);
