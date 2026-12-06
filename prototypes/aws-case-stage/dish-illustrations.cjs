'use strict';

// All names below are the catalog's fictional dishes, never customer submissions.
const palettes={
 sushi:['#d9e8df','#f6f2dc','#6d9588','#c96f62','#30554e'],
 kushi:['#efd7ae','#fff0cf','#ba8b58','#a05a37','#724629'],
 yakiniku:['#422e28','#695147','#af917b','#e3846d','#241e1c'],
 izakaya:['#cfe2e1','#f3f5e9','#82a8a8','#cc9858','#3d6266'],
 chinese:['#f5d8c8','#fff3d7','#ca9380','#b8685c','#98554d'],
 italian:['#e0e4be','#fff3d6','#a8b385','#cc7355','#5b7549']
};
const kinds={
 '車海老':['nigiri','#e5937a','shrimp'],'漬けまぐろ':['nigiri','#a84c53','tuna'],'おしんこ巻':['roll','#e4bf48'],'鉄火巻':['roll','#b65255'],'赤だし':['bowl','#805348','soup'],
 'おまかせ五本':['skewer','#b07643','set'],'ねぎま':['skewer','#cd8856','onion'],'手ごねつくね':['skewer','#b07345','ball'],'砂肝':['skewer','#9d6353','gizzard'],'しいたけ':['skewer','#87604b','mushroom'],'ししとう':['skewer','#66894d','pepper'],
 '赤身三種の盛り合わせ':['grill','#bc635e','set'],'厚切りタン':['grill','#db9a84','tongue'],'上ハラミ':['grill','#af665b','harami'],'カルビ':['grill','#c8816c','rib'],'冷麺':['noodle','#b6a269','cold'],
 '塩もみきゅうり':['small','#739a62','cucumber'],'お造り三点':['nigiri','#c77a7a','sashimi'],'だし巻き玉子':['small','#e2b353','egg'],'豚の角煮':['small','#a86247','pork'],'レモンサワー':['drink','#eed393','lemon'],'季節の日本酒':['drink','#dfe2cc','sake'],'焼きおにぎり':['small','#c99457','rice'],
 '焼き餃子 六個':['dumpling','#e5a97d','gyoza'],'海老焼売 四個':['dumpling','#ecd3a3','shumai'],'黒酢酢豚':['small','#aa634d','sweet'],'麻婆豆腐':['bowl','#bd6351','tofu'],'五目炒飯':['bowl','#d9ad6c','fried'],'葱そば':['noodle','#b2875c','soba'],
 '季節野菜のグリル':['small','#6e8c58','vegetable'],'生ハムとルッコラ':['small','#d88d91','ham'],'トマトとバジルのスパゲッティ':['noodle','#c8874b','pasta'],'きのこのリゾット':['bowl','#d7b883','risotto'],'豚肩ロースのロースト':['grill','#b97560','roast'],'自家製ティラミス':['dessert','#a37054']
};
const path=(d,fill,extra='')=>'<path d="'+d+'" fill="'+fill+'" '+extra+'/>';
const circle=(x,y,r,fill,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
const oval=(x,y,rx,ry,fill,extra='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" '+extra+'/>';
const rect=(x,y,w,h,r,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+extra+'/>';
const line=(d,color,w=2)=>path(d,'none','stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round"');
const group=(rotation,art)=>'<g transform="rotate('+rotation+' 120 72)">'+art+'</g>';
const rice=(c,m)=>m==='shrimp'?'#f9e3b4':m==='tuna'?'#d7777b':c;
function render(food,c,m,p){
 const [,plate,trim,,ink]=p;
 const dish=oval(120,78,81,47,ink,'opacity=".13"')+oval(119,70,81,47,plate,'stroke="'+trim+'" stroke-width="2"')+oval(119,70,69,38,'none','stroke="'+trim+'" stroke-width="1" opacity=".58"');
 if(food==='nigiri'){
  const sushi=(x,y,a)=>'<g transform="translate('+x+' '+y+')">'+(m==='sashimi'?'':rect(0,11,51,24,11,'#f5ead8'))+path('M-3 15Q-7-3 26-2q26 0 29 13l3 13q-28 5-57 0z',a)+line('M7 8l10 18m4-25 9 25m6-24 8 21',rice(a,m),m==='shrimp'?3:1.5)+'</g>';
  return dish+group(-13,sushi(63,53,c)+sushi(126,72,m==='sashimi'?'#d6b8a0':c));
 }
 if(food==='roll')return dish+group(-10,[[65,60],[101,54],[137,61],[83,84],[119,80],[155,87]].map(([x,y])=>circle(x,y,14,'#3c4e42')+circle(x,y-2,11,'#f5edd4')+rect(x-5,y-6,10,9,2,c)).join(''));
 if(food==='skewer'){
  const patterns=m==='set'?['onion','ball','pepper']:m==='onion'?['onion','onion']:m==='ball'?['ball','ball']:m==='gizzard'?['gizzard','gizzard']:m==='mushroom'?['mushroom','mushroom']:['pepper','pepper'];
  return dish+group(-12,patterns.map((k,i)=>{
   const y=51+i*20;
   const pieces=[69,97,125,153].map((x,j)=>{
    const t=k==='onion'&&j%2?'#8ba466':k==='pepper'?'#718d4e':c;
    if(k==='ball')return circle(x,y,9,t)+line('M'+(x-5)+' '+(y-2)+'l9 3','#784329');
    if(k==='mushroom')return path('M'+(x-10)+' '+y+'q1-13 11-12 10 2 10 12z',t)+rect(x-3,y,6,7,1,'#d8b07b');
    if(k==='pepper')return path('M'+(x-12)+' '+(y-1)+'q12-12 24-1-7 14-21 7z',t);
    return rect(x-9,y-7,19,14,3,t)+line('M'+(x-5)+' '+(y-3)+'l10 5','#855538');
   }).join('');
   return line('M51 '+y+'H194','#d1a76a',3)+pieces;
  }).join(''));
 }
 if(food==='grill'){
  const mat=oval(120,71,78,47,ink)+oval(120,71,65,37,plate,'opacity=".34"');
  const marks=Array.from({length:5},(_,i)=>line('M58 '+(49+i*11)+'h124',trim,1)).join('');
  const cut=m==='tongue'?'M0 1q15-13 39 0t0 24q-20 11-39 0z':m==='harami'?'M0 6 47-3l13 17-13 17-44-5z':'M0 4l48-7 11 20-11 15-45-6z';
  const chunks=[[60,49],[114,57],[88,84]].map(([x,y],i)=>'<g transform="translate('+x+' '+y+') rotate('+(-7+i*6)+')">'+path(cut,m==='set'&&i===2?'#cf846c':c)+line(m==='rib'?'M4 10q23 6 44-3m-39 13q20 4 39-5':'M7 9l16 5 26-8m-37 14 23-2','#f3ba95',2.6)+'</g>').join('');
  return mat+marks+chunks;
 }
 if(food==='bowl'||food==='noodle'){
  const rim=oval(120,74,68,46,plate,'stroke="'+trim+'" stroke-width="3"')+oval(120,73,54,34,c);
  if(m==='soup')return rim+line('M91 57q-13-12 2-25m21 28q-11-19 7-31m22 34q-9-17 8-27','#eef0da',2)+rect(90,71,23,8,2,'#dccf9b')+path('M119 85q20-10 30-1-19 13-30 1z','#6c845e');
  if(m==='tofu')return rim+[[88,65],[113,57],[139,65],[101,83],[126,84],[147,80]].map(([x,y])=>rect(x,y,13,11,2,'#f5debb')).join('')+line('M105 71l4 6m24-2 5 4','#62774e');
  const curves=['M75 73q1-18 42-20 43-2 51 14 8 20-44 27-39 2-48-13','M85 71q14-12 47-10 40 3 24 17-19 15-63 6','M92 74q13-9 43-8 19 7-8 14l-20-1'];
  const grains=Array.from({length:16},(_,i)=>oval(80+(i*17)%78,57+(i*13)%30,3.6,1.4,i%3===0?'#789057':'#f5e3a5')).join('');
  return rim+(food==='noodle'?curves.map(d=>line(d,'#f4d99a',3)).join(''):grains)+(m==='pasta'?circle(110,66,7,'#bd5a41')+circle(144,80,6,'#bd5a41')+path('M126 71q11-12 23-7-6 9-23 7z','#5a834b'):m==='cold'?rect(132,64,19,5,1,'#65875c')+rect(134,72,22,5,1,'#89a465'):line('M91 60l11 4m41 24 10-6','#6d8958',2));
 }
 if(food==='small'){
  const colors=m==='vegetable'?[c,'#dd9b52','#ad6255']:m==='sweet'?[c,'#db9961','#6d8f58']:m==='ham'?[c,'#da9e92','#7c9a66']:[c,c,c];
  if(m==='rice')return dish+path('M82 94Q79 86 105 51q5-11 14 0l30 37q5 9-4 11H88Z',c)+line('M95 91l32-3m-26-13 21-1','#e2b57c',2);
  const pieces=[[65,61],[101,50],[136,64],[84,83],[119,82],[152,81]].map(([x,y],i)=>{
   const shade=colors[i%3];
   if(m==='cucumber')return oval(x+9,y+6,13,9,shade,'stroke="#577e51"')+oval(x+9,y+6,9,6,'#a0b67b');
   if(m==='ham')return path('M'+x+' '+(y+12)+'q-4-16 11-15 16 1 20 11l-5 10z',shade);
   return rect(x,y,m==='egg'?29:23,m==='egg'?15:19,5,shade)+line('M'+(x+3)+' '+(y+3)+'l'+(m==='egg'?21:14)+' -1',m==='pork'?'#dc9a6c':'#f0c87b',m==='egg'?2.6:1.3);
  }).join('');
  return dish+group(m==='egg'?-11:-7,pieces);
 }
 if(food==='drink'){
  if(m==='sake')return oval(121,114,65,9,trim,'opacity=".3"')+path('M95 38h18v15q24 14 23 39v21q-30 9-58-1V92q0-26 17-39z',plate,'stroke="'+trim+'" stroke-width="3"')+path('M138 85h30l-4 23q-10 6-21 0z','#f4efce','stroke="'+trim+'" stroke-width="2"')+line('M87 83q16-8 37 0',trim,3);
  return oval(120,119,54,8,trim,'opacity=".35"')+path('M92 31h58l-8 80q-20 9-43 0z',plate,'stroke="'+trim+'" stroke-width="3"')+path('M96 53h50l-6 52q-18 7-37 0z',c)+rect(104,65,15,15,3,'#faf3cc')+rect(123,78,13,14,3,'#fff2ce')+path('M103 48q11-23 26-8l1 8z','#d5a64e')+circle(116,95,2,'#fff3ad');
 }
 if(food==='dumpling'){
  const dish2=oval(120,75,75,44,c,'stroke="'+trim+'" stroke-width="3"')+oval(120,69,64,34,plate);
  let dumpling=(x,y)=>'<g transform="translate('+x+' '+y+')">'+(m==='shumai'?rect(0,5,25,24,6,'#efd8a8')+oval(12,7,12,5,'#faf0cc')+circle(12,7,4,'#d59162'):path('M0 14q-2-20 18-18 15 2 20 16-7 14-32 9z','#e9bc87')+line('M5 11l9-10m-1 13 9-11m-2 13 9-8','#ab754c'))+'</g>';
  return dish2+[[69,58],[109,51],[146,57],[72,84],[111,80],[150,84]].slice(0,m==='shumai'?4:6).map(([x,y])=>dumpling(x,y)).join('');
 }
 return dish+group(-10,path('M79 47h72v46l-8 11H82Z',c)+path('M79 51h72v10H79Z','#f5d9b6')+path('M80 72h70v12H80Z','#f5d9b6')+path('M77 47l69-5 9 8-74 6z','#694637')+line('M108 99l28-3','#795548',2));
}
function cardArt(themes){
 const out={};
 for(const [theme,t] of Object.entries(themes)){
  const p=palettes[theme],rows=t.groups.flatMap(([,d])=>d);
  out[theme]={};
  for(const [name] of rows){
   const kind=kinds[name];if(!kind)throw Error('Missing dish art: '+theme+'/'+name);
   const inner=render(kind[0],kind[1],kind[2]||'',p);
   out[theme][name]='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 144" focusable="false">'+rect(0,0,240,144,0,p[0])+line('M0 18h240M0 126h240',p[2],'.8')+circle(211,32,8,'none','stroke="'+p[2]+'"')+inner+'</svg>';
  }
 }
 return out;
}
module.exports=cardArt;
