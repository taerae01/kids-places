# 아이랑 갈 곳

아이와 가고 싶은 곳을 네이버 지도에 모으는 홈페이지.

- `index.html` 홈페이지 전체. 파일 하나로 되어 있어 어디에 올려도 된다.
- 저장한 곳은 그 브라우저에만 남는다. 백업 파일로 옮길 수 있다.
- 지도 연결: 네이버 클라우드의 Maps에서 Application을 등록하고 Dynamic Map, Geocoding, Reverse Geocoding을 켠다. Web 서비스 URL에는 포트와 경로 없이 홈페이지 도메인과 `http://localhost`를 넣는다. 받은 Client ID를 `index.html`의 `NAVER_CLIENT_ID`에 넣는다. Client Secret은 쓰지 않는다.
- 장소 이름 검색은 서버가 있어야 해서 없다. 네이버 지도의 공유 글 붙여넣기, 주소, 지도 찍기로 저장한다.
- 시험: `node test.js` (가짜 네이버 지도, Playwright 필요)
- 내 컴퓨터에서 보기: `python3 -m http.server 8000`
