'use strict';

// Public demo copy only. Client records and original images are never stored here.
const themes=Object.freeze({
 sushi:{name:'鮨',shop:'鮨 しおり',title:'鮨のおしながき',intro:'一貫ずつ、季節の味を。',hint:'握り・巻物・汁物',layout:'一貫ずつ選ぶ、写真と余白の仕立て',groups:[
  ['握り',[['車海老',700,'甘みと香りを楽しむ、ふっくらした一貫。'],['漬けまぐろ',620,'赤身の旨みを引き立てる、醤油の香り。']]],
  ['巻物',[['おしんこ巻',480,'歯ざわりのよい箸休め。'],['鉄火巻',650,'赤身を海苔の香りで包んで。']]],
  ['汁物',[['赤だし',380,'食事の締めに。']]]]},
 kushi:{name:'串',shop:'炭火串焼 すみの音',title:'串のおしながき',intro:'一本ずつ焼き上げる、炭火の香り。',hint:'盛り合わせ・串・野菜',layout:'まず盛り合わせ、次に一本ずつ選べる串札',groups:[
  ['まずは炭火の盛り合わせ',[['おまかせ五本',1380,'定番の串を、一皿で。']]],
  ['串を一本から',[['ねぎま',280,'鶏ももと長ねぎ。'],['手ごねつくね',340,'ふんわりした食感。'],['砂肝',260,'歯ごたえと塩。']]],
  ['野菜串',[['しいたけ',240,'軸まで香ばしく。'],['ししとう',220,'炭火でさっと。']]]]},
 yakiniku:{name:'焼肉',shop:'焼肉 火入れ',title:'肉のおしながき',intro:'部位ごとの食感を、焼きたてで。',hint:'盛り合わせ・赤身・締め',layout:'看板の盛り合わせを大きく、部位はカードで比較',groups:[
  ['看板の一皿',[['赤身三種の盛り合わせ',2980,'まずは部位ごとの食感を食べ比べ。']]],
  ['肉を選ぶ',[['厚切りタン',1680,'歯切れのよい厚切り。'],['上ハラミ',1580,'香ばしく、やわらかな赤身。'],['カルビ',1280,'焼いた脂の甘みを。']]],
  ['締め',[['冷麺',880,'さっぱりした一杯。']]]]},
 izakaya:{name:'居酒屋',shop:'酒と小皿 ひと息',title:'酒と肴のおしながき',intro:'一杯目のあてから、締めの一品まで。',hint:'すぐ出る肴・温かい一品・飲み物',layout:'肴とドリンクを行き来しやすい、見出し付きの一覧',groups:[
  ['まずの肴',[['塩もみきゅうり',390,'とりあえずの一皿。'],['お造り三点',1280,'今日の魚を三つ。']]],
  ['温かい一品',[['だし巻き玉子',580,'出汁をきかせて焼きたてで。'],['豚の角煮',780,'じっくり炊いた豚バラ。']]],
  ['飲み物',[['レモンサワー',550,'後味すっきり。'],['季節の日本酒',760,'一合。']]],
  ['締め',[['焼きおにぎり',420,'香ばしい醤油仕立て。']]]]},
 chinese:{name:'中華',shop:'町中華 花皿',title:'中華のお品書き',intro:'みんなで囲む、一皿と一杯。',hint:'点心・大皿・麺飯',layout:'点心、大皿、麺飯を料理の用途で分ける',groups:[
  ['点心',[['焼き餃子 六個',550,'焼き目は香ばしく、中はふっくら。'],['海老焼売 四個',650,'海老の食感を残して。']]],
  ['大皿料理',[['黒酢酢豚',1280,'黒酢のコクと香り。'],['麻婆豆腐',980,'香り高い山椒仕立て。']]],
  ['麺・飯',[['五目炒飯',880,'具だくさんの定番。'],['葱そば',840,'葱の香りをきかせた一杯。']]]]},
 italian:{name:'イタリアン',shop:'Trattoria Oliva',title:'お食事のメニュー',intro:'前菜からパスタ、最後は甘い一皿へ。',hint:'前菜・パスタ・メイン・ドルチェ',layout:'一皿を写真で見せ、コース順に読める誌面',groups:[
  ['前菜',[['季節野菜のグリル',950,'オリーブオイルと岩塩で。'],['生ハムとルッコラ',1180,'香りと塩気をひと皿に。']]],
  ['パスタ',[['トマトとバジルのスパゲッティ',1480,'トマトの酸味とフレッシュバジル。'],['きのこのリゾット',1580,'米にきのこの旨みを含ませて。']]],
  ['メイン',[['豚肩ロースのロースト',2180,'香ばしく焼き、肉汁を閉じ込めて。']]],
  ['ドルチェ',[['自家製ティラミス',680,'食後に、ほろ苦い一皿。']]]]}
});

