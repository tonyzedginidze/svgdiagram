# svgdiagram에 기여하기

[기본 안내서](../ko.md) · [필드 및 옵션 이름](./vocabulary.md) · [영문 안내서](../../CONTRIBUTING.md)

새로운 다이어그램 템플릿 추가, 레이아웃 개선, 버그 수정 등 다양한 기여를 환영합니다.

## 개발 환경 설정

설치할 때는 Node.js 22 이상을 사용하세요. Node.js 20.6 이상이나 Bun에서도 실행할 수 있지만, npm에서 엔진 버전을 엄격하게 검사하는 경우 의존 패키지 중 하나에 Node.js 22가 필요합니다.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

일상적인 변경에는 빠른 테스트 명령을 사용하세요. 프로젝트를 빌드하고 카탈로그, SDK, CLI, MCP 서버를 검사합니다. 전체 테스트를 실행하려면 `npm run build`에 이어 `npm test`를 실행하세요. 전체 테스트는 최대 두 개의 작업 프로세스로 모든 번역 예제를 렌더링하고 언어별 진행 상황도 알려 줍니다.

유지 관리자는 `npm run release:prepare`를 실행해 프로젝트를 한 번 빌드하고 패키지로 묶은 다음 압축을 푼 파일로 전체 테스트를 실행할 수 있습니다. 검증한 압축 파일과 SHA-256 체크섬은 `releases/`에 저장됩니다. `npm run release:publish -- --dry-run`으로 업로드할 내용을 미리 확인하세요. `npm run release:publish`는 체크섬을 확인하고 검증한 압축 파일을 그대로 게시합니다. 변경 사항이 있으면 준비 단계부터 다시 실행하세요.

React와 React DOM은 같은 릴리스 계열을 사용하세요. 업그레이드하기 전에 Node 테스트와 함께 `NODE_ENV=production bun test test/oss.test.mjs`를 실행하세요. Bun 1.3.8의 프로덕션 모드에서 React DOM 19.3.1을 불러오지 못한 사례가 있습니다. Bun 1.3.8과 1.3.14에서 19.2.9 버전이 작동하는 것을 확인했습니다.

## 새 다이어그램 템플릿 추가

템플릿마다 `library/<id>/`에 전용 폴더가 있습니다.

```text
library/<id>/
  design.json        # 메타데이터 id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # "svgdiagram-ai/kit"에서 가져온 모듈을 사용하는 React SVG 레이아웃 컴포넌트
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # `node bin/svgdiagram.js design <id>` 명령으로 확인할 수 있는 기본 실행 예제
    minimum.json     # 허용되는 최소 항목 수
    maximum.json     # 허용되는 최대 항목 수로 스키마의 모든 필드를 채운 예제
    long-words.json  # 하나의 긴 토큰을 처리하는 스트레스 테스트
    uneven.json      # 항목별 레이블 길이 차이가 큰 예제
    unicode.json     # 악센트가 있는 라틴 문자
```

### 모든 템플릿의 필수 요건

1. **모듈은 `"react"`, `"svgdiagram-ai/kit"`, 같은 폴더의 파일에서만 가져오세요.** 내부 `src/` 경로나 네트워크 모듈에서 가져오면 안 됩니다.
2. [`docs/vocabulary.md`](./vocabulary.md)에 있는 **공용 필드 이름과 옵션 이름을 사용하세요.**
3. **텍스트를 측정할 수 있어야 하며 서로 겹치면 안 됩니다.** 상자 너비는 `svgdiagram-ai/kit`의 `measureText`와 `wrapLines`로 레이블을 측정해 정하세요.
4. **라이트 테마와 다크 테마, 기본 제공 글꼴 4종을 모두 지원하세요.** 라이트 테마에만 맞는 16진수 색상 값을 코드에 직접 넣지 말고 `useTheme()`에서 색상을 가져오세요.
5. **잘못된 입력은 모두 거부하세요.** `responseSchema`가 금지하는 입력은 `validate()`에서 오류를 발생시켜야 합니다. `maxLength`, `minItems`, `maxItems`, `required`, `enum` 및 숫자 범위 제한을 모두 확인하세요.

### 새 템플릿 현지화

기준 테스트 데이터가 영어 예제가 됩니다. `src/library/diagram-languages.js`에 등록된 영어 이외의 각 언어에 대해 `src/library/` 아래의 다음 파일에 템플릿 ID를 추가하세요. 각 언어의 제목 인덱스와 예제 파일에는 게시된 ID가 빠짐없이 들어 있어야 하며 다른 ID는 없어야 합니다.

