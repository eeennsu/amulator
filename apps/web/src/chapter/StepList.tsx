import { createContext, useContext, type ReactNode } from 'react';

import { hintText } from './tryText';
import type { ChapterStep, TryAction } from './types';
import { Button, Disclosure, Icon, TextLink } from './ui';

const ALL_DONE_TEXT = '다 해 봤다. 에뮬레이터의 값을 살펴보고 아래 질문을 풀어 보자.';
const END_TEXT = '이 장의 단계를 모두 마쳤다.';
const SECTION_HEAD = 'text-xl font-bold tracking-[-0.01em] text-ink';
// resultText가 만드는 "pc 80000000 → 80000004" 부분이다. 이 부분만 큰 고정폭 숫자로 뽑는다.
const PC_MOVE = /pc [0-9a-f]+(?: → [0-9a-f]+)?/;

// [해 보기]가 읽는, 펼친 단계의 동작 목록이다. MDX의 Try는 props 없이 이 context에서 다음 동작을 찾는다.
type TryState = {
  actions: readonly TryAction[];
  done: number;
  busy: boolean;
  // 방금 한 동작의 결과 한 줄이다. 처음 상태로 돌리면 사라진다.
  last: string | undefined;
  onTry: (action: TryAction) => void;
};

const TryContext = createContext<TryState | undefined>(undefined);

// 해 볼 동작을 이름째 늘어놓고, 해 본 것에 체크를 단다. 진행 수는 그 위 숫자가 말한다.
const ActionList = ({ actions, done }: { actions: readonly TryAction[]; done: number }) => (
  <ol className='flex flex-wrap gap-x-4 gap-y-1.5 text-sm'>
    {actions.map((action, index) => (
      <li
        key={action.label}
        className={`inline-flex items-center gap-1.5 ${index < done ? 'text-accent' : 'text-ink-2'}`}
      >
        {index < done ? (
          <Icon name='check' className='size-3.5' />
        ) : (
          <span aria-hidden='true' className='mx-[3px] size-2 rounded-full border border-current' />
        )}
        {action.label}
        {index < done && <span className='sr-only'>, 해 봄</span>}
      </li>
    ))}
  </ol>
);

// 결과 한 줄에서 pc가 옮겨 간 자리를 크게 보이고, 앞뒤 글은 그대로 작게 잇는다.
const Result = ({ text }: { text: string }) => {
  const match = PC_MOVE.exec(text);
  if (match === null) return <p className='text-sm font-medium text-ink'>{text}</p>;
  const before = text.slice(0, match.index);
  const after = text.slice(match.index + match[0].length);
  return (
    <p className='flex flex-col gap-1 text-sm font-medium text-ink'>
      <span>{before}</span>
      <span className='flex flex-wrap items-baseline gap-x-3'>
        <span className='font-mono text-[1.375rem] leading-tight font-semibold tracking-[-0.02em] tabular-nums'>
          {match[0]}
        </span>
        {after !== '' && <span>{after}</span>}
      </span>
    </p>
  );
};

const Try = () => {
  const state = useContext(TryContext);
  if (state === undefined) throw new Error('Try는 단계 카드 안에서만 쓴다');
  const action = state.actions[state.done];
  return (
    <section className='mt-12'>
      <div className='flex items-baseline justify-between gap-4'>
        <h3 className={SECTION_HEAD}>해 보기</h3>
        <p className='text-sm text-ink-2 tabular-nums'>{`${state.done}/${state.actions.length} 해 봄`}</p>
      </div>
      <div className='mt-3'>
        <ActionList actions={state.actions} done={state.done} />
      </div>
      <p className='mt-4 text-[0.9375rem] text-ink-2'>
        {action === undefined ? ALL_DONE_TEXT : hintText(action)}
      </p>
      {action !== undefined && (
        <div className='mt-4'>
          <Button
            label={action.label}
            variant='primary'
            icon='play'
            disabled={state.busy}
            onClick={() => state.onTry(action)}
          />
        </div>
      )}
      {/* 낭독 영역은 내용이 바뀌기 전에 있어야 읽힌다. 그래서 래퍼는 늘 두고 안의 글만 조건으로 그린다. */}
      <div role='status' className='mt-4 empty:mt-0'>
        {state.last !== undefined && (
          <div className='rounded-lg bg-accent-soft px-4 py-3'>
            <Result text={state.last} />
          </div>
        )}
      </div>
    </section>
  );
};

// 더 읽기는 접지 않고 본문보다 한 단계 작고 흐린 글로 둔다.
const More = ({ children }: { children?: ReactNode }) => (
  <aside
    aria-label='더 읽기'
    className='mt-6 rounded-lg bg-surface px-5 py-4 text-[0.9375rem] text-ink-2 outline outline-1 -outline-offset-1 outline-line'
  >
    <p className='mb-2 text-sm font-semibold text-ink'>더 읽기</p>
    <div className='ch-prose text-[0.9375rem]'>{children}</div>
  </aside>
);