const css = String.raw`
.osh-switch{display:flex;flex-wrap:wrap;gap:.36rem;margin:0 0 .8rem;align-items:center;font-size:.85rem}
.osh-switch a{border:1px solid #859396;padding:.42rem .66rem;border-radius:3px;min-height:44px;display:inline-flex;align-items:center;text-decoration:none;box-sizing:border-box}
.osh-switch a[aria-current]{background:#242f32;color:white!important;border-color:#242f32}
.osh-shell{--ink:#172626;--bg:#f3f5f3;--line:#9aada7;--accent:#2c5b52;--card:#fff;background:var(--bg);color:var(--ink);padding:clamp(1rem,4.5vw,2.35rem);margin:0;min-width:0;border:1px solid var(--line)}
.osh-shell h1,.osh-shell h2,.osh-shell h3,.osh-shell p{overflow-wrap:anywhere}
.osh-shell .osh-hero{border-bottom:1px solid var(--line);padding:1.4rem 0 1.8rem;position:relative;isolation:isolate}
.osh-shell .osh-hero p{letter-spacing:.1em;font-weight:600;color:var(--accent)}
.osh-shell .osh-hero h1{margin:.1em 0 .28em;line-height:1.2}
.osh-shell .osh-hero .osh-intro{font:inherit;letter-spacing:0;color:inherit;max-width:24em}
.osh-hero-art{margin:1.15rem 0 0;overflow:hidden;border:1px solid var(--line)}.osh-hero-art svg{display:block;width:100%;height:auto}.theme-italian .osh-hero-art{transform:rotate(-1deg);margin-inline:.24rem}.theme-yakiniku .osh-hero-art{border-color:#a78364}.theme-chinese .osh-hero-art{margin:.92rem .6rem 0}
.osh-mark{font-family:serif;font-weight:600;font-size:clamp(3rem,11vw,7rem);line-height:1;position:absolute;top:.05em;right:0;color:var(--accent);opacity:.12;z-index:-1;pointer-events:none}
.osh-jumps{display:flex;gap:.42rem .8rem;flex-wrap:wrap;margin:.8rem 0 1.3rem;font-size:.87rem}
.osh-shell .osh-jumps a{color:var(--ink);text-underline-offset:.3em;padding:.28rem 0}
.osh-chapters{display:grid;gap:1.3rem}
.osh-chapter{display:grid;gap:.55rem;scroll-margin-top:.75rem}
.osh-chapter h2{font-size:1.25rem;margin:0;color:var(--accent)}
.osh-chapter>div{display:grid;gap:.42rem}
.osh-dish{background:var(--card);padding:.8rem .85rem}
.osh-dish h3{font-size:1rem;font-weight:650;margin:0}
.osh-dish .osh-row{padding-top:0}
.osh-dish .osh-row p{font-weight:650}
.osh-dish>p{margin:.25em 0 0;font-size:.84em;opacity:.82}
.osh-dish img{display:block;max-width:100%;height:auto;width:100%;margin-bottom:.72em;aspect-ratio:4/3;object-fit:contain;background:#172225}
.osh-shell .osh-foot{margin-top:1.3rem;color:inherit;border-color:var(--line)}
.theme-sushi .osh-hero{border-block:3px double var(--line)}
.theme-sushi h2,.theme-sushi h3{font-family:"Hiragino Mincho ProN","Yu Mincho",serif}
.theme-sushi .osh-dish{border-bottom:1px solid var(--line);background:transparent}
.theme-kushi{--ink:#2e241d;--bg:#fff4d6;--line:#ac8d66;--accent:#7a3424;--card:#fffaf0}
.theme-kushi .osh-hero{padding-inline:1em;border-left:6px solid var(--accent);background:repeating-linear-gradient(120deg,transparent 0 18px,#c9975744 18px 21px)}
.theme-kushi .osh-chapter:first-child .osh-dish{border:2px solid var(--line);font-size:1.11em}
.theme-kushi .osh-dish{border-left:4px solid var(--line)}
.theme-yakiniku{--ink:#f9f2e8;--bg:#231d1b;--line:#957968;--accent:#ffbc84;--card:#342724}
.theme-yakiniku .osh-hero h1,.theme-yakiniku .osh-chapter h2{font-family:system-ui,sans-serif;font-weight:850}
.theme-yakiniku .osh-chapter:first-child .osh-dish{min-height:7em;display:grid;align-content:center;border:1px solid var(--accent);background:repeating-linear-gradient(130deg,#6a3927 0 12px,#5b3428 12px 15px)}
.theme-yakiniku .osh-chapter:nth-child(2)>div{grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr))}
.theme-yakiniku .osh-row{flex-wrap:wrap;gap:.15em .65em}
.theme-izakaya{--ink:#17363b;--bg:#e4eded;--line:#8aa4a7;--accent:#155866;--card:#f8fcfa}
.theme-izakaya .osh-hero{background:var(--accent);padding-inline:1rem;color:white}
.theme-izakaya .osh-hero p{color:#e4eded}
.theme-izakaya .osh-chapters{grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr))}
.theme-izakaya .osh-chapter{align-content:start}
.theme-izakaya .osh-chapter h2{border-bottom:2px solid var(--line);padding-bottom:.3em}
.theme-chinese{--ink:#301818;--bg:#fff7e8;--line:#af6058;--accent:#912f2d;--card:#fffaf5}
.theme-chinese .osh-hero{text-align:center;border:3px double var(--line);background:radial-gradient(circle at 50% 140%,#d44b3029 0 54%,transparent 55%)}
.theme-chinese .osh-hero .osh-intro{margin-inline:auto}
.theme-chinese .osh-mark{left:0;right:0;top:.07em;font-size:6rem}
.theme-chinese .osh-jumps{justify-content:center}
.theme-chinese .osh-chapter h2{display:flex;align-items:center;gap:.6em}
.theme-chinese .osh-chapter h2::before,.theme-chinese .osh-chapter h2::after{content:"";height:1px;background:var(--line);flex:1}
.theme-chinese .osh-dish{border-bottom:1px dashed var(--line)}
.theme-italian{--ink:#243125;--bg:#faf4df;--line:#9aa27c;--accent:#3d5733;--card:#fffbed}
.theme-italian .osh-hero{border-bottom:2px solid var(--line);background:linear-gradient(140deg,#d8e1b9 0 39%,transparent 39%);padding-inline:1rem}
.theme-italian .osh-hero h1,.theme-italian .osh-chapter h2{font-family:Georgia,"Yu Mincho",serif;font-weight:500}
.theme-italian .osh-chapter{grid-template-columns:minmax(6em,1fr) 3fr;border-top:1px solid var(--line);padding-top:.55em}
.theme-italian .osh-dish{border-bottom:1px dotted var(--line);background:transparent}
@media(max-width:460px){.theme-italian .osh-chapter{grid-template-columns:1fr}.osh-shell .osh-hero h1{font-size:2.15rem}.osh-switch a{padding-inline:.55rem}.osh-shell .osh-row{gap:.5rem}}
.osh-catalog .osh-chapter{display:block}.osh-catalog .osh-chapter h2{margin-bottom:.48em}
.osh-catalog .osh-chapter>.osh-dish-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.7rem}
.osh-catalog.theme-kushi .osh-chapter:first-child .osh-dish-grid,.osh-catalog.theme-yakiniku .osh-chapter:first-child .osh-dish-grid{grid-template-columns:1fr}
.osh-card{padding:0;text-align:left;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--card);color:var(--ink);display:flex;flex-direction:column;min-width:0;min-height:44px;line-height:1.45}
.osh-card:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.osh-card-art,.osh-card-art svg{width:100%;display:block;aspect-ratio:5/3}
.osh-card-copy{padding:.6rem .66rem;display:grid;gap:.3rem;flex:1;align-content:start}
.osh-card-copy strong{font-size:.93rem;overflow-wrap:anywhere}
.osh-card-bottom{display:flex;gap:.2rem;justify-content:space-between;align-items:center;margin-top:auto;flex-wrap:wrap}
.osh-card-bottom b{white-space:nowrap;font-size:.9rem}.osh-card-bottom span{font-size:.74rem;color:var(--accent);text-decoration:underline;text-underline-offset:.2em}
.osh-catalog.theme-kushi .osh-chapter:first-child .osh-card,.osh-catalog.theme-yakiniku .osh-chapter:first-child .osh-card{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr)}
.osh-catalog.theme-kushi .osh-chapter:first-child .osh-card-copy,.osh-catalog.theme-yakiniku .osh-chapter:first-child .osh-card-copy{align-content:center}
.osh-dish-dialog{width:min(29rem,calc(100% - 2rem));max-width:none;border:1px solid var(--line);border-radius:10px;box-sizing:border-box;padding:1rem;color:var(--ink);background:var(--card)}
.osh-dish-dialog::backdrop{background:rgba(16,20,18,.65)}.osh-dish-dialog h2{margin:.65em 0 .15em}.osh-dish-dialog p{margin:.38em 0 .7em}
.osh-dish-close{display:block;margin:0 0 .7em auto;background:transparent;color:var(--ink);border:1px solid var(--line);padding:.38em .7em}
@media(max-width:350px){.osh-catalog .osh-chapter>.osh-dish-grid{grid-template-columns:1fr}.osh-catalog.theme-kushi .osh-chapter:first-child .osh-card,.osh-catalog.theme-yakiniku .osh-chapter:first-child .osh-card{display:flex}}
`;

