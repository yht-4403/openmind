<p align="center">
  <a href="../../README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <a href="../en/README.md">English</a> · <a href="../ja/README.md">日本語</a> · <strong>한국어</strong>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../readme/brand-night.svg">
    <img src="../readme/brand-day.svg" width="100%" alt="Open Mubu">
  </picture>
</p>

<p align="center">
  <strong>개요와 마인드맵을 양쪽에서 편집하세요.</strong><br>
  HTML 파일 하나로 오프라인에서 바로 시작하세요.
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html"><img src="../readme/download-ko.svg" alt="오프라인 편집기 다운로드" height="40"></a>
  &nbsp;
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="../readme/play.svg" alt="12초 데모 보기 (60 fps MP4)" title="12초 데모 보기 (60 fps MP4)" height="40"></a>
</p>

<p align="center"><a href="../../GUIDE.md">사용법(중국어)</a> · <a href="../../API.md">API(중국어)</a> · <a href="https://github.com/yht-4403/open-mubu/releases">릴리스</a> · <a href="../../LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.webp" alt="여행 촬영 계획을 마인드맵으로 바꾸고 가지를 하나씩 살펴보는 과정" width="100%"></a>
</p>

## 면접 준비 노트로 시작하기

[오프라인 편집기](https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html)를 여세요. 현재 화면은 중국어 간체로 표시됩니다. **粘贴大纲**(개요 붙여넣기)을 누르고 아래 예시를 붙여 넣은 다음 <kbd>⌘</kbd> / <kbd>Ctrl</kbd> + <kbd>Enter</kbd>를 누르세요. 제목은 가지가 되고 들여쓰기에 따라 하위 항목이 생깁니다.

```markdown
# 면접 준비
## 채용 공고 읽기
- 핵심 요건 세 가지 고르기
## 경험 정리하기
- 요건에 맞는 사례 하나 고르기
  - 내가 맡은 일
  - 성과를 확인한 방법
## 질문 준비하기
- 입사 후 석 달 동안 기대하는 성과
```

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="../readme/map-ko-small-night.svg">
    <source media="(max-width: 560px)" srcset="../readme/map-ko-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="../readme/map-ko-night.svg">
    <img src="../readme/map-ko-day.svg" width="100%" alt="채용 공고, 경험, 질문의 세 가지로 정리한 면접 준비 마인드맵">
  </picture>
</p>

- **구조 바꾸기**　**大纲笔记**(개요)에서 여러 줄을 드래그해 선택하고 <kbd>Tab</kbd>을 누르면 한 번에 들여쓸 수 있습니다. **思维导图**(마인드맵)로 돌아가서 결과를 확인하세요.
- **한 가지씩 연습하기**　오른쪽의 **序号**(번호)를 누르세요. <kbd>↓</kbd>로 다음 가지를 강조하고 <kbd>Esc</kbd>로 전체 지도를 봅니다.
- **공유하기**　이미지는 PNG나 SVG로 내보내세요. 상대방도 편집하려면 HTML로 저장하세요. HTML에는 접어 둔 내용도 포함되니 공유 전에 확인하세요.

## AI로 면접 기록 정리하기

로컬 파일을 읽을 수 있는 AI 클라이언트에 [Open Mubu Skill](../../skills/jc-mindmap-latest/SKILL.md)을 설정하고 이렇게 요청해 보세요.

> 면접 기록을 읽고 내가 가장 아쉬웠던 답변 세 개를 골라 마인드맵으로 정리해 줘. 질문마다 빠뜨린 내용과 다음에 어떻게 답할지 적어 줘.

AI 클라이언트가 내용을 정리하고 Open Mubu는 내 기기에서 마인드맵을 그립니다. 직접 편집할 때는 AI가 필요 없습니다.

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

위 예시를 `interview.md` 로 저장한 뒤 프로젝트 폴더에서 터미널을 하나 더 열고 실행하세요.

```sh
node scripts/cli.cjs render interview.md interview.html --reading guided
```

[CLI, Node.js SDK, MCP 예시(중국어)](../../API.md)

Skill을 설치하려면 `skills/jc-mindmap-latest` 폴더를 클라이언트의 Skill 디렉터리에 복사하세요. 클라이언트 환경 변수 `JC_MINDMAP_HOME`에 프로젝트 루트의 절대 경로를 지정하세요.

</details>

---

[문제 신고](https://github.com/yht-4403/open-mubu/issues) · [타사 소프트웨어](../../THIRD_PARTY.md) · [MIT 라이선스](../../LICENSE)

Open Mubu는 幕布의 사용 방식에서 아이디어를 얻은 독립 오픈 소스 프로젝트입니다. 幕布의 공식 제품은 아닙니다.
