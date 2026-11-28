import {
  Box,
  Button,
  Callout,
  Chip,
  CodeBlock,
  Collapsible,
  Link,
  Prose,
  Stack,
  Text,
} from '@eeennsu/web';
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { hintText, type TryResult } from './tryText';
import type { ChapterStep, TryAction } from './types';

const ALL_DONE_TEXT = '다 해 봤다. 에뮬레이터의 값을 살펴보고 아래 질문을 풀어 보자.';
const END_TEXT = '이 장의 단계를 모두 마쳤다.';

// 해 보기·확인 질문은 위 글과 구분선으로 나눈다.
const SECTION_CLASS = 'border-t border-border pt-6';
// 더 읽기와 질문의 답은 본문과 같은 글이라 흐리게 하지 않는다. 테두리 상자로 가르고, 인라인 코드 칩이 보이게 바탕은 surface다.
const ASIDE_CLASS = 'rounded-lg border border-border bg-surface p-4';

// [해 보기]가 읽는, 지금 단계의 동작 목록이다. MDX의 Try는 props 없이 이 context에서 다음 동작을 찾는다.
type TryState = {
  actions: readonly TryAction[];
  done: number;
  busy: boolean;
  // 방금 한 동작의 결과다. 처음 상태로 돌리면 사라진다.
  last: TryResult | undefined;
  onTry: (action: TryAction) => void;
  // 확인 질문을 그릴 자리다. 패널 뒤에 있어서 좁은 화면에서 해 보기 → 패널 → 확인 질문 순이 된다.
  checksSlot: HTMLElement | null;
};

const TryContext = createContext<TryState | undefined>(undefined);

const useTryState = (): TryState => {
  const state = useContext(TryContext);
  if (state === undefined) throw new Error('Try·Checks는 단계 본문 안에서만 쓴다');
  return state;
};

// 바뀐 값(pc 앞뒤, 레지스터 이름)만 고정폭으로 굵게 둬서 문장 속에서 먼저 읽히게 한다.
const ResultLine = ({ result: { label, name, value, changed } }: { result: TryResult }) => (
  <Callout tone='success' icon='check'>
    <p>
      {`방금: ${label} — ${name} `}
      <strong className='font-mono font-semibold'>{value}</strong>
      {changed.length > 0 && (
        <>
          {' · 바뀐 값: '}
          <strong className='font-mono font-semibold'>{changed.join(', ')}</strong>
        </>
      )}
    </p>
  </Callout>
);

const Try = () => {
  const state = useTryState();
  const action = state.actions[state.done];
  return (
    <Box className={`mt-12 ${SECTION_CLASS}`}>
      <Stack className='gap-3'>
        <Stack direction='row' align='center' justify='between' className='gap-2'>
          <Text heading='3' size='xl'>
            해 보기
          </Text>
          <Text size='sm' tone='muted' className='tabular-nums'>
            {`${state.done}/${state.actions.length} 해 봄`}
          </Text>
        </Stack>
        <Text tone='muted'>{action === undefined ? ALL_DONE_TEXT : hintText(action)}</Text>
        {action !== undefined && (
          <Box>
            <Button
              label={action.label}
              variant='primary'
              disabled={state.busy}
              onClick={() => state.onTry(action)}
            />
          </Box>
        )}
        {/* 낭독 영역은 내용이 바뀌기 전에 있어야 읽힌다. 그래서 래퍼는 늘 두고 안의 결과만 조건으로 그린다. */}
        <div role='status'>{state.last !== undefined && <ResultLine result={state.last} />}</div>
      </Stack>
    </Box>
  );
};

// Prose의 문단 간격은 직계 자식에만 걸린다. 상자 안의 문단은 직계가 아니라서 한 겹 더 Prose로 감싼다.
const More = ({ children }: { children?: ReactNode }) => (
  <section aria-label='더 읽기' className={ASIDE_CLASS}>
    <Stack className='gap-2'>
      <Text size='sm' tone='muted' className='font-semibold'>
        더 읽기
      </Text>
      <Prose>{children}</Prose>
    </Stack>
  </section>
);

// 답은 떠올린 뒤 펼치도록 접어 둔다.
const Quiz = ({ question, children }: { question: string; children?: ReactNode }) => (
  <Collapsible label={question}>
    <Prose className={ASIDE_CLASS}>{children}</Prose>
  </Collapsible>
);

// 한 단계의 Quiz들을 "확인 질문" 구역 하나로 묶어 본문 밖의 자리(checksSlot)에 그린다.
const Checks = ({ children }: { children?: ReactNode }) => {
  const { checksSlot } = useTryState();
  if (checksSlot === null) return null;
  return createPortal(
    <Box className={SECTION_CLASS}>
      <Stack className='gap-2'>
        <Text heading='3' size='xl'>
          확인 질문
        </Text>
        <div>{children}</div>
      </Stack>
    </Box>,
    checksSlot,
  );
};

