import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { CpuView } from '@amulator/core/inspect';

import { useEmulator } from '../emulator/useEmulator';
import type { MachineView } from '../messages';
import { changedFields } from './changes';
import { EmulatorColumn } from './EmulatorColumn';
import { createStepRunner } from './runner';
import { StepBody, StepNav } from './StepList';
import { resultText } from './tryText';
import type { ChapterContent, ChapterStep, InspectTab, TryAction } from './types';
import { Disclosure } from './ui';

// 비교 상자 끝의 출처 목록은 본문보다 한 단계 작고 흐리게 둔다.
const Sources = ({ children }: { children?: ReactNode }) => (
  <div className='space-y-2 text-sm text-ink-2'>{children}</div>
);

const ANDROID_COMPONENTS = { Sources };

const NO_CHANGES: ReadonlySet<string> = new Set();
const UNKNOWN_ERROR = '알 수 없는 오류가 났다';

type StepRunner = ReturnType<typeof createStepRunner>;

// 어느 실행기·단계·"처음으로" 요청의 시작 상태가 만들어졌는지와, 그 뒤 해 본 동작 수다.
// 지금의 (실행기, 단계, 요청)과 다르면 시작 상태를 만드는 중이라서 busy는 상태에서 바로 나온다.
// last는 방금 한 동작의 결과 한 줄이다.
type Settled = {
  runner: StepRunner;
  current: number;
  restart: number;
  done: number;
  last?: string;
};
type Notice = { runner: StepRunner; current: number; restart: number; text: string };
type Tracked = {
  seen: MachineView | undefined;
  base: CpuView | undefined;
  changed: ReadonlySet<string>;
};

const stepAt = (steps: readonly ChapterStep[], index: number): ChapterStep => {
  const step = steps[index];
  if (step === undefined) throw new Error(`${index}번 단계가 없다`);
  return step;
};

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : UNKNOWN_ERROR;

// 연속한 멈춘 상태 둘을 비교한다. state가 사라지면(다시 부팅) 기준을 버려 시작 상태 직후에는 강조가 없다.
// 렌더 중에 state를 맞추는 것은 React가 권하는 "props 변화에 맞춘 상태 조정" 방식이다.
const useChangedFields = (state: MachineView | undefined): ReadonlySet<string> => {
  const [tracked, setTracked] = useState<Tracked>({
    seen: undefined,
    base: undefined,
    changed: NO_CHANGES,
  });
  if (tracked.seen !== state) {
    if (state === undefined) {
      setTracked({ seen: undefined, base: undefined, changed: NO_CHANGES });
    } else if (state.paused) {
      setTracked({
        seen: state,
        base: state.cpu,
        changed: changedFields(tracked.base, state.cpu),
      });
    } else {
      setTracked({ ...tracked, seen: state, changed: NO_CHANGES });
    }
  }
  return tracked.changed;
};

type Props = { content: ChapterContent };

