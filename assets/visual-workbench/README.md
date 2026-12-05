# 시각 편집 작업대 데모

Node.js 22 이상과 로컬 [frame-mesh 체크아웃](https://github.com/x-mesh/frame-mesh)이 필요합니다. jstyle 저장소에서 경로를 넘겨 실행합니다.

```sh
node assets/visual-workbench/server.mjs ../frame-mesh
```

터미널에 출력된 로컬 주소를 브라우저에서 엽니다. 포트를 바꾸려면 `JSTYLE_WORKBENCH_PORT`를 지정합니다.

- **써보기**에서는 두 시안에서 같은 할 일을 완료해 볼 수 있습니다.
- **직접 편집**에서는 선택한 요소의 문구와 순서를 바꿀 수 있습니다. **자유 이동**을 켜면 요소를 원하는 방향으로 끌 수 있습니다. **되돌리기**는 마지막 편집을 취소합니다.
- **Codex에 보내기**는 의견과 선택 요소, 변경 내역을 `.jstyle/visual-workbench/feedback/`에 저장합니다. 연결된 Codex 세션과 `xm`이 있으면 기존 jstyle relay가 세션에 작업을 요청합니다.

데모 서버는 지정한 체크아웃에서 필요한 frame-mesh 엔진 모듈만 읽어 제공하며, 데모의 할 일 화면을 미리보기로 엽니다. 브라우저에서 편집한 내용은 의견에 담기며 시안 소스는 사용 중에 바뀌지 않습니다.
