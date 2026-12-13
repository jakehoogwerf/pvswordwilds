// Word Wilds 4. Keep the campus world paused on its map during city visits.
function metroAllowed() {
  return !!(save?.chapters?.u6 || settings.metroAccess ||
    (['localhost','127.0.0.1'].includes(location.hostname) && location.hash === '#metro'));
}
function enterMetro() {
  if (!save || !metroAllowed() || document.querySelector('#metro')) return;
  const m = save.metro ||= {cash:5000, bank:0, chapter:0, skills:{}, jobs:{}, pets:{},
    badges:[], owned:[], furniture:{}, stars:{}, side:[], district:0, car:0, outfit:0};
  const d=document.createElement('dialog');
  d.id='metro';
  document.body.append(d);
  d.onclose=()=>{silence(); d.remove()};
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
  const roots='Penny Vault Cyber Neon Metro Prism Watt Byte Credit Gold Solar Moon Astro Bolt Opal Shadow'.split(' ');
  const tails='pup fin lynx bear fox owl roo shell'.split(' ');
  const myth=['Avarion','Aureon Infinity','Chronora','Nebulark','Quantara','Eternox'];
  const names=[...starters,...Array.from({length:101},(_,i)=>roots[i%16]+tails[i>>4]),...myth];
  const recipes=Array.from({length:30},(_,i)=>[9+i,10+i,roots[i%16]+(i<16?'drake':'sphinx')]);
  const money=c=>'$'+(c/100).toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2});
  const rand=n=>Math.floor(Math.random()*n);
  const pay=c=>{if(m.cash<c){alert('Earn more at work or withdraw from WildBank.');return false}m.cash-=c;return true};
  let handlers=[], audio, timer;
  function silence(){clearInterval(timer);audio?.close();audio=null}
  function music(){
    if(audio){silence();return town()}
    audio=new AudioContext();let beat=0;
    timer=setInterval(()=>{
      const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
      o.frequency.value=[262,330,392,494,440,392,330,294][beat++%8]*(m.district===11?.75:1);
      g.gain.value=.035;g.gain.exponentialRampToValueAtTime(.0001,t+.33);
      o.connect(g).connect(audio.destination);o.start();o.stop(t+.34);
    },380);town()
  }
  const btn=(label,fn,cls='')=>'<button class="'+cls+'" data-m="'+(handlers.push(fn)-1)+'">'+label+'</button>';
  d.onclick=e=>{const b=e.target.closest('[data-m]');if(b&&d.contains(b)) handlers[b.dataset.m]()};
  function page(title,body){
    persist();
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
    const variant=[1/5000,1/2500,1/1000,1/500,1/100].reduce((v,p,i)=>v|| (roll<[.0002,.0006,.0016,.0036,.0136][i]?5-i:0),0);
    const pet=m.pets[id] ||= {lv:1,v:0};
    pet.v=Math.max(pet.v,variant);
    return variants[pet.v]+' '+names[id];
  }
  function start(){
    if(m.lead!=null)return town();
    page('🚆 Welcome to Metropolis',scenes[0]+'<p>Choose your travelling companion.</p>'+list([0,3,6],i=>btn(sprite(i)+names[i],()=>{
      addPet(i);m.lead=i;m.chapter=1;town()
    })));
  }
  function sprite(i){
    const hue=(i*79+30)%360, v=m.pets[i]?.v||0;
    return '<svg class="pet v'+v+'" viewBox="0 0 100 90" style="color:hsl('+hue+' 80% 63%)"><g fill="currentColor" stroke="#192445" stroke-width="4"><path d="M25 36 Q'+(i%3*12)+' 0 45 24L55 24Q'+(100-i%4*9)+' 0 75 36"/><ellipse cx="50" cy="53" rx="'+(30+i%8)+'" ry="28"/><circle cx="38" cy="46" r="4"/><circle cx="62" cy="46" r="4"/><path d="M43 59Q50 67 57 59"/></g><text x="40" y="32">'+['🪙','⚙️','💾','💎','🌙','⭐','🧬'][i%7]+'</text></svg>';
  }
  function town(){
    if(m.lead==null)return start();
    const i=m.district,c=m.chapter;
    page(districts[i],skyline(i)+btn('Explore streets',streets,'gold')+'<article><b>'+(c<20?'Chapter '+(c+1)+' · '+titles[c]:'Master of the Wilds')+'</b><p>'+(scenes[c]||'Aureon Infinity follows you through the city.')+'</p>'+ (c<20?btn(route[c]===i?'Continue story':'Go to '+districts[route[c]],story,'gold'):'')+'</article>'+
      list(['🗺 Travel','💼 Career','🏅 Licences','🌿 Wild encounter','🏠 Home','🧬 Lab','🐾 Team','💵 Money practice','📬 Help neighbours'],(s,j)=>btn(s,[map,careers,badges,wild,home,lab,team,practice,side][j])));
  }
  function story(){
    const c=m.chapter;
    if(c===16&&m.badges.length<8)return badges();
    if(route[c]!==m.district)return travel(route[c]);
    if(c===2&&!Object.values(m.jobs).some(Boolean))return careers();
    if(c===3&&!m.caught)return wild();
    if(c===9&&!m.fused)return lab();
    if(needs[c]!=null&&!m.badges.includes(needs[c])||c===16&&m.badges.length<8)return badges();
    const done=()=>{m.chapter++;m.cash+=5000;
      if(c===19){addPet(111);m.owned.push('Celestial Palace');return note('🎆 Master of the Wilds! Aureon Infinity joins your team. Your celestial palace awaits.')}
      note('Chapter complete! You earned $50.')}
    if([5,10,12,16,17,18].includes(c))return battle([,,,,,51,,,,,75,,84,,,,101,109,110][c],done);
    if(c===1||c===6||c===13)return task(0,done);
    done();
  }
  function task(k,done){
    const hard=(m.skills[k]||0)>=3;
    const a=2+rand(hard?11:5),b=2+rand(5),price=100*a+5*rand(20), tender=2000;
    const qs=[
      ['Make '+money(price),price,'Count notes first, then coins.'],
      ['A customer pays $20 for '+money(price)+'. Give change.',tender-price,'Count up from the price to $20.'],
      ['Save '+money(a*100)+' a day for '+b+' days. Deposit the total.',a*b*100,'Add the same amount each day.'],
      ['A garden is '+a+' m by '+b+' m. Find the perimeter in metres.',2*(a+b),'Add all four sides.'],
      ['Share '+a*b+' pizza slices equally among '+b+' tables.',a,'Divide the slices by the number of tables.'],
      ['Leave at 9:'+ (a<10?'0':'')+a+'. Arrive at 9:45. How many minutes?',45-a,'Subtract the starting minutes from 45.'],
      ['Orders today<br>Mon '+ '🟩'.repeat(a)+'<br>Tue '+'🟧'.repeat(b)+'<br>How many altogether?',a+b,'Each square is one order.'],
      ['Complete the pattern: '+[1,2,3].map(x=>x*a).join(', ')+', ?',4*a,'Find the difference between neighbours.'],
      [a+' × '+b+' = ?',a*b,'Count '+b+' groups of '+a+'.'],
      ['Round '+money(price+2)+' to the nearest 5 cents.',price,'Compare the two nearest multiples of five.'],
      ['Make '+money(price)+' with the fewest notes and coins.',price,'Start with the largest amount that fits.'],
      ['A receipt says '+money(price)+' + '+money(100*b)+' = '+money(price+b*100+50)+'. Enter the correct total.',price+b*100,'Add whole dollars and keep the cents.']
    ];
    const [q,target,hint]=qs[k],cash=k<3||k>=9, den=[10000,5000,2000,1000,500,200,100,50,20,10,5];
    let left=target,optimal=[],pile=[],wrong=0;
    for(const n of den)while(left>=n){optimal.push(n);left-=n}
    const choices=[target,target+1,target+a,target-1];choices.push(...choices.splice(0,rand(4)));
    function check(n){
      if(n===target&&(k!==10||pile.length===optimal.length)){
        m.skills[k]=Math.min(8,(m.skills[k]||0)+(wrong?0:1));return done()
      }
      wrong++;m.skills[k]=Math.max(0,(m.skills[k]||0)-1);
      if(wrong===3)return note(hint+'<p>'+q+'</p>'+(cash?optimal.map(money).join(' + ')+' = '+money(target):'Answer: '+target)+'. Try a similar task.',()=>task(k,done));
      pile=[];draw();
    }
    function draw(){
      const sum=pile.reduce((s,n)=>s+n,0);
      page('Year '+(hard?4:3)+' · '+(licences[k]||'Practice'),'<article>'+q+'<p>'+(wrong===1?'Have another go.':wrong===2?hint:'')+'</p></article>'+
        (cash?'<article id="counter">Drop money here or tap below<br>'+pile.map(money).join(' + ')+'<h3>'+money(sum)+'</h3>'+btn('Undo',()=>{pile.pop();draw()})+btn('Check',()=>check(sum),'gold')+'</article>'+
        list(den,n=>btn(money(n),()=>{pile.push(n);draw()},n>=500?'note':'coin')):
        list(choices,n=>btn(n,()=>check(n)))));
      if(cash){
        const counter=d.querySelector('#counter');
        counter.ondragover=e=>e.preventDefault();
        let held;
        d.querySelectorAll('.coin,.note').forEach(el=>{el.draggable=true;el.ondragstart=()=>held=el});
        counter.ondrop=e=>{e.preventDefault();held?.click()};
      }
    }draw()
  }
  function practice(){page('Money practice',list(['Count money','Give change','Deposit savings','Round cash','Fewest pieces','Check receipt'],(s,i)=>btn(s,()=>task([0,1,2,9,10,11][i],()=>note('Correct!',practice)))))}
  function careers(){
    page('Careers · choose a shift',list(jobs,(name,i)=>{
      const shifts=m.jobs[i]||0,rank=Math.min(9,Math.floor(shifts/3)),salary=salaries[rank];
      return btn(name+' · Rank '+(rank+1)+'<br>'+shifts+' shifts · $'+salary,()=>{
        m.job=i;
        const shift=n=>task([[1,9,11],[4],[2,10],[3],[4],[5],[6],[7],[0,1],[7],[5],[6]][i][i===0? n%3 : (i===2||i===8?n%2:0)],()=>{
          if(n<2)return shift(n+1);
          m.jobs[i]=shifts+1;m.cash+=salary*100;note('Payday! '+money(salary*100)+(rank<9&&shifts%3===2?' · Promoted!':''),careers)
        });shift(0)
      },m.job===i?'gold':'')
    }))
  }
  function badges(){page('City licences · '+m.badges.length+'/8',list(licences,(s,i)=>btn(s+(m.badges.includes(i)?' ✓':''),()=>{
    if(m.badges.includes(i))return;
    const test=n=>task(i,()=>n?test(n-1):battle(89+i,()=>{m.badges.push(i);note('Licence awarded! '+addPet(89+i))}));test(2)
  })))}
  function side(){
    const i=m.side.length;
    if(i===40)return note('All forty neighbours helped!');
    page('Neighbour '+(i+1)+' of 40','Help at '+districts[i%11]+' with '+licences[i%8]+'. '+btn('Help',()=>{
      m.district=i%11;task(i%8,()=>{m.side.push(i);m.cash+=10000;note('Thank you! $100 earned.'+(i%10===9?addPet(112+Math.floor(i/10)):''))})
    }))
  }
  function wild(){
    const id=rand(10)?9+(m.district*8+rand(8))%101:rand(3)*3;
    battle(id,()=>{m.caught=true;note('Befriended '+addPet(id)+'!')})
  }
  function battle(id,win){
    let hp=id>=98?4:2,life=3;
    const p=m.pets[m.lead], power=(m.stars[m.lead]||0)+(m.fusion?1:0)+(m.mentor&&save.team[m.mentor]?1:0);
    function turn(){
      const a=rand((m.skills[8]||0)>=3?11:5)+2,b=2+rand(9),answer=a*b;
      const options=[answer,answer+a,answer-1];options.push(...options.splice(0,rand(3)));
      page(names[id]+' · Lv '+Math.min(100,p.lv+2),sprite(id)+types[id%7]+' · '+'💗'.repeat(hp)+'<article>'+names[m.lead]+' · '+'💚'.repeat(life)+'<h3>'+a+' × '+b+' = ?</h3></article>'+list(options,n=>btn(n,()=>{
        if(n===answer){hp-=1+Number(power>0)+Math.floor(power/4);m.skills[8]=(m.skills[8]||0)+1}
        else {life--;m.skills[8]=Math.max(0,(m.skills[8]||0)-1)}
        if(!life)return note('Rest up and try again. '+a+' × '+b+' = '+answer);
        if(hp>0)return turn();
        p.lv=Math.min(100,p.lv+5);
        if(m.lead<9&&m.lead%3<2&&p.lv>=(m.lead%3+1)*20){addPet(m.lead+1);Object.assign(m.pets[++m.lead],p)}
        win()
      })))
    }turn()
  }
  function team(){
    page('Companions',list(Object.keys(m.pets),key=>{
      const i=+key,p=m.pets[i];
      return btn(sprite(i)+variants[p.v]+' '+names[i]+' Lv '+p.lv+' ⭐'+(m.stars[i]||0),()=>{
        m.lead=i;
        if(p.lv===100)return ascend(i,()=>p.lv=1);town()
      })
    })+list(Object.keys(save.team).filter(id=>SPECIES[id]&&lvOf(id)===100),id=>btn('Mentor · '+SPECIES[id].name,()=>{m.mentor=id;town()})))
  }
  function ascend(id,reset){
    if(m.stars[id]>=5)return town();
    page('Ascension','Return to level 1 for a permanent star? '+btn('Ascend',()=>{reset();m.stars[id]=(m.stars[id]||0)+1;team()})+btn('Cancel',town))
  }
  function lab(){
    const a=m.lead;
    if(m.fusion)return page('Fusion lab',m.fusion.name+' · Double strike '+btn('Separate',()=>{delete m.fusion;lab()}));
    page('Fuse with '+names[a],list(Object.keys(m.pets).map(Number).filter(i=>i!==a),b=>{
      const recipe=recipes.find(([x,y])=>x===Math.min(a,b)&&y===Math.max(a,b));
      const name=recipe?.[2]||names[a].slice(0,4)+names[b].slice(3);
      return btn(sprite(b)+name+' · $5',()=>{if(pay(500)){m.fusion={a,b,name};m.fused=true;lab()}})
    })+'<p>Both companions keep their levels and variants. Encounter more creatures to unlock more combinations.</p>')
  }
  const cars=['Walking','Bicycle','Scooter','Hoverboard','Hatchback','Supercar','Helicopter','Yacht','Private jet','UFO'];
  const properties=['Studio','Small house','Suburban home','Luxury apartment','Mansion','Penthouse','Private island','Floating fortress'];
  const decor=['🚽','🛝','🛏️','🎥','🎢','🦖','🐠','🚇','🦁','🏰','🪸','☁️','🛰️','🌕','🪐','🌌'];
  const luxury=['Golden toilet','Indoor waterslide','Diamond bed','Cinema','Rollercoaster','Dinosaur','Aquarium','Subway','Zoo','Golden mansion','Underwater palace','Floating castle','Space station','Moon','Planet','Pocket dimension'];
  function storeView(title,items,prices,key){
    page(title,list(items,(s,i)=>{
      const got=!prices[i]||m.owned.includes(s);
      return btn(s+'<br>'+(got?'Use':money(prices[i]*100)),()=>{
        if(!got){if(!pay(prices[i]*100))return;m.owned.push(s);m.assets=(m.assets||0)+prices[i]*100}
        m[key]=i;
        if(key==='car')map();else home()
      })
    }))
  }
  function garage(){storeView('Garage',cars,[0,100,500,2500,10000,250000,1e6,1e7,1e8,1e9],'car')}
  function housing(){storeView('Property',properties,[0,500,2500,10000,50000,250000,1e6,1e7],'house')}
  function shop(){storeView('Room shop',luxury,[1e5,25e4,5e5,1e6,5e6,1e7,25e6,5e7,1e8,25e7,5e8,1e9,5e9,1e10,1e11,1e12],'item')}
  function home(){
    const size=4+(m.house||0);
    page(properties[m.house||0],btn('Property',housing)+btn('Furniture',shop)+btn('Wardrobe',()=>storeView('Wardrobe',['🎓','👒','🎩','👑'],[0,10,100,10000],'outfit'))+
      '<p>Select furniture, then choose a square. Tap an occupied square to clear it.</p>'+
      ['🪴','🛋️','🪑','🪟','🧱',...decor.filter((s,i)=>m.owned.includes(luxury[i]))].map(s=>btn(s,()=>{m.selected=s;home()},m.selected===s?'gold':'')).join('')+
      '<div class="room" style="grid-template-columns:repeat('+size+',1fr)">'+Array.from({length:size*size},(_,i)=>{
        const k=(m.house||0)+'-'+i;
        return btn(m.furniture[k]||'·',()=>{if(m.furniture[k])delete m.furniture[k];else m.furniture[k]=m.selected||'🪴';home()})
      }).join('')+'</div>')
  }
  function bank(){
    page('WildBank · '+money(m.bank),'<input id="amount" aria-label="Dollars" type="number" min="0.01" step="0.01" placeholder="Dollars">'+[1,-1].map(sign=>btn(sign===1?'Deposit':'Withdraw',()=>{
      const field=d.querySelector('#amount'),n=Math.round(field.valueAsNumber*100);
      if(!field.checkValidity()||!Number.isSafeInteger(n)||n<=0||n>(sign===1?m.cash:m.bank))return note('Check your amount and balance.',bank);
      m.bank+=sign*n;m.cash-=sign*n;bank()
    })).join('')+btn('Donate $5',()=>{if(pay(500)){m.gifts=(m.gifts||0)+1;note('Thank you! Gifts: '+m.gifts)}}))
  }
  function phone(){
    if(m.lead==null)return start();
    const value=(m.cash+m.bank+(m.assets||0))/100;
    const rank=[0,100,1000,1e4,1e5,1e6,1e7,1e8,1e9,1e11,1e12].filter(n=>value>=n).length-1;
    page('WildPhone','Net worth '+money(value*100)+' · '+['Broke Graduate','Penny Saver','Money Maker','Rising Star','High Roller','Millionaire','Multimillionaire','Tycoon','Billionaire','Economic Overlord','Master of Money'][rank]+list(['🏦 WildBank','🗺 Map','💬 Messages','💼 Careers','🏡 Property','🛍 Shop','🧬 Fusion','🚘 Garage','🎵 Music '+(audio?'off':'on'),'🌤 Weather'],(s,i)=>btn(s,[bank,map,()=>note(scenes[m.chapter]||'Sunny: Thank you.'),careers,housing,shop,lab,garage,music,()=>note(weather())][i])))
  }
  function weather(){return ['Clear','Rain','Sunset'][Math.floor(Date.now()/120000)%3]}
  function travel(i){m.district=i;town()}
  function streets(){
    const places=['🏦','💼','🏡','🏅','🧬','🌿','🏬','🚘','📬','🚉'];
    const actions=[bank,careers,home,badges,lab,wild,shop,garage,side,map];
    const labels=['WildBank','Work','Home','Licence hall','Fusion lab','Park','Shop','Garage','Neighbours','Station'];
    const vehicle=['🚶','🚲','🛴','🛹','🚗','🏎️','🚁','🛥️','✈️','🛸'][m.car];
    let x=300,y=160,near=-1,last=0,keys=new Set();
    page(districts[m.district],'<canvas width="600" height="320" tabindex="0" style="width:100%;border-radius:14px"></canvas><p id="hint"></p>'+btn('Enter',interact,'gold')+'<p>Use arrow keys to move. Stop by a doorway and press Enter. Drive off either side to change districts.</p>'+btn('Change paint',()=>{m.paint=((m.paint||0)+60)%360;persist()}));
    const canvas=d.querySelector('canvas'),ctx=canvas.getContext('2d');
    canvas.focus();
    function interact(){if(near>=0)actions[near]()}
    canvas.onkeydown=e=>{
      if(e.key.startsWith('Arrow')||e.key==='Enter'){e.preventDefault();e.stopPropagation();keys.add(e.key)}
      if(e.key==='Enter'&&!e.repeat)interact()
    };
    canvas.onkeyup=e=>keys.delete(e.key);
    canvas.onblur=()=>keys.clear();
    function frame(t){
      if(!canvas.isConnected||!d.open)return;
      const speed=Math.min(40,t-last)*(.12+m.car*.028);last=t;
      x+=speed*(keys.has('ArrowRight')-keys.has('ArrowLeft'));
      y=Math.max(88,Math.min(232,y+speed*(keys.has('ArrowDown')-keys.has('ArrowUp'))));
      if(x<0||x>600){
        m.district=(m.district+(x<0?10:1))%11;
        d.querySelector('h2').textContent=districts[m.district];x=x<0?595:5;persist()
      }
      const box=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
      const night=weather()==='Sunset'||m.district>6;
      box(night?'#283257':'#6cbe93',0,0,600,320);
      box('#c9beae',0,77,600,166);box('#45526b',0,112,600,96);
      for(let i=0;i<600;i+=35)box('#ffe4a9',i,159,20,3);
      ctx.textAlign='center';near=-1;
      places.forEach((icon,i)=>{
        const bx=60+120*(i%5),by=i<5?6:248;
        box('#182749',bx-49,by+4,100,66);
        box('hsl('+((i*53+m.district*24)%360)+' 60% 57%)',bx-50,by,100,62);
        box('#192946',bx-50,by+42,100,20);
        ctx.font='29px serif';ctx.fillText(icon,bx,by+32);
        ctx.font='bold 13px sans-serif';ctx.fillStyle='white';ctx.fillText(labels[i],bx,by+57);
        if(Math.abs(x-bx)<52&&Math.abs(y-(i<5?88:232))<26)near=i
      });
      ctx.font='24px serif';ctx.fillText('🚌',600-(t/15)%650,143);ctx.fillText('🚕',(t/11)%650,194);
      ctx.fillText('🚶',(t/37)%630,104);
      ctx.save();ctx.filter='hue-rotate('+(m.paint||0)+'deg)';ctx.font='32px serif';ctx.fillText(vehicle,x,y+10);ctx.restore();
      if(companion.naturalWidth)ctx.drawImage(companion,x-38,y-10,23,23);
      if(weather()==='Rain')for(let i=0;i<80;i++)box('#bbecff88',(i*137)%600,(i*57+t/4)%320,2,9);
      d.querySelector('#hint').textContent=near<0?cars[m.car]+' · '+weather():'Enter '+labels[near];
      requestAnimationFrame(frame)
    }
    const companion=new Image();
    companion.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sprite(m.lead).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="100" height="90" '));
    requestAnimationFrame(frame)
  }
  function map(){
    page('WildMaps · '+cars[m.car],btn('Garage',garage)+list(districts,(s,i)=>btn(s,()=>{
      if(i===11&&m.badges.length<8)return note('Earn all eight licences.');
      if(i===12&&m.car<6&&m.chapter<20)return note('Choose an aircraft or finish the story.');
      travel(i)
    })))
  }
  function skyline(i){
    const night=weather()==='Sunset'||i>6;
    return '<div class="city" style="background:linear-gradient('+(night?'#342967,#fa8589':'#57cbff,#fff5bd')+')">'+
    '<svg viewBox="0 0 600 176"><defs><pattern id="windows" width="16" height="19" patternUnits="userSpaceOnUse"><rect x="4" y="3" width="7" height="9" fill="#ffdc87"/></pattern></defs><circle cx="480" cy="43" r="28" fill="#fff8d6"/>'+
    Array.from({length:14},(_,n)=>{const y=15+(n*59+i*37)%85;return '<g transform="translate('+n*44+' '+y+')"><rect width="41" height="140" rx="4" fill="hsl('+(190+i*11+n*4)+' 45% 36%)"/><rect width="41" height="140" fill="url(#windows)"/></g>'}).join('')+
    '<path fill="#459f82" d="M0 115H600V176H0Z"/><path stroke="#39415a" stroke-width="38" d="M0 151H600"/><path stroke="white" stroke-dasharray="15 12" d="M0 151H600"/><text class="traffic" y="153" font-size="31">🚕</text><text x="246" y="128" font-size="29">'+['🎓','👒','🎩','👑'][m.outfit]+['🚶','🚲','🛴','🛹','🚗','🏎️','🚁','🛥️','✈️','🛸'][m.car]+'</text></svg>'+sprite(m.lead)+'</div>'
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
#metro .v1,#metro .v2,#metro .v3,#metro .v4,#metro .v5{animation:shine 3s linear infinite}
@keyframes drive{from{transform:translateX(600px)}to{transform:translateX(-45px)}}
@keyframes shine{50%{filter:hue-rotate(180deg) drop-shadow(0 0 7px gold)}}
@media(prefers-reduced-motion:reduce){#metro *{animation:none!important}}
</style>`);
