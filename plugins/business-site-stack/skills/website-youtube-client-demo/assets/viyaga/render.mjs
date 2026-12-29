import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {readFileSync,mkdirSync} from 'node:fs'
const req=createRequire(resolve('package.json'))
const {chromium}=req('playwright'), icons=req('lucide-react'), {createElement}=req('react'),{renderToStaticMarkup}=req('react-dom/server')
const logo='data:image/png;base64,'+readFileSync(new URL('./logo.png',import.meta.url)).toString('base64')
const out=resolve(process.argv[2]||'channel-brand')
const [format,...fields]=process.argv.slice(3)
if(format && (!['videos','shorts'].includes(format)||fields.length!==5||fields.some(v=>!v.trim()||/[|\r\n]/.test(v)))) {
 throw Error('Expected output folder, videos or shorts, ID, line one, line two, label and icon')
}
const browser=await chromium.launch()
try {
const page=await browser.newPage()
const render=async(name,width,height,html)=>{
 await page.setViewportSize({width,height})
 await page.setContent('<style>*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 89% 25%,#11544e,transparent 67%),#061d28;color:white;font: bold 42px Segoe UI;overflow:hidden}section{position:absolute;inset:0}i{display:block;position:absolute;border:3px solid #52ffc031;border-radius:50%}header{display:flex;background:white;border-radius:22px;align-items:center;width:243px;height:91px;justify-content:center}header img{width:202px}h1{font:normal 124px Impact;margin:0;line-height:1.08;text-transform:uppercase;white-space:nowrap}strong{color:var(--a);font-weight:normal}aside{position:absolute;display:grid;place-items:center;width:366px;height:366px;background:linear-gradient(145deg,#fff,#d1f6eb);border-radius:86px;box-shadow:0 20px 0 #93bdba,0 48px 60px #00141d88;transform:rotate(9deg);color:#083a3a}aside b{position:absolute;width:118px;height:118px;display:grid;place-items:center;bottom:-25px;right:-28px;border-radius:50%;color:#082930;background:var(--a);transform:rotate(-9deg)}p{font-size:36px;text-transform:uppercase;letter-spacing:2px;margin:0}footer{height:9px;background:#25be87;position:absolute;bottom:0;width:100%}</style>'+html)
 await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));for(const h of document.querySelectorAll("h1,p")){let n=parseFloat(getComputedStyle(h).fontSize);while(h.scrollWidth>h.clientWidth&&n>25)h.style.fontSize=--n+"px"}})
 await page.screenshot({path:join(out,name+'.jpg'),quality:95})
}
const icon=(key,size)=>renderToStaticMarkup(createElement(icons[key],{size,strokeWidth:1.75}))
const rings=(x,y)=>[490,640,790,940,1090].map(d=>'<i style="left:'+(x-d/2)+'px;top:'+(y-d/2)+'px;width:'+d+'px;height:'+d+'px"></i>').join('')
const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
for(const group of (format?[format]:['videos','shorts'])){
 const portrait=group==='shorts'
 mkdirSync(join(out,group),{recursive:true})
 const seen=new Set()
 const lines=format?[fields.join("|")]:readFileSync(join(out,group+'.txt'),'utf8').trim().split(/\r?\n/).filter(Boolean)
 for(const line of lines){
 const [id,a,b,tag,key]=line.split('|').map(s=>s.trim())
 if(!/^[\w-]+$/.test(id)||seen.has(id)||!a||!b||!tag||!Object.hasOwn(icons,key))throw Error(line)
 seen.add(id)
 const accent=/Tamil/.test(tag)?'#ffce64':/shop|store|Diwali|furniture/i.test(line)?'#89cdff':'#56edb4'
 const x=portrait?540:1250,y=portrait?750:433
 await render(group+'/'+id,portrait?1080:1600,portrait?1920:900,
 '<section style="--a:'+accent+'">'+rings(x,y)+'<header style="position:absolute;left:'+(portrait?418:88)+'px;top:'+(portrait?300:86)+'px"><img src="'+logo+'"></header><aside style="left:'+(x-183)+'px;top:'+(y-183)+'px">'+icon(key,231)+'<b>'+icon('Check',80)+'</b></aside><div style="position:absolute;left:82px;width:916px;top:'+(portrait?1080:277)+'px;text-align:'+(portrait?'center':'left')+'"><h1>'+safe(a)+'<br><strong>'+safe(b)+'</strong></h1><p style="margin-top:65px;white-space:nowrap">'+safe(tag)+'</p></div><footer></footer></section>')
 }}
if(!format)await render('banner',2560,1440,rings(220,720)+rings(2340,720)+'<section style="display:flex;align-items:center;justify-content:center;gap:70px"><header style="width:378px;height:151px"><img style="width:330px" src="'+logo+'"></header><div style="border-left:3px solid #31bd90;padding-left:65px"><div style="font:90px Impact;color:#61f0bc">WEBSITES &amp; APPS</div><div style="font:600 40px Segoe UI">Business software demos in English &amp; Tamil</div></div></section>')
} finally {await browser.close()}
