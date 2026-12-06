'use strict';
const fs=require('node:fs'),vm=require('node:vm'),{resolve}=require('node:path'),assert=require('node:assert/strict');
const bank=require('./themes.cjs');
assert.deepEqual(Object.values(bank.themes).map(t=>t.name),['鮨','串','焼肉','居酒屋','中華','イタリアン']);
assert.equal(new Set(Object.values(bank.themes).map(t=>t.layout)).size,6);
for(const [id,t] of Object.entries(bank.themes)){
 assert.match(bank.css,new RegExp('\\.theme-'+id));
 assert.ok(t.groups.length>=5);
 assert.ok(t.groups.flatMap(([,rows])=>rows).length>=20);
 assert.equal(new Set(t.groups.map(([name])=>name)).size,t.groups.length);
 assert.match(bank.art[id],/^<svg/);
 assert.ok(Object.keys(bank.cardArt[id]).every(name=>t.groups.some(([,d])=>d.some(r=>r[0]===name))));
 assert.ok(Object.values(bank.cardArt[id]).every(svg=>/^<svg/.test(svg)));
 assert.ok(t.groups.every(([name,rows])=>name&&rows.every(r=>r[0]&&Number.isInteger(r[1]))));
}
const context={exports:{},require:id=>id==='node:crypto'?require(id):id==='./themes.cjs'?bank:new Proxy({},{get:()=>class{}})};
vm.runInNewContext(fs.readFileSync(resolve(__dirname,'index.cjs'),'utf8'),context);
(async()=>{
 const page=await context.exports.handler({requestContext:{http:{method:'GET'},domainName:'example.test'},rawPath:'/case/practice'});
 assert.equal(page.statusCode,200);
 const js=page.body.match(/<script>([\s\S]*?)<\/script>/)[1];
 new vm.Script(js);
 if(!process.argv[2])return;
 const mock='<script>window.fetch=async()=>({ok:true,status:200,json:async()=>({siteName:"検証店舗",items:[{slot:1,name:"提出された料理",price:"700",note:"非表示の依頼メモ",hasPhoto:true,hasPreview:true}],itemCount:3,menu:{none:true}})});</script>';
 const test=()=>{setTimeout(()=>{
  const q=new URLSearchParams(location.search), s=q.get('sample'), proof=q.get('preview'), el=document.querySelector('#work');
  let pass=false;
  if(proof&&s){
   pass=Boolean(el.querySelector('.theme-'+s+' .osh-menu-head')&&el.querySelector('.theme-'+s+' .osh-chapter')&&el.querySelectorAll('.osh-switch a').length===7&&el.querySelector('.osh-switch [aria-current=page]')?.getAttribute('href')?.includes(s)&&el.textContent.includes('架空')&&!el.textContent.includes('提出された料理')&&!el.querySelector('img[src*="/photo/"]'));
   const cards=[...el.querySelectorAll('.osh-card')],d=el.querySelector('.osh-dish-dialog');
   pass=pass&&cards.length>=5&&cards.every(c=>c.querySelector('svg')&&c.getAttribute('aria-haspopup')==='dialog');
   const tabs=[...el.querySelectorAll('.osh-pages [role=tab]')],panels=[...el.querySelectorAll('[role=tabpanel]')];
   pass=pass&&tabs.length>=5&&panels.filter(p=>!p.hidden).length===1&&!panels[0].hidden;
   tabs.at(-1).click();
   pass=pass&&!panels.at(-1).hidden&&panels[0].hidden&&tabs.at(-1).getAttribute('aria-selected')==='true';
   tabs.at(-1).dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}));
   pass=pass&&!panels[0].hidden&&document.activeElement===tabs[0];
   const first=cards[0], panel=first?.closest('[role=tabpanel]');
   tabs.find(t=>t.getAttribute('aria-controls')===panel?.id)?.click();
   first?.click();pass=pass&&d.open&&d.querySelector('h2')?.textContent===first.querySelector('strong')?.textContent&&Boolean(d.querySelector('svg'));
   d.querySelector('button').click();pass=pass&&!d.open;
  }
  else if(proof)pass=Boolean(el.querySelector('.theme-sushi img[src="/api/practice/photo/1"]')&&el.textContent.includes('提出された料理')&&el.textContent.includes('700円')&&!el.textContent.includes('非表示の依頼メモ')&&!el.querySelector('video')&&!el.querySelector('.osh-hero-art')&&!el.querySelector('.osh-card'));
  else pass=Boolean(el.firstElementChild.querySelector('a[href="?preview=1"]')&&el.querySelector('#item-1 video')&&!el.querySelector('.osh-shell'));
  document.body.dataset.test=pass&&document.documentElement.scrollWidth<=window.innerWidth+1?'passed':'failed';
 },25)};
 fs.writeFileSync(process.argv[2],page.body.replace('<script>',mock+'<script>')+'<script>('+test.toString()+')()</script>');
})().catch(e=>{console.error(e);process.exitCode=1});