export const ChapterPage = ({ content: { steps, Android } }: Props) => {
  const [current, setCurrent] = useState(0);
  const [reached, setReached] = useState(0);
  const [restart, setRestart] = useState(0);
  const [tab, setTab] = useState<InspectTab>(() => stepAt(steps, 0).tab);
  const [settled, setSettled] = useState<Settled>();
  const [performing, setPerforming] = useState<StepRunner>();
  const [notice, setNotice] = useState<Notice>();
  const liveRunner = useRef<StepRunner | undefined>(undefined);

  const step = stepAt(steps, current);
  const { screenRef, terminalRef, status, elf, state, accesses, controller } = useEmulator({
    program: step.program,
    token: null,
    persist: false,
    startPaused: true,
  });
  const booted = elf !== undefined;
  const changed = useChangedFields(state);

  // 실행기는 컨트롤러 하나에 속한다. StrictMode의 이중 마운트가 컨트롤러를 바꾸면 실행기도 바뀐다.
  const runner = useMemo(
    () => (controller === undefined ? undefined : createStepRunner(controller)),
    [controller],
  );
  useEffect(() => {
    liveRunner.current = runner;
    return () => {
      liveRunner.current = undefined;
    };
  }, [runner]);

  const start = step.start;
  // elf 객체는 reset마다 새로 만들어지므로 의존성은 booted(elf !== undefined)로 둔다.
  useEffect(() => {
    if (runner === undefined || !booted) return;
    let cancelled = false;
    const finish = (text: string | undefined) => {
      if (cancelled) return;
      setSettled({ runner, current, restart, done: 0 });
      if (text !== undefined) setNotice({ runner, current, restart, text });
    };
    void runner.prepare(start).then(
      () => finish(undefined),
      (error: unknown) => finish(messageOf(error)),
    );
    return () => {
      cancelled = true;
    };
  }, [runner, booted, start, current, restart]);

  const ready =
    settled !== undefined &&
    settled.runner === runner &&
    settled.current === current &&
    settled.restart === restart;
  const busy = !ready || (runner !== undefined && performing === runner);

  const select = (index: number) => {
    if (busy) return;
    setCurrent(index);
    setReached((previous) => Math.max(previous, index));
    setTab(stepAt(steps, index).tab);
  };

  const restartStep = () => {
    if (busy) return;
    setRestart((previous) => previous + 1);
    setTab(step.tab);
  };

  const perform = (action: TryAction) => {
    if (busy || runner === undefined) return;
    // 닫힌 컨트롤러의 실행기가 늦게 거부해도 상태를 건드리지 않는다.
    const alive = () => liveRunner.current === runner;
    setPerforming(runner);
    setNotice(undefined);
    const before = state;
    void runner
      .perform(action)
      .then(
        (after) => {
          if (!alive()) return;
          setSettled((previous) =>
            previous !== undefined && previous.runner === runner && previous.current === current
              ? { ...previous, done: previous.done + 1, last: resultText(action, before, after) }
              : previous,
          );
        },
        (error: unknown) => {
          if (!alive()) return;
          // 오류 알림 옆에 이전 성공의 "방금" 줄이 남지 않게 한다.
          setSettled((previous) =>
            previous !== undefined && previous.runner === runner && previous.current === current
              ? { ...previous, last: undefined }
              : previous,
          );
          setNotice({ runner, current, restart, text: messageOf(error) });
        },
      )
      .finally(() => {
        if (alive()) setPerforming(undefined);
      });
  };

  const visibleNotice =
    notice !== undefined &&
    notice.runner === runner &&
    notice.current === current &&
    notice.restart === restart
      ? notice.text
      : '';

  // 한국어는 어절 단위로 줄을 바꾸고, 그래도 넘치는 긴 코드 조각만 글자 단위로 끊는다.
  // 단계 목록·글·계기판 세 칸이다. 좁은 화면에서는 단계 띠, 글, 계기판 순으로 쌓인다.
  return (
    <div className='grid grid-cols-[minmax(0,1fr)] break-keep wrap-break-word lg:grid-cols-[13rem_minmax(0,1fr)_minmax(0,37rem)]'>
      <nav className='min-w-0 border-b border-line px-3 py-2 lg:sticky lg:top-0 lg:self-start lg:border-b-0 lg:px-3 lg:py-8'>
        <StepNav steps={steps} current={current} reached={reached} onSelect={select} />
      </nav>
      <div className='min-w-0 px-5 py-8 lg:px-12 lg:py-10 [&>*]:mx-auto [&>*]:max-w-[42rem]'>
        <StepBody
          steps={steps}
          current={current}
          done={ready ? settled.done : 0}
          last={ready ? settled.last : undefined}
          busy={busy}
          onSelect={select}
          onRestart={restartStep}
          onTry={perform}
        />
        <section className='mt-16 border-t border-line pt-8'>
          <h2 className='text-xl font-bold text-ink'>진짜 안드로이드 에뮬레이터는</h2>
          {/* 단계 카드의 "더 읽기"와 이름이 겹치지 않게 한다. */}
          <Disclosure label='어떻게 다른지 읽기' className='mt-2'>
            <div className='ch-prose'>
              <Android components={ANDROID_COMPONENTS} />
            </div>
          </Disclosure>
        </section>
      </div>
      <div className='min-w-0 bg-panel [scrollbar-color:var(--c-panel-line)_transparent] lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:overscroll-contain'>
        <EmulatorColumn
          screenRef={screenRef}
          terminalRef={terminalRef}
          controller={controller}
          state={state}
          accesses={accesses}
          changed={changed}
          tab={tab}
          onTabChange={setTab}
          busy={busy}
          status={status}
          notice={visibleNotice}
        />
      </div>
    </div>
  );
};
