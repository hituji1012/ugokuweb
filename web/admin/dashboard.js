const $=id=>document.getElementById(id), msg=$('ops-result'), out=$('queue'), more=$('more'), login=$('login'),logout=$('logout');
const labels={new:'新規',reviewing:'確認中',approved:'受注確定',in_production:'制作中',revision:'修正中',ready:'公開待ち',published:'公開済み',declined:'見送り'};
const states={new:['reviewing','declined'],reviewing:['new','approved','declined'],approved:['reviewing','in_production','declined'],in_production:['revision','ready'],revision:['in_production','ready'],ready:['revision','published'],published:['revision'],declined:['reviewing']};
const key='ugokuweb.session', stateKey='ugokuweb.pkce';
let config, token, cursor, records=[];
const n=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x};
const status=(text,type)=>{msg.textContent=text;msg.className=type?'result-'+type:''};
const time=d=>new Date(d).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'});
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
const redirect=location.origin+'/admin/';
function signOut(){sessionStorage.removeItem(key);sessionStorage.removeItem(stateKey);token=null;out.replaceChildren();more.hidden=true;logout.hidden=true;login.hidden=false}
async function fetchAPI(path,options={}){
 const r=await fetch(config.apiBase+path,{...options,cache:'no-store',headers:{authorization:'Bearer '+token,...options.headers}});
 const body=await r.json().catch(()=>({}));
 if(r.status===401||r.status===403){signOut();throw Error('運営者としてログインしてください。')}
 if(!r.ok)throw Error(body.error||'案件にアクセスできませんでした。');return body;
}
async function load(reset){
 more.disabled=true;
 try{
  const r=await fetchAPI('/admin/requests'+(!reset&&cursor?'?cursor='+encodeURIComponent(cursor):''));
  records=reset?r.items:[...new Map([...records,...r.items].map(i=>[i.id,i])).values()];
  cursor=r.nextCursor;render();status(records.length?'':'まだ受け付けた相談はありません。');
 }catch(e){status(e.message||'案件を取得できませんでした。','error')}finally{more.disabled=false}
}
async function update(i,data,button){
 button.disabled=true;
 try{
  const r=await fetchAPI('/admin/requests/'+i.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({...data,revision:i.revision})});
  records=records.map(old=>old.id===i.id?r.item:old);render(i.id);status('更新しました。','ok');
 }catch(e){status(e.message,'error');button.disabled=false;}
}
function render(open){
 out.replaceChildren();
 for(const i of records){
  const card=n('article');card.className='record';
  const head=n('div');head.className='record-head';
  const h=n('h2',i.organization?i.organization+' / '+i.name:i.name);
  const badge=n('span',labels[i.status]||i.status);badge.className='badge';head.append(h,badge);
  const info=n('p',i.category+' ・ '+time(i.createdAt));card.append(head,info);
  const detail=n('details');detail.open=open===i.id;detail.append(n('summary','依頼内容・修正指示'));
  const dl=n('dl');
  for(const [label,value] of [['受付番号',i.id],['メール',i.email],['希望サブドメイン',i.subdomain],['参考URL',i.reference]]){dl.append(n('dt',label),n('dd',value||'未指定'))}
  detail.append(dl,n('p',i.description));
  const list=n('ol');for(const entry of i.notes??[])list.append(n('li',time(entry.at)+'｜'+entry.text));
  if(list.childNodes.length)detail.append(n('h3','修正指示'),list);
  const state=n('form'), stateLabel=n('label','案件の状態（実際の公開設定は変更しません）'), choice=n('select');
  for(const next of states[i.status]??[]){const opt=n('option',labels[next]);opt.value=next;choice.append(opt)}stateLabel.append(choice);
  const change=n('button','状態を更新');change.className='button secondary';state.append(stateLabel,change);
  state.addEventListener('submit',e=>{e.preventDefault();void update(i,{action:'state',status:choice.value},change)});
  const note=n('form');note.className='note-controls';
  const noteLabel=n('label','新しい修正指示（運営内のみ）'), input=n('textarea');input.required=true;input.maxLength=800;input.rows=3;noteLabel.append(input);
  const add=n('button','修正指示を追加');add.className='button';note.append(noteLabel,add);
  note.addEventListener('submit',e=>{e.preventDefault();void update(i,{action:'note',text:input.value},add)});
  detail.append(state,note);card.append(detail);out.append(card);
 }
 more.hidden=!cursor;
}
login.addEventListener('click',async()=>{
 if(config.localPreview){token='local-preview';login.hidden=true;logout.hidden=false;await load(true);return;}
 try{
  const verifier=random(), state=random(), challenge=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  sessionStorage.setItem(stateKey,JSON.stringify({verifier,state,createdAt:Date.now()}));
  const u=new URL('/oauth2/authorize',config.authOrigin);
  u.search=new URLSearchParams({response_type:'code',client_id:config.clientId,redirect_uri:redirect,scope:'openid',state,code_challenge:challenge,code_challenge_method:'S256'}).toString();
  location.assign(u);
 }catch{status('ログインできませんでした。','error')}
});
logout.addEventListener('click',()=>{
 signOut();status('ログアウトしました。');
 if(!config.localPreview){const u=new URL('/logout',config.authOrigin);u.search=new URLSearchParams({client_id:config.clientId,logout_uri:redirect});location.assign(u)}
});
more.addEventListener('click',()=>void load(false));
async function init(){
 const r=await fetch('/config.json',{cache:'no-store'});if(!r.ok)throw Error('設定を読み込めませんでした。');
 config=await r.json();
 if(config.localPreview&&location.hostname!=='127.0.0.1')throw Error('ローカルプレビュー専用です。');
 const p=new URLSearchParams(location.search);
 if(p.has('code')||p.has('error')){
  history.replaceState(null,'',location.pathname);
  const saved=JSON.parse(sessionStorage.getItem(stateKey)||'null');sessionStorage.removeItem(stateKey);
  if(!saved||saved.state!==p.get('state')||p.has('error')||Date.now()-saved.createdAt>600000)throw Error('ログインが中断されました。もう一度お試しください。');
  const x=await fetch(new URL('/oauth2/token',config.authOrigin),{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',client_id:config.clientId,code:p.get('code'),redirect_uri:redirect,code_verifier:saved.verifier})});
  const j=await x.json();if(!x.ok||typeof j.access_token!=='string')throw Error('ログインできませんでした。もう一度お試しください。');
  sessionStorage.setItem(key,JSON.stringify({token:j.access_token,expiresAt:Date.now()+j.expires_in*1000}));
 }
 const stored=JSON.parse(sessionStorage.getItem(key)||'null');
 if(stored?.token&&stored.expiresAt>Date.now()){token=stored.token;logout.hidden=false;await load(true)}
 else{login.hidden=false;if(config.localPreview)status('ローカルプレビューです。データはこの実行中だけ保存されます。');}
}
init().catch(e=>{status(e.message??'初期化できませんでした。','error');if(config)login.hidden=false});
