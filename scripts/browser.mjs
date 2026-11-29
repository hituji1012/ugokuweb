import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {preview} from './preview.mjs';
const server=preview();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--single-process','--disable-gpu','--disable-sync']});
await mkdir('screenshots',{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const assertPricing=async(width,columns)=>{
  await page.setViewportSize({width,height:900});
  await page.goto(base+'/');
  await page.getByRole('heading',{name:'制作プランと料金'}).waitFor();
  const a=await page.evaluate(()=>{
   const panel=document.querySelector('.plan-grid');
   return {width:document.documentElement.scrollWidth,columns:getComputedStyle(panel).gridTemplateColumns.split(' ').length,
    names:[...panel.querySelectorAll('h3')].map(e=>e.textContent.trim()),
    prices:[...panel.querySelectorAll('.plan-amount strong')].map(e=>e.textContent.trim()),
    links:[...document.querySelectorAll('.main-nav a')].map(a=>a.hash),
    mark:document.querySelector('.brand-mark').naturalWidth};
  });
  assert.equal(a.width,width);assert.equal(a.columns,columns);assert.ok(a.mark>0);
  assert.deepEqual(a.names,['短編','標準','独自演出']);
  assert.deepEqual(a.prices,['107,800円','217,800円','363,000円〜']);
  assert.deepEqual(a.links,['#works','#pricing','#request']);
  assert.equal(await page.getByText('月額 3,630円').count(),1);
  const icons=await page.request.get(base+'/assets/plan-icons.svg');assert.equal(icons.status(),200);
  assert.match(icons.headers()['content-type'],/image\/svg\+xml/);
  await page.getByRole('navigation',{name:'ページ内ナビゲーション'}).getByText('料金').click();
  await page.waitForURL('**/#pricing');
 };
 await assertPricing(320,1);
 await assertPricing(390,1);
 await page.locator('#pricing').screenshot({path:'screenshots/pricing-mobile.png'});
 await assertPricing(820,3);
 await assertPricing(1440,3);
 await page.locator('#pricing').screenshot({path:'screenshots/pricing-desktop.png'});
 await page.setViewportSize({width:390,height:844});
 await page.goto(base+'/');await page.getByRole('heading',{level:1}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 await page.screenshot({path:'screenshots/receipt-mobile.png',fullPage:true});
 await page.getByLabel('お名前').fill('テスト担当');
 await page.getByLabel('返信先メール').fill('test@example.invalid');
 await page.getByLabel('制作の種類').selectOption('工程・ストーリー紹介');
 await page.getByLabel('伝えたい内容').fill('日本酒ができる工程を、ひと粒のお米の動きから伝えたい。');
 assert.equal(await page.getByLabel('希望サブドメイン').count(),0);
 assert.equal(await page.locator('#opening-demo a,#opening-demo button,#opening-demo video').count(),0);
 assert.equal(await page.getByRole('link',{name:'日本酒のデモを見る'}).getAttribute('href'),'https://sample01.ugokuweb.com/');
 assert.equal(await page.locator('.work').nth(1).getByRole('link').count(),0);
 assert.equal(await page.locator('#process li').count(),4);
 await page.locator('#faq summary').nth(1).click();
 await page.getByText(/公開の翌月から月額3,630円/).waitFor();
 await page.getByText(/契約や支払いは発生しません/).waitFor();
 await page.getByLabel('見た人にしてほしいこと').fill('酒蔵の見学を予約する');
 await page.getByLabel('入力情報の取り扱いを確認しました').check();
 const desc=page.getByLabel('伝えたい内容');
 const submit=page.getByRole('button',{name:'相談を送信する'});
 const valid=await desc.inputValue();
 await desc.fill('あ'.repeat(1600));
 await submit.click();
 await page.getByText(/少し短くしてください/).waitFor();
 await desc.fill(valid);
 await submit.click();
 await page.getByText(/受付番号：/).waitFor();
 const raw=await page.request.get(base+'/api/admin/requests');assert.equal(raw.status(),403);
 await page.goto(base+'/admin/');
 await page.getByRole('button',{name:'運営者としてログイン'}).click();
 await page.getByText('テスト担当').waitFor();
 await page.getByText('依頼内容・修正指示').click();
 await page.getByText(/見た人にしてほしいこと：酒蔵の見学を予約する/).waitFor();
 await page.getByRole('button',{name:'状態を更新'}).click();
 await page.getByText('確認中',{exact:true}).waitFor();
 await page.getByLabel('新しい修正指示').fill('器の動きを自然にする');
 await page.getByRole('button',{name:'修正指示を追加'}).click();
 await page.getByText(/器の動きを自然にする/).waitFor();
 await page.screenshot({path:'screenshots/admin-mobile.png',fullPage:true});
 await page.getByRole('button',{name:'ログアウト'}).click();
 assert.equal(await page.getByText('テスト担当').count(),0);
 await page.setViewportSize({width:1440,height:900});
 await page.goto(base+'/');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),1440);
 await page.screenshot({path:'screenshots/receipt-desktop.png',fullPage:true});
 await page.screenshot({path:'screenshots/landing-hero-desktop.png'});
 await page.setViewportSize({width:390,height:844});
 await page.reload();
 await page.screenshot({path:'screenshots/landing-hero-mobile.png'});
 assert.deepEqual(errors,[]);console.log('mobile and desktop layout, public submission, operator-only list, status change, private revision note and logout verified');
}finally{await browser.close();server.close()}
