import {randomUUID} from 'node:crypto';

const TYPES=['店舗・サービス紹介','商品・ブランド紹介','工程・ストーリー紹介','その他'];
const STATES={new:['reviewing','declined'],reviewing:['new','approved','declined'],approved:['reviewing','in_production','declined'],in_production:['revision','ready'],revision:['in_production','ready'],ready:['revision','published'],published:['revision'],declined:['reviewing']};
const RESERVED=new Set(['www','admin','api','assets','mail','auth','status','support','preview','static','cdn']);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const clean=(v,n,min=0)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=n?v.trim():(min===0&&v===undefined?'':null);
const response=(statusCode,data)=>({statusCode,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'},body:JSON.stringify(data)});
const error=(status,message)=>response(status,{error:message});
function parse(event){
 if(typeof event.body!=='string'||event.body.length>18000)return null;
 const text=event.isBase64Encoded?Buffer.from(event.body,'base64').toString('utf8'):event.body;
 if(Buffer.byteLength(text)>12000)return null;
 try{const value=JSON.parse(text);return value&&typeof value==='object'&&!Array.isArray(value)?value:null}catch{return null}
}
function parseIntake(b){
 const name=clean(b.name,70,1), email=clean(b.email,180,3), organization=clean(b.organization,100),
  category=clean(b.category,40,1), description=clean(b.description,1600,15),
  subdomain=clean(b.subdomain,36), reference=clean(b.reference,480);
 if([name,email,organization,category,description,subdomain,reference].includes(null))return '入力の長さを確認してください。';
 if(!/^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(email))return 'メールアドレスを確認してください。';
 if(!TYPES.includes(category))return '制作の種類を選択してください。';
 const slug=subdomain.toLowerCase();
 if(slug&&(!/^[a-z0-9](?:[a-z0-9-]{0,34}[a-z0-9])?$/.test(slug)||RESERVED.has(slug)||slug.startsWith('xn--')))return '希望サブドメインは英数字とハイフンを使い、予約名を避けてください。';
 if(reference){
  try{const u=new URL(reference);if(u.protocol!=='https:'||u.username||u.password)return '参考URLは公開可能なHTTPSのURLを入力してください。'}catch{return '参考URLはHTTPSのURLを入力してください。'}
 }
 if(b.consent!==true)return '個人情報の取り扱いを確認してください。';
 return {name,email,organization,category,description,subdomain:slug,reference};
}
function admin(event){
 const c=event.requestContext?.authorizer?.jwt?.claims;
 if(c?.token_use!=='access'||typeof c.sub!=='string'||!c.sub)return false;
 const g=c['cognito:groups'];
 if(Array.isArray(g))return g.includes('operators');
 if(typeof g!=='string')return false;
 try{const a=JSON.parse(g);if(Array.isArray(a))return a.includes('operators')}catch{}
 return g.replace(/^\[/,'').replace(/\]$/,'').split(',').map(s=>s.trim()).includes('operators');
}
const ops=['state','note'];
function view(i){const {queue,orderKey, ...safe}=i;return safe}
export function createHandler({store,clock=()=>new Date(),idFactory=randomUUID}){
 return async event=>{
  try{
   const route=event.routeKey??'', method=event.requestContext?.http?.method;
   if(route==='POST /requests'&&method==='POST'){
    if(!(event.headers?.['content-type']??'').toLowerCase().startsWith('application/json'))return error(415,'JSONで送信してください。');
    const b=parse(event);if(!b)return error(400,'入力内容を確認してください。');
    if(b.companyWebsite)return response(202,{received:true});
    const parsed=parseIntake(b);if(typeof parsed==='string')return error(400,parsed);
    const id=idFactory(), createdAt=clock().toISOString();
    await store.create({id,queue:'INTAKE',orderKey:createdAt+'#'+id,createdAt,updatedAt:createdAt,status:'new',revision:1,notes:[],...parsed});
    return response(201,{id,received:true});
   }
   if(route==='GET /admin/requests'&&method==='GET'){
    if(!admin(event))return error(403,'運営者の権限が必要です。');
    const cursor=event.queryStringParameters?.cursor;
    if(cursor&&!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z#[0-9a-f-]{36}$/i.test(cursor))return error(400,'一覧を開き直してください。');
    const page=await store.list(cursor);
    return response(200,{items:page.items.map(view),nextCursor:page.nextCursor??null});
   }
   if(route==='PATCH /admin/requests/{id}'&&method==='PATCH'){
    if(!admin(event))return error(403,'運営者の権限が必要です。');
    const id=event.pathParameters?.id,b=parse(event);
    if(!UUID.test(id??'')||!b||!Number.isSafeInteger(b.revision)||b.revision<1||!ops.includes(b.action))return error(400,'更新内容が正しくありません。');
    const memo=b.action==='note'?clean(b.text,800,1):'';
    if(b.action==='note'&&!memo)return error(400,'修正指示は1〜800文字で入力してください。');
    if(b.action==='state'&&!Object.hasOwn(STATES,b.status??''))return error(400,'状態が正しくありません。');
    const item=await store.get(id);
    if(!item)return error(404,'案件が見つかりません。');
    if(item.revision!==b.revision)return error(409,'別の更新があります。一覧を再読み込みしてください。');
    if(b.action==='state'&&!STATES[item.status]?.includes(b.status))return error(409,'現在の状態からは変更できません。');
    if(b.action==='note'&&item.notes.length>=30)return error(409,'修正指示は1案件につき30件までです。');
    const updatedAt=clock().toISOString();
    const next={...item,revision:item.revision+1,updatedAt,status:b.action==='state'?b.status:item.status,
      notes:b.action==='note'?[...item.notes,{at:updatedAt,text:memo}]:item.notes};
    if(!(await store.replace(item.revision,next)))return error(409,'別の更新があります。一覧を再読み込みしてください。');
    return response(200,{item:view(next)});
   }
   return error(404,'ページが見つかりません。');
  }catch(error){
   console.error('request_failed', {route:event.routeKey,name:error?.name??'Error'});
   return response(500,{error:'処理できませんでした。時間をおいて再度お試しください。'});
  }
 };
}
export const transitions=STATES;
