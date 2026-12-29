// 아기랑 어디가지? 네이버 지도는 가짜로 바꿔 끼운다. 사용: node test.js [그림을 둘 폴더]
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),A=require('assert'),OUT=process.argv[2]
const FAKE=`(()=>{class LatLng{constructor(a,b){this.a=a;this.b=b}lat(){return this.a}lng(){return this.b}}
window.fake={marks:new Set,map:null,asked:[],fits:0}
class Map{constructor(id){fake.map=this;document.getElementById(id).style.background='#dfe8d8'}setZoom(){}setCenter(c){this.c=c;fake.fits++}fitBounds(){fake.fits++}}
class Marker{constructor(o){Object.assign(this,o);fake.marks.add(this)}setMap(m){if(!m)fake.marks.delete(this)}}
window.naver={maps:{LatLng,Map,Marker,Point:class{},InfoWindow:class{constructor(o){fake.info=o.content}open(){}},LatLngBounds:class{extend(){}},Event:{addListener:(t,n,f)=>{t['on'+n]=f}}}}
setTimeout(()=>{naver.maps.Service={Status:{OK:200,ERROR:500},geocode:({query},f)=>{fake.asked.push(query);setTimeout(()=>f(200,{v2:{addresses:/ \\d+$/.test(query)?[{x:'127.04',y:'37.54'}]:[]}}))},reverseGeocode:(o,f)=>setTimeout(()=>f(200,{v2:{address:{roadAddress:'',jibunAddress:'서울특별시 광진구 능동 18'}}}))};naver.maps.onJSContentLoaded()},50)
window[CALLBACK]()})()`
const srv=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end(fs.readFileSync(__dirname+'/index.html'))}).listen(0,async()=>{
const url=`http://localhost:${srv.address().port}/`,b=await chromium.launch()
const run=async([name,w,h])=>{
 const c=await b.newContext({viewport:{width:w,height:h},hasTouch:name!='desk',isMobile:name!='desk',locale:'ko-KR',timezoneId:'Asia/Seoul',geolocation:{latitude:37.55,longitude:127.04},permissions:['geolocation']}),p=await c.newPage(),err=[];await c.addInitScript(()=>localStorage.setItem('baby-map-starter','99'));p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message))
 await c.route('https://oapi.map.naver.com/**',r=>{const u=new URL(r.request().url());A.equal(u.searchParams.get('submodules'),'geocoder');r.fulfill({contentType:'text/javascript',body:u.searchParams.get('ncpKeyId')=='BAD'?'setTimeout(()=>navermap_authFailure())':FAKE.replace('CALLBACK',JSON.stringify(u.searchParams.get('callback')))})})
 const T=q=>p.textContent(q),n=()=>p.locator('.place').count(),act=(i,t)=>p.locator('.place').nth(i).locator('.actions >> text='+t).click(),save=()=>p.click('#editForm >> text=저장하기'),marks=()=>p.evaluate(()=>fake.marks.size),key=async k=>{await p.click('#settingsOpen');A.equal(await p.inputValue('#siteUrl'),'http://localhost');await p.fill('#apiKey',k);await Promise.all([p.waitForEvent('load'),p.click('#settingsForm >> text=연결하기')])}
 const shot=async x=>{A.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'옆으로 넘침 '+x);if(OUT)await p.screenshot({path:`${OUT}/${name}-${x}.png`,fullPage:x!='form'})}
 // 원래 파일에서 저장한 기록이 그대로 열린다
 await p.goto(url);await p.evaluate(()=>localStorage.setItem('baby-map-v1',JSON.stringify([{id:'x',name:'예전 풀빌라',address:'경기 가평군',category:'온수 풀빌라',region:'경기',link:'',note:'',amenities:['온수풀'],favorite:true,visited:true,lat:null,lng:null}])));await p.reload();A.match(await T('.place'),/예전 풀빌라.*풀빌라·펜션.*온수풀.*다녀옴/s);A.equal(await T('#favorites'),'1');await act(0,'삭제');A.equal(await n(),0)
 await p.click('#toast button');A.equal(await n(),1,'삭제 되돌리기');await act(0,'삭제')
 // 예전 유형으로 저장한 기록이 새 유형으로 나뉜다
 A.deepEqual(await p.evaluate(()=>[['a','키즈카페·놀이터'],['국립박물관','체험·박물관'],['도자기','체험·박물관'],['별 카페','식당·카페'],['국밥','식당·카페']].map(([name,category])=>clean({name,category}).category)),['키즈카페','박물관','체험','카페','식당'])
 // 공유 글 붙여 넣기
 await p.click('#addOpen');await p.fill('#paste','[네이버 지도]\n서울숲\n서울 성동구 뚝섬로 273 1층\nhttps://naver.me/abc123');A.deepEqual(await p.evaluate(()=>['name','address','region','link'].map(i=>document.getElementById(i).value)),['서울숲','서울 성동구 뚝섬로 273 1층','서울','https://naver.me/abc123'])
 A.equal(await p.isVisible('#link'),false,'나머지 칸은 접혀 있다');A.match(await T('#found'),/뚝섬로 273/);if(OUT)await shot('add');await p.click('#more > summary');await p.fill('#link','https://example.com');await save();A.match(await T('#editError'),/네이버 지도/);await p.fill('#link','https://naver.me/abc123');await p.selectOption('#category','공원·나들이');await p.selectOption('#io','야외');await p.fill('#note','돗자리 챙기기');await shot('form');await save();A.match(await T('.place'),/서울숲.*야외.*돗자리/s)
 await p.click('#addOpen');A.equal(await p.inputValue('#paste'),'');await p.fill('#paste','[네이버지도]\n부산 아쿠아리움 1관\n부산 해운대구 해운대해변로 266');A.equal(await p.inputValue('#name'),'부산 아쿠아리움 1관');await p.click('#editor .close')
 // 지도 연결: 잘못된 ID, 바른 ID, 층수를 뺀 주소로 다시 찾기
 await key('BAD');await p.waitForSelector('#mapStatus >> text=인증 실패');A.equal(await p.isHidden('#near'),true);await key('good');await p.waitForFunction(()=>window.fake?.marks.size==1);A.deepEqual(await p.evaluate(()=>fake.asked),['서울 성동구 뚝섬로 273 1층','서울 성동구 뚝섬로 273'])
 // 찜을 눌러도 지도가 움직이지 않는다
 const f0=await p.evaluate(()=>fake.fits);await act(0,'♡ 찜');A.equal(await p.evaluate(()=>fake.fits),f0)
 // 지도를 눌러 저장. 태그는 글자로만 나온다
 const tap=()=>p.evaluate(()=>fake.map.onclick({coord:new naver.maps.LatLng(37.549,127.081)}));await tap();await p.waitForSelector('#spotText >> text=능동 18');if(OUT)await shot('tap');await p.click('#spotClose');A.equal(await marks(),1);await tap();await p.waitForSelector('#spotText >> text=능동 18');await p.click('#spotSave');A.equal(await p.inputValue('#region'),'서울')
 await p.fill('#name','<img src=x onerror=alert(1)>');await p.click('#more > summary');await p.selectOption('#io','실내');await save();A.equal(await n(),2);A.equal(await p.locator('.place img').count(),0);A.equal(await marks(),2);A.equal(await p.isHidden('#spot'),true);await act(0,'수정');A.equal(await p.inputValue('#lat'),'37.549');await p.fill('#name','어린이대공원');await p.selectOption('#category','공원·나들이');await save()
 // 주소를 고치면 위치를 다시 찾는다
 await act(1,'수정');await p.fill('#address','서울 성동구 왕십리로 83');await save();await p.waitForFunction(()=>fake.asked.at(-1)=='서울 성동구 왕십리로 83'&&fake.marks.size==2)
 // 유형 버튼은 마우스에서는 모두 보이고 손가락에서는 옆으로 밀린다
 const row=await p.evaluate(()=>{let e=document.getElementById('types'),r=e.getBoundingClientRect(),all=[...e.children].every(b=>b.getBoundingClientRect().right<=r.right);e.scrollLeft=200;let moved=e.scrollLeft;e.scrollLeft=0;return {all,moved}});if(name=='desk')A.equal(row.all,true);else A.equal(row.moved,200)
 // 거르기, 가까운 순
 await p.selectOption('#regionFilter','부산');A.equal(await n(),0);await p.click('#list >> text=필터 초기화');await p.click('#types >> text=공원·나들이');A.equal(await n(),2);await p.click('#types >> text=식당');A.equal(await n(),0);await p.click('#types >> text=전체');A.equal(await T('#shown'),'전체 2곳')
 await p.selectOption('#ioFilter','실내');A.equal(await n(),1);await p.selectOption('#ioFilter','');await p.selectOption('#sort','near');await p.waitForSelector('.place >> text=1.1km');A.match(await T('.place'),/서울숲/)
 // 다녀온 날
 await act(0,'✓ 다녀옴');A.match(await T('.place'),/다녀옴 \d{4}\. \d+\. \d+\./);await act(0,'수정');await p.fill('#day','2026-05-05');await save();A.match(await T('.place'),/다녀옴 2026\. 5\. 5\./);await act(0,'방문 취소');await p.click('#toast button');A.match(await T('.place'),/다녀옴 2026\. 5\. 5\./);await shot('list')
 // 전체에서는 유형별로 묶이고, 유형을 고르면 지도 핀도 그 유형만 남는다
 await p.selectOption('#sort','new');await p.click('#addOpen');await p.fill('#name','묶음 카페');A.equal(await p.inputValue('#category'),'카페','이름으로 유형을 맞춘다');await p.click('#more > summary');await p.fill('#address','서울 성동구 성수이로 1');await save();await p.waitForFunction(()=>[...fake.marks].filter(m=>m.icon?.content.includes('pinmark')).length==3)
 const pins=()=>p.evaluate(()=>[...fake.marks].filter(m=>m.icon?.content.includes('pinmark')).map(m=>m.icon.content.match(/#\w{6}/)[0]).sort());A.deepEqual(await p.locator('.group').allTextContents(),['카페1곳','공원·나들이2곳']);A.deepEqual(await pins(),['#2e8b57','#2e8b57','#8a5a35']);await shot('group')
 await p.click('#types button[data-v=카페]');A.deepEqual(await pins(),['#8a5a35']);A.equal(await p.locator('.group').count(),0);await act(0,'삭제');await p.click('#types >> text=전체');await p.selectOption('#sort','near')
 // 이름만 적고 저장. 접힌 칸이 틀리면 펼쳐진다
 await p.click('#addOpen');await p.fill('#name','이름만');await save();A.equal(await n(),3);await act(2,'삭제')
 await p.click('#addOpen');await p.fill('#name','틀린 링크');await p.evaluate(()=>document.getElementById('link').value='엉터리');await save();A.equal(await p.isVisible('#link'),true);await p.click('#editor .close')
 // 한 번에 추가와 백업
 await p.click('#bulkOpen');await p.fill('#bulkText','가 풀빌라 | 강원 속초시\n나 풀빌라\n가 풀빌라 | 강원 속초시');await p.click('#bulkForm >> text=한 번에 저장');A.equal(await n(),4)
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#export')]),f=await d.path();await p.evaluate(()=>localStorage.removeItem('baby-map-v1'));await p.reload();A.equal(await n(),0);await p.setInputFiles('#file',f);await p.waitForSelector('#toast >> text=4곳을');A.match(await T('#list'),/다녀옴 2026\. 5\. 5\./)
 A.deepEqual(err,[]);await c.close();console.log(name,'통과')}
// 기본 목록: 저장해 둔 곳은 남고, 한 번만 들어가고, 지운 곳은 돌아오지 않는다
const starter=async()=>{const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage(),err=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));await c.route(u=>u.hostname!='localhost',r=>r.abort());const n=()=>p.locator('.place').count()
 await p.goto(url);A.equal(await n(),81);A.equal(await p.evaluate(()=>places.every(x=>x.address&&x.region!=='미분류'&&x.link)),true);if(OUT)await p.screenshot({path:OUT+'/starter.png'})
 await p.locator('.place').first().locator('text=삭제').click();await p.reload();A.equal(await n(),80)
 await p.evaluate(()=>{let mine=[{id:'m',name:'내 장소',address:'서울 중구 세종대로 110',category:'기타',favorite:true},{...STARTER[0],favorite:true}];localStorage.clear();localStorage.setItem('baby-map-v1',JSON.stringify(mine))});await p.reload();A.equal(await n(),82);A.equal(await p.textContent('#favorites'),'2');A.deepEqual(err,[]);await c.close();console.log('기본 목록 통과')}
