import { useEffect, type RefObject } from 'react';

import type { DeviceAccess } from '@amulator/core/bus';
import { disassemble } from '@amulator/core/cpu/disassemble';

import type { EmulatorController } from '../emulator/mountEmulator';
import type { MachineView } from '../messages';
import { DeviceLog } from './DeviceLog';
import { formatHex } from './format';
import { MemoryView } from './MemoryView';
import { RegisterTable } from './RegisterTable';
import type { InspectTab } from './types';
import { Button, Muted, Tabs, type TabItem } from './ui';
import { usePeek } from './usePeek';

const INSTRUCTION_BYTES = 4;
const TAB_LABELS: Record<InspectTab, string> = {
  registers: '레지스터',
  memory: '메모리',
  devices: '장치 기록',
};

// 에뮬레이터 칸은 어두운 계기판이고, 맨 위 실행 상자의 pc 값이 이 칸의 앵커다.
const LOOK = {
  run: 'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 rounded-lg border border-panel-line bg-panel-2 p-5',
  pcLabel: 'font-mono text-sm text-panel-ink-2',
  pcValue: 'font-mono text-[2.25rem] leading-none font-semibold text-pc',
  instruction: 'font-mono text-base text-panel-ink',
  meta: 'text-sm text-panel-ink-2',
  screen:
    'w-20 overflow-hidden rounded-md bg-black outline outline-1 -outline-offset-1 outline-panel-line',
};

const isInspectTab = (value: string): value is InspectTab => Object.hasOwn(TAB_LABELS, value);

// 실행 중·쉬는 중 표시는 점과 글자로 보인다. 색만으로 상태를 말하지 않는다.
const StateMark = ({ label, live }: { label: string; live: boolean }) => (
  <span className={`inline-flex items-center gap-2 ${LOOK.meta}`}>
    <span
      aria-hidden='true'
      className={`size-2 rounded-full ${live ? 'bg-current motion-safe:animate-pulse' : 'border border-current'}`}
    />
    {label}
  </span>
);

type RunLineProps = {
  controller: EmulatorController | undefined;
  state: MachineView | undefined;
  busy: boolean;
  notice: string;
};

// 멈춘 상태마다 pc의 명령어 4바이트를 읽어 역어셈블 한 줄로 보인다.
const RunLine = ({ controller, state, busy, notice }: RunLineProps) => {
  const paused = state !== undefined && state.paused ? state : undefined;
  const pc = paused?.cpu.pc ?? 0;
  const peek = usePeek(controller, paused, pc, INSTRUCTION_BYTES);
  // 읽는 중이거나 읽지 못하면 역어셈블 줄을 비운다.
  const instruction =
    peek.status === 'ready' && peek.bytes.length >= INSTRUCTION_BYTES
      ? disassemble(
          new DataView(peek.bytes.buffer, peek.bytes.byteOffset, peek.bytes.byteLength).getUint32(
            0,
            true,
          ),
          pc,
        )
      : '';

  const send = (type: 'pause' | 'resume') => controller?.send({ type });

  return (
    <div className='flex min-w-0 flex-col gap-5'>
      {/* worker는 실행 중에 state를 보내지 않는다. 그때의 pc·idle은 resume 순간 값이라 보이지 않는다. */}
      <div className='flex min-h-[4.5rem] flex-col justify-end gap-2.5'>
        {state === undefined ? (
          <StateMark label='시작 상태를 만드는 중' live />
        ) : paused === undefined ? (
          <StateMark label='실행 중' live />
        ) : (
          <>
            <p className='flex items-baseline gap-3'>
              <span className={LOOK.pcLabel}>pc</span>
              <span className={`${LOOK.pcValue} tabular-nums`}>{formatHex(paused.cpu.pc)}</span>
            </p>
            <p className='flex flex-wrap items-center gap-x-4 gap-y-1'>
              {instruction !== '' && <code className={LOOK.instruction}>{instruction}</code>}
              {paused.cpu.idle && <StateMark label='쉬는 중(wfi)' live={false} />}
            </p>
          </>
        )}
      </div>
      <div className='flex flex-wrap items-center gap-2'>
        <Button
          label='멈춤'
          icon='pause'
          size='sm'
          variant='tool'
          disabled={busy}
          onClick={() => send('pause')}
        />
        <Button
          label='한 단계'
          icon='step'
          size='sm'
          variant='tool'
          disabled={busy || paused === undefined}
          onClick={() => controller?.send({ type: 'step', count: 1 })}
        />
        <Button
          label='계속'
          icon='play'
          size='sm'
          variant='tool'
          disabled={busy}
          onClick={() => send('resume')}
        />
        {/* status에는 1초마다 바뀌는 MIPS가 들어 있어 낭독 영역에 넣지 않는다. 실행기 오류만 알린다. */}
        <div role='status' className='basis-full'>
          {notice !== '' && <p className='text-sm font-semibold text-panel-ink'>{notice}</p>}
        </div>
      </div>
    </div>
  );
};

