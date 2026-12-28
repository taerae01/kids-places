// 아이랑 갈 곳. 네이버 지도는 가짜로 바꿔 끼운다. 사용: node test.js [그림을 둘 폴더]
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),A=require('assert'),OUT=process.argv[2]
const FAKE=`(()=>{class LatLng{constructor(a,b){this.a=a;this.b=b}lat(){return this.a}lng(){return this.b}}
const on=[];window.fake={marks:new Set,map:null,asked:[]}
class Map{constructor(id){fake.map=this;this.z=11;document.getElementById(id).style.background='#dfe8d8'}setZoom(z){this.z=z}getZoom(){return this.z}panTo(c){this.c=c}setCenter(c){this.c=c}fitBounds(){this.fitted=true}}
class Marker{constructor(o){Object.assign(this,o);fake.marks.add(this)}setMap(m){if(!m)fake.marks.delete(this)}}
window.naver={maps:{LatLng,Map,Marker,Point:class{},LatLngBounds:class{extend(){}},Position:{TOP_LEFT:1},Event:{addListener:(t,n,f)=>{t['on'+n]=f}}}}
setTimeout(()=>{naver.maps.Service={Status:{OK:200,ERROR:500},geocode:({query},f)=>{fake.asked.push(query);const ok=/ \\d+$/.test(query);setTimeout(()=>f(200,{v2:{addresses:ok?[{x:'127.04',y:'37.54'}]:[]}}))},reverseGeocode:(o,f)=>setTimeout(()=>f(200,{v2:{address:{roadAddress:'',jibunAddress:'서울특별시 광진구 능동 18'}}}))};naver.maps.onJSContentLoaded()},50)})()`
const srv=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end(fs.readFileSync(__dirname+'/index.html'))}).listen(0,async()=>{
const url=`http://localhost:${srv.address().port}/`,b=await chromium.launch()
try{for(const [name,w,h,scheme] of [['phone',390,844,'light'],['small',320,640,'dark'],['desk',1280,900,'light']]){
 const c=await b.newContext({viewport:{width:w,height:h},colorScheme:scheme,locale:'ko-KR',timezoneId:'Asia/Seoul',geolocation:{latitude:37.55,longitude:127.04},permissions:['geolocation']}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message))
 await c.route('https://fonts.googleapis.com/**',r=>r.abort());let src='';await c.route('https://oapi.map.naver.com/**',r=>{src=r.request().url();r.fulfill({contentType:'text/javascript',body:src.includes('BAD')?'setTimeout(()=>navermap_authFailure())':FAKE})})
 const T=q=>p.textContent(q),act=(i,t)=>p.locator('.place').nth(i).locator('.row >> text='+t).click(),marks=()=>p.evaluate(()=>window.fake.marks.size)
 const shot=async n=>{A.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'옆으로 넘침 '+n);if(OUT)await p.screenshot({path:`${OUT}/${name}-${n}.png`,fullPage:n!='form'})}
 await p.goto(url);A.match(await T('#setup'),/Client ID/);await shot('empty')
 // 지도 없이 저장: 네이버 지도 공유 글을 붙여 넣는다
 await p.click('#add');await p.click('#ok');A.match(await T('#err'),/이름/)
 await p.fill('#paste','[네이버 지도]\n서울숲\n서울 성동구 뚝섬로 273 1층\nhttps://naver.me/abc123');A.equal(await p.inputValue('#name'),'서울숲');A.equal(await p.inputValue('#addr'),'서울 성동구 뚝섬로 273 1층');await p.selectOption('#inout','out');await p.check('text=주차장');await p.fill('#memo','돗자리 챙기기');await shot('form');await p.click('#ok')
 A.match(await T('.place'),/서울숲.*돗자리.*야외.*주차장/s);A.equal(await p.getAttribute('.place a','href'),'https://naver.me/abc123')
 // 이름이 지역으로 시작해도 이름과 주소를 섞지 않는다
 await p.click('#add');await p.fill('#paste','[네이버지도]\n부산 아쿠아리움 1관\n부산 해운대구 해운대해변로 266');A.equal(await p.inputValue('#name'),'부산 아쿠아리움 1관');A.equal(await p.inputValue('#addr'),'부산 해운대구 해운대해변로 266');await p.click('#cancel')
 // 잘못된 ID는 까닭을 알려 주고, 바른 ID를 넣으면 전에 저장한 곳의 위치를 찾는다
 await p.fill('#key','BAD');await p.click('#keyform button');await p.waitForSelector('#why >> text=http://localhost');await p.fill('#key','good');await p.click('#keyform button')
 await p.waitForFunction(()=>window.fake?.marks.size==1);A.match(src,/ncpKeyId=good&submodules=geocoder/);A.deepEqual(await p.evaluate(()=>window.fake.asked),['서울 성동구 뚝섬로 273 1층','서울 성동구 뚝섬로 273'])
 // 지도를 눌러 저장. 이름의 태그는 글자로만 나온다
 await p.evaluate(()=>window.fake.map.onclick({coord:new naver.maps.LatLng(37.549,127.081)}));await p.waitForSelector('#heretext >> text=능동 18');await p.click('#heresave');await p.fill('#name','<img src=x onerror=alert(1)>');await p.selectOption('#cat','play');await p.selectOption('#inout','in');await p.click('#ok')
 await p.waitForFunction(()=>document.querySelectorAll('.place').length==2);A.equal(await p.locator('.place img').count(),0);A.equal(await marks(),2)
 await act(0,'고치기');await p.fill('#name','어린이대공원');await p.click('#ok');await p.waitForSelector('.place >> text=어린이대공원');A.equal(await p.evaluate(()=>JSON.parse(localStorage['kid-places']).find(p=>p.name=='어린이대공원').lat),37.549,'고쳐도 찍은 자리는 그대로')
 // 걸러 보기와 가까운 순
 await p.selectOption('#io','in');A.equal(await p.locator('.place').count(),1);A.equal(await marks(),1);await p.selectOption('#io','');await p.fill('#q','돗자리');A.equal(await p.locator('.place').count(),1);await p.fill('#q','')
 await p.selectOption('#sort','near');await p.waitForSelector('.place >> text=1.1km');A.match(await T('.place'),/서울숲/);await shot('list')
 // 지도 핀을 누르면 목록에서 짚어 준다
 await p.evaluate(()=>[...window.fake.marks].find(m=>m.title=='어린이대공원').onclick());A.match(await T('.place.on'),/어린이대공원/)
 // 다녀옴, 지우기, 되돌리기
 await act(0,'다녀왔어요');A.equal(await p.locator('.place').count(),1);await p.click('#stat >> text=다녀온 곳');A.match(await T('.place'),/서울숲.*다녀왔어요 · \d{4}\. \d+\. \d+\./s);await act(0,'지우기');A.equal(await p.locator('.place').count(),0);await p.click('#toast button');A.equal(await p.locator('.place').count(),1)
 // 백업: 받아서 다 지운 뒤 불러온다. 다른 파일은 받지 않는다
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#export')]),f=await d.path();await p.evaluate(()=>localStorage.removeItem('kid-places'));await p.reload();A.match(await T('#list'),/첫 번째로/)
 await p.setInputFiles('#file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"a":1}')});await p.waitForSelector('#toast >> text=백업 파일이 아니에요');await p.setInputFiles('#file',f);await p.waitForSelector('#toast >> text=2곳을');await p.reload();A.match(await T('#stat'),/전체 2/)
 A.deepEqual(err,[]);await c.close();console.log(name,'통과')}
}catch(e){console.error(e);process.exitCode=1}finally{await b.close();srv.close()}})
