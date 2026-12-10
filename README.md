# Tomato Timer — 토마토 타이머

크로스 플랫폼 데스크탑 포모도로 타이머입니다. Windows와 macOS에서 동작하는 Electron 앱입니다.

A cross-platform desktop Pomodoro timer. An Electron app for Windows and macOS.

## 기능

- 집중 25분 / 짧은 휴식 5분 / 긴 휴식 15분
- 시작 / 일시정지 / 초기화 / 건너뛰기
- 원형 진행 링과 4개 포모도로 사이클 표시
- 오늘 완료한 토마토 수와 집중 시간 카운터 (로컬 저장, 날짜가 바뀌면 초기화)
- 슬라이더로 시간 길이 조절
- 다음 세션 자동 시작 토글
- 완료 알림음 토글 (Web Audio, 외부 파일 없음)
- 지금 집중할 일 입력

## Features

- Focus 25 min / short break 5 min / long break 15 min
- Start / pause / reset / skip
- Circular progress ring and a 4-Pomodoro cycle indicator
- Today's completed Pomodoros and focus minutes (stored locally, resets daily)
- Adjustable durations with sliders
- Auto-start next session toggle
- Completion sound toggle (Web Audio, no external assets)
- Current task input

## 설치 / 설치 방법

### 요구 사항

- Node.js 18 이상
- npm

### 실행 (개발 모드)

```bash
npm install
npm start
```

### 빌드

```bash
# Windows + macOS 모두
npm run build:all

# Windows만
npm run build:win

# macOS만
npm run build:mac
```

빌드 결과는 `dist/` 폴더에 생성됩니다.

- Windows: NSIS 설치 프로그램 (x64 / arm64)
- macOS: DMG (x64 / arm64)

> 참고: macOS용 DMG를 macOS가 아닌 환경에서 빌드하면 서명/공증이 되지 않은 상태로 생성될 수 있습니다. 실제 배포 전에는 macOS에서 빌드하고 서명하는 것을 권장합니다.

## 프로젝트 구조

```text
src/
  main.js        # Electron 메인 프로세스 (윈도우 생성, 보안 기본값)
  preload.js     # contextBridge (최소한의 안전한 API만 노출)
  index.html     # 타이머 화면
  styles.css     # 화면 스타일 (라이트/다크 대응)
  renderer.js    # 타이머 로직, 로컬 저장, 알림음
```

## 개인정보 / Privacy

이 앱은 개인정보를 수집하지 않습니다. 오늘의 기록은 사용자의 컴퓨터에만 로컬로 저장되며, 외부 서버로 전송되지 않습니다.

This app collects no personal information. Today's progress is stored locally only and is never sent to any server.

## 라이선스

MIT License — `LICENSE` 파일을 참고하세요.
