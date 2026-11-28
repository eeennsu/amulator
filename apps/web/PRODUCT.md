# Product

모든 항목은 실험 브리프와 레포에서 추론했다(사용자 확인 없음, 2026-11-28 실험 갈래 3).

## Platform

web

## Stack

React 19, Vite, Tailwind CSS v4, MDX. pnpm 워크스페이스의 `apps/web`. 에뮬레이터 코어는 `packages/core`(TypeScript, 순수 ES2023)이고 Web Worker에서 돈다.

## Users

에뮬레이터가 어떻게 도는지 궁금한 개발자(주로 프런트엔드·앱 개발자). 컴퓨터 구조를 깊이 배운 적은 없고, 책상 앞 데스크톱에서 한 장씩 천천히 읽으며 버튼을 눌러 본다.

## Product Purpose

브라우저에서 도는 RISC-V 에뮬레이터 amulator로 CPU·메모리·장치·트랩을 직접 들여다보며 배우는 학습 사이트. 챕터마다 번호 단계가 있고, 단계마다 글을 읽고 [해 보기] 버튼으로 에뮬레이터를 한 걸음 움직여 레지스터·메모리 값이 어떻게 바뀌는지 본다.

## Positioning

글만 있는 해설이 아니라 진짜 에뮬레이터가 옆에서 돈다. 설명과 그 설명이 가리키는 값(pc, 레지스터, 메모리 바이트)이 한 화면에 나란히 있다.

## Operating Context

데스크톱 넓은 화면이 기본, 휴대폰에서도 읽힌다. 라이트·다크는 OS 설정을 따른다.

## Capabilities and Constraints

- 기능과 글은 바꾸지 않는다. 버튼·탭·제목 문구도 그대로다.
- 에뮬레이터 화면은 320x480 canvas, 터미널은 xterm(60열 12줄).

## Brand Commitments

- 잘 만든 제품 톤(Stripe 문서, React 문서, Linear, Vercel Geist, 토스). 장난스러운 개인 사이트 톤은 아니다.
- 기본 파랑 하나만 쓰지 않는다. 색에는 뜻(코드 강조, 바뀐 값, 상태)이 있다.
- pill 배지, 원 안 숫자, 글자 화살표 버튼, 한쪽 색 띠, 설명을 접기로 숨기기를 쓰지 않는다.

## Evidence on Hand

2장 CPU 글(5단계)과 에뮬레이터 실값.

## Product Principles

- 핵심 값(pc, 바뀐 레지스터)이 설명보다 먼저 보인다.
- 맥락 문장은 핵심 한두 곳에만 둔다.

## Accessibility & Inclusion

키보드로 모든 조작, 보이는 포커스, 색만으로 상태를 말하지 않는다. 본문 대비 4.5:1 이상.
