# SVG Diagram으로 다이어그램 만들기

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · **한국어** · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

[API 문서](https://docs.svgdiagram.ai/ko/templates/) · [라이선스](../LICENSE) · [기여 방법](./ko/contributing.md) · [필드 및 옵션 이름](./ko/vocabulary.md)

**27개 카테고리에 SVG 템플릿 1,073개가 있습니다.** AI 에이전트가 레이아웃을 선택하고 JSON 데이터를 제공합니다. 로컬 렌더러가 글꼴이 포함된 독립형 벡터 다이어그램을 만듭니다.

[SVG Diagram을 사용하는 이유](#svg-diagram을-사용하는-이유) · [로컬에서 SVG 만들기](#로컬에서-svg-만들기) · [언어 및 예제](#언어-및-예제) · [템플릿 갤러리](#템플릿-갤러리) · [MCP 설정](#mcp-설정) · [에이전트 스킬](#에이전트-스킬) · [CLI](#cli) · [JavaScript SDK](#javascript-sdk) · [기여 방법](#기여-방법) · [웹 편집기 및 연동](#웹-편집기-및-연동) · [라이선스](#라이선스)

## SVG Diagram을 사용하는 이유

코딩 에이전트는 저장소의 코드를 읽고 시스템 구조를 설명할 수 있습니다. SVG를 직접 작성하거나 [Mermaid 다이어그램](https://svgdiagram.ai/ko/agents#difference-title)을 게시용으로 다듬을 때는 요소의 위치, 간격, 줄바꿈도 정해야 합니다. SVG Diagram은 실제로 사용할 글꼴로 각 레이블의 크기를 측정해 자동으로 배치합니다. 내용과 설정이 같으면 결과도 같습니다.

- **템플릿**에는 시스템 아키텍처, 등각 투상도, 순서도, 타임라인, 로드맵, 행렬, 차트, 퍼널, 순환도, 조직도, 마인드맵, 비교표, 해부도, 지도 등이 있습니다.
- CLI, stdio 방식의 MCP 서버, 에이전트 스킬, JavaScript SDK는 설치 후 **로컬에서** 실행됩니다. 렌더링에 네트워크 연결이나 API 키, 헤드리스 브라우저가 필요하지 않습니다.
- 렌더러는 **Inter, Source Sans 3, Archivo 또는 Barlow Condensed** 글꼴로 텍스트 크기를 측정하고 실제로 사용한 글리프만 WOFF2 형식으로 포함합니다. Tabler 아이콘이나 `thesvg-color`의 브랜드 공식 로고를 선택할 수 있습니다.
- 라이트 모드 또는 다크 모드에서 `clean`, `mono`, `color` 중 하나를 선택하세요. 16진수 색상 코드로 팔레트를 지정하거나 배경을 투명하게 설정해 내보낼 수 있습니다.

브라우저에서 작업하고 싶으신가요? 계정을 만들거나 프로그램을 설치하지 않고도 무료로 [템플릿을 찾아 편집하고 SVG나 PNG로 내려받을 수 있습니다](https://svgdiagram.ai/ko).

## 로컬에서 SVG 만들기

밀키트 스타트업 Brightside의 SWOT 분석을 사용해 보세요. 강점 하나를 직접 파악한 내용으로 바꾼 뒤 강점, 약점, 기회, 위협을 비교해 보세요.

[예제 편집](https://svgdiagram.ai/ko/edit/swot-quadrant-letter-badges-bullets) · [모든 템플릿](https://svgdiagram.ai/ko/templates) · [모든 예제를 ZIP 파일 하나로 다운로드](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=ko)

<a href="https://svgdiagram.ai/ko/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/ko/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Brightside의 강점, 약점, 기회, 위협을 보여 주는 SWOT 매트릭스입니다." /></a>

설치에는 **Node.js 22 이상**을 사용하세요. 렌더러는 Node.js 20.6 이상 또는 Bun에서도 작동합니다. npm에서 런타임 버전을 엄격하게 검사하는 경우에는 의존성 중 하나가 Node.js 22를 요구합니다.

CLI를 실행하거나 SDK를 가져올 디렉터리에 다국어 버전을 설치하세요. 로컬에서 검색을 해 본 뒤 SWOT 분석을 JSON과 SVG로 저장하세요.

`--allow-remote=root` 옵션은 이 명령을 실행할 때 npm이 URL로 지정된 직접 의존성을 가져오도록 허용합니다. 먼저 프로젝트의 URL을 확인하세요. npm 12에서 잠금 파일을 기준으로 새로 설치하려면 `npm ci --allow-remote=root`를 사용하세요.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "순서도" --language ko
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language ko --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language ko --parameters brightside.json --out brightside.svg
```

브라우저에서 `brightside.svg`를 여세요. `brightside.json`의 `strengths.points[0]`을 수정하고 파일을 UTF-8로 저장한 뒤 마지막 명령을 다시 실행하세요. `--example`을 지정하면 데이터만 출력됩니다. 이 옵션을 생략하면 `design`은 `parameterSchema`, 필드별 제한, 작성 지침, 템플릿 옵션도 보여 줍니다.

## 언어 및 예제

모든 템플릿은 15개 언어로 제목, 미리보기, 편집 가능한 예제, 다운로드용 SVG를 제공합니다. 다음 언어 중 하나로 검색할 수 있습니다.

| 언어 | 코드 |
| --- | --- |
| English | `en` |
| 简体中文 | `zh-Hans` |
| Deutsch | `de` |
| Español | `es` |
| Français | `fr` |
| Português (Brasil) | `pt-BR` |
| 日本語 | `ja` |
| Bahasa Indonesia | `id` |
| 繁體中文 | `zh-Hant` |
| Tiếng Việt | `vi` |
| 한국어 | `ko` |
| Italiano | `it` |
| Nederlands | `nl` |
| Türkçe | `tr` |
| Polski | `pl` |

- CLI에서는 `--language ko`를, SDK나 MCP에서는 `language: "ko"`를 사용하세요. 검색, 템플릿 세부 정보 조회, 렌더링에 같은 언어 태그를 지정하세요. SDK는 `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS`, `LOCALIZED_DESIGNS`를 내보냅니다.
- `design.options`에서는 각 옵션에 `option.label`을, 각 선택지에 `option.choiceLabels?.[value] ?? value`를 표시하세요. 렌더링할 때는 원래 키와 `choices`에 있는 값을 전송하세요.
- 언어 설정에 따라 카탈로그 문구, 예제, 기본 레이블, 날짜와 숫자 형식, 지역별 글자 모양이 달라집니다. 직접 입력한 텍스트의 언어는 바뀌지 않습니다. JSON 키, 템플릿 ID, 아이콘 ID, 노드 사이의 참조는 그대로 유지하세요.
- 여러 언어에서 공통으로 쓰는 한자는 중국어 간체에 `zh-Hans`, 중국어 번체에 `zh-Hant`, 일본어에 `ja`, 한국어에 `ko`를 지정하세요. 언어 태그가 없으면 가나가 있을 때는 일본어, 한글이 있을 때는 한국어, 주음부호가 있을 때는 중국어 번체로 판단합니다. 한자만 있으면 기본적으로 중국어 간체를 사용합니다.
- 렌더러는 텍스트에 사용된 Noto Sans SC, TC, JP 또는 KR 글리프를 측정하여 파일에 포함합니다. 지원하지 않는 문자가 있으면 필드 이름과 유니코드 코드 포인트를 알려 줍니다. 대체된 기호와 수정된 아이콘은 SDK의 `repairs`에서 확인하세요.

[초기 CJK 글꼴 지원](https://github.com/tonyzedginidze/svgdiagram/issues/1)에 기여한 [KakuSVG](https://github.com/lummmmpy/KakuSVG)에 감사드립니다. Noto Sans SC, TC, JP, KR은 [SIL Open Font License](./Noto-OFL.txt)에 따라 배포됩니다.

## 템플릿 갤러리

다음 열두 예제는 `library/`에 있습니다. 미리보기를 선택하면 편집기에서 열립니다. CLI, MCP 또는 SDK에서는 각 이미지 아래에 표시된 ID를 그대로 사용하세요.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/ko/architecture-isometric-zone-platforms-service-blocks.webp" alt="등각 투상으로 그린 플랫폼을 따라 온라인 쇼핑몰의 여러 서비스를 거치는 요청의 경로가 보입니다." /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/ko/architecture-layered-bands-logo-service-cards.webp" alt="화살표가 아키텍처의 네 계층에 걸쳐 SaaS 플랫폼의 서비스를 연결합니다." /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/ko/chart-isometric-prism-columns-exact-heights.webp" alt="등각 투상 기둥으로 지역별 분기 매출을 비교합니다." /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/ko/comparison-isometric-balance-beam-weighted-blocks.webp" alt="청구 플랫폼을 자체 개발할지 구매할지 판단하는 근거를 양팔저울로 비교합니다." /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/ko/cycle-synchronized-rings-shared-phase-seams.webp" alt="두 개의 고리로 각 단계에서 고객과 팀의 활동이 어떻게 맞물리는지 보여 줍니다." /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/ko/framework-radar-ring-quadrants-numbered-blips.webp" alt="기술 레이더에서 네 사분면과 네 동심원으로 도구와 방법을 분류합니다." /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/ko/funnel-stacked-right-callouts.webp" alt="판매 퍼널이 첫 방문부터 구독까지 각 단계를 보여 줍니다." /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/ko/hub-orbit-rings-icon-satellites.webp" alt="연결된 서비스의 로고가 Acme Workspace를 중심으로 원을 이루고 있습니다." /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/ko/matrix-wave-arc-bands-scored-vendors.webp" alt="곡선 띠로 CRM 플랫폼을 전략과 현재 제공 기능에 따라 구분합니다." /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/ko/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="행렬로 ERP 이전의 위험을 발생 가능성과 영향에 따라 평가합니다." /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/ko/cards-landscape-category-panels-logo-tiles.webp" alt="패널별로 생성형 AI 애플리케이션의 로고를 카테고리에 따라 모아 놓았습니다." /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ko/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/ko/cycle-quarter-panels-stage-output-inner-loop.webp" alt="네 단계와 각 단계의 결과를 통해 고객 의견이 서비스 개선으로 이어지는 과정을 보여 줍니다." /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[브라우저에서 템플릿 1,073개 모두 보기](https://svgdiagram.ai/ko/templates)

## MCP 설정

로컬 MCP 서버는 표준 입력과 표준 출력(`stdio`)을 사용합니다. 패키지를 설치한 뒤 프로젝트 디렉터리에서 `npx svgdiagram-ai mcp`를 실행하거나 MCP 클라이언트에 이 명령을 설정하세요.

다음 설정을 사용하면 처음 시작할 때 0.4.0 버전을 내려받습니다. 이후에는 계정이나 API 키 없이 로컬에서 렌더링합니다. 사용하는 클라이언트에 맞는 설정을 선택하세요.

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

`~/.gemini/config/mcp_config.json`에 서버를 추가하세요.

```json
{
  "mcpServers": {
    "svgdiagram": {
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

### Codex

`~/.codex/config.toml`에 이 섹션을 추가하세요.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

`.vscode/mcp.json`에 서버를 추가하세요.

```json
{
  "servers": {
    "svgdiagram": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

### 소스 코드에서 서버 실행

저장소를 복제하고 의존성을 설치한 뒤 패키지를 빌드하세요.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### 로컬 MCP 도구

| 도구 | 용도 |
| --- | --- |
| `list_diagram_designs` | 구조나 카테고리로 전체 템플릿 1,073개를 검색합니다. 필터를 생략하고 `offset`을 25씩 늘리면 각 페이지를 차례로 볼 수 있습니다. |
| `get_diagram_design` | 정확한 `parameterSchema`, 작성 지침, 옵션, 실행 가능한 예제를 가져옵니다. |
| `find_diagram_icons` | 지원하는 Tabler 아이콘과 `thesvg-color` 브랜드 로고의 ID를 찾습니다. |
| `render_diagram` | 로컬에서 SVG를 렌더링합니다. `outPath`를 지정하면 SVG 코드를 에이전트의 컨텍스트에 넣지 않고 파일을 디스크에 바로 저장합니다. |

MCP의 `get_diagram_design`, JS SDK의 `getDesign` 또는 CLI의 `design`으로 템플릿 세부 정보를 확인하세요. `example` 필드에는 선택한 언어로 된 편집 가능한 데이터가 들어 있습니다. `guidance` 필드에는 에이전트를 위한 영문 작성 지침이 있습니다. 예제 데이터만 출력하려면 `design` 명령에서 템플릿 ID 뒤에 `--example`을 추가하세요.

## 에이전트 스킬

패키지에 포함된 스킬은 로컬 CLI를 사용합니다. 둘 다 설치하면 오프라인으로 작업할 수 있습니다. 이 스킬은 편집 링크를 만들지 않고 SVG를 컴퓨터에 저장합니다. 별도의 [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/ko.md)은 다이어그램 내용을 svgdiagram.ai로 전송하며 편집 링크를 반환할 수 있습니다. 로컬 스킬은 다음 명령으로 설치하세요.

```bash
npx skills add tonyzedginidze/svgdiagram
```

### 에이전트에 다이어그램 요청하기

원하는 언어로 요청하세요. 파일 경로, 다이어그램 유형, 표시 방식을 지정할 수 있습니다.

> 온라인 주문 처리 순서도를 그려 줘. 재고를 확인하고 부족한 상품은 다시 주문해. 결제가 완료된 뒤에만 출고하고, 결제가 실패하면 고객에게 알려 줘. 순서도는 `order.svg`로 저장해 줘.

- 이 저장소의 아키텍처를 그려서 `docs/architecture.svg`에 저장해 줘.
- 이 릴리스 노트를 다크 모드 타임라인으로 바꿔 SVG로 저장해 줘.
- 우리의 세 가지 배포 방안을 행렬로 비교해 줘.

## CLI

`npx svgdiagram-ai search --language ko`를 실행하면 추천 템플릿부터 전체 목록을 둘러볼 수 있습니다. 한 페이지에 최대 25개가 표시됩니다. 26번째부터 50번째 템플릿까지는 `npx svgdiagram-ai search --language ko --offset 25`로 확인하세요. 그다음 페이지를 보려면 `--offset 50`을 지정하세요.

구조나 카테고리로 검색한 뒤 스키마와 옵션을 확인하세요. 다음 명령은 `content.json`을 만듭니다. 아키텍처 다이어그램을 그리기 전에 이 파일을 수정할 수 있습니다.

```bash
# 1. 구조로 검색하거나 카테고리로 필터링
npx svgdiagram-ai search "시스템 아키텍처" --language ko
npx svgdiagram-ai search --category timeline --language ko

# 2. 템플릿 확인 및 예제 매개변수 저장
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language ko
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language ko --example > content.json

# 3. 아이콘과 브랜드 로고의 ID 검색
npx svgdiagram-ai icons postgresql --language ko

# 4. 다크 모드로 SVG 저장
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language ko \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- `--parameters -`로 표준 입력에서 JSON을 읽고 `--out -`로 SVG를 표준 출력에 씁니다.
- `--title`과 `--caption`으로 제목과 하단 설명을 설정하세요. `--font`로 `inter`, `source-sans-3`, `archivo`, `barlow-condensed` 중 하나를 선택하세요.
- `--palette "#2563eb,#0ea5e9,#10b981"`와 `--background transparent`를 사용해 보세요. `#RRGGBB` 형식으로 배경색을 지정할 수도 있습니다.
- 템플릿 옵션은 `--options`에 JSON 객체로 전달하세요. `thesvg-color:postgresql`처럼 `icons`가 반환한 ID를 그대로 사용하세요.

## JavaScript SDK

VitePress, Docusaurus, Astro 또는 Next.js를 사용하는 문서 프로젝트나 CI 파이프라인에서 `svgdiagram-ai`를 활용하세요. 다이어그램 내용을 JSON으로 저장해 Git으로 변경 이력을 관리하고 빌드할 때 SVG를 생성하세요. 각 예제는 별도의 `.mjs` 파일에 저장해 Node.js로 실행하세요.

### JavaScript로 예제 편집하기

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "ko";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "맞춤형 주간 식단";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### 아키텍처 다이어그램 검색 및 렌더링

카탈로그의 두 번째 페이지를 가져오려면 `listDesigns({ language: "ko", offset: 25 })`를 사용하세요. 함수는 `designs`에 현재 페이지를, `total`에 모든 페이지의 검색 결과 수를 반환합니다. `limit`의 기본값은 25이고 최댓값은 200입니다.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "ko";
const { designs } = await listDesigns({ language, query: "시스템 아키텍처" });
if (!designs.length) throw new Error("조건에 맞는 템플릿을 찾지 못했습니다.");
const design = designs[0].id;
const { example } = await getDesign(design, { language });

const { svg, width, height, repairs } = await renderDiagram({
  design,
  language,
  parameters: example,
  style: "clean",
  appearance: "light",
  font: "inter",
  palette: ["#2563eb", "#0ea5e9", "#10b981"],
});

await writeFile("architecture.svg", svg, "utf8");
console.log({ width, height });
if (repairs.length) console.warn(repairs);
```

## 기여 방법

새 템플릿, 레이아웃 구성 요소, 버그 수정을 위한 풀 리퀘스트를 환영합니다. 각 템플릿은 `svgdiagram-ai/kit`으로 만든 React SVG 컴포넌트, 엄격한 JSON 스키마, 재현 가능한 테스트 데이터로 구성됩니다.

저장소를 복제한 디렉터리의 루트에서 다음 명령을 실행하세요. 직접 만든 템플릿을 테스트하려면 `architecture-layered-bands-logo-service-cards`를 해당 템플릿 ID로 바꾸세요.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language ko
```

검사 도구는 스키마를 검증한 뒤 네 가지 글꼴을 모두 사용해 각 테스트 데이터를 두 가지 모드로 렌더링합니다. 전체 요구 사항은 [기여 가이드](./ko/contributing.md)와 [필드 및 옵션 이름](./ko/vocabulary.md)을 참고하세요.

## 웹 편집기 및 연동

[웹 편집기](https://svgdiagram.ai/ko)에서 템플릿 1,073개를 모두 찾아보고 내용을 편집한 뒤 SVG 또는 PNG 파일을 내려받을 수 있습니다. 설치나 계정 등록, 결제가 필요하지 않습니다.

텍스트를 패스로 변환하려면 로그인한 뒤 템플릿 편집기에서 다이어그램을 작업 공간에 저장하세요. 작업 공간에서 **Export → Outlined SVG**를 선택하세요. 이렇게 하면 다른 앱에서 열 때도 글자 모양이 유지되지만 더 이상 텍스트로 편집할 수 없습니다. 계정이 있으면 [크레딧 하나](https://docs.svgdiagram.ai/ko/errors/)를 사용해 AI에 템플릿 없는 맞춤 다이어그램을 요청할 수도 있습니다.

- [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram)에서 Markdown 파일 옆에 SVG 다이어그램을 삽입하고 편집하세요.
- 템플릿을 둘러보고 [Obsidian](https://community.obsidian.md/plugins/svgdiagram) 보관함에 SVG를 바로 삽입하세요.
- [Figma](https://www.figma.com/community/plugin/1690874167414800723) 캔버스에 편집 가능한 벡터 다이어그램을 추가하세요.
- [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b) 대화에서 템플릿을 검색하고 다이어그램을 렌더링하세요.
- [Windows 앱](https://apps.microsoft.com/detail/9NL4T562L661)은 오프라인 템플릿과 표 데이터 레이아웃, SVG, PNG 및 PDF 내보내기를 지원합니다.
- 브라우저에서 템플릿을 둘러보고 [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) 및 [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee) 확장 프로그램으로 SVG를 저장하세요.

## 라이선스

소프트웨어 및 템플릿은 [GNU AGPL-3.0](../LICENSE) 라이선스로 제공됩니다.

**직접 만든 다이어그램은 사용자의 소유입니다.** [라이선스](../LICENSE) 제7조의 추가 허가는 사용자가 자기 콘텐츠로 생성한 SVG, PNG 등의 다이어그램이 소프트웨어나 해당 템플릿의 이차적 저작물이 아님을 명시합니다. 출처 표시나 카피레프트 의무 없이 개인 및 상업적 목적으로 자유롭게 사용하고 수정하고 배포할 수 있습니다.
