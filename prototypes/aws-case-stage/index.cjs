const templateThemes=require('./themes.cjs');
const {randomBytes,createHash}=require('node:crypto');
const {DynamoDBClient,GetItemCommand,PutItemCommand,DeleteItemCommand}=require('@aws-sdk/client-dynamodb');
const {SESv2Client,SendEmailCommand}=require('@aws-sdk/client-sesv2');
const {S3Client,PutObjectCommand,GetObjectCommand}=require('@aws-sdk/client-s3');
const db=new DynamoDBClient(),ses=new SESv2Client(),s3=new S3Client();
const A={practice:{name:'ひつじの隠れ家（受付からの検証）'},menu:{name:'ひつじの隠れ家（検証）'},web:{name:'通常Web（検証）'}};
const secret=()=>randomBytes(32).toString('hex'),hash=x=>createHash('sha256').update(x).digest('hex'),now=()=>Math.floor(Date.now()/1000);
const sk=x=>({pk:{S:x}});const table=()=>process.env.TABLE_NAME;
async function get(k){const r=await db.send(new GetItemCommand({TableName:table(),Key:sk(k),ConsistentRead:true}));return r.Item?JSON.parse(r.Item.data.S):null;}
async function put(k,v,ttl,options={}){await db.send(new PutItemCommand({TableName:table(),Item:{...sk(k),data:{S:JSON.stringify(v)},...(ttl?{ttl:{N:String(ttl)}}:{})},...options}));}
const H={'cache-control':'no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff','x-frame-options':'DENY','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' blob:; media-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
const json=(x,statusCode=200,cookies)=>({statusCode,headers:{...H,'content-type':'application/json; charset=utf-8'},body:JSON.stringify(x),...(cookies?{cookies}:{})});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const configuredCount=n=>Number.isInteger(n)&&n>=1&&n<=20;
const countFor=(c,d)=>c==='web'?1:configuredCount(d?.itemCount)?d.itemCount:3;
const dynamic=c=>/^m-[a-f0-9]{24}$/.test(c);
const has=c=>Object.hasOwn(A,c)||dynamic(c),valid=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function html(title,body,js=''){return{statusCode:200,headers:{...H,'content-type':'text/html; charset=utf-8'},body:'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>body{margin:0;background:#f6f2fb;color:#242139;font:16px/1.65 system-ui,sans-serif}main{max-width:690px;margin:2rem auto;padding:1.4rem;background:white;border-radius:18px}header{color:#6340a6;font-weight:800}section{border:1px solid #ddd4ea;padding:1em;margin-top:1em;border-radius:12px}label,textarea,input{display:block;width:100%;box-sizing:border-box;margin:.4em 0}input,textarea,button{font:inherit;padding:.45em}button{background:#5c399e;color:white;border:0;border-radius:7px;cursor:pointer;min-height:44px}button:active:not(:disabled){transform:translateY(2px);filter:brightness(.86)}button:focus-visible{outline:3px solid #9675cd;outline-offset:3px}button:disabled{cursor:default;opacity:.78}button[data-busy="true"]{cursor:wait}input[aria-invalid="true"],textarea[aria-invalid="true"]{outline:2px solid #a13823;outline-offset:1px}button[data-busy="true"]::before{content:"";display:inline-block;width:.72em;height:.72em;margin-right:.5em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){button[data-busy="true"]::before{animation:none}}.feedback[data-kind]{margin:.7em 0 0;padding:.65em .8em;border-radius:8px;background:#f1eafa;color:#452679}.feedback[data-kind="success"]{background:#e8f5ec;color:#17552c}.feedback[data-kind="error"]{background:#fff1ec;color:#822713}.picker{position:relative;display:block;margin:.45em 0 0}.picker input{position:absolute;inset:0;opacity:0;margin:0;height:100%;cursor:pointer}.pick-action{display:block;padding:.68em .8em;min-height:48px;box-sizing:border-box;background:#efe8fb;color:#432579;border:1px solid #7455a6;border-radius:8px;text-align:center;font-weight:700}.picker:focus-within .pick-action{outline:3px solid #9675cd;outline-offset:2px}.picker:has(input[aria-invalid="true"]) .pick-action{border:2px solid #a13823}.pick-name{display:block;margin:.24em 0 .65em;color:#544b62;font-size:.9em;overflow-wrap:anywhere}.menu-state{padding:.75em .9em;margin:.8em 0;background:#f4f1f8;border-radius:8px}.menu-state[data-saved="true"]{background:#e9f6ee;color:#17552c}.menu-state ul{margin:.4em 0 0;padding-left:1.3em;overflow-wrap:anywhere}.menu-actions{display:flex;flex-wrap:wrap;gap:.6em;margin:.75em 0}.menu-actions button{flex:1 1 12em;padding:.5em .75em}.menu-actions button[data-selected="true"]{background:#e9f6ee;border:2px solid #2c7950;color:#17552c;opacity:1}.menu-file-form{border-top:1px solid #ddd4ea;padding-top:.75em}.picker[data-selected="true"] .pick-action{background:#e9f6ee;border-color:#2c7950;color:#17552c}.proof{margin:.8em 0;padding:.75em;background:#f4f1f8;border-radius:8px}.proof video{width:100%;display:block;aspect-ratio:4/3;background:#221c31;border-radius:6px}.proof-link{display:block;padding:.65em;color:white;background:#5c399e;border-radius:7px;text-align:center;font-weight:700}a:not(.proof-link){color:#512b8d}main.site-proof>header,main.site-proof>h1,main.site-proof>p{display:none}.site-proof{background:#f8f9f9;color:#1a272b}.osh-top{display:flex;justify-content:space-between;align-items:center;gap:.5em;flex-wrap:wrap;border-bottom:1px solid #c8d2d4;padding-bottom:.85em;font-size:.83em;color:#394e54}.osh-top span{padding:.24em .55em;background:#e2ecee;border-radius:3px}.osh-hero{padding:clamp(1.6rem,6vw,3.3rem) 0 1.4rem}.osh-hero h1,.osh-hero p,.osh-item h2{font-family:"Hiragino Mincho ProN","Yu Mincho",serif}.osh-hero p{margin:0;font-size:1.05rem;letter-spacing:.08em}.osh-hero h1{margin:.3em 0 0;font-size:clamp(2.1rem,7vw,3.3rem);letter-spacing:.09em;line-height:1.22}.osh-item{padding:1.1rem 0;border-top:1px solid #a7b7ba}.osh-item img{width:100%;display:block;aspect-ratio:4/3;object-fit:contain;background:#172225}.osh-row{display:flex;justify-content:space-between;align-items:baseline;gap:1rem;padding-top:.75em}.osh-row h2,.osh-row p{margin:0}.osh-row p{white-space:nowrap;font-variant-numeric:tabular-nums}.osh-foot{padding-top:1em;border-top:1px solid #c8d2d4;color:#394e54;font-size:.85em}.sub{font-size:.9em;color:#5f5770}@media(max-width:720px){main{margin:.7rem}}'+templateThemes.css+'</style><main><header>UGOKUWEB ／ AWS検証</header><h1>'+esc(title)+'</h1>'+body+'</main>'+(js?'<script>'+js+'</script>':'')+'</html>'};}
async function issue(c,target,seconds=900){const key=secret();await put('K#'+hash(key),{c,target,expires:now()+seconds},now()+Math.max(seconds,15)+600);return key;}
const feedbackJS=`
function feedback(node,kind,message){node.className='feedback';node.dataset.kind=kind;node.textContent=message;}
function busy(b,caption){
 if(b.disabled)return null;
 const original=b.textContent;
 b.disabled=true;b.dataset.busy='true';b.textContent=caption;
 return ()=>{b.disabled=false;delete b.dataset.busy;b.textContent=original;};
}
`;
function UI(c){const a=A[c]||{name:'動くメニュー｜案件ページ'};return html(a.name,'<p>'+(c==='web'?'ウェブ制作の内容を提出するページです。':'今のお店のメニューと、動かしたい料理の元写真・品名・表示価格を提出できます。')+'</p><p class="sub">提出には、受付時に登録したメールでの本人確認が必要です。</p><section id="entry"><form id="login"><label>受付時に登録したメールアドレス<input id="email" type="email" autocomplete="email" required></label><button id="send" type="submit">ログインメールを送る</button></form><p id="state" role="status" aria-atomic="true"></p></section><div id="work"></div>',`
${feedbackJS}
const themeData=${JSON.stringify(templateThemes.themes)};
const themeArt=${JSON.stringify(templateThemes.art)};
const demoCardArt=${JSON.stringify(templateThemes.cardArt)};
const c=${JSON.stringify(c)}, isMenu=c!=='web', $=s=>document.querySelector(s), api='/api/'+c, state=$('#state'), key=new URLSearchParams(location.hash.slice(1)).get('key');let to=Number(new URLSearchParams(location.search).get('item'))||1;
const clearKey=()=>{if(key)history.replaceState(null,'',location.pathname+location.search);};
function recovery(){
 const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 const id='ugoku-redeem:'+c;
 try{let a=sessionStorage.getItem(id);if(!a){a=random();sessionStorage.setItem(id,a);}return a;}catch{return random();}
}
async function req(p='',data){const r=await fetch(api+p,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{}).catch(()=>{throw Error('通信結果を確認できませんでした。再操作する前に、受信箱または案件の提出状況をご確認ください。');});const j=await r.json().catch(()=>{throw Error('処理の結果を確認できませんでした。');});if(!r.ok){const e=Error(j.error||'処理の結果を確認できませんでした。');e.status=r.status;throw e;}return j}
$('#login').onsubmit=async e=>{
 e.preventDefault();const end=busy($('#send'),'メール送信中…');if(!end)return;
 feedback(state,'pending','ログインメールの送信をリクエストしています。');
 try{feedback(state,'success',(await req('/issue',{email:$('#email').value,target:to})).message);}
 catch(x){feedback(state,'error',x.message);}
 finally{end();}
};
function label(parent,txt,type,name){const l=document.createElement('label');l.textContent=txt;const v=document.createElement(type);v.name=name;l.append(v);parent.append(l);return v;}

function picker(parent,heading,action,name,accept,required=false){
 const line=document.createElement('label');line.textContent=heading;parent.append(line);
 const area=document.createElement('span'), caption=document.createElement('span'), f=document.createElement('input'), state=document.createElement('span');
 area.className='picker';caption.className='pick-action';caption.textContent=action;
 f.type='file';f.name=name;f.accept=accept;f.required=required;
 f.setAttribute('aria-label',action+'（'+heading+'）');
 state.className='pick-name';state.setAttribute('aria-live','polite');
 const update=()=>{const x=f.files[0];caption.textContent=x?'✓ 選択済み・選び直す':action;area.dataset.selected=String(Boolean(x));state.textContent=x?x.name+'（'+(x.size/1048576).toFixed(1)+' MB）':'まだ選択されていません';f.removeAttribute('aria-invalid');};
 area.append(caption,f);line.append(area,state);f.addEventListener('change',update);update();return {f,update};
}
const IMAGE_LIMIT=3145728;
const supportedImage=['image/jpeg','image/png','image/webp','image/heic','image/heif'];
function readFile(f){
 return new Promise((ok,bad)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>bad(Error('ファイルを読み込めませんでした。選び直してください。'));r.readAsDataURL(f);});
}
async function uploadImage(f){
 if(!supportedImage.includes(f.type)&&!/\\.(jpe?g|png|webp|heic|heif)$/i.test(f.name||''))throw Error('JPEG・PNG・WebPの写真を選んでください。');
 if(f.size<=IMAGE_LIMIT&&supportedImage.slice(0,3).includes(f.type))return f;
 if(f.size>30*1048576)throw Error('写真は1枚30MBまでです。');
 let src,href;
 try{
  if(window.createImageBitmap){try{src=await createImageBitmap(f);}catch{}}
  if(!src){href=URL.createObjectURL(f);src=new Image();await new Promise((resolve,reject)=>{src.onload=resolve;src.onerror=reject;src.src=href;});}
  let scale=Math.min(1,2560/Math.max(src.width,src.height));
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  for(let pass=0;pass<5;pass++,scale*=.8){
   canvas.width=Math.max(1,Math.round(src.width*scale));canvas.height=Math.max(1,Math.round(src.height*scale));
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(src,0,0,canvas.width,canvas.height);
   for(const quality of [.93,.86,.76]){
    const b=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
    if(b?.type==='image/jpeg'&&b.size<=IMAGE_LIMIT)return b;
   }
  }
 }catch{}finally{if(href)URL.revokeObjectURL(href);if(src?.close)src.close();}
 throw Error('この写真を自動調整できませんでした。JPEGに変換してから選び直してください。');
}
function sharedMenu(list,d){
 const sec=document.createElement('section');sec.id='existing-menu';list.append(sec);
 const add=(t,x)=>{const n=document.createElement(t);n.textContent=x;sec.append(n);return n;};
 add('h2','今のお店のメニュー');
 const summary=add('div','');summary.className='menu-state';
 const actions=add('div','');actions.className='menu-actions';
 const open=document.createElement('button'),skip=document.createElement('button');open.type=skip.type='button';actions.append(open,skip);
 const f=add('form','');f.noValidate=true;f.hidden=true;f.className='menu-file-form';f.id='menu-file-form';open.setAttribute('aria-controls',f.id);
 const url=label(f,'既存メニューのURL（任意）','input','url');url.type='url';url.placeholder='https://…';
 const pick=picker(f,'メニュー表の写真・PDF（1枚ずつ）','写真・PDFを選ぶ','file','image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,application/pdf,.pdf');const file=pick.f;
 const help=document.createElement('p');help.className='sub';help.textContent='写真は自動調整します。PDFは1枚3MBまでです。';f.append(help);
 const b=document.createElement('button');b.type='submit';b.textContent='この内容を保存する';f.append(b);
 const state=add('p','');state.setAttribute('role','status');state.setAttribute('aria-atomic','true');
 add('p','メニューがなくても、下の料理の提出は進められます。').className='sub';
 let current={};
 const shared=()=>Boolean(current.url||current.files?.length);
 const toggle=show=>{
  f.hidden=!show;open.setAttribute('aria-expanded',String(show));
  open.textContent=show?'入力欄を閉じる':shared()?'共有したメニューを追加・更新':'メニューを共有する';
 };
 const display=m=>{
  current=m;summary.replaceChildren();summary.dataset.saved=String(Boolean(m.none||shared()));url.value=m.url||'';
  const headline=document.createElement('strong');headline.textContent=m.none?'✓ 登録済み：既存メニューなし':shared()?'✓ 登録済み：既存メニューを共有済み':'現在の登録：未登録';summary.append(headline);
  if(shared()){
   const ul=document.createElement('ul');summary.append(ul);
   const link=(label,href,external=false)=>{const li=document.createElement('li'),a=document.createElement('a');a.textContent=label;a.href=href;if(external){a.target='_blank';a.rel='noreferrer noopener';}li.append(a);ul.append(li);};
   if(m.url)link(m.url,m.url,true);
   (m.files||[]).forEach((x,i)=>link(x.name,api+'/menu-file/'+(i+1)));
  }
  skip.hidden=shared();skip.disabled=Boolean(m.none);skip.dataset.selected=String(Boolean(m.none));
  skip.textContent=m.none?'✓ 選択済み：まだメニューがない':'まだメニューがない';
  toggle(false);
 };
 open.onclick=()=>toggle(f.hidden);
 display(d.menu||{});
 const send=async none=>{
  if(b.disabled||open.disabled||(none&&skip.disabled))return;
  const u=url.value.trim(),picked=file.files[0];
  if(!none&&!u&&!picked){feedback(state,'error','メニューのURLを入力するか、写真・PDFを選んでください。');return;}
  if(!none&&u){try{const x=new URL(u);if(!['http:','https:'].includes(x.protocol)||x.username||x.password)throw Error();}catch{feedback(state,'error','メニューのURLは http:// または https:// から入力してください。');return;}}
  const pdf=picked&&(picked.type==='application/pdf'||picked.name.toLowerCase().endsWith('.pdf'));
  if(!none&&pdf&&picked.size>IMAGE_LIMIT){feedback(state,'error','PDFは1枚3MBまでです。小さくするか、写真で共有してください。');return;}
  const active=none?skip:b,other=none?b:skip,end=busy(active,'登録中…');other.disabled=true;open.disabled=true;let updated;
  feedback(state,'pending','メニュー情報を保存しています。');
  try{
   const m={none,url:u};
   if(!none&&picked){feedback(state,'pending','ファイルを準備しています。');const asset=pdf?picked:await uploadImage(picked);m.name=pdf||asset.type===picked.type?picked.name:picked.name.split('.').slice(0,-1).join('.')+'.jpg';m.mime=pdf?'application/pdf':asset.type;m.content=await readFile(asset);}
   const j=await req('/menu',m);updated=j.menu;file.value='';pick.update();feedback(state,'success',none?'「まだメニューがない」と登録しました。':'既存メニューを共有しました。');
  }catch(x){feedback(state,'error',x.message);}
  finally{end();open.disabled=false;other.disabled=other===skip&&Boolean(current.none);if(updated)display(updated);}
 };
 f.onsubmit=e=>{e.preventDefault();send(false);};skip.onclick=()=>send(true);
}
const priceText=n=>/^[0-9]{1,12}$/.test(n)?Number(n).toLocaleString('ja-JP')+'円':n;
function websiteProof(list,d){
 const main=document.querySelector('main');main.classList.add('site-proof');
 document.title='公開予定のウェブページ｜確認用';
 const add=(tag,value,parent=list)=>{const n=document.createElement(tag);n.textContent=value;parent.append(n);return n;};
 const top=add('div','');top.className='osh-top';
 const sample=new URLSearchParams(location.search).get('sample');
 const demo=Object.hasOwn(themeData,sample),id=demo?sample:'sushi',theme=themeData[id];
 add('span',demo?'テンプレート見本・架空の品名と価格':'公開前の確認用',top);
 const back=add('a','案件ページに戻る',top);back.href=location.pathname;
 if(c==='web'){add('h1','ウェブサイト');add('p','公開前の見本は準備中です。');return;}
 const tools=add('div','');tools.className='osh-template-tools';
 add('strong','制作確認用｜業態テンプレート',tools);
 add('p','店の種類を切り替えて見比べる。本番のおしながきには表示されません。',tools);
 const menu=add('nav','',tools);menu.className='osh-switch';menu.setAttribute('aria-label','業態テンプレートの切り替え');
 const switcher=(text,href,current)=>{const a=add('a',text,menu);a.href=href;if(current)a.setAttribute('aria-current','page');};
 switcher('提出内容','?preview=1',!demo);
 Object.entries(themeData).forEach(([k,t])=>switcher(t.name,'?preview=1&sample='+k,demo&&id===k));
 const reveal=(rail,active)=>{if(!active)return;const r=rail.getBoundingClientRect(),b=active.getBoundingClientRect();if(b.right>r.right)rail.scrollLeft+=b.right-r.right+5;else if(b.left<r.left)rail.scrollLeft-=r.left-b.left+5;};
 requestAnimationFrame(()=>reveal(menu,menu.querySelector('[aria-current]')));
 const shell=add('div','');shell.className='osh-shell theme-'+id+(demo?' osh-catalog':'');
 const hero=add('header','',shell);hero.className=demo?'osh-menu-head':'osh-hero';
 add('p',demo?theme.shop:d.siteName||'お店のメニュー',hero);
 add('h1',demo?'メニュー':'おしながき',hero);
 const groups=demo?theme.groups.map(([title,items])=>[title,items.map(([name,price,description])=>({name,price,description}))]):[['掲載予定の料理',d.items]];
 const tabs=[],panels=[];
 let pages;
 if(demo){
  const controls=add('div','',shell);controls.className='osh-menu-tabs';
  add('strong','店内メニュー',controls).className='osh-menu-label';
  add('p','横にスライドして料理の種類を選ぶ',controls).className='osh-menu-hint';
  pages=add('div','',controls);pages.className='osh-pages';pages.setAttribute('role','tablist');pages.setAttribute('aria-label','店内メニューの切り替え');
 }
 const select=(i,focus=false)=>tabs.forEach((tab,j)=>{
  tab.setAttribute('aria-selected',String(j===i));tab.tabIndex=j===i?0:-1;panels[j].hidden=j!==i;
  if(j===i){if(focus)tab.focus({preventScroll:true});reveal(pages,tab);}
 });
 const chapters=add('div','',shell);chapters.className='osh-chapters';
 let detail;
 if(demo){
  const d=add('dialog','',shell);d.className='osh-dish-dialog';d.setAttribute('aria-labelledby','demo-dish-title');
  const close=add('button','閉じる',d);close.type='button';close.className='osh-dish-close';close.autofocus=true;
  const art=add('div','',d);art.className='osh-card-art';art.setAttribute('aria-hidden','true');
  const title=add('h2','',d);title.id='demo-dish-title';
  const amount=add('strong','',d),description=add('p','',d);
  let opener;
  close.onclick=()=>d.close();d.onclose=()=>opener?.focus();
  d.onclick=e=>{if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();};
  detail=(x,button,svg)=>{opener=button;art.innerHTML=svg;title.textContent=x.name;amount.textContent=priceText(String(x.price));description.textContent=x.description;d.showModal();};
 }
 groups.forEach(([title,items],i)=>{
  const group=add('div','',chapters);group.className='osh-chapter';group.id='menu-group-'+i;
  add('h2',title,group);const dishes=add('div','',group);
  let rows;
  if(demo){
   group.setAttribute('role','tabpanel');group.setAttribute('aria-labelledby','menu-tab-'+i);group.tabIndex=0;panels.push(group);
   const tab=add('button',title,pages);tab.type='button';tab.id='menu-tab-'+i;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',group.id);tabs.push(tab);
   tab.onclick=()=>select(i);
   tab.onkeydown=e=>{const next={ArrowLeft:(i+groups.length-1)%groups.length,ArrowRight:(i+1)%groups.length,Home:0,End:groups.length-1}[e.key];if(next!==undefined){e.preventDefault();select(next,true);}};
   dishes.className='osh-dish-grid';
  }
  for(const x of items){
   if(demo&&!Object.hasOwn(demoCardArt[id],x.name)){
    if(!rows){rows=add('ul','',group);rows.className='osh-price-list';}
    const row=add('li','',rows);add('span',x.name,row);add('b',priceText(String(x.price)),row);continue;
   }
   if(demo){
    const card=add('button','',dishes);card.type='button';card.className='osh-card';card.setAttribute('aria-haspopup','dialog');
    const visual=add('span','',card);visual.className='osh-card-art';visual.setAttribute('aria-hidden','true');
    const svg=demoCardArt[id][x.name];visual.innerHTML=svg;
    const copy=add('span','',card);copy.className='osh-card-copy';add('strong',x.name,copy);
    const footer=add('span','',copy);footer.className='osh-card-bottom';add('b',priceText(String(x.price)),footer);add('span','詳細を見る',footer);
    card.onclick=()=>detail(x,card,svg);continue;
   }
   const item=add('article','',dishes);item.className='osh-dish';
   if(!demo&&x.hasPhoto){const im=add('img','',item);im.alt=x.name;im.src=api+'/photo/'+x.slot;}
   const line=add('div','',item);line.className='osh-row';
   add('h3',x.name,line);if(x.price)add('p',priceText(String(x.price)),line);
   if(demo&&x.description)add('p',x.description,item);
  }
  if(!items.length)add('p','料理を提出すると、ここに写真・品名・価格が表示されます。',dishes);
 });
 if(demo)select(0);
 add('p',demo?'価格は税込の表示例です。店名・品名・価格は架空です。':'見本のため、提出済みの品だけ表示しています。',shell).className='osh-foot';
}
function receipt(sec,x,k){
 const add=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;sec.append(n);return n;};
 add('p','提出済み：'+x.name);
 if(isMenu&&x.price){
  add('p','表示価格：'+priceText(x.price));
 }
 if(isMenu&&x.note)add('p','説明と動きの希望：'+x.note);
 if(x.hasPhoto)add('a','提出写真を見る').href=api+'/photo/'+k;
 if(x.hasPreview){
  const box=add('div','');box.className='proof';const title=document.createElement('strong');title.textContent='確認用の動画（試作）';box.append(title);
  const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='none';v.poster=api+'/photo/'+k;v.src=api+'/motion/'+k;box.append(v);
  const note=document.createElement('p');note.className='sub';note.textContent='中央の一貫の両端のしなりをご確認ください。本番には未反映です。';box.append(note);
 }
}
async function show(quiet=false){
 let d;try{d=await req();}catch(e){if(!quiet&&e.status!==401)feedback(state,'error',e.message);return false;}
 $('#entry').hidden=true;
 const list=$('#work');list.replaceChildren();let submitted=d.items.length;
 const make=(tag,text,parent=list)=>{const x=document.createElement(tag);x.textContent=text;parent.append(x);return x;};
 const query=new URLSearchParams(location.search);
 if(query.get('preview')==='1'){websiteProof(list,d);return true;}
 const review=Number(query.get('review'));
 if(review){
  const back=make('a','案件ページに戻る');back.href=location.pathname;
  const item=d.items.find(x=>x.slot===review&&x.hasPreview);
  if(item)receipt(make('section',''),item,review);
  else make('p','この品の確認用動画はまだありません。');
  return true;
 }
 const panel=make('section','');make('h2','公開予定のウェブページ',panel);
 const a=make('a','公開前の見本を開く',panel);a.href='?preview=1';a.className='proof-link';
 if(isMenu){const templates=make('a','6業態のメニューテンプレートを比較',panel);templates.href='?preview=1&sample=sushi';templates.className='proof-link';}
 make('p','料理ごとの確認動画は、下の各料理欄から再生できます。',panel).className='sub';
 if(isMenu){
  sharedMenu(list,d);
  const count=document.createElement('h2');count.textContent='動かす料理の提出';const n=document.createElement('p');n.id='dish-progress';n.className='menu-state';n.textContent='提出済み：'+d.items.length+' / '+(d.itemCount||3)+'品';list.append(count,n);
 }
 for(let k=1;k<=(d.itemCount||(isMenu?3:1));k++){
  const sec=document.createElement('section'),h=document.createElement('h2');h.textContent=isMenu?k+'品目':'通常Webの制作依頼';sec.id='item-'+k;sec.append(h);list.append(sec);
  const old=d.items.find(y=>y.slot===k);if(old){receipt(sec,old,k);continue;}
  const f=document.createElement('form');f.noValidate=true;sec.append(f);
  label(f,isMenu?'品名（必須）':'サイト名（必須）','input','name').required=true;
  if(isMenu){label(f,'表示価格（任意）','input','price');picker(f,'元写真（必須・大きい写真は自動調整）','料理の写真を選ぶ','photo','image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif',true);label(f,'説明と動きの希望','textarea','note');}
  else{label(f,'目的（問い合わせ・予約など）','input','goal').required=true;label(f,'必要なページ、素材、希望納期','textarea','note').required=true;label(f,'参考URL（任意）','input','reference');}
  const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-atomic','true');
  const b=document.createElement('button');b.type='submit';b.textContent=isMenu?'この1品を提出する':'制作内容を提出する';f.append(b);sec.append(status);
  f.addEventListener('input',e=>e.target.removeAttribute('aria-invalid'));
  f.onsubmit=async e=>{
   e.preventDefault();if(b.disabled)return;
   const j=Object.fromEntries(new FormData(f));
   const reject=(field,message)=>{feedback(status,'error',message);f.elements[field].setAttribute('aria-invalid','true');};
   if(!j.name.trim())return reject('name',isMenu?'品名を入力してください。':'サイト名を入力してください。');
   if(isMenu){
    if(!j.photo?.size)return reject('photo','元写真を選んでから提出してください。');
   }else{
    if(!j.goal.trim())return reject('goal','サイトを作る目的を入力してください。');
    if(!j.note.trim())return reject('note','必要なページや素材について入力してください。');
   }
   const end=busy(b,'提出中…');if(!end)return;
   feedback(status,'pending','提出内容を保存しています。');
   try{if(isMenu){if(j.photo.size>IMAGE_LIMIT||!supportedImage.slice(0,3).includes(j.photo.type))feedback(status,'pending','写真の容量を調整しています。');const asset=await uploadImage(j.photo);j.mime=asset.type;j.photo=await readFile(asset);feedback(status,'pending','写真と料理の情報を保存しています。');}const saved=await req('/items/'+k,j);feedback(status,'success',j.name.trim()+'を提出しました。');f.remove();receipt(sec,saved.item||{...j,hasPhoto:isMenu},k);if(isMenu)$('#dish-progress').textContent='提出済み：'+(++submitted)+' / '+(d.itemCount||3)+'品';}catch(x){feedback(status,'error',x.message||'提出の結果を確認できませんでした。');end();}};
 }
 if(to>1)$('#item-'+to)?.scrollIntoView();
 return true;
}
async function start(){
 if(await show(Boolean(key))){clearKey();return;}
 if(!key)return;
 const b=document.createElement('button');b.textContent='案件ページを開く';$('#entry').prepend(b);
 const attempt=recovery();
 b.onclick=async()=>{
  const end=busy(b,'案件ページを開いています…');if(!end)return;
  feedback(state,'pending','提出画面を開いています。');
  try{
   to=(await req('/redeem',{key,attempt})).target||to;
   if(!await show(true))throw Error('案件ページを読み込めませんでした。同じ画面で「案件ページを開く」をもう一度押してください。');
   clearKey();b.remove();
  }catch(x){
   if(x.status===401&&await show(true)){clearKey();b.remove();return;}
   end();feedback(state,'error',x.message);
  }
 };
}
start();
`);}
exports.handler=async e=>{
 try{
  if(!e.requestContext){
   if(e.practice==='rehearsal'){
    const record={name:A.practice.name,email:process.env.TEST_EMAIL.toLowerCase(),state:'consulting'};
    if(!(await get('C#practice')))try{await put('C#practice',record,0,{ConditionExpression:'attribute_not_exists(pk)'});}catch(x){if(x.name!=='ConditionalCheckFailedException')throw x;}
    const key=secret();await put('O#'+hash(key),{scope:'practice',expires:now()+3600},now()+3600);
    return {key};
   }
   if(e.practice==='issue'&&has(e.case))return{key:await issue(e.case,Number(e.slot)||1,e.expired?-5:900)};return{ok:false};}
  const method=e.requestContext.http.method,path=e.rawPath,origin='https://'+e.requestContext.domainName;
  if(method==='GET'&&path==='/')return html('受付済み案件の検証','<p>検証用の案件ページです。</p><ul><li><a href="/case/menu">ひつじの隠れ家：1品ずつ依頼</a></li><li><a href="/case/web">普通のウェブ制作：サイト全体を依頼</a></li></ul><p class="sub">検証専用。本番の変更はありません。</p>');
  const preview=path.match(/^\/preview\/(menu-demo|web-demo)$/);
  if(method==='GET'&&preview)return html(preview[1]==='menu-demo'?'確認用メニューページ（準備中）':'確認用ウェブページ（準備中）','<p>仕上がりの確認ページは準備中です。</p><p>写真・内容の提出は受付メールのリンクから。</p>');
  if(method==='GET'&&path==='/ops/rehearsal')return operatorPage();
  if(path==='/api/ops/rehearsal')return await operatorApi(e,method,origin);
  const page=path.match(/^\/case\/([a-z0-9-]+)$/);
  if(method==='GET'&&page&&has(page[1]))return UI(page[1]);
  const m=path.match(/^\/api\/([a-z0-9-]+)(?:\/(issue|redeem|items|photo|menu|menu-file|motion)(?:\/([1-9][0-9]?))?)?$/);
  if(!m||!has(m[1]))return json({error:'ページがありません。'},404);
  const [,c,op,s]=m;
  if(method==='POST'&&e.headers?.origin!==origin)return json({error:'案件ページから再度お試しください。'},403);
  if((e.body??'').length>(op==='menu'||op==='items'?4250000:2500000))return json({error:'ファイルが大きすぎます。'},413);
  let b={};if(method==='POST'){try{b=JSON.parse(e.body??'{}');}catch{return json({error:'入力を確認してください。'},400);}}
  if(method==='POST'&&op==='issue'){
   const response={message:'送信リクエストを受け付けました。受付時のアドレスに一致する場合、ログインメールが届きます。見当たらない場合は迷惑メールもご確認ください。'};
   const accepted=await get('C#'+c);
   if(!accepted || accepted.state!=='accepted' || accepted.email!==process.env.TEST_EMAIL.toLowerCase() || String(b.email??'').trim().toLowerCase()!==accepted.email)return json(response);
   if(!process.env.SENDER)return json({error:'実メールの送信元が未確認のため、この検証環境ではまだ送信できません。'},503);
   if(String(b.email??'').trim().toLowerCase()!==process.env.TEST_EMAIL.toLowerCase())return json(response);
   try{await put('L#'+c,{at:now()},now()+60,{ConditionExpression:'attribute_not_exists(pk) OR #t < :n',ExpressionAttributeNames:{'#t':'ttl'},ExpressionAttributeValues:{':n':{N:String(now())}}});}
   catch(x){if(x.name==='ConditionalCheckFailedException')return json(response);throw x;}
   const key=await issue(c,Number.isInteger(b.target)&&b.target>=1&&b.target<=countFor(c,accepted)?b.target:1);
   await ses.send(new SendEmailCommand({FromEmailAddress:process.env.SENDER,Destination:{ToAddresses:[process.env.TEST_EMAIL]},Content:{Simple:{Subject:{Data:c==='web'?'【UGOKUWEB検証】ウェブ制作の依頼画面を開く':'【UGOKUWEB検証】メニュー提出画面を開く',Charset:'UTF-8'},Body:{Text:{Charset:'UTF-8',Data:'AWS検証用です。実際の請求や公開はありません。\n下のリンクを開き、「案件ページを開く」を押してください。リンクは15分・1回限りです。\n'+origin+'/case/'+c+'#key='+key}}}}}));
   return json(response);
  }
  if(method==='POST'&&op==='redeem'){
   if(!valid(b.key))return json({error:'期限切れ、または無効なリンクです。再発行してください。'},401);
   const k='K#'+hash(b.key);let t=await get(k);
   if((c==='practice'||dynamic(c))&&(await get('C#'+c))?.state!=='accepted')return json({error:'受付案内をお待ちください。'},401);
   if(!t||t.c!==c)return json({error:'このリンクは無効か使用済みです。下からログインメールを受け取り直してください。'},401);
   const attempt=valid(b.attempt)?b.attempt:secret(), proof=hash('redeem:'+attempt);
   if(!t.usedAt){
    if(t.expires<=now())return json({error:'ログインリンクの15分の有効期限が切れました。下から新しいメールをお取りください。'},401);
    const used={...t,usedAt:now(),proof};
    try{await put(k,used,t.expires+600,condition(t));t=used;}
    catch(e){if(e.name!=='ConditionalCheckFailedException')throw e;t=await get(k);}
   }
   // Only the browser attempt that claimed this link can recover its response after an interrupted load.
   if(t?.c!==c||t.proof!==proof||t.usedAt+180<=now())return json({error:'このリンクは使用済みです。下からログインメールを受け取り直してください。'},401);
   const id=hash('session:'+b.key+':'+attempt),expires=t.usedAt+604800;
   await put('S#'+hash(id),{c,expires},expires);
   return json({target:t.target},200,['__Host-ugoku-stage='+id+'; Max-Age='+Math.max(0,expires-now())+'; Path=/; Secure; HttpOnly; SameSite=Lax']);
  }
  const cookie=(e.cookies??[]).join('; ').match(/(?:^|;\s*)__Host-ugoku-stage=([0-9a-f]{64})(?:;|$)/)?.[1];
  const session=cookie?await get('S#'+hash(cookie)):null;
  if(!session||session.c!==c||session.expires<=now())return json({error:'案件ページを開くには、受付時のアドレスでログインメールを受け取ってください。'},401);
  const record=await get('C#'+c), itemCount=countFor(c,record);
  if((c==='practice'||dynamic(c))&&record?.state!=='accepted')return json({error:'受付案内をお待ちください。'},401);
  if(s&&['items','photo','motion'].includes(op)&&Number(s)>itemCount)return json({error:'この案件に指定された品数を超えています。'},404);
  if(method==='GET'&&!op){
   const docs=(await Promise.all(Array.from({length:itemCount},(_,i)=>get('I#'+c+'#'+(i+1))))).filter(Boolean);
   const items=await Promise.all(docs.map(async ({photo,...x})=>{
    const v=photo?await get('V#'+c+'#'+x.slot):null;
    return {...x,hasPhoto:!!photo,hasPreview:!!v&&v.photo===photo};
   }));
   return json({items,itemCount,siteName:c==='practice'?'ひつじの隠れ家':record?.name||'',...(c!=='web'?{menu:menuView(await get('M#'+c))}:{})});
  }
  if(op==='menu'&&method==='POST'&&!s&&c!=='web')return await saveMenu(c,b);
  if(op==='menu-file'&&method==='GET'&&s&&c!=='web')return await menuFile(c,Number(s));
  if((method==='GET'||method==='HEAD')&&op==='motion'&&s)return await motion(c,s,e.headers?.range,method);
  if(method==='GET'&&op==='photo'&&s){
   const x=await get('I#'+c+'#'+s);if(!x?.photo)return json({error:'画像がありません。'},404);
   const a=await s3.send(new GetObjectCommand({Bucket:process.env.BUCKET_NAME,Key:x.photo}));
   return{statusCode:200,headers:{...H,'content-type':a.ContentType},isBase64Encoded:true,body:Buffer.from(await a.Body.transformToByteArray()).toString('base64')};
  }
  if(method==='POST'&&op==='items'&&s&&(c!=='web'||s==='1')){
   if(await get('I#'+c+'#'+s))return json({error:'この枠はすでに提出済みです。'},409);
   const val=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
   const x={slot:Number(s),name:val(b.name,80),price:val(b.price,30),note:val(b.note,1000),goal:val(b.goal,120),reference:val(b.reference,300),at:new Date().toISOString()};
   if(!x.name||(c==='web'&&(!x.goal||!x.note)))return json({error:'必須項目を入力してください。'},400);
   if(c!=='web'){
    const f=typeof b.photo==='string'?Buffer.from(b.photo,'base64'):Buffer.alloc(0),type=b.mime;
    const sig=type==='image/jpeg'?f.subarray(0,3).equals(Buffer.from([255,216,255])):type==='image/png'?f.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):type==='image/webp'&&f.toString('ascii',0,4)==='RIFF'&&f.toString('ascii',8,12)==='WEBP';
    if(!sig||f.length>3145728)return json({error:'写真を保存できませんでした。JPEG・PNG・WebPの写真を選び直してください。'},400);
    x.photo='cases/'+c+'/'+secret();
    await s3.send(new PutObjectCommand({Bucket:process.env.BUCKET_NAME,Key:x.photo,Body:f,ContentType:type}));
   }
   try{await put('I#'+c+'#'+s,x,0,{ConditionExpression:'attribute_not_exists(pk)'});}
   catch(err){if(err.name==='ConditionalCheckFailedException')return json({error:'この枠はすでに提出済みです。'},409);throw err;}
   const {photo,...item}=x;
   return json({ok:true,item:{...item,hasPhoto:!!photo}});
  }return json({error:'利用できない操作です。'},405);
 }catch(err){console.error(err?.name??'UnknownError');return json({error:'AWS検証で処理できませんでした。時間をおいて再度お試しください。'},503);}
};
const condition=prev=>prev?{ConditionExpression:'#d = :prev',ExpressionAttributeNames:{'#d':'data'},ExpressionAttributeValues:{':prev':{S:JSON.stringify(prev)}}}:{ConditionExpression:'attribute_not_exists(pk)'};
function menuView(m){return {url:m?.url||'',none:m?.none===true,files:(m?.files||[]).map(({name})=>({name}))};}
async function saveMenu(c,b){
 const pk='M#'+c,prev=await get(pk),files=[...(prev?.files||[])];
 if(b.none===true){
  if(prev?.url||files.length)return json({error:'既存メニューが共有済みです。'},409);
  try{const m={none:true,files:[],url:''};await put(pk,m,0,condition(prev));return json({menu:menuView(m)});}
  catch(e){if(e.name==='ConditionalCheckFailedException')return json({error:'内容が更新されました。画面を開き直してください。'},409);throw e;}
 }
 const raw=typeof b.url==='string'?b.url.trim():'';
 let url=prev?.url||'';
 if(raw){
  try{const u=new URL(raw);if(raw.length>2000||!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error();url=u.href;}
  catch{return json({error:'メニューのURLを確認してください。'},400);}
 }
 let key;
 if(b.content){
  if(files.length>=8)return json({error:'メニュー表の写真・PDFは8枚まで共有できます。'},409);
  const type=b.mime,f=typeof b.content==='string'?Buffer.from(b.content,'base64'):Buffer.alloc(0);
  const sig=type==='application/pdf'?f.subarray(0,5).toString()==='%PDF-':type==='image/jpeg'?f.subarray(0,3).equals(Buffer.from([255,216,255])):type==='image/png'?f.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):type==='image/webp'&&f.toString('ascii',0,4)==='RIFF'&&f.toString('ascii',8,12)==='WEBP';
  if(!sig||f.length>3145728)return json({error:'JPEG・PNG・WebP・PDF（各3MBまで）を選んでください。'},400);
  key='cases/'+c+'/menu/'+secret();
  files.push({name:(typeof b.name==='string'?b.name.trim().slice(0,120):'')||'メニュー表',key,mime:type});
  await s3.send(new PutObjectCommand({Bucket:process.env.BUCKET_NAME,Key:key,Body:f,ContentType:type}));
 }
 if(!raw&&!key)return json({error:'メニューのURLか、写真・PDFを指定してください。'},400);
 const m={none:false,url,files,updatedAt:new Date().toISOString()};
 try{await put(pk,m,0,condition(prev));}
 catch(e){if(e.name==='ConditionalCheckFailedException')return json({error:'内容が更新されました。画面を開き直してください。'},409);throw e;}
 return json({menu:menuView(m)});
}
async function motion(c,s,range,method){
 const [v,d]=await Promise.all([get('V#'+c+'#'+s),get('I#'+c+'#'+s)]);
 if(!d?.photo||!v||v.photo!==d.photo||!v.key?.startsWith('cases/'+c+'/previews/'))return json({error:'確認用の動画はまだありません。'},404);
 const a=await s3.send(new GetObjectCommand({Bucket:process.env.BUCKET_NAME,Key:v.key}));
 const data=Buffer.from(await a.Body.transformToByteArray()),total=data.length;
 const headers={...H,'content-type':'video/mp4','accept-ranges':'bytes'};
 const serve=(code,bytes)=>({statusCode:code,headers:{...headers,'content-length':String(bytes.length)},...(method==='HEAD'?{body:''}:{isBase64Encoded:true,body:bytes.toString('base64')})});
 if(!range)return serve(200,data);
 const m=range.match(/^bytes=(\d*)-(\d*)$/);
 const start=m?.[1]?Number(m[1]):Math.max(0,total-Number(m?.[2]));
 const end=m?.[1]&&m[2]?Math.min(total-1,Number(m[2])):total-1;
 if(!m||(!m[1]&&!m[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end)return{statusCode:416,headers:{...headers,'content-range':'bytes */'+total},body:''};
 headers['content-range']='bytes '+start+'-'+end+'/'+total;
 return serve(206,data.subarray(start,end+1));
}
async function menuFile(c,slot){
 const x=(await get('M#'+c))?.files?.[slot-1];
 if(!x)return json({error:'添付ファイルはありません。'},404);
 const a=await s3.send(new GetObjectCommand({Bucket:process.env.BUCKET_NAME,Key:x.key}));
 return {statusCode:200,headers:{...H,'content-type':'application/octet-stream','content-disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(x.name.replace(/[!'()*]/g,'_'))},isBase64Encoded:true,body:Buffer.from(await a.Body.transformToByteArray()).toString('base64')};
}
function drafts(origin,count){
 return {
 consult:{subject:'【UGOKUWEB検証】ひつじの隠れ家｜制作内容のご確認',body:'ご担当者さま\n\nひつじの隠れ家の動くメニュー制作について、検証として確認をお願いします。\n・元写真を使い、写真が揃った品から合意した品数の範囲で個別にご提出\n・最初の品はお好きなものから（例：車海老を皿ごと手前へ）\n・見本は品ごとに確認し、承認したものだけ公開準備へ\n\nこの条件でよければ「この内容で進めてOK」と、このメールにご返信ください。検証なので返信先もご自身のGmailです。請求や公開はありません。\n\nUGOKUWEB'},
 accept:{subject:'【UGOKUWEB検証】ひつじの隠れ家｜受付完了・メニュー写真の提出',body:'ご担当者さま\n\nひつじの隠れ家（動くメニュー）の検証受付を確定しました。\n\nメニューの写真・内容を提出する：'+origin+'/case/practice\n\n上のページで受付時のメールアドレスを入力し、「ログインメールを送る」を押してください。届いたメールから提出画面を開けます。まず既存メニューの写真・PDF・URLのいずれかを共有してください。未作成の場合は「まだメニューがない」を選べます。動かす料理は'+(configuredCount(count)?count+'品':'合意した品数')+'です。料理単体の元写真・品名・表示価格・説明は1品ずつ提出できます。残りは後日でも構いません。\n仕上がりは、見本ができたら「確認用メニューページ」でご案内します。\n\nこれは検証用の案内です。請求や公開はありません。\n\nUGOKUWEB'}
 };
}
function operatorPage(){return html('ひつじの隠れ家｜受付の運営検証','<p>相談 → 返信確認 → 受付確定。送信先は検証用Gmailのみです。</p><div id="box"></div><p id="result" role="status"></p>',`
${feedbackJS}
const el=id=>document.getElementById(id),box=el('box'),result=el('result');
const key=new URLSearchParams(location.hash.slice(1)).get('key');
if(key)history.replaceState(null,'',location.pathname);
function add(parent,tag,text){const x=document.createElement(tag);x.textContent=text;parent.append(x);return x;}
async function command(action,options={}){
 const r=await fetch('/api/ops/rehearsal',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify({action,...options})});
 const j=await r.json();if(!r.ok)throw Error(j.error);return j;
}
function countInput(parent){
 const l=add(parent,'label','動かす料理の品数（必須・1〜20品）');
 const input=add(l,'input','');input.type='number';input.required=true;input.min='1';input.max='20';input.step='1';return input;
}
function caseIssuer(){
 const panel=add(box,'section','');add(panel,'h2','新しいメニュー案件ページを発行');
 add(panel,'p','検証用です。送信先は登録済みの検証用Gmailに限定します。この操作ではメールを送りません。');
 const f=add(panel,'form','');
 const l=add(f,'label','案件名（必須）');
 const name=add(l,'input','');name.required=true;name.maxLength=80;
 const count=countInput(f);
 const button=add(f,'button','案件ページを発行する');
 const result=add(panel,'p','');result.setAttribute('role','status');
 const link=add(panel,'a','');
 const view=add(panel,'div','');
 const read=add(panel,'form','');
 const label=add(read,'label','発行済みの案件URLを入力して共有メニューを確認');
 const lookup=add(label,'input','');lookup.type='url';lookup.required=true;
 const check=add(read,'button','共有メニューを確認する');
 const notice=add(read,'p','');notice.setAttribute('role','status');
 read.onsubmit=async e=>{
  e.preventDefault();const end=busy(check,'確認中…');if(!end)return;
  try{
   const u=new URL(lookup.value),parts=u.pathname.split('/').filter(Boolean),m=parts.length===2&&parts[0]==='case'&&/^m-[a-f0-9]{24}$/.test(parts[1]);
   if(u.origin!==location.origin||!m)throw Error('この検証環境で発行した案件URLを入力してください。');
   const menu=await command('materials',{id:parts[1]});
   view.replaceChildren();received(view,menu);feedback(notice,'success','共有状況を表示しました。');
  }catch(e){feedback(notice,'error',e.message);}
  finally{end();}
 };
 f.onsubmit=async e=>{
  e.preventDefault();const end=busy(button,'発行中…');if(!end)return;
  link.removeAttribute('href');link.textContent='';
  feedback(result,'pending','案件ページを発行しています。');
  try{
   const itemCount=count.valueAsNumber;
   const x=await command('create',{name:name.value,itemCount});
   link.href=x.caseUrl;link.textContent='発行した案件ページを開く';lookup.value=x.caseUrl;
   feedback(result,'success',x.name+'（'+x.itemCount+'品）の案件ページを発行しました。');
   f.reset();
  }catch(e){feedback(result,'error',e.message);}
  finally{end();}
 };
}
function received(parent,m){
 const sec=add(parent,'section','');add(sec,'h3','提出された既存メニュー');
 if(m.none){add(sec,'p','既存メニューなし（登録済み）');return;}
 if(!m.url&&!m.files.length){add(sec,'p','まだ共有されていません。');return;}
 if(m.url){const a=add(sec,'a','共有されたメニューURLを開く');a.href=m.url;a.target='_blank';a.rel='noreferrer noopener';}
 m.files.forEach((f,i)=>{
  const p=add(sec,'p',''),b=add(p,'button',f.name+' をダウンロード');
  b.onclick=async()=>{
   const end=busy(b,'ダウンロード中…');if(!end)return;
   try{
    const r=await fetch('/api/ops/rehearsal',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify({action:'file',id:m.id,slot:i+1})});
    if(!r.ok)throw Error((await r.json()).error);
    const href=URL.createObjectURL(await r.blob()), a=add(p,'a','');a.href=href;a.download=f.name;a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);
   }catch(e){feedback(result,'error',e.message);}
   finally{end();}
  };
 });
}
async function render(){
 const x=await command('read');box.replaceChildren();
 const labels={consulting:'相談中',consult_sent:'相談メール送信済み・返信待ち',accepted:'受付済み・案内送信済み',sending_consult:'相談メール送信結果の要確認',sending_accept:'受付案内メール送信結果の要確認'};
 add(box,'h2',labels[x.state]||x.state);caseIssuer();
 if(x.state==='accepted'){add(box,'p','案内の再送はここからは行いません。お客さんには同じ案件ページを使ってもらいます。 動かす料理：'+x.itemCount+'品');received(box,x.menu);return;}
 const stage=x.state==='consulting'?'consult':x.state==='consult_sent'?'accept':null;
 if(!stage)return;
 add(box,'h3','送信前の確認');add(box,'p','件名：'+x.drafts[stage].subject);
 const pre=add(box,'p',x.drafts[stage].body);pre.style.whiteSpace='pre-wrap';
 let checked,count;
 if(stage==='accept'){count=countInput(box);count.oninput=()=>{const n=count.valueAsNumber;pre.textContent=x.drafts[stage].body.replace('動かす料理は合意した品数です。',Number.isInteger(n)&&n>=1&&n<=20?'動かす料理は'+n+'品です。':'動かす料理は合意した品数です。');};}
 if(stage==='accept'){const l=add(box,'label','メールで制作条件の合意を確認した（検証）');checked=add(l,'input','');checked.type='checkbox';checked.style.width='auto';}
 const b=add(box,'button',stage==='consult'?'相談メールを送る（検証）':'受付を確定して案内を送る（検証）');
 b.onclick=async()=>{if(count&&!count.reportValidity())return;if(checked&&!checked.checked){feedback(result,'error','返信・合意を確認してから押してください。');return;}const end=busy(b,'メール送信中…');if(!end)return;feedback(result,'pending','メールを送信しています。');try{await command(stage,{agreement:Boolean(checked?.checked),itemCount:count?.valueAsNumber});feedback(result,'success',stage==='consult'?'相談メールを送信しました。':'受付を確定し、案内メールを送信しました。');end();b.disabled=true;b.textContent='送信済み';await render().catch(()=>{});}catch(e){feedback(result,'error',e.message||'送信結果を確認できませんでした。');await render().catch(()=>{});}finally{if(result.dataset.kind==='error')end();}};
}
if(key)render().catch(e=>result.textContent=e.message);else result.textContent='運営検証リンクを開き直してください。';
`);}
async function operatorApi(e,method,origin){
 if(method!=='POST'||e.headers?.origin!==origin)return json({error:'運営検証画面から操作してください。'},403);
 const key=(e.headers?.authorization??'').replace(/^Bearer /,'');
 const session=valid(key)?await get('O#'+hash(key)):null;
 if(session?.scope!=='practice'||session.expires<=now())return json({error:'運営検証リンクが期限切れです。'},403);
 let b;try{b=JSON.parse(e.body??'{}');}catch{return json({error:'入力を確認してください。'},400);}
 const k='C#practice';
 if(b.action==='create'){
  const name=typeof b.name==='string'?b.name.trim().slice(0,80):'';
  if(!name||!configuredCount(b.itemCount))return json({error:'案件名と品数（1〜20品）を設定してください。'},400);
  const id='m-'+randomBytes(12).toString('hex');
  await put('C#'+id,{name,email:process.env.TEST_EMAIL.toLowerCase(),state:'accepted',itemCount:b.itemCount,issuedAt:new Date().toISOString()},0,condition(null));
  return json({id,name,itemCount:b.itemCount,caseUrl:origin+'/case/'+id},201);
 }
 if(b.action==='file'){
  if(b.id!=='practice'&&!dynamic(b.id||''))return json({error:'案件が見つかりません。'},404);
  const d=await get('C#'+b.id);
  if(d?.state!=='accepted'||d.email!==process.env.TEST_EMAIL.toLowerCase())return json({error:'案件が見つかりません。'},404);
  if(!Number.isInteger(b.slot)||b.slot<1||b.slot>8)return json({error:'添付ファイルはありません。'},404);
  return await menuFile(b.id,b.slot);
 }
 if(b.action==='materials'&&dynamic(b.id||'')){
  const d=await get('C#'+b.id);
  if(d?.state!=='accepted'||d.email!==process.env.TEST_EMAIL.toLowerCase())return json({error:'案件が見つかりません。'},404);
  return json({id:b.id,...menuView(await get('M#'+b.id))});
 }
 const d=await get(k);if(!d||d.email!==process.env.TEST_EMAIL.toLowerCase())return json({error:'検証案件が設定されていません。'},409);
 const templates=drafts(origin,b.itemCount);
 if(b.action==='read')return json({state:d.state,drafts:templates,itemCount:countFor('practice',d),menu:{id:'practice',...menuView(await get('M#practice'))}});
 if(!process.env.SENDER)return json({error:'検証用送信元が未設定です。'},503);
 const consult=b.action==='consult'&&d.state==='consulting';
 const accept=b.action==='accept'&&d.state==='consult_sent'&&b.agreement===true;
 if(!consult&&!accept)return json({error:'送信できる状態ではありません。先に相談・合意を確認してください。'},409);
 if(accept&&!configuredCount(b.itemCount))return json({error:'動かす料理の品数（1〜20品）を設定してください。'},400);
 const status=consult?'sending_consult':'sending_accept';
 const lock={...d,...(accept?{itemCount:b.itemCount}:{}),state:status,startedAt:new Date().toISOString()};
 const guard=v=>({ConditionExpression:'#d = :prev',ExpressionAttributeNames:{'#d':'data'},ExpressionAttributeValues:{':prev':{S:JSON.stringify(v)}}});
 try{await put(k,lock,0,guard(d));}
 catch(x){if(x.name==='ConditionalCheckFailedException')return json({error:'別の操作が開始されています。再送しないでください。'},409);throw x;}
 const draft=templates[consult?'consult':'accept'];
 try{
  const result=await ses.send(new SendEmailCommand({FromEmailAddress:process.env.SENDER,ReplyToAddresses:[process.env.TEST_EMAIL],Destination:{ToAddresses:[process.env.TEST_EMAIL]},Content:{Simple:{Subject:{Data:draft.subject,Charset:'UTF-8'},Body:{Text:{Data:draft.body,Charset:'UTF-8'}}}}}));
  if(!result.MessageId)throw Error('UnknownSend');
  await put(k,{...d,...(accept?{itemCount:b.itemCount}:{}),state:consult?'consult_sent':'accepted',[consult?'consultMessageId':'noticeMessageId']:result.MessageId,[consult?'consultSentAt':'acceptedAt']:new Date().toISOString()},0,guard(lock));
  return json({ok:true});
 }catch(x){console.error(x?.name??'UnknownError');return json({error:'送信結果を確認できません。二重送信を防ぐため再送を止めました。'},503);}
}