const MDX_COMPONENTS = { Try, More, Quiz, Checks, CodeBlock };

type Props = {
  steps: readonly ChapterStep[];
  current: number;
  // 가 본 가장 뒤 단계다. 이 단계 이하만 다시 열 수 있다.
  reached: number;
  // 현재 단계에서 해 본 동작 수
  done: number;
  last: TryResult | undefined;
  busy: boolean;
  checksSlot: HTMLElement | null;
  onSelect: (index: number) => void;
  onTry: (action: TryAction) => void;
};

// 번호 붙인 단계 탭 한 줄이다. 좁은 화면에서는 줄을 바꾸지 않고 가로로 넘긴다.
// 아직 가 보지 않은 단계는 누를 수 없다. DS 비활성(반투명)은 제목이 안 읽혀서, 테두리·바탕을 빼고 흐린 글자로만 낮춘다.
const StepTabs = ({ steps, current, reached, busy, onSelect }: Props) => (
  <nav aria-label='이 장의 단계' className='-mx-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0'>
    <ol className='flex gap-2'>
      {steps.map((step, index) => (
        <li key={step.title} className='shrink-0'>
          <Chip
            label={`${index + 1}. ${step.title}`}
            selected={index === current}
            disabled={index > reached}
            onClick={() => {
              if (!busy && index !== current) onSelect(index);
            }}
            className={
              index > reached
                ? 'whitespace-nowrap border-transparent bg-transparent text-fg-muted opacity-100'
                : 'whitespace-nowrap'
            }
          />
        </li>
      ))}
    </ol>
  </nav>
);

// 단계 탭, 지금 단계 제목과 본문(해 보기까지)이다. 확인 질문은 checksSlot에, 다음·처음 상태로는 StepNav가 그린다.
export const StepList = (props: Props) => {
  const { steps, current, done, last, busy, checksSlot, onTry } = props;

  // 단계를 바꾸면 새 제목으로 화면과 포커스를 옮긴다. 처음 열 때는 옮기지 않는다.
  const titleRef = useRef<HTMLDivElement>(null);
  const shown = useRef(current);
  useEffect(() => {
    if (shown.current === current) return;
    shown.current = current;
    titleRef.current?.scrollIntoView({ block: 'start' });
    titleRef.current?.focus({ preventScroll: true });
  }, [current]);

  const step = steps[current];
  if (step === undefined) throw new Error(`${current}번 단계가 없다`);
  const { Body } = step;

  return (
    <Stack className='gap-8'>
      <StepTabs {...props} />
      <Stack className='gap-6'>
        {/* 조작 요소가 아니라 Tab으로 오지 않는다. 포커스는 낭독 위치를 옮기려는 것이라 윤곽을 그리지 않는다. */}
        <div ref={titleRef} tabIndex={-1} className='scroll-mt-6 outline-none'>
          <Text heading='2' size='3xl' className='text-balance'>
            {step.title}
          </Text>
        </div>
        {/* 마지막 줄에 어절 하나만 남지 않게 한다. */}
        <Prose className='text-pretty'>
          <TryContext value={{ actions: step.actions, done, last, busy, onTry, checksSlot }}>
            <Body components={MDX_COMPONENTS} />
          </TryContext>
        </Prose>
      </Stack>
    </Stack>
  );
};

type NavProps = {
  steps: readonly ChapterStep[];
  current: number;
  done: number;
  busy: boolean;
  onSelect: (index: number) => void;
  onRestart: () => void;
};

export const StepNav = ({ steps, current, done, busy, onSelect, onRestart }: NavProps) => {
  const step = steps[current];
  if (step === undefined) throw new Error(`${current}번 단계가 없다`);
  const nextStep = steps[current + 1];
  const allDone = done >= step.actions.length;
  return (
    <Stack direction='row' align='center' wrap className='gap-2'>
      {nextStep !== undefined && (
        <Button
          label={`다음: ${nextStep.title}`}
          icon='arrow-right'
          variant={allDone ? 'primary' : 'secondary'}
          disabled={busy}
          onClick={() => onSelect(current + 1)}
        />
      )}
      {nextStep === undefined && allDone && (
        <>
          <Text tone='muted'>{END_TEXT}</Text>
          <Link label='목차' href='./' />
        </>
      )}
      <Button label='처음 상태로' variant='ghost' disabled={busy} onClick={onRestart} />
    </Stack>
  );
};