const menuCss=String.raw`
.osh-top{gap:.35rem 1rem;flex-wrap:wrap}
.osh-template-tools{background:#eef1f4;border:1px solid #d7dce1;border-radius:10px;padding:.7rem .8rem;margin:0 0 1rem;min-width:0}
.osh-template-tools strong,.osh-menu-label{font-size:.84rem;font-weight:700;display:block;margin:0}
.osh-template-tools p,.osh-menu-hint{font-size:.76rem;color:#4e5a5c;margin:.2rem 0 .45rem}
.osh-switch,.osh-pages{display:flex;overflow-x:auto;flex-wrap:nowrap;gap:.42rem;margin:0;padding:.15rem .16rem .42rem;min-width:0;scroll-padding-inline:.16rem;scrollbar-width:thin;overscroll-behavior-inline:contain}
.osh-switch a,.osh-pages button{flex:none;white-space:nowrap;min-height:44px}
.osh-switch a:focus-visible,.osh-pages button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.osh-template-tools .osh-switch a{border-radius:6px;background:#fff;color:#263848}
.osh-catalog.osh-shell{background:#fffdf9;padding:clamp(.85rem,3vw,1.7rem);--line:#ded8ce;--card:#fffdf9;border-radius:10px;color:#211c19}
.osh-catalog .osh-menu-head{display:flex;align-items:baseline;justify-content:space-between;gap:.35rem 1rem;flex-wrap:wrap;padding:0 0 .72rem;border-bottom:2px solid var(--menu-color)}
.osh-catalog .osh-menu-head p{margin:0;font-size:.88rem}
.osh-catalog .osh-menu-head h1{font-size:clamp(1.5rem,5vw,2.2rem);margin:0;line-height:1.25}
.osh-menu-tabs{margin:.8rem 0 .65rem;min-width:0}
.osh-pages button{font:inherit;font-size:.88rem;color:#241e19;background:#fff;border:1px solid #c6bbae;border-radius:7px;padding:.48rem .77rem}
.osh-pages button[aria-selected=true]{background:var(--menu-color);border-color:var(--menu-color);color:#fff;font-weight:700}
.osh-catalog .osh-chapters{display:block}
.osh-catalog .osh-chapter[hidden]{display:none}
.osh-catalog .osh-chapter{display:block;border:0;padding:0}
.osh-catalog .osh-chapter h2{display:block;margin:.6rem 0 .4rem;padding:.45rem 0;border:0;border-bottom:1px solid var(--line);color:var(--menu-color);font:700 1.13rem system-ui,sans-serif}
.osh-catalog .osh-chapter h2::before,.osh-catalog .osh-chapter h2::after{display:none}
.osh-catalog .osh-chapter>.osh-dish-grid,.osh-catalog.theme-kushi .osh-chapter:first-child .osh-dish-grid,.osh-catalog.theme-yakiniku .osh-chapter:first-child .osh-dish-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:.62rem}
.osh-catalog .osh-chapter .osh-card{display:flex;border-color:#ded8ce}
.osh-catalog .osh-chapter .osh-card-copy{align-content:start;color:#241e19}
.osh-catalog .osh-card-bottom span{color:var(--menu-color)}
.osh-catalog .osh-chapter .osh-price-list{display:block;margin:.5rem 0 0;padding:0;list-style:none}
.osh-price-list li{display:flex;justify-content:space-between;align-items:baseline;gap:.6rem;padding:.53rem .2rem;border-bottom:1px solid var(--line);font-size:.94rem}
.osh-price-list b{white-space:nowrap;font-variant-numeric:tabular-nums}
.osh-catalog .osh-dish-dialog{color:#241e19}
.osh-catalog .osh-foot{font-size:.78rem;color:#4f4941}
.theme-sushi{--menu-color:#33584d}.theme-kushi{--menu-color:#793826}.theme-yakiniku{--menu-color:#75382e}.theme-izakaya{--menu-color:#215766}.theme-chinese{--menu-color:#8b302a}.theme-italian{--menu-color:#405e37}
@media(max-width:350px){.osh-catalog .osh-chapter>.osh-dish-grid,.osh-catalog.theme-kushi .osh-chapter:first-child .osh-dish-grid,.osh-catalog.theme-yakiniku .osh-chapter:first-child .osh-dish-grid{grid-template-columns:1fr}}
`;
const extras={"sushi":{"握り":[["まぐろ赤身",300],["サーモン",280],["真鯛",330],["いか",250],["玉子",180]],"軍艦":[["いくら",430],["ねぎとろ",290],["かにみそ",320]],"巻物":[["かっぱ巻",300],["納豆巻",320]],"盛り合わせ":[["にぎり八貫",1800],["まぐろ三貫",950]],"一品・汁物":[["茶碗蒸し",450],["刺身三種盛り",1280]],"飲み物":[["生ビール",580],["日本酒 一合",750],["ウーロン茶",320]]},"kushi":{"串焼き":[["もも",240],["皮",220],["ぼんじり",250],["せせり",260],["ハツ",240],["レバー",240]],"野菜串":[["長ねぎ",220],["うずら",250]],"一品・揚げ物":[["塩だれキャベツ",380],["枝豆",360],["鶏の唐揚げ",580]],"ご飯・締め":[["焼きおにぎり",380],["鶏そぼろ丼",620],["鶏スープ",380]],"飲み物":[["生ビール",580],["ハイボール",480],["レモンサワー",480],["ジンジャーエール",320]]},"yakiniku":{"タン・塩焼き":[["牛タン塩",1180],["ねぎ塩タン",1280],["豚トロ",680],["厚切りタン",1680]],"カルビ・赤身":[["ロース",980],["中落ちカルビ",980]],"ホルモン":[["上ミノ",880],["牛ホルモン",780],["レバー",680]],"一品・野菜":[["白菜キムチ",420],["ナムル盛り合わせ",620],["チョレギサラダ",650]],"ご飯・麺":[["石焼きビビンバ",980],["ユッケジャンスープ",780],["ライス",300]],"飲み物":[["生ビール",580],["ハイボール",480],["ウーロン茶",320]]},"izakaya":{"すぐ出る肴":[["枝豆",390],["冷ややっこ",420],["漬物盛り合わせ",520]],"刺身":[["まぐろの刺身",780],["しめさば",680]],"焼き物・煮物":[["焼きししゃも",550],["牛すじ煮込み",680]],"揚げ物":[["鶏の唐揚げ",620],["ポテトフライ",480],["たこの唐揚げ",650]],"ご飯・締め":[["梅茶漬け",520],["焼きそば",680]],"飲み物":[["生ビール",580],["ハイボール",480],["梅酒",550],["ソフトドリンク",320]]},"chinese":{"点心・揚げ物":[["小籠包 四個",680],["春巻 二本",480],["鶏の唐揚げ",680]],"一品料理":[["海老のチリソース",1180],["回鍋肉",950],["青椒肉絲",980],["八宝菜",950]],"麺":[["担々麺",950],["醤油ラーメン",750],["五目あんかけ焼きそば",980]],"ご飯":[["天津飯",820],["麻婆丼",860]],"デザート・飲み物":[["杏仁豆腐",420],["ごま団子 二個",380],["紹興酒 グラス",520],["ジャスミン茶",350]]},"italian":{"前菜・サラダ":[["カプレーゼ",780],["グリーンサラダ",650]],"パスタ":[["ボロネーゼ",1280],["ペペロンチーノ",1080],["カルボナーラ",1380]],"ピッツァ":[["マルゲリータ",1280],["クアトロフォルマッジ",1480],["きのことベーコンのピッツァ",1380]],"メイン":[["鶏もも肉のグリル",1580],["白身魚のアクアパッツァ",1780]],"デザート":[["パンナコッタ",560],["バニラジェラート",480]],"飲み物":[["グラスワイン 赤・白",580],["スパークリングワイン",720],["エスプレッソ",380],["オレンジジュース",420]]}};
const names={"sushi":{"汁物":"一品・汁物"},"kushi":{"まずは炭火の盛り合わせ":"盛り合わせ","串を一本から":"串焼き"},"yakiniku":{"看板の一皿":"盛り合わせ","肉を選ぶ":"カルビ・赤身","締め":"ご飯・麺"},"izakaya":{"まずの肴":"すぐ出る肴","温かい一品":"焼き物・煮物","締め":"ご飯・締め"},"chinese":{"点心":"点心・揚げ物","大皿料理":"一品料理","麺・飯":"ご飯"},"italian":{"前菜":"前菜・サラダ","ドルチェ":"デザート"}};
const order={"sushi":["握り","軍艦","巻物","盛り合わせ","一品・汁物","飲み物"],"kushi":["盛り合わせ","串焼き","野菜串","一品・揚げ物","ご飯・締め","飲み物"],"yakiniku":["盛り合わせ","タン・塩焼き","カルビ・赤身","ホルモン","一品・野菜","ご飯・麺","飲み物"],"izakaya":["すぐ出る肴","刺身","焼き物・煮物","揚げ物","ご飯・締め","飲み物"],"chinese":["点心・揚げ物","一品料理","麺","ご飯","デザート・飲み物"],"italian":["前菜・サラダ","パスタ","ピッツァ","メイン","デザート","飲み物"]};
const cardArt=require('./dish-illustrations.cjs')(themes);
for(const [id,t] of Object.entries(themes)){
 const groups=new Map(t.groups.map(([name,dishes])=>[names[id][name]||name,dishes]));
 function move(from,to,name){
  const rows=groups.get(from);const i=rows.findIndex(r=>r[0]===name);
  if(i>=0)groups.set(to,[...(groups.get(to)||[]),...rows.splice(i,1)]);
 }
 if(id==='izakaya')move('すぐ出る肴','刺身','お造り三点');
 if(id==='chinese')move('ご飯','麺','葱そば');
 if(id==='yakiniku')move('カルビ・赤身','タン・塩焼き','厚切りタン');
 t.groups=order[id].map(name=>[name,[...(groups.get(name)||[]),...(extras[id][name]||[]).filter(row=>!(groups.get(name)||[]).some(r=>r[0]===row[0]))]]);
}
module.exports={version:'1.3.0',themes,css:css+menuCss,art:require('./theme-illustrations.cjs'),cardArt};
