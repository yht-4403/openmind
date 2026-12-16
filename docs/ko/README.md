<p align="center">
  <a href="../../README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <a href="../en/README.md">English</a> · <a href="../ja/README.md">日本語</a> · <strong>한국어</strong>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../readme/brand-night.svg">
    <img src="../readme/brand-day.svg" width="100%" alt="openmind">
  </picture>
</p>

<p align="center">
  <strong>AI와 대화하는 동안 옆에서 마인드맵이 완성됩니다.</strong><br>
  빵집에서 쿠폰을 발행한 뒤 50상자를 더 팔았는데 이익은 100위안 줄었어요. AI와 대화하며 재구매까지 따져 보세요.
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html"><img src="../readme/download-ko.svg" alt="오프라인 편집기 다운로드" height="40"></a>
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="../readme/play.svg" alt="30초 데모 영상 다운로드" height="40"></a>
</p>

<p align="center"><a href="../../GUIDE.md">사용법(중국어)</a> · <a href="../../API.md">API(중국어)</a> · <a href="https://github.com/yht-4403/open-mubu/releases">릴리스</a> · <a href="../../LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.webp" width="100%" alt="30초 데모 영상 다운로드"></a>
</p>

<p align="center"><a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4">30초 데모 영상 다운로드</a> · <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-bakery.html">영상 속 빵집 사례 체험하기</a></p>

## [커피 가격 사례 체험하기](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html)

파일을 열고 커피 사진을 눌러 확대해 보세요. HTML 퀴즈에서 답을 펼칠 수 있습니다. 예시는 중국어입니다. 로컬 명령과 분할 화면을 지원하는 데스크톱 앱에서는 AI에게 `./zhitu coffee`를 실행해 오른쪽에 열어 달라고 하세요. “출발까지 6분밖에 없다면? 같은 지도에 추가해 줘”라고 이어서 질문하세요. [환불 사례를 다룬 여섯 가지 도표](../../DIAGRAMS.md)는 draw.io에서도 편집할 수 있습니다.

<details>
<summary>커피 사례 미리 보기</summary>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html"><img src="../readme/coffee-preview.webp" alt="커피 예제에서 이미지를 확대하고 HTML 퀴즈 풀기" width="100%"></a>
</p>

</details>

## 첫 마인드맵 열기

위의 **open-mubu.html** 파일을 내려받아 컴퓨터에서 Chrome이나 Edge로 여세요. 화면은 중국어 간체로 표시됩니다. 처음 열면 사용 예시가 나옵니다. **思维导图**를 누르면 지도가 보이고 **大纲笔记**를 누르면 개요로 돌아갑니다.

한국어 예시를 보려면 **粘贴大纲**를 누르고 아래 내용을 붙여 넣은 다음 **生成导图**를 누르세요.

<details>
<summary>한국어 예시 복사하기</summary>

```markdown
# 가지 지도 시작하기
## 화면 전환하기
- 위쪽의 ‘思维导图’를 누르면 개요가 마인드맵으로 바뀝니다.
## 항목 옮기기
- Tab으로 들여쓰기
  - ‘출발 전’ 다음 줄에 ‘날씨 확인’을 쓰고 Tab을 누르면 ‘출발 전’의 하위 항목이 됩니다.
## 공유 형식 선택하기
- 보기만 할 때
  - PNG로 내보내기 전에 공유할 가지를 펼치세요. 접힌 내용은 이미지에 나오지 않습니다.
- 함께 편집할 때
  - HTML로 보내면 상대방이 브라우저에서 파일을 열고 이어서 편집할 수 있습니다.
```

</details>

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="../readme/map-ko-small-night.svg">
    <source media="(max-width: 560px)" srcset="../readme/map-ko-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="../readme/map-ko-night.svg">
    <img src="../readme/map-ko-day.svg" width="100%" alt="화면 전환, 항목 이동, 공유 형식 선택을 설명하는 마인드맵">
  </picture>
</p>