// 확인 질문의 답은 떠올린 뒤 펼쳐 본다.
const Quiz = ({ question, children }: { question: string; children?: ReactNode }) => (
  <Disclosure label={question}>
    <div className='ch-prose text-[0.9375rem] text-ink-2'>{children}</div>
  </Disclosure>
);

// 한 단계의 Quiz들을 "확인 질문" 구역 하나로 묶는다.
const Checks = ({ children }: { children?: ReactNode }) => (
  <section className='mt-12'>
    <h3 className={`${SECTION_HEAD} mb-2`}>확인 질문</h3>
    <div className='divide-y divide-line border-y border-line'>{children}</div>
  </section>
);

const MDX_COMPONENTS = { Try, More, Quiz, Checks };

type NavProps = {
  steps: readonly ChapterStep[];
  current: number;
  // 가 본 가장 뒤 단계다. 이 단계 이하만 다시 열 수 있다.
  reached: number;
  onSelect: (index: number) => void;
};

type StepState = 'done' | 'current' | 'upcoming';

const stateOf = (index: number, current: number, reached: number): StepState =>
  index === current ? 'current' : index <= Math.max(current, reached) ? 'done' : 'upcoming';

const ITEM =
  'flex shrink-0 items-center gap-3 rounded-md px-3 py-2 whitespace-nowrap lg:whitespace-normal';
const ITEM_TONE: Record<StepState, string> = {
  current: 'bg-accent-soft text-accent',
  done: 'text-ink-2 hover:bg-sunk hover:text-ink',
  upcoming: 'text-ink-2',
};

// 지난 단계는 눌러 다시 열고, 남은 단계는 이름만 보인다. 시작 상태를 만드는 동안 누르면 onSelect가 무시한다.
// 좁은 화면에서는 가로 띠로 눕히고 스크롤바는 숨긴다.
export const StepNav = ({ steps, current, reached, onSelect }: NavProps) => (
  <ol
    aria-label='이 장의 단계'
    className='flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col lg:overflow-visible [&::-webkit-scrollbar]:hidden'
  >
    {steps.map((step, index) => {
      const state = stateOf(index, current, reached);
      const body = (
        <>
          <span className='w-5 shrink-0 font-mono text-base font-semibold tabular-nums'>
            {index + 1}
          </span>
          <span
            className={`flex items-center gap-1.5 text-sm ${state === 'current' ? 'font-semibold text-ink' : ''}`}
          >
            {step.title}
            {state === 'done' && <Icon name='check' className='size-3.5' />}
            {state === 'done' && <span className='sr-only'>, 완료</span>}
          </span>
        </>
      );
      return (
        <li
          key={step.title}
          aria-current={state === 'current' ? 'step' : undefined}
          className='shrink-0'
        >
          {state === 'done' ? (
            <button
              type='button'
              onClick={() => onSelect(index)}
              className={`w-full text-start ${ITEM} ${ITEM_TONE.done}`}
            >
              {body}
            </button>
          ) : (
            <div className={`${ITEM} ${ITEM_TONE[state]}`}>{body}</div>
          )}
        </li>
      );
    })}
  </ol>
);

type BodyProps = {
  steps: readonly ChapterStep[];
  current: number;
  // 현재 단계에서 해 본 동작 수
  done: number;
  last: string | undefined;
  busy: boolean;
  onSelect: (index: number) => void;
  onRestart: () => void;
  onTry: (action: TryAction) => void;
};

export const StepBody = ({
  steps,
  current,
  done,
  last,
  busy,
  onSelect,
  onRestart,
  onTry,
}: BodyProps) => {
  const step = steps[current];
  if (step === undefined) throw new Error(`${current}번 단계가 없다`);
  const { Body } = step;
  const nextStep = steps[current + 1];
  const allDone = done >= step.actions.length;
  return (
    <article>
      <TryContext value={{ actions: step.actions, done, last, busy, onTry }}>
        <h2 className='text-[1.875rem] leading-tight font-bold tracking-[-0.02em] text-balance text-ink'>
          {step.title}
        </h2>
        <div className='ch-prose mt-5'>
          <Body components={MDX_COMPONENTS} />
        </div>
      </TryContext>
      <div className='mt-8 flex flex-wrap items-center gap-3'>
        {nextStep !== undefined && (
          <Button
            label={`다음: ${nextStep.title}`}
            icon='arrow-right'
            trailing
            variant={allDone ? 'primary' : 'secondary'}
            disabled={busy}
            onClick={() => onSelect(current + 1)}
          />
        )}
        {nextStep === undefined && allDone && (
          <>
            <p className='text-ink-2'>{END_TEXT}</p>
            <TextLink label='목차' href='./' />
          </>
        )}
        <Button
          label='처음 상태로'
          icon='rotate-ccw'
          variant='ghost'
          disabled={busy}
          onClick={onRestart}
        />
      </div>
    </article>
  );
};
