const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs')
const lines=require('./lines.json')
;(async()=>{
 const logo=await loadImage(process.env.PAW_LOGO || '../../web/public/paw.svg')
 for(let i=0;i<lines.length;i++){
 const [title,s]=lines[i],n=String(i+1).padStart(2,'0'),canvas=createCanvas(1280,920),c=canvas.getContext('2d')
 c.fillStyle='#123b30';c.fillRect(0,0,1280,52);c.fillRect(0,812,1280,108)
 c.fillStyle='#ffcc80';c.fillRect(0,812,1280*(i+1)/15,4)
 c.drawImage(logo,27,9,32,32)
 c.fillStyle='#fffcf1';c.font='bold 25px Georgia';c.fillText('PawRelay',70,34)
 c.font='bold 20px Helvetica Neue';c.fillStyle='#ffcc80';c.fillText(n+'   /   '+title.toUpperCase(),253,34)
 c.textAlign='right';c.fillStyle='#f9efe0';c.font='bold 17px Helvetica Neue';c.fillText((i===8||i===9?'FRIEND':i===10||i===11?'ORGANIZER':'AI FUR GOOD')+'    •    SIMULATED PAYMENTS',1248,33)
 c.font='bold 27px Helvetica Neue';c.fillStyle='#fffdf5';c.textAlign='center'
 const words=s.split(' ');let best=[s],dif=Infinity
 if(c.measureText(s).width>1170)for(let k=1;k<words.length;k++){
 let split=[words.slice(0,k).join(' '),words.slice(k).join(' ')]
 const [x,y]=split.map(t=>c.measureText(t).width)
 if(Math.abs(x-y)<dif&&Math.max(x,y)<1195){best=split;dif=Math.abs(x-y)}
 }
 best.forEach((line,j)=>{if(c.measureText(line).width>1195)throw Error('oversized '+n);c.fillText(line,640,best.length===1?877:858+j*35)})
 fs.writeFileSync('film/'+n+'.png',canvas.toBuffer('image/png'))
 }
})()

// Editorial notes sit below Milo's photo. Keep the live checkout and fee lines in view.
// The first panel is a counterfactual. Only the second path was settled in the demo.
const stages=[
 ['IF A GOES FIRST   /   RM10 EACH','RM0.40 short','RM17.40 after fees   ·   Need RM17.80'],
 ['B FIRST   /   RM10 LIMIT','B gives RM10','RM8.70 for food   ·   RM9.10 left'],
 ['A FINISHES   /   RM10.41 LIMIT','A gives RM10.41','RM17.80 after fees   ·   Gap closed'],
]
for(const [i,[title,amount,caption]] of stages.entries()){
 const card=createCanvas(1280,760),ctx=card.getContext('2d')
 ctx.fillStyle=i?'#143e31':'#ffdf97'
 ctx.beginPath();ctx.roundRect(44,523,595,218,22);ctx.fill()
 ctx.fillStyle=i?'#ffdf97':'#87411b'
 ctx.font='bold 22px Helvetica Neue';ctx.fillText(title,74,573)
 ctx.fillStyle=i?'#fffdf5':'#143e31'
 ctx.font='bold 52px Georgia';ctx.fillText(amount,72,639)
 ctx.font='bold 24px Helvetica Neue';ctx.fillText(caption,74,699)
 if(i===0){
 ctx.fillStyle='#143e31'
 ctx.beginPath();ctx.roundRect(57,102,580,65,15);ctx.fill()
 ctx.fillStyle='#fffdf5';ctx.font='bold 25px Helvetica Neue'
 ctx.fillText('Limits     A   RM10.41      /      B   RM10.00',86,144)
 }
 fs.writeFileSync('film/note'+i+'.png',card.toBuffer('image/png'))
}
const split=createCanvas(1280,760),pen=split.getContext('2d')
pen.fillStyle='#123b30';pen.fillRect(636,0,8,760);pen.fillRect(0,628,1280,132)
pen.fillStyle='#ffdf97';pen.textAlign='center';pen.font='bold 40px Georgia'
pen.fillText('1 month   ·   Rank 4',320,703);pen.fillText('42 months   ·   Rank 1',960,703)
fs.writeFileSync('film/ranks.png',split.toBuffer('image/png'))