설명 끝에서 Enter를 누르면 같은 단계에 항목이 추가됩니다. 하위 항목이 하나뿐이면 번호가 붙지 않습니다. **序号**를 누르고 ↓로 한 항목씩 읽으세요. Esc로 전체 보기에 돌아갑니다.

## AI로 설명 추가하기

**粘贴大纲 → 让 AI 帮我写大纲**에서 **直述讲解**를 선택하면 짧은 제목 아래에 이유나 결과를 한두 문장으로 설명합니다. 복습할 때는 **精简提纲**를 선택하세요. **复制 AI 指令**를 눌러 지시문을 복사한 뒤 자료와 함께 AI에 보내고 한국어로 답하도록 요청하세요. 결과를 편집기에 붙여 넣으면 됩니다. 편집기가 노트를 자동으로 보내지는 않습니다.

## Codex 오른쪽 패널에서 지도 업데이트하기

[패널 설치 및 사용법(중국어)](../../PANEL.md) · macOS 또는 Linux

권장 표준판에는 Node.js가 포함되어 있습니다. 운영 체제와 CPU에 맞는 파일을 선택하세요. 경량판 `open-mubu-panel.zip`에는 Node.js 20 이상이 필요합니다. 압축을 푼 폴더를 Codex에서 열고 `./zhitu coffee`를 실행하여 오른쪽에 표시해 달라고 요청하세요. ⌘ K 또는 Ctrl K로 접힌 주제도 검색할 수 있습니다. 专注를 눌러 한 가지에 집중하세요. 지도와 읽던 위치는 기기에 저장됩니다. 세션을 바꾸기 전에 백업하고 접근 토큰이 포함된 URL은 공유하지 마세요.

## 주제마다 HTML 꾸미기

로컬 패널에서 주제를 우클릭하고 ‘添加 HTML’을 선택하세요. 소스를 붙여 넣거나 [bakery.html](../../examples/bakery.html)을 끌어 놓고 ‘预览’으로 확인한 다음 ‘保存’을 누르세요. ‘复制 AI 指令’을 누르면 AI에 보낼 디자인 지침을 복사할 수 있습니다. 원하는 색과 배치를 따로 지정해도 됩니다. 주제당 인라인 CSS를 포함해 최대 32 KB까지 지원합니다. 스크립트와 외부 리소스는 차단됩니다.

## 로컬 환경 설정

<details>
<summary>마크다운 폴더 연결과 CLI 사용법 · Node.js 20 이상 필요</summary>

```sh
git clone https://github.com/yht-4403/open-mubu.git
cd open-mubu
npm ci --ignore-scripts
npm start
```

데스크톱 Chrome이나 Edge에서 [로컬 편집기](http://127.0.0.1:4318/)를 열고 **连接知识库**(폴더 연결)를 선택하세요. 그림과 편집용 원본은 노트와 같은 위치의 `assets/` 폴더에 저장됩니다. 삽입 위치를 선택하고 확인해야 본문에 이미지 링크가 추가됩니다.

위 예시를 `tutorial.md` 로 저장한 뒤 프로젝트 폴더에서 터미널을 하나 더 열고 실행하세요.

```sh
node scripts/cli.cjs render tutorial.md tutorial.html --reading guided
```

[CLI, Node.js SDK, MCP 예시(중국어)](../../API.md)

Skill을 설치하려면 `skills/jc-mindmap-latest` 폴더를 클라이언트의 Skill 디렉터리에 복사하세요. 클라이언트 환경 변수 `JC_MINDMAP_HOME`에 프로젝트 루트의 절대 경로를 지정하세요.

</details>

---

[문제 신고](https://github.com/yht-4403/open-mubu/issues) · [타사 소프트웨어](../../THIRD_PARTY.md) · [MIT 라이선스](../../LICENSE)

openmind는 幕布의 사용 방식에서 아이디어를 얻은 독립 오픈 소스 프로젝트입니다. 幕布의 공식 제품은 아닙니다.