type Props = {
  screenRef: RefObject<HTMLDivElement | null>;
  terminalRef: RefObject<HTMLDivElement | null>;
  controller: EmulatorController | undefined;
  state: MachineView | undefined;
  accesses: readonly DeviceAccess[];
  changed: ReadonlySet<string>;
  tab: InspectTab;
  onTabChange: (tab: InspectTab) => void;
  busy: boolean;
  status: string;
  notice: string;
};

// 화면과 터미널은 탭 밖에 둔다. 탭은 숨은 패널을 그리지 않아서, 안에 두면 탭을 바꿀 때 에뮬레이터가 다시 켜진다.
export const EmulatorColumn = ({
  screenRef,
  terminalRef,
  controller,
  state,
  accesses,
  changed,
  tab,
  onTabChange,
  busy,
  status,
  notice,
}: Props) => {
  const devicesOpen = tab === 'devices';
  useEffect(() => {
    controller?.send({ type: 'trace', enabled: devicesOpen });
  }, [controller, devicesOpen]);

  const items: TabItem<InspectTab>[] = [
    {
      value: 'registers',
      label: TAB_LABELS.registers,
      content:
        state === undefined ? (
          <Muted>시작 상태를 만드는 중이다</Muted>
        ) : !state.paused ? (
          <Muted>멈추면 레지스터가 보인다</Muted>
        ) : (
          <RegisterTable cpu={state.cpu} changed={changed} />
        ),
    },
    {
      value: 'memory',
      label: TAB_LABELS.memory,
      content: <MemoryView controller={controller} state={state} />,
    },
    { value: 'devices', label: TAB_LABELS.devices, content: <DeviceLog accesses={accesses} /> },
  ];

  return (
    <div className='flex flex-col gap-6 p-5 text-panel-ink lg:p-6'>
      <div className={LOOK.run}>
        <RunLine controller={controller} state={state} busy={busy} notice={notice} />
        {/* canvas 크기는 chapter.css의 #screen이 정한다. 비어 있어도 화면으로 읽히게 표면 색을 깐다. */}
        <div ref={screenRef} role='img' aria-label='에뮬레이터 화면' className={LOOK.screen} />
      </div>
      <Tabs
        label='들여다보기'
        items={items}
        value={tab}
        onValueChange={(next) => {
          if (isInspectTab(next)) onTabChange(next);
        }}
      />
      <div className='flex flex-col gap-2'>
        {/* xterm은 열 수만큼만 그리므로 폭을 내용에 맞추고, 좁은 화면에서는 가로로 넘긴다. */}
        <div
          ref={terminalRef}
          className='w-fit max-w-full overflow-x-auto rounded-md bg-black p-2'
        />
        <p className='text-sm text-panel-ink-2'>{status}</p>
      </div>
    </div>
  );
};
