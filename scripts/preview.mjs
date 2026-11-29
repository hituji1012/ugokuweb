import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createHandler} from '../lambda/core.mjs';
import {fileURLToPath} from 'node:url';
export function memoryStore(){
 const all=new Map();
 return {all,async create(x){all.set(x.id,structuredClone(x))},async get(id){return all.has(id)?structuredClone(all.get(id)):undefined},
  async list(cursor){const items=[...all.values()].sort((a,b)=>b.orderKey.localeCompare(a.orderKey));const from=cursor?items.findIndex(i=>i.orderKey===cursor)+1:0;return{items:structuredClone(items.slice(from,from+30)),nextCursor:items.length>from+30?items[from+29].orderKey:undefined}},
  async replace(prev,next){if(all.get(next.id)?.revision!==prev)return false;all.set(next.id,structuredClone(next));return true}
 };
}
export function preview(){
 const handler=createHandler({store:memoryStore()});
 const files={'/':'index.html','/admin/':'admin/index.html','/site.css':'site.css','/pricing.css':'pricing.css','/landing.css':'landing.css','/apple-touch-icon.png':'apple-touch-icon.png','/assets/ugoku-mark.svg':'assets/ugoku-mark.svg','/assets/plan-icons.svg':'assets/plan-icons.svg','/assets/sake-grain.jpg':'assets/sake-grain.jpg','/intake.js':'intake.js','/admin/dashboard.js':'admin/dashboard.js'};
 return createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1'), method=req.method;
  if(u.pathname==='/admin'){res.writeHead(302,{location:'/admin/'}).end();return}
  if(u.pathname==='/config.json'&&method==='GET'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify({apiBase:'/api',localPreview:true}));return}
  if(u.pathname.startsWith('/api/')){
   const p=u.pathname.slice(4), route=p.startsWith('/admin/requests/')?'/admin/requests/{id}':p;
   let body='';
   for await(const chunk of req){body+=chunk;if(body.length>18000){res.writeHead(413).end();return}}
   const e={routeKey:method+' '+route,requestContext:{http:{method}},headers:req.headers,body,
    pathParameters:{id:route.endsWith('{id}')?p.substring(p.lastIndexOf('/')+1):undefined},queryStringParameters:Object.fromEntries(u.searchParams)};
   if(req.headers.authorization==='Bearer local-preview')e.requestContext.authorizer={jwt:{claims:{sub:'local-operator',token_use:'access','cognito:groups':['operators']}}};
   const r=await handler(e);res.writeHead(r.statusCode,r.headers).end(r.body);return;
  }
  const file=files[u.pathname];
  if(!file||method!=='GET'){res.writeHead(404).end();return}
  const type=file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':file.endsWith('.jpg')?'image/jpeg':file.endsWith('.svg')?'image/svg+xml':'text/javascript';
  try{res.writeHead(200,{'content-type':type,'cache-control':'no-store'}).end(await readFile(new URL('../web/'+file,import.meta.url)))}catch{res.end()}
 });
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT??8080);preview().listen(port,'127.0.0.1',()=>console.log('Local preview: http://127.0.0.1:'+port+'/'));
}
