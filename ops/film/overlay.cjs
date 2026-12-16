const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs')
const lines=require('./lines.json')
;(async()=>{
 const logo=await loadImage('../../web/public/paw.svg')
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
