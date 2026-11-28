import {
  Badge,
  Box,
  Button,
  Card,
  CodeBlock,
  Collapsible,
  Link,
  Prose,
  Stack,
  Stepper,
  Text,
  type StepItem,
} from '@eeennsu/web';
import { createContext, useContext, type ReactNode } from 'react';

import { hintText } from './tryText';
import type { ChapterStep, TryAction } from './types';

const ALL_DONE_TEXT = '다 해 봤다. 에뮬레이터의 값을 살펴보고 아래 질문을 풀어 보자.';
const END_TEXT = '이 장의 단계를 모두 마쳤다.';

// 해 보기·확인 질문은 위 글과 구분선으로 나눈다. 카드 안에 상자를 겹치지 않는다.
const SECTION_CLASS = 'mt-8 border-t border-border pt-6';
// 좁은 폭에서는 Stepper 레일과 페이지 여백이 겹치므로 카드 안쪽 여백을 한 단계 줄인다.
export const CARD_CLASS = 'p-4 sm:p-6';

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

const Try = () => {
  const state = useContext(TryContext);
  if (state === undefined) throw new Error('Try는 단계 카드 안에서만 쓴다');
  const action = state.actions[state.done];
  return (
    <Box className={SECTION_CLASS}>
      <Stack className='gap-3'>
        <Stack direction='row' align='center' justify='between' className='gap-2'>
          {/* 단계 안 소제목은 단계 제목(Stepper, 16px 600)보다 크지 않게 같은 크기·굵기로 둔다. */}
          <Text heading='2' size='md' className='font-semibold'>
            해 보기
          </Text>
          <Badge className='tabular-nums'>{`${state.done}/${state.actions.length} 해 봄`}</Badge>
        </Stack>
        <Text size='sm' tone='muted'>
          {action === undefined ? ALL_DONE_TEXT : hintText(action)}
        </Text>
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
        {/* 낭독 영역은 내용이 바뀌기 전에 있어야 읽힌다. 그래서 래퍼는 늘 두고 안의 Text만 조건으로 그린다. */}
        <div role='status'>{state.last !== undefined && <Text size='sm'>{state.last}</Text>}</div>
      </Stack>
    </Box>
  );
};

// 접어 둔 글은 흐린 색과 왼쪽 줄(Prose 인용문과 같은 모양)로 본문과 가른다.
// Prose의 문단 간격은 직계 자식에만 걸린다. Collapsible 패널 안의 문단은 직계가 아니라서 한 겹 더 Prose로 감싼다.
const Aside = ({ children }: { children?: ReactNode }) => (
  <Prose className='border-s-4 border-border ps-4 text-fg-muted'>{children}</Prose>
);

const More = ({ children }: { children?: ReactNode }) => (
  <Collapsible label='더 읽기'>
    <Aside>{children}</Aside>
  </Collapsible>
);

const Quiz = ({ question, children }: { question: string; children?: ReactNode }) => (
  <Collapsible label={question}>
    <Aside>{children}</Aside>
  </Collapsible>
);

// 한 단계의 Quiz들을 "확인 질문" 구역 하나로 묶는다.
const Checks = ({ children }: { children?: ReactNode }) => (
  <Box className={SECTION_CLASS}>
    <Stack className='gap-2'>
      <Text heading='2' size='md' className='font-semibold'>
        확인 질문
      </Text>
      <div>{children}</div>
    </Stack>
  </Box>
);

const MDX_COMPONENTS = { Try, More, Quiz, Checks, CodeBlock };

type Props = {
  steps: readonly ChapterStep[];
  current: number;
  // 가 본 가장 뒤 단계다. 이 단계 이하만 다시 열 수 있다.
  reached: number;
  // 현재 단계에서 해 본 동작 수
  done: number;
  last: string | undefined;
  busy: boolean;
  onSelect: (index: number) => void;
  onRestart: () => void;
  onTry: (action: TryAction) => void;
};

const CurrentStep = ({
  steps,
  current,
  done,
  last,
  busy,
  onSelect,
  onRestart,
  onTry,
}: Omit<Props, 'reached'>) => {
  const step = steps[current];
  if (step === undefined) throw new Error(`${current}번 단계가 없다`);
  const { Body } = step;
  const nextStep = steps[current + 1];
  const allDone = done >= step.actions.length;
  return (
    <Card className={CARD_CLASS}>
      <Stack className='gap-4'>
        <Prose>
          <TryContext value={{ actions: step.actions, done, last, busy, onTry }}>
            <Body components={MDX_COMPONENTS} />
          </TryContext>
        </Prose>
        <Stack direction='row' align='center' wrap className='gap-2'>
          {nextStep !== undefined && (
            <Button
              label={`다음: ${nextStep.title}`}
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
      </Stack>
    </Card>
  );
};

// 지금 단계만 카드로 펼치고, 지난·남은 단계는 제목 한 줄로 둔다.
// Stepper에는 비활성 상태가 없다. 시작 상태를 만드는 동안 지난 단계를 누르면 onSelect가 무시한다.
export const StepList = (props: Props) => {
  const { steps, current, reached, onSelect } = props;
  const items: StepItem<'web'>[] = steps.map((step, index) => ({
    value: String(index),
    label: step.title,
    content: index === current ? <CurrentStep {...props} /> : undefined,
  }));
  return (
    <Stepper
      label='이 장의 단계'
      items={items}
      value={String(current)}
      reached={String(reached)}
      onValueChange={(value) => onSelect(Number(value))}
    />
  );
};
