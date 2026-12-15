// Run node scripts/creature-guide.cjs after editing the roster or renderer.
const path=require('node:path')
process.chdir(path.resolve(__dirname,'..'))
const fs=require('fs'),src=fs.readFileSync('metropolis.js','utf8')
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)))
const data="const m={pets:{},stars:{}};"+cut('  const types=', '  const jobs=')+cut('  const variants=', '  const money=')+cut('  function sprite(', '  function town(')+cut('  function typeOf(', '  function blend(')
const {names,types,recipes,typeOf,sprite}=Function(data+'return {names,types,recipes,typeOf,sprite}')()
const entries=names.map((name,i)=>[name,i,null]).concat(recipes.map(([i,j,n])=>[n,i,j]))
const groups=[[0,9,'Starter families'],[9,110,'Wild companions'],[110,116,'Mythicals'],[116,146,'Secret fusions']]
let y=90,art=''
const colours=['#ffcd75','#a1caff','#7af0db','#dfb6ff','#ffaab6','#a6b3ff','#9bf4bc']
function label(x,y,t,size,colour,align='middle'){return '<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-size="'+size+'" fill="'+colour+'">'+t+'</text>'}
art+=label(26,40,'WORD WILDS    /    METROPOLIS',17,'#74e8d2','start')+label(26,80,'Creature field guide',34,'#ffffff','start')+label(1174,78,'116 companions   +   30 secret recipes',18,'#ffcf81','end')
for(const [lo,hi,title] of groups){
art+=label(26,y+42,title+'    /    '+(hi-lo),22,'#ffdc94','start')
y+=60
const columns=lo===0?3:lo===110?6:lo===116?6:8
const cell=1160/columns
for(let n=lo;n<hi;n++){
const [name,i,j]=entries[n],x=20+(n-lo)%columns*cell,row=y+Math.floor((n-lo)/columns)*167,t=j==null?typeOf(i):6
art+='<g transform="translate('+x+' '+row+')"><rect width="'+(cell-7)+'" height="159" rx="15" fill="#1d3051"/><g transform="translate('+(cell-145)/2+' 0)">'+label(10,18,j==null?'#'+String(i+1).padStart(3,'0'):'F'+(n-115),11,'#a2b7cf','start')+
sprite(i,j).replace('<svg ','<svg x="12" y="16" width="114" height="101" ')+label(69,128,name,name.length>13?13:15,'white')+label(69,147,j==null?types[t]:names[i]+' + '+names[j],j==null?12:11,colours[t])+'</g></g>'
}
y+=Math.ceil((hi-lo)/columns)*167
}
fs.writeFileSync('metropolis-creatures.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 '+(y+18)+'" width="1200" height="'+(y+18)+'" font-family="Arial,sans-serif" font-weight="bold"><rect width="100%" height="100%" fill="#0f1b33"/>'+art+'</svg>')
console.log(entries.length,new Set(entries.map(x=>x[0])).size,y)
const html=fs.readFileSync('creatures.html','utf8')
const start=html.indexOf('const m={pets:')
const stop=html.indexOf('const el=id=>',start)
if(start<0||stop<=start||entries.length!==146)throw Error('Check field guide source markers and roster size')
fs.writeFileSync('creatures.html',html.slice(0,start)+data+html.slice(stop))
