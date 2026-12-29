# 아기랑 어디가지?

아이와 가고 싶은 모든 곳을 네이버 지도에 모으는 홈페이지.

- `index.html` 홈페이지 전체. 파일 하나로 되어 있어 어디에 올려도 된다.
- 처음 연 기기에는 `index.html`의 `STARTER` 목록이 한 번 들어간다. 이 목록은 누구나 볼 수 있다.
- 저장한 곳은 그 브라우저에만 남는다. 백업 파일로 옮길 수 있다.
- 지도 연결: 네이버 클라우드의 Maps에서 Application을 등록하고 Dynamic Map, Geocoding, Reverse Geocoding을 켠다. Web 서비스 URL에는 포트와 경로 없이 홈페이지 도메인을 넣는다. 받은 Client ID를 `index.html`의 `CLIENT_ID`에 넣으면 모두에게 지도가 나온다. Client Secret은 쓰지 않는다.
- 장소 이름 검색은 네이버 지도를 새 창으로 연다. 페이지 안에서 검색하려면 서버가 필요하다.
- 아이폰 앱: `ios/`
- 시험: `node test.js` (가짜 네이버 지도, Playwright 필요)
- 내 컴퓨터에서 보기: `python3 -m http.server 8000`
