import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../lambda/core.mjs';
import {memoryStore} from '../scripts/preview.mjs';
const input={name:'テスト担当',email:'test@example.invalid',category:'工程・ストーリー紹介',description:'スクロールで工程を順に分かりやすく伝えたい。',subdomain:'Sake-Test',consent:true};
const claims={sub:'operator',token_use:'access','cognito:groups':'[operators]'};
const call=async(h,route,b,options={})=>{
 const [method]=route.split(' ');const ctx={http:{method}};
 if(options.claims)ctx.authorizer={jwt:{claims:options.claims}};
 const r=await h({routeKey:route,requestContext:ctx,headers:{'content-type':options.contentType??'application/json'},queryStringParameters:{cursor:options.cursor},pathParameters:{id:options.id},body:b===undefined?null:JSON.stringify(b)});
 return [r.statusCode,JSON.parse(r.body),r.headers];
};
test('public intake stores private data and returns only a reference',async()=>{
 const store=memoryStore(),h=createHandler({store});
 const [code,data,headers]=await call(h,'POST /requests',input);
 assert.equal(code,201);assert.deepEqual(Object.keys(data).sort(),['id','received']);assert.equal(headers['cache-control'],'no-store');
 assert.equal((await store.get(data.id)).subdomain,'sake-test');
 assert.equal((await call(h,'GET /admin/requests'))[0],403);
 assert.equal((await call(h,'GET /admin/requests',null,{claims:{...claims,token_use:'id'}}))[0],403);
 assert.equal((await call(h,'GET /admin/requests',null,{claims:{...claims,'cognito:groups':'[not-operators]'}}))[0],403);
 assert.equal((await call(h,'GET /admin/requests',null,{claims}))[1].items[0].email,input.email);
});
test('validation, honeypot, and route scope',async()=>{
 const store=memoryStore(),h=createHandler({store});
 for(const fields of [{consent:false},{subdomain:'admin'},{subdomain:'bad/name'},{reference:'javascript:alert(1)'},{category:'?'}]){
  assert.equal((await call(h,'POST /requests',{...input,...fields}))[0],400);
 }
 assert.equal((await call(h,'POST /requests',{...input,companyWebsite:'bot'}))[0],202);
 assert.equal(store.all.size,0);
 assert.equal((await call(h,'POST /requests',input,{contentType:'text/plain'}))[0],415);
 assert.equal((await call(h,'GET /requests'))[0],404);
});
test('status transitions and revisions with operator-only notes',async()=>{
 const h=createHandler({store:memoryStore()});
 const [,created]=await call(h,'POST /requests',input);
 const id=created.id,p=(b,operator=true)=>call(h,'PATCH /admin/requests/{id}',b,operator?{id,claims}:{id});
 assert.equal((await p({action:'note',text:'非公開',revision:1},false))[0],403);
 assert.equal((await p({action:'state',status:'published',revision:1}))[0],409);
 assert.equal((await p({action:'state',status:'reviewing',revision:1}))[1].item.revision,2);
 assert.equal((await p({action:'state',status:'approved',revision:2}))[1].item.status,'approved');
 const [a,b]=await Promise.all([p({action:'note',text:'水の動きを調整',revision:3}),p({action:'note',text:'別作業',revision:3})]);
 assert.deepEqual([a[0],b[0]].sort(),[200,409]);
 const result=(await call(h,'GET /admin/requests',null,{claims}))[1].items[0];assert.equal(result.notes.length,1);
 assert.equal(result.revision,4);
});
test('operator list paginates',async()=>{
 const h=createHandler({store:memoryStore(),clock:()=>new Date('2026-01-01T00:00:00.000Z')});
 for(let i=0;i<32;i++)await call(h,'POST /requests',input);
 const [,a]=await call(h,'GET /admin/requests',null,{claims});
 const [,b]=await call(h,'GET /admin/requests',null,{claims,cursor:a.nextCursor});
 assert.equal(a.items.length,30);assert.equal(b.items.length,2);assert.equal(new Set([...a.items,...b.items].map(x=>x.id)).size,32);
});
