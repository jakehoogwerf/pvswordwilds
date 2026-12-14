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
  m.training=record(m.training);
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
  const licences=['Currency','Commerce','Banking','Engineering','Hospitality','Transport','Data','Innovation'];
  const titles=['Welcome to the Real World','Fifty Dollars and a Dream','Your First Paycheck','The New Neighbourhood','Something Doesn’t Add Up','Meet Team Profit','A Friend’s Fortune','The Great Shopping Mystery','Trouble at the Bank','The Fusion Laboratory','Sunny’s Secret','The Price of Power','Locked Out','Dr Nought’s Discovery','The Billionaire’s Ball','Betrayal','The Golden Skyscraper','Best Friends, Worst Enemies','The Creature That Bought the World','Some Things Are Priceless'];
  const scenes=[
    'Sunny waves from the train. “Two graduates, one tiny flat and fifty dollars each. Race you to our first million!”',
    'Your new landlord hands you a key. “The studio is yours. Can you help me count the float for the corner shop?”',
    'Sunny has an interview at Team Profit. You have your first shift. Open Careers and finish a job.',
    'A neighbour has lost a little creature. Win a wild encounter to bring it home.',
    'Two identical receipts show different totals. Earn the Currency Licence to investigate.',
    'Chairman Cash smiles from every screen. “At Team Profit, even friendship earns interest.” His collector blocks the road.',
    'Sunny pulls up in a golden limo. “I got the job! I can buy anything now.” Except the driver won’t let Sunny get out.',
    'A price label changes as you reach for it. Earn the Commerce Licence to prove the shop is overcharging.',
    'Every missing cent goes into one account. The bank needs your Banking Licence to trace it.',
    'Professor Dividend has built a machine powered by the missing cents. Try a reversible fusion in the lab.',
    'A familiar signature is on the approval form. Sunny has authorised every experiment.',
    'A fused creature is trying to break free. Earn the Engineering Licence to stop the conveyor.',
    'Sunny cancels your access pass. “You had your turn being the hero.” A Shadow guard approaches.',
    'Dr Nought calls. “Their account ends in forty zeroes. Even I think that’s excessive! Something ancient is feeding on greed.”',
    'The invitation says catering staff only. Bring a Hospitality Licence to the ball.',
    'Sunny hands your evidence to Chairman Cash. “I was tired of always coming second.” Stop the getaway train with a Transport Licence.',
    'Collect all eight licences. The lift rises through Profit Tower. Chairman Cash and Professor Dividend are waiting.',
    'Sunny sends out an old friend. The starter refuses to attack. “You remember us?” Sunny whispers. A shadow takes its place.',
    'Avarion bursts from the vault. Sunny grabs your hand. “Let’s do this together, like we used to.”',
    'Sunny returns every stolen cent. Dr Nought grins. “Your debt to each other? Zero.” A golden infinity symbol lights the sky.']
  const route=[0,0,1,5,0,1,9,1,2,8,8,4,10,8,3,6,11,11,11,0];
  const needs={4:0,7:1,8:2,11:3,14:4,15:5};
  const variants=['','Shimmer','Golden','Prismatic','Shadow','Cosmic'];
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
    if(audio){silence();return town()}
    if(!window.AudioContext)return note('Audio is unavailable on this device.');
    audio=new AudioContext();audio.resume();
    timer=setInterval(()=>{
      const [,base,tune]=score[m.track>=0&&Number.isInteger(m.track)&&m.track<score.length?m.track:currentTrack];
      const i=beat++%16;
      tone(base+tune[i],.48,.08);
      if(i%4===0)tone(base-12+[0,0,5,7][i/4],1,.04,'triangle');
    },245);town()
  }
  function soundDesk(){
    page('Sound studio',btn(audio?'Mute':'Start music',music)+'<p>Volume</p>'+
      [0,25,50,75,100].map(v=>btn(v+'%',()=>{m.volume=v;soundDesk()},v===volume()?'gold':'')).join('')+
      '<p>Choose a track or let the music follow your journey.</p>'+
      list(['Automatic',...score.map(t=>t[0])],(t,i)=>btn(t,()=>{m.track=i-1;if(!audio)music();soundDesk()},(m.track??-1)===i-1?'gold':'')))
  }
  const btn=(label,fn,cls='')=>'<button class="'+cls+'" data-m="'+(handlers.push(fn)-1)+'">'+label+'</button>';
  d.onclick=e=>{const b=e.target.closest('[data-m]');if(b&&d.contains(b)) handlers[b.dataset.m]()};
  function page(title,body){
    currentTrack=m.district===11?3:m.district>=7?2:m.district>0?1:0;
    persist();
    d.classList.toggle('walking',body.includes('class="walk"'));
    d.innerHTML='<header>'+btn('🏙 City',town)+btn('📱 WildPhone',phone)+'<strong>'+money(m.cash)+'</strong>'+btn('🚆 Return',()=>d.close())+'</header><main><h2>'+title+'</h2>'+body+'</main>';
    d.scrollTop=0;
    // Only the current screen needs callbacks.
    const live=[];
    d.querySelectorAll('[data-m]').forEach(b=>{live.push(handlers[b.dataset.m]);b.dataset.m=live.length-1});
    handlers=live;
  }
  function note(msg,next=town){page('Metropolis',msg+'<p>'+btn('Continue',next,'gold')+'</p>')}
  const list=(items,fn)=>'<section>'+items.map(fn).join('')+'</section>';
  function addPet(id){
    const roll=Math.random();
    const v=roll<.0002?5:roll<.0006?4:roll<.0016?3:roll<.0036?2:roll<.0136?1:0;
    const pet=m.pets[id] ||= {lv:1,v:0};
    pet.v=Math.max(pet.v,v);
    pet.catches=(pet.catches||0)+1;
    return [variants[pet.v],names[id]].filter(Boolean).join(' ');
  }
  function start(){
    if(m.lead!=null)return town();
    page('🚆 Welcome to Metropolis',scenes[0]+btn('Watch arrival',()=>screen(0,start))+'<p>Choose your travelling companion.</p>'+list([0,3,6],i=>btn(sprite(i)+names[i],()=>{
      addPet(i);m.lead=i;m.chapter=1;town()
    })));
  }
  function sprite(i,partner=i===m.fusion?.a?m.fusion.b:null){
    // Also serialised as a stand-alone SVG image by the street renderer.
    const fused=partner!=null, b=fused?partner:i;
    const family=id=>id<9?Math.floor(id/3):Math.min(9,Math.floor((id-9)/10));
    const f=family(i),g=family(b);
    const v=Math.max(m.pets[i]?.v||0,m.pets[b]?.v||0);
    const stars=Math.min(5,Math.max(m.stars[i]||0,m.stars[b]||0));
    const hue=id=>id<9?[345,156,203][family(id)]+(id%3)*12:(id*137+47)%360;
    const ink='#171935',cream='#fff4c8',gold='#ffcd45';
    const primary=[`hsl(${hue(i)},76%,65%)`,'#8ff7fc',gold,'#fa94d2','#514477','#28347c'][v];
    const accent=[`hsl(${(hue(b)+(fused?0:45))%360},83%,48%)`,'#128ca8','#d37519','#58e1dd','#b961eb','#80bfff'][v];
    const path=(d,fill=primary,w=2.3)=>`<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="${w}"/>`;
    const mirror=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>';
    const round=(x,y,r,fill,stroke='none',w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
    const gem=(x,y,z,colour)=>`<path transform="translate(${x} ${y}) scale(${z})" d="M0-9 3-2 8 0 3 2 0 9-3 2-8 0-3-2Z" fill="${colour}"/>`;
    const crown=path('M34 22 29 7 42 14 50 3 58 14 71 7 66 22Z',gold)+gem(50,15,.52,'#f86a5e');
    if(i===111&&!fused){
      const feather=path('M39 45Q20 43 3 11Q2 39 12 43L4 40Q8 56 20 58L11 58Q20 69 42 61Z',gold)+path('M14 31L31 48 15 44 33 55','none',1.5);
      return '<svg class="pet v'+v+'" viewBox="0 0 100 90" stroke-linejoin="round">'+mirror(feather)+
        path('M50 64C19 38 19 87 50 64C81 38 81 87 50 64','none',8)+
        '<path d="M50 64C19 38 19 87 50 64C81 38 81 87 50 64" fill="none" stroke="#ffce54" stroke-width="4"/>'+
        mirror(path('M44 30L24 10Q23 28 34 35Z',gold))+path('M29 32Q50 5 71 32L65 50 50 58 35 50Z',v?primary:'#273382')+
        mirror(path('M34 34L46 39Q37 44 34 34Z',cream,1))+gem(50,30,.75,gold)+crown+
        Array.from({length:stars},(_,j)=>gem(50+(j-(stars-1)/2)*10,81,.6,gold)).join('')+'</svg>'
    }
    const ears=[
      path('M28 41Q14 37 15 12Q38 11 41 29Z')+path('M23 20Q32 20 34 30L24 30Z',accent,0),
      path('M37 25Q8 16 8 34T35 70L42 47Z',accent)+path('M17 33L31 38M16 42L26 46','none'),
      path('M36 50Q19 40 3 30Q3 46 12 48L5 51Q13 64 31 60Z',accent),
      path('M21 40L18 6 45 24Z')+path('M26 33L24 16 37 26Z',cream,0),
      path('M25 39H17V17','none',4)+round(17,15,5,accent,ink)+path('M25 33H11V54H27Z',accent),
      path('M37 37Q6 3 24 2Q39 0 42 30Z')+path('M35 28Q19 5 26 8Q34 12 37 26',accent,0),
      path('M26 42L5 28 10 49 4 62 32 55Z',accent),
      round(24,26,16,primary,ink)+round(24,26,10,cream),
      path('M36 36L15 32 7 14 22 20 26 4 42 30Z',accent)+gem(24,25,.65,cream),
      path('M32 63Q2 53 3 14L17 30 12 10Q30 18 35 43Z',cream)+path('M26 64Q8 66 3 42L24 52Z',accent)
    ];
    const head=[
      'M21 48C21 8 79 8 79 48C82 81 18 81 21 48Z',
      'M18 45Q18 18 50 21Q82 18 82 45L71 60Q50 77 29 60Z',
      'M20 48Q30 19 44 23L39 10 56 20 63 14 62 24Q79 28 80 48Q81 68 50 71Q19 68 20 48Z',
      'M21 44Q28 15 50 22Q72 15 79 44L87 51 77 55 82 59 50 73 18 59 23 55 13 51Z',
      'M20 33Q20 21 32 21H68Q80 21 80 33V54Q80 66 68 66H32Q20 66 20 54Z'
    ];
    const feet=f===1?path('M35 59Q0 74 24 81Q64 92 90 67L77 68Q92 63 93 53Q73 64 57 59Z',accent):
      mirror(path('M40 60Q14 69 24 78L44 78 49 63Z',accent));
    const mark=[round(50,30,6,gold,ink)+path('M50 26V34','none'),gem(50,30,.8,cream),
      path('M41 26L50 36 59 26 50 29Z',accent,0),mirror(path('M34 30L43 35 40 26Z',accent,0)),
      path('M43 26H57V33H43Z',accent,1),mirror(round(44,30,3,cream))][(i+g)%6];
    const mouth=[
      path('M39 54C36 41 64 41 61 54C60 63 40 63 39 54Z','#ffa498')+mirror(round(46,53,2,ink)),
      path('M43 53Q50 57 57 53M50 55V62L46 65M50 62L54 65','none'),
      path('M39 51L50 44 61 51 50 62Z',gold),
      path('M42 54Q46 59 50 54Q54 59 58 54M46 49L50 53 54 49Z',ink),
      path('M41 51H59V58H41Z',cream)+path('M47 51V58M53 51V58','none',1)
    ][[0,1,2,3,4,3,1,3,1,3][f]];
    const eyes=mirror(round(35,44,6,ink)+round(33,42,2.5,'white')+round(29,51,2.4,cream));
    const halo=stars||v||fused?round(50,44,39,'none',v===5?'#95caff':gold,1.8)+mirror(gem(8,24,.7,'white')+gem(10,68,.9,gold)):'';
    const aura=v===5?mirror(gem(26,38,.42,'white')+gem(37,61,.37,'white')+round(29,56,1,'white')):v===4?mirror(path('M27 34L43 41','none',4)):'';
    return `<svg class="pet v${v}" viewBox="0 0 100 90" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="50" cy="79" rx="35" ry="5" fill="#101432" opacity=".34"/>${halo}${feet}
      ${fused?mirror(ears[f]):''}${mirror(ears[g])}${path(head[f%5])}
      ${mark}${eyes}${mouth}${aura}${(i<9&&i%3===2)||i>=98||stars===5?crown:''}
      ${fused?gem(50,67,1.2,cream)+gem(50,67,.7,accent):''}
      ${Array.from({length:stars},(_,j)=>gem(50+(j-(stars-1)/2)*10,83,.65,gold)).join('')}</svg>`;
  }
  function town(){
    if(m.lead==null)return start();
    streets()
  }
  function story(){
    const c=m.chapter;
    if(c===16&&m.badges.length<8)return badges();
    if(route[c]!==m.district)return travel(route[c]);
    if(scripts[c]&&!m.films.includes(c))return premiere(c,story);
    if(c===2&&!Object.values(m.jobs).some(Boolean))return careers();
    if(c===3&&!m.caught)return note('Walk into the tall grass beside the path in Central Park. Look for a moving creature and step onto its tile.');
    if(c===9&&!m.fused&&m.cash<500)return note('Fusion costs $5. Finish a shift or withdraw some savings first.',careers);
    if(c===9&&!m.fused)return lab();
    if(needs[c]!=null&&!m.badges.includes(needs[c]))return badges();
    const done=()=>{m.chapter++;m.cash+=5000;receipt(titles[c],5000);
      if(c===19){addPet(111);m.owned.push('Celestial Palace');m.house=8;return note('🎆 Master of the Wilds! Aureon Infinity joins your team. Your celestial palace awaits.')}
      note('Chapter complete! You earned $50.')}
    if([5,10,12,16,17,18].includes(c))return battle([,,,,,51,,,,,75,,84,,,,101,109,110][c],done);
    if(c===1||c===6||c===13)return task(0,done);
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
      page('Year '+(hard?4:3)+' · '+(licences[k]||'Practice'),'<article>'+text+'</article>'+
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
  function badges(){page('City licences · '+m.badges.length+'/8',list(licences,(s,i)=>btn(s+(m.badges.includes(i)?' ✓':''),()=>{
    if(m.badges.includes(i))return;
    const test=n=>task(i,()=>n?test(n-1):battle(89+i,()=>{m.badges.push(i);note('Licence awarded! '+addPet(89+i))}));test(2)
  })))}
  const scripts={
    0:['Platform four','Sunny','The train’s here! Bet I can save a hundred dollars before you do.','I kept our school photo. Here, you take the window seat.'],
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
      '<text x="480" y="185" font-size="63">Master of the Wilds</text>'+
      '<text x="480" y="255" font-size="26">Presented to</text>'+
      '<text x="480" y="330" font-size="'+Math.min(47,1150/name.length)+'">'+esc(name)+'</text>'+
      '<text x="480" y="398" font-size="24">For earning eight city licences and bringing Sunny home.</text>'+
      '<text x="480" y="465" font-size="22" fill="#765624">Professor P · Infinity University</text></g>'+
      '<g transform="translate(417 470)">'+sprite(111).replace('<svg ','<svg width="126" height="120" ')+'</g></svg>';
    page('Your certificate','<div class="award">'+card+'</div>'+btn('Save certificate',()=>{
      const a=document.createElement('a');
      a.download='Metropolis-certificate.svg';a.href=URL.createObjectURL(new Blob([card],{type:'image/svg+xml'}));
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
    },'gold'))
  }
  // Each district hosts eight residents. The field guide also shows the next
  // available fusion pair so collectors never have to guess how to start.
  function guide(){
    const residents=[...new Set(Array.from({length:8},(_,j)=>9+(m.district*8+j)%101))];
    const found=residents.filter(i=>m.pets[i]).length;
    const trail=recipes.find(r=>!m.discoveries.includes(r[2]));
    const target=trail?trail.slice(0,2).map(i=>names[i]+' · '+districts[Math.floor((i-9)/8)]).join('<br>'):'Every secret fusion discovered!';
    page('Field guide · '+districts[m.district],'<p>'+found+' / '+residents.length+' residents befriended</p>'+
      btn('Return to the trails',town,'gold')+btn('Travel',map)+btn('Team',team)+
      list(residents,i=>'<article>'+sprite(i,null)+names[i]+'<br><small>'+types[typeOf(i)]+' · '+(m.pets[i]?'Befriended':'Wild')+'</small></article>')+
      '<article><b>Next fusion clue</b><p>'+target+'</p>'+btn('Fusion lab',lab)+'</article>'+
      '<p>Type advantage follows this loop. Each type gets one extra point against the next.</p>'+types.join(' → ')+' → '+types[0])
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
  function wild(id){
    battle(id,()=>{
      m.caught=true;
      const visitor=addPet(id);
      const rescue=Object.keys(m.pets).length<2&&m.chapter===3?'<p>Your neighbour also entrusted you with '+addPet(9)+'!</p>':'';
      note(sprite(id)+'Befriended '+visitor+'!'+rescue)
    },true)
  }
  function battle(id,win,isWild=false){
    const p=m.pets[m.lead],boss=id>=98;
    const level=Math.min(100,p.lv+2);
    const power=(m.stars[m.lead]||0)+(m.fusion?1:0)+mentorPower();
    const attackType=m.fusion?6:typeOf(m.lead), defence=typeOf(id);
    const edge=(attackType+1)%7===defence;
    let hp=(boss?4:2)+Math.floor(level/40),life=3,feedback='';
    const max=hp;
    function turn(){
      const advanced=(m.skills[8]||0)>=3;
      const a=rand(advanced?11:5)+2,b=2+rand(9);
      const mode=rand(4),x=a*10+b,y=b*2;
      const [expr,answer,hint]=[
        [a+' × '+b,a*b,'Think of '+a+' groups of '+b],
        [a*b+' ÷ '+b,a,'What times '+b+' makes '+a*b+'?'],
        [x+' + '+y,x+y,'Add tens and ones separately.'],
        [x+' − '+y,x-y,'Count up from '+y+' to '+x+'.']
      ][mode];
      const options=[answer,answer+a,answer-1];options.push(...options.splice(0,rand(3)));
      page((isWild?'Wild ':'')+names[id]+' · Lv '+level,
        '<div class="arena"><div>'+sprite(m.lead)+leadName()+'<br>'+types[attackType]+' · '+'💚'.repeat(life)+'</div><b>VS</b><div>'+sprite(id)+types[defence]+'<br><meter min="0" max="'+max+'" value="'+hp+'"></meter> '+hp+'</div></div>'+
        '<article>'+(edge?'Type advantage! +1 damage. ':'')+(feedback||'Correct answers power your next move.')+'<h3>'+expr+' = ?</h3>'+hint+'</article>'+
        list(options,n=>btn(n,()=>{
          if(n===answer){
            const damage=1+Number(power>0)+Math.floor(power/4)+Number(edge);
            hp-=damage;m.skills[8]=Math.min(8,(m.skills[8]||0)+1);
            feedback='Correct! '+damage+' damage.';tone(79,.34,.09)
          }else{
            life--;m.skills[8]=Math.max(0,(m.skills[8]||0)-1);
            feedback=expr+' = '+answer+'. You can do this!';tone(48,.45,.06)
          }
          if(!life)return note('Rest up and try again. '+expr+' = '+answer);
          if(hp>0)return turn();
          p.lv=Math.min(100,p.lv+5);advanceCompanions();
          if(id===110)addPet(id);
          win()
        }))+(isWild?btn('Run away',town):''))
      currentTrack=boss?3:2;
    }turn()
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
    const body='<article>'+sprite(m.lead)+'<b>'+leadName()+'</b> · '+types[typeOf(m.lead)]+'<br>'+companions.length+' / '+names.length+' companions · '+(m.discoveries||[]).length+' / 30 secret fusions<br>'+btn('Fusion lab',lab)+'</article>';
    const cards=list(companions,key=>{
      const i=+key,p=m.pets[i];
      return btn(sprite(i,null)+names[i]+'<br><small>'+variants[p.v]+' Lv '+p.lv+' ★'+(m.stars[i]||0)+'</small>',()=>{
        if(m.fusion)return lab();
        m.lead=i;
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
  function lab(){
    const a=m.lead;
    if(m.fusion){
      const {a:x,b}=m.fusion;
      return page('Fusion lab',sprite(x,b)+'<b>'+blend(x,b)+'</b><p>'+names[x]+' + '+names[b]+' · +1 battle power</p>'+btn('Separate',()=>{delete m.fusion;lab()})+btn('Keep together',town))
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
    page(properties[house],btn('Property',housing)+btn('Furniture',shop)+btn('Wardrobe',wardrobe)+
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
  function phone(){
    if(m.lead==null)return start();
    const total=m.cash+m.bank+(m.assets||0);
    const rank=[0,100,1000,1e4,1e5,1e6,1e7,1e8,1e9,1e11,1e12].filter(n=>total>=n*100).length-1;
    const title=rank===10&&m.gifts>=10?'Beyond Wealth':['Broke Graduate','Penny Saver','Money Maker','Rising Star','High Roller','Millionaire','Multimillionaire','Tycoon','Billionaire','Economic Overlord','Master of Money'][rank];
    const apps=[
      ['🎬 Story replay',theatre],['🎚 Sound settings',soundDesk],
      ['🏦 WildBank',bank],['🗺 Map',map],['💬 Messages',()=>note(scenes[m.chapter]||'Sunny: Thank you.',phone)],['💼 Careers',careers],['🏡 Property',housing],['🛍 Shop',shop],['🧬 Fusion',lab],['🚘 Garage',garage],['🎵 Music '+(audio?'off':'on'),music],['🌤 Weather',()=>note(weather()+' in '+districts[m.district],phone)],
      ['🧢 Wardrobe',wardrobe],['🧾 Receipts',receipts],['📊 Net worth',()=>note('Wallet '+money(m.cash)+'<br>+ savings '+money(m.bank)+'<br>+ purchases '+money(m.assets||0)+'<h3>'+money(total)+'</h3>',phone)],
      ['📰 City news',()=>note((titles[m.chapter]||'Team Profit falls')+'<p>'+m.side.length+' neighbours helped · '+m.badges.length+' licences earned.</p>',phone)],
      ['📷 Album',()=>page('Companion album',list(Object.keys(m.pets),id=>'<article>'+sprite(+id)+names[id]+'</article>')+btn('Back',phone))],
      ['🏆 Milestones',()=>note('Licences '+m.badges.length+'/8<br>Chapters '+m.chapter+'/20<br>Neighbours '+m.side.length+'/40<br>Gifts '+(m.gifts||0),phone)]
    ];
    page('WildPhone','<article style="background:linear-gradient(145deg,'+(wallpaper[m.wall]||wallpaper[0])+',#16214b);border:4px solid #526aa1;border-radius:25px">'+metroAvatar()+'<h3>'+title+'</h3>Net worth '+money(total)+chooseColour('Wallpaper','wall',wallpaper,phone)+list(apps,([label,action])=>btn(label,action))+'</article>')
  }
  function weather(){return ['Clear','Rain','Sunset'][Math.floor(Date.now()/120000)%3]}
  function travel(i){if(i!==m.district)delete m.position;m.district=i;town()}
  function visitRoom(id,label,service){
    const [icon,counter,alt,activity,line]=[
      ['🏦','Teller','Receipts',receipts,'Save a little each payday and watch your balance grow.'],
      ['💼','Choose a shift','Wardrobe',wardrobe,'Every three successful shifts earn a promotion up to rank ten.'],
      ['🛋️','Decorate','Property',housing,'The studio is yours. Pick out some furniture and make it feel like home.'],
      ['🏅','Sit a test','Practice',practice,'Three questions and one battle earn a licence.'],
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
  function streets(){
    const k=m.district, c=m.chapter, width=35,height=26,cols=15,rows=11;
    const labels=['WildBank','Jobs','Home','Licences','Fusion lab','Ranger','Shop','Garage','Neighbours','Station'];
    const actions=[bank,careers,home,badges,lab,guide,shop,garage,side,map];
    const floor=['.','q','p','q','r','g','s','s','p','q','k','m','q'][k];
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
    const walkable=(x,y)=>'.F=,dD'.includes(tiles[y]?.[x]||'!');
    const pos=m.position;
    const valid=pos?.district===k&&Number.isInteger(pos.x)&&Number.isInteger(pos.y)&&walkable(pos.x,pos.y)&&tiles[pos.y][pos.x]!=='D';
    let x=valid?pos.x:17,y=valid?pos.y:9,dir=valid&&Object.hasOwn(DIRS,pos.dir)?pos.dir:'down';
    let rustled=-500;
    let bx=walkable(x-1,y)&&x>1?x-1:x,by=y,step=null,path=[],last=0,frameNo=0,cameraX=0,cameraY=0,grass=0,paused=false;
    const held=new Set(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const remember=()=>{m.position={district:k,x,y,dir}};
    remember();
    const quest=c<20?(route[c]===k?'Continue story':'Go to '+districts[route[c]]):'Certificate';
    const objective=c===3&&!m.caught&&k===5?'Search the tall grass for your neighbour’s lost friend.':scenes[c]||'Aureon Infinity has joined your team!';
    page(districts[k],
      '<div class="walk"><canvas tabindex="0" width="960" height="704" aria-label="Explore '+districts[k]+'. Walk with arrows or WASD, Shift to run, Enter to interact. Tap the ground to walk."></canvas>'+
      '<div class="walkHUD"><span id="terrain" role="status"></span><span>'+m.badges.length+'/8 licences</span></div></div>'+
      '<div class="walkRow"><div class="walkPad">'+['left','up','down','right'].map((a,i)=>'<button aria-label="Walk '+a+'" data-dir="'+a+'">'+['◀','▲','▼','▶'][i]+'</button>').join('')+'</div>'+
      btn('A · Talk',interact,'gold')+btn('🗺 Travel',map)+btn('Field guide',guide)+'</div>'+
      '<small>Arrows / WASD · Shift to run · Enter to interact · Tap anywhere to walk</small>'+
      '<article class="mission"><b>'+(c<20?'Chapter '+(c+1)+' · '+titles[c]:'Master of the Wilds')+'</b><p>'+objective+'</p>'+btn(quest,c<20?story:certificate,'gold')+'</article>'+
      '<details><summary>City shortcuts</summary>'+list(['💼 Career','🏅 Licences','🏠 Home','🧬 Lab','🐾 Team','💵 Money practice','📬 Help neighbours','Postcard','Garage'],(s,i)=>btn(s,[careers,badges,home,lab,team,practice,side,postcard,garage][i]))+
      (m.car?btn('Paint vehicle',()=>{m.paint=((m.paint||0)+60)%360;town()}):'')+'</details>');
    const canvas=d.querySelector('.walk canvas'),ctx=canvas.getContext('2d'),status=d.querySelector('#terrain');
    const updateHint=text=>{if(status.textContent!==text)status.textContent=text};
    const active=()=>d.open&&canvas.isConnected;
    canvas.focus({preventScroll:true});
    const npcs=[{x:18,y:7,label:'!',fn:story},{x:13,y:14,label:'?',fn:side},{x:21,y:21,label:'★',fn:postcard}];
    if(c>=20)npcs[0].fn=certificate;
    const npcAt=(u,v)=>npcs.find(n=>n.x===u&&n.y===v);
    const doorAt=(u,v)=>doors.find(n=>n.x===u&&n.y===v);
    const nearby=()=>npcs.find(n=>Math.abs(n.x-x)+Math.abs(n.y-y)===1);
    function enterDoor(b){
      x=b.x;y=b.y+1;dir='down';remember();
      visitRoom(b.id,labels[b.id],actions[b.id]);
    }
    function interact(){
      if(paused||step)return;
      const b=doorAt(x,y-1);
      if(b)return enterDoor(b);
      if(nearby())return nearby().fn();
      if(y===12||y===13)return map();
      updateHint('Walk up to a door or someone with a ! or ?')
    }
    const buddies=new Map();
    function icon(id){
      if(!buddies.has(id)){
        const image=new Image();
        image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sprite(id).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="96" height="86" '));
        buddies.set(id,image)
      }
      return buddies.get(id)
    }
    const resident=n=>9+(k*8+n)%101;
    const roam=patches.slice(0,6).map(([u,v,w,h],i)=>({
      x:u+(i%2?1:w-2),y:v+1,u,v,w,h,id:resident((i+rand(3))%8),next:1400+i*330
    }));
    const treasure={x:lake===4?30:4,y:23};
    const chestHere=()=>!m.finds.includes(k);
    function encounter(id,now){
      paused=true;held.clear();path=[];m.cooldown=4;remember();persist();
      updateHint('Something is moving in the grass!');
      SFX.rustle();
      draw(now);
      setTimeout(()=>{if(active())wild(id)},reduced?0:360);
    }
    function arrive(now){
      remember();
      const b=doorAt(x,y);
      if(b)return enterDoor(b);
      if(x===0||x===width-1){
        const left=x===0;
        m.district=exits[left?0:1];m.position={district:m.district,x:left?width-2:1,y,dir};
        return town()
      }
      if(chestHere()&&x===treasure.x&&y===treasure.y){
        m.finds.push(k);m.cash+=2500;receipt('Hidden city cache',2500);
        return note('You found the '+districts[k]+' cache! $25 earned · '+m.finds.length+' / 13 discovered.')
      }
      if(m.cooldown>0)m.cooldown--;
      if(tiles[y][x]===',')rustled=now;
      if(tiles[y][x]===','){
        grass++;
        const friend=roam.find(a=>a.x===x&&a.y===y);
        if(!m.cooldown&&(friend||grass>=9||Math.random()<.16))return encounter(friend?.id??(!m.caught||rand(10)?resident(rand(8)):rand(3)*3),now)
      }
      if(frameNo%8===0)persist()
    }
    // Breadth-first routes let a tap go around walls and ponds. A door
    // only terminates a route when explicitly chosen.
    function navigate(tx,ty){
      if(paused)return;
      const b=doors.find(n=>Math.abs(n.x-tx)<=2&&ty<=n.y&&ty>=n.y-3);
      if(b){tx=b.x;ty=b.y}
      const npc=npcAt(tx,ty);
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
          if((b||npc)&&tiles[sy][sx]!==','&&tiles[h][a]===',')continue;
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
      if(!step){
        const next=path.shift()||Array.from(held).reverse().map(key=>KEYMAP[key]).find(Boolean);
        if(typeof next==='function')return next();
        if(!next)return;
        dir=next;
        const [dx,dy]=DIRS[dir],u=x+dx,v=y+dy;
        if(!walkable(u,v)||npcAt(u,v))return;
        step={x:u,y:v,t:0};frameNo++
      }
      step.t=Math.min(1,step.t+dt/(held.has('Shift')?82:m.car?100:155));
      if(step.t===1){
        bx=x;by=y;x=step.x;y=step.y;step=null;arrive(now)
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
    bg.width=width*48;bg.height=height*48;
    const g=bg.getContext('2d');g.scale(3,3);
    function label(context,text,u,v,colour='#fff'){
      context.save();context.font='bold 6px sans-serif';context.textAlign='center';
      const w=context.measureText(text).width+5;
      context.fillStyle='#172340';context.fillRect(u-w/2,v-7,w,10);
      context.fillStyle=colour;context.fillText(text,u,v);
      context.restore()
    }
    tiles.forEach((line,v)=>line.forEach((tile,u)=>{
      const variant=Math.floor(hash(u+k,v)*4)%4;
      const base=tile==='T'?treeTile(floor,variant):tile==='='?pathTile(variant,0,floor):groundTile(floor,variant);
      g.drawImage(base,u*16,v*16,16,16);
      if(tile===',')g.drawImage(tallGrass(),u*16,v*16,16,16);
      if(tile==='d')paintTile(g,'d',u,v,0);
      if(tile==='F')for(let j=0;j<3;j++){
        const xx=u*16+3+j*5,yy=v*16+3+(j*7+variant)%10;
        g.fillStyle='#337544';g.fillRect(xx,yy,1,4);
        g.fillStyle=['#fff6b4','#ffa5bf','#fff'][j];g.fillRect(xx-1,yy-1,3,2)
      }
      if(v===12||v===13){
        g.fillStyle='#4a5570';g.fillRect(u*16,v*16,16,16);
        g.fillStyle='#ffe493';g.fillRect(u*16,v*16+(v===12?15:0),9,1);
        if([3,17,31].includes(u))for(let j=1;j<16;j+=4){g.fillStyle='#eee9cf';g.fillRect(u*16+1,v*16+j,14,2)}
      }
    }));
    const palette=['#329bb6','#ce5541','#599553','#b06bc1','#477bd2','#339475','#db8251','#5c648a','#c54870','#387799'];
    const windowCount=WINDOWS.length;
    for(const b of doors){
      paintBuilding(g,{kind:'city',id:'metro'+b.id,x:b.x-2,y:b.y-3,w:5,h:4,doorOff:2,roof:palette[(b.id+k)%10],label:labels[b.id]});
      const u=b.x*16,v=b.y*16;
      g.fillStyle='#573831';g.fillRect(u,v-3,16,19);g.fillStyle='#a25d36';g.fillRect(u+2,v-1,12,16);
      g.fillStyle='#a6e1ef';g.fillRect(u+3,v,10,6);g.fillStyle='#ffee93';g.fillRect(u+11,v+8,2,2);
      g.fillStyle='#ad3947';g.fillRect(u-1,v+15,18,3)
    }
    WINDOWS.length=windowCount;
    label(g,'◀ '+districts[exits[0]],52,193);
    label(g,districts[exits[1]]+' ▶',width*16-52,193);
    const stride=(a,b,t)=>a+(b-a)*t;
    const colours=['orange','pink','green'];
    const friends=colours.map(colour=>trainerCanvas('down',0,colour));
    function draw(now){
      const t=step?.t||0,px=stride(x,step?.x??x,t),py=stride(y,step?.y??y,t);
      const ux=stride(bx,x,t),uy=stride(by,y,t);
      cameraX=Math.max(0,Math.min(width-cols,px-7));
      cameraY=Math.max(0,Math.min(height-rows,py-5-Math.max(0,Math.min(2,11-py))));
      ctx.setTransform(4,0,0,4,-Math.round(cameraX*64),-Math.round(cameraY*64));
      ctx.drawImage(bg,0,0,width*16,height*16);
      for(let j=0;j<height;j++)for(let i=0;i<width;i++){
        if(tiles[j][i]==='W')ctx.drawImage(waterTile(Math.floor(now/500)%2,hash(i,j)<.16),i*16,j*16,16,16)
      }
      if(weather()==='Sunset'||k===10){
        ctx.fillStyle='#30246542';ctx.fillRect(0,0,width*16,height*16)
      }
      if(!reduced){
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
        ctx.drawImage(friends[i],n.x*16,n.y*16-5,16,20);
        label(ctx,n.label,n.x*16+8,n.y*16-9+bob,'#ffe16d')
      });
      function companion(id,a,b){
        const im=icon(id);
        dropShadow(ctx,a*16,b*16);
        if(im.naturalWidth)ctx.drawImage(im,a*16-3,b*16-6+bob,22,21)
      }
      for(const a of roam){
        if(now>a.next&&!reduced){
          const nx=a.x+(Math.random()<.5?-1:1),ny=a.y+(Math.random()<.5?-1:1);
          a.next=now+1700+rand(1600);
          const oldX=a.x,oldY=a.y;
          if(nx>=a.u&&nx<a.u+a.w)a.x=nx;
          if(ny>=a.v&&ny<a.v+a.h)a.y=ny;
          if((a.x===x&&a.y===y)||(a.x===step?.x&&a.y===step?.y)){a.x=oldX;a.y=oldY}
          a.fromX=oldX;a.fromY=oldY;a.start=now
        }
        const f=Math.min(1,(now-(a.start??-1000))/400);
        companion(a.id,stride(a.fromX??a.x,a.x,f),stride(a.fromY??a.y,a.y,f))
      }
      if(ux!==px||uy!==py){
        companion(m.lead,ux,uy);
        ctx.fillStyle='#ffdf62';ctx.beginPath();ctx.arc(ux*16+8,uy*16-7,1.7,0,Math.PI*2);ctx.fill()
      }
      dropShadow(ctx,px*16,py*16);
      if(m.car&&[12,13].includes(y)){
        ctx.save();ctx.translate(px*16+8,py*16+10);ctx.scale(.65,.65);
        vehicle(0,0,m.car,'hsl('+(m.paint||210)+' 85% 65%)',dir==='left');ctx.restore()
      }else ctx.drawImage(pFrame(dir,step?1+frameNo%2:0),px*16,py*16-5,16,20);
      if(tiles[Math.round(py)][Math.round(px)]===',')ctx.drawImage(tallGrass(),0,18,32,14,px*16,py*16+9,16,7);
      const age=(now-rustled)/300;
      if(age>=0&&age<1&&!reduced)for(const sign of [-1,1]){
        ctx.fillStyle='#d4ff7b';ctx.fillRect(x*16+8+sign*(5+age*7),y*16+11-9*Math.sin(age*Math.PI),2,1.5)
      }
      if(paused)label(ctx,'!',px*16+8,py*16-10,'#fff05a');
      if(weather()==='Rain'&&!reduced&&k!==10){
        ctx.fillStyle='#ffffff77';
        for(let i=0;i<80;i++)ctx.fillRect(cameraX*16+(i*71)%240,cameraY*16+(i*31+now/6)%176,.5,3)
      }
    }
    function loop(now){
      if(!active()||paused)return;
      const dt=Math.min(50,now-last);last=now;
      advance(dt,now);
      if(!active()||paused)return;
      const shop=doorAt(x,y-1);
      updateHint(shop?'Enter '+labels[shop.id]:nearby()?'Press Enter to talk':tiles[y][x]===','?'🌿 Tall grass · listen for rustling':y===12||y===13?'Follow the road to the next district':'Walk through tall grass to find creatures');
      draw(now);requestAnimationFrame(loop)
    }
    draw(0);requestAnimationFrame(loop)
  }
  function lockedRoute(i){
    if(i===11&&m.badges.length<8)return 'Collect all eight city licences.';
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
        const mark=lockedRoute(i)?'🔒':i===m.district?(i===target?'● ★':'●'):i===target?'★':m.postcards.includes(i)?'✓':'';
        return '<div style="left:'+x+'%;top:'+y+'%">'+btn('<span>'+symbols[i]+' '+mark+'</span>'+districts[i],()=>ride(i),i===m.district?'gold':i===target?'nextStop':'')+'</div>'
      }).join('')+'</div>';
    page('WildMaps · '+cars[m.car],'<div class="railkey">● '+districts[m.district]+
      (target!=null?' &nbsp; ★ Story · '+districts[target]:'')+' &nbsp; ✓ Stamped</div>'+grid+
      btn('Garage',garage)+btn('Postcard · '+m.postcards.length+' / 13',postcard)+btn('Fare challenge',fareChallenge)+
      '<p>Choose a stop to travel for free. Visit each landmark for a stamp.</p>')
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
</style>`);