// 휴대폰 목록 판: 진짜 터치로 끌어 본다
const touch=async([w,h])=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true}),p=await c.newPage(),err=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));await c.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(url);const cdp=await c.newCDPSession(p)
 const swipe=async(x,y,dx,dy,wait=8,hold=0,n=12)=>{const send=(type,a)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:a});await send('touchStart',[{x,y}]);for(let i=1;i<=n;i++){await send('touchMove',[{x:x+dx*i/n,y:y+dy*i/n}]);await p.waitForTimeout(wait)}await p.waitForTimeout(hold);await send('touchEnd',[]);await p.waitForTimeout(400)}
 const st=()=>p.evaluate(()=>({at:snapAt,y:Math.round(document.getElementById('sheet').getBoundingClientRect().top),s:document.getElementById('sheetBody').scrollTop,x:document.getElementById('types').scrollLeft,win:scrollY,map:document.getElementById('mapArea').getBoundingClientRect().height})),mid=(await st()).y,x=w/2
 A.equal((await st()).at,'mid');await swipe(x,mid+12,0,-(mid-20),8,200);A.equal((await st()).at,'full','손잡이로 올리기')
 await swipe(x,h-60,0,-200);let s=await st();A.equal(s.at,'full');A.ok(s.s>100,'펼친 목록 스크롤 '+s.s);await swipe(x,h-200,0,80,8,200);A.equal((await st()).at,'full','목록 중간에서 내리면 목록만 움직인다')
 await p.evaluate(()=>document.getElementById('sheetBody').scrollTop=0);await swipe(x,h/2,0,mid,8,200);A.equal((await st()).at,'mid','목록 맨 위에서 끌어 내리기')
 await swipe(x,mid+12,0,60,1,0,4);s=await st();A.equal(s.at,'low','빠르게 내리기');A.ok(s.map>mid+22,'지도가 넓어진다');if(OUT)await p.screenshot({path:`${OUT}/low-${w}.png`})
 await swipe(x,s.y+12,0,-60,1,0,4);A.equal((await st()).at,'mid','빠르게 올리기');const ty=await p.evaluate(()=>{let r=document.getElementById('types').getBoundingClientRect();return r.top+r.height/2});await swipe(w-40,ty,-150,0);s=await st();A.equal(s.at,'mid');A.ok(s.x>60,'유형 옆으로 밀기 '+s.x)
 await p.tap('#grip');await p.waitForTimeout(350);A.equal((await st()).at,'full');await p.tap('#grip');await p.waitForTimeout(350);A.equal((await st()).at,'mid')
 await p.evaluate(()=>{let e=document.getElementById('sheetBody');e.scrollTop=1e6});await p.waitForTimeout(100);A.ok(await p.evaluate(()=>document.querySelector('#sheetBody>p:last-child').getBoundingClientRect().bottom<=innerHeight),'반만 펼쳐도 끝까지 보인다')
 await p.tap('#types button[data-v=식당]');await p.waitForTimeout(500);let r=await p.evaluate(()=>{let q=document.querySelector('#types [data-v=식당]').getBoundingClientRect();return {s:document.getElementById('sheetBody').scrollTop,l:q.left,r:q.right,w:innerWidth}});A.equal(r.s,0);A.ok(r.l>=0&&r.r<=r.w,'고른 유형이 보인다');A.equal(await p.locator('.place').count(),3)
 await p.tap('#query');await p.waitForTimeout(350);A.equal((await st()).at,'full');if(OUT)await p.screenshot({path:`${OUT}/full-${w}.png`});A.equal((await st()).win,0);A.deepEqual(err,[]);await c.close();console.log('터치 '+w+' 통과')}
try{const x=await Promise.allSettled([...[['phone',390,844],['small',320,640],['desk',1280,900]].map(run),starter(),touch([390,844]),touch([320,568])]);for(const y of x)if(y.reason){console.error(y.reason);process.exitCode=1}}finally{await b.close();srv.close()}})