- 템플릿 이름은 `titles/<tag>.js`에, 설명과 사용 안내는 `descriptions/<tag>.js`에 넣으세요.
- 번역한 예제 제목은 `example-titles/<tag>.js`에 넣으세요. `examples/<tag>.json`에는 기준 테스트 데이터에서 화면에 표시되는 모든 문자열을 번역문과 연결하세요. 제목과 번역하지 않는 브랜드 이름도 포함합니다. 스키마 키, ID, 숫자 데이터, 단위, 참조는 그대로 유지하세요.
- 새 필드 이름, 옵션 레이블, 선택지 레이블은 `fields/<tag>.js`에 추가하세요. 기본 주석은 `labels/<tag>.js`에 넣고 텍스트를 측정하기 전에 번역합니다. 사용자가 제공한 텍스트는 변경하지 마세요.

### 언어 추가

- `src/library/diagram-languages.js`에 언어 태그와 표시 이름을 추가하세요. 게시된 모든 템플릿에 대해 위의 카탈로그 파일을 만들고 파일 이름과 `--language`에 같은 태그를 사용하세요.
- `src/library/search/<tag>.js`에 카테고리 이름과 검색어를 추가하세요. `src/library/search/vocabulary.js`에서 해당 어휘를 가져와 등록하세요.
- CLI용 `bin/messages/<tag>.json`을 추가하고 모든 자리표시자를 유지하세요. README에 전체 안내서 번역본 링크를 추가하고 `SKILL.md`와 `skills/svgdiagram/SKILL.md`에 새 언어를 명시하세요.
- `docs/<tag>.md`, `docs/<tag>/contributing.md`, `docs/<tag>/vocabulary.md`를 번역하세요. 각 문서에서 나머지 문서로 연결되는 링크를 제공하고 영문 안내서에 새 언어를 추가하세요. 필드나 옵션을 추가할 때는 영어 정의와 모든 번역을 함께 업데이트합니다. 검사 도구에서 비교할 수 있도록 각 이름과 타입, 행 위치를 유지하세요.
- 위의 빌드 및 테스트 명령을 실행하세요. 새 태그로 검색, SVG 파일 저장, 파이프를 통한 렌더링을 확인하세요. 길이가 짧은 예제와 긴 예제를 네 가지 글꼴로 모두 테스트하고 글자 모양과 경계 상자를 확인하세요.

### 로컬에서 템플릿 검증

풀 리퀘스트를 열기 전에 기본 제공 검사 도구를 실행하세요. 예제 ID를 템플릿 ID로 바꾸고 아래 미리 보기 명령도 같은 셸에서 실행하세요.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language ko
```

`npm run check`는 `.jsx` 템플릿을 컴파일하고 `design.json`을 검증합니다. `docs/vocabulary.md`와 필드 이름 및 옵션을 대조하고 `maximum.json`을 변형해 만든 잘못된 입력을 `validate()`가 거부하는지 확인합니다. 모든 테스트 데이터를 `light`, `dark` 두 모드에서 네 가지 글꼴(`inter`, `source-sans-3`, `archivo`, `barlow-condensed`)로 각각 렌더링합니다.

`check`에서 `--language`는 메시지의 언어만 변경합니다. 템플릿을 추가하거나 카탈로그를 번역한 후에는 다시 빌드하세요. 현지화된 예제를 미리 보려면 `design`과 `render`에 같은 태그를 전달하세요.

```bash
node bin/svgdiagram.js design "$id" --language ko --example > /tmp/example-ko.json
node bin/svgdiagram.js render "$id" --language ko --parameters /tmp/example-ko.json --out /tmp/preview-ko.svg
```

### 미리 보기 렌더링

제출하기 전에 브라우저에서 현지화된 예제를 라이트 모드와 다크 모드로 확인하세요. 영어 원본을 확인하려면 `--language en`과 `--parameters "library/$id/fixtures/canonical.json"`을 함께 사용하세요.

```bash
node bin/svgdiagram.js render "$id" \
  --language ko --parameters /tmp/example-ko.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" \
  --language ko --parameters /tmp/example-ko.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

검토자가 글꼴, 간격, 시각적 균형을 빠르게 평가할 수 있도록 두 모드의 렌더링 결과를 캡처해 풀 리퀘스트 설명에 첨부하세요.

## 라이선스

풀 리퀘스트를 제출하면 기여한 코드와 자료에 이 저장소의 [AGPL-3.0 라이선스 및 출력물 사용 허가 조항(Output Grant)](../../LICENSE)을 적용하는 데 동의하는 것으로 간주됩니다.
