import { Box, Button, Card, Icon, Stack, Tabs, Text, type TabItem } from '@eeennsu/web';
import { useEffect, type RefObject } from 'react';

import type { DeviceAccess } from '@amulator/core/bus';
import { disassemble } from '@amulator/core/cpu/disassemble';

import type { EmulatorController } from '../emulator/mountEmulator';
import type { MachineView } from '../messages';
import { DeviceLog } from './DeviceLog';
import { BYTE_HEX_WIDTH, formatHex } from './format';
import { MemoryView } from './MemoryView';
import { RegisterTable } from './RegisterTable';
import type { InspectTab } from './types';
import { usePeek } from './usePeek';

const INSTRUCTION_BYTES = 4;
const TAB_LABELS: Record<InspectTab, string> = {
  registers: '레지스터',
  memory: '메모리',
  devices: '장치 기록',
};
// pc 값 아래 뜻 한 줄이다. 1단계 본문의 "pc 레지스터에 다음에 할 일의 주소가 들어 있고"에서 골랐다.
const PC_MEANING = '다음에 할 일의 주소';

const isInspectTab = (value: string): value is InspectTab => Object.hasOwn(TAB_LABELS, value);

type RunHeadProps = {
  controller: EmulatorController | undefined;
  state: MachineView | undefined;
  busy: boolean;
};

// 패널 머리다. 큰 pc 값 아래에 pc가 가리키는 4바이트와 그 역어셈블을 잇는다(pc → 메모리 4바이트 → 명령어).
const RunHead = ({ controller, state, busy }: RunHeadProps) => {
  const paused = state !== undefined && state.paused ? state : undefined;
  const pc = paused?.cpu.pc ?? 0;
  const peek = usePeek(controller, paused, pc, INSTRUCTION_BYTES);
  // 읽는 중이거나 읽지 못하면 4바이트·역어셈블 줄을 비운다.
  const bytes =
    peek.status === 'ready' && peek.bytes.length >= INSTRUCTION_BYTES ? peek.bytes : undefined;
  const instruction =
    bytes === undefined
      ? ''
      : disassemble(
          new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true),
          pc,
        );

  const send = (type: 'pause' | 'resume') => controller?.send({ type });

  return (
    <Stack className='gap-4'>
      {/* worker는 실행 중에 state를 보내지 않는다. 그때의 pc·idle은 resume 순간 값이라 보이지 않는다. */}
      {paused === undefined ? (
        <Stack className='gap-1'>
          <Text size='sm' tone='muted' className='font-mono'>
            pc
          </Text>
          <Text size='xl' tone='muted'>
            {state === undefined ? '시작 상태를 만드는 중' : '실행 중'}
          </Text>
        </Stack>
      ) : (
        <Stack className='gap-2'>
          <Stack className='gap-1'>
            <Stack direction='row' align='end' className='gap-2'>
              <Text size='lg' tone='muted' className='font-mono'>
                pc
              </Text>
              <Text size='3xl' className='font-mono tabular-nums'>
                {formatHex(paused.cpu.pc)}
              </Text>
            </Stack>
            <Text size='sm' tone='muted'>
              {PC_MEANING}
            </Text>
          </Stack>
          <Stack direction='row' align='center' wrap className='min-h-8 gap-x-3 gap-y-1'>
            {bytes !== undefined && (
              <>
                <Text size='md' tone='brand' className='font-mono font-semibold'>
                  {Array.from(bytes.subarray(0, INSTRUCTION_BYTES), (byte) =>
                    formatHex(byte, BYTE_HEX_WIDTH),
                  ).join(' ')}
                </Text>
                <Icon name='arrow-right' size='sm' tone='muted' />
                <Text size='lg' className='font-mono'>
                  {instruction}
                </Text>
              </>
            )}
            {paused.cpu.idle && (
              <Text size='sm' tone='warning'>
                쉬는 중(wfi)
              </Text>
            )}
          </Stack>
        </Stack>
      )}
      <Stack direction='row' align='center' wrap className='gap-2'>
        <Button
          label='멈춤'
          size='sm'
          variant='secondary'
          disabled={busy}
          onClick={() => send('pause')}
        />
        <Button
          label='한 단계'
          size='sm'
          variant='secondary'
          disabled={busy || paused === undefined}
          onClick={() => controller?.send({ type: 'step', count: 1 })}
        />
        <Button
          label='계속'
          size='sm'
          variant='secondary'
          disabled={busy}
          onClick={() => send('resume')}
        />
      </Stack>
    </Stack>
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

// 화면과 터미널은 Tabs 밖에 둔다. DS Tabs는 숨은 패널을 마운트하지 않아서, 안에 두면 탭을 바꿀 때 에뮬레이터가 다시 켜진다.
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

  const items: TabItem[] = [
    {
      value: 'registers',
      label: TAB_LABELS.registers,
      content:
        state === undefined ? (
          <Text tone='muted'>시작 상태를 만드는 중이다</Text>
        ) : !state.paused ? (
          <Text tone='muted'>멈추면 레지스터가 보인다</Text>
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
    <Card className='p-4'>
      <Stack className='gap-4'>
        {/* 낭독 영역은 늘 두되, 비었을 때 버튼 줄과 탭 사이에 간격이 하나 더 생기지 않게 버튼 줄과 한 덩어리로 묶는다. */}
        <Box>
          <RunHead controller={controller} state={state} busy={busy} />
          {/* status에는 1초마다 바뀌는 MIPS가 들어 있어 낭독 영역에 넣지 않는다. 실행기 오류만 알린다. */}
          <div role='status'>
            {notice !== '' && (
              <Text size='sm' tone='danger' className='mt-2 block'>
                {notice}
              </Text>
            )}
          </div>
        </Box>
        <Tabs
          label='들여다보기'
          items={items}
          value={tab}
          onValueChange={(next) => {
            if (isInspectTab(next)) onTabChange(next);
          }}
        />
        <Box className='border-t border-border pt-4'>
          <Stack className='gap-2'>
            {/* 2장은 화면(framebuffer)을 쓰지 않아 화면 칸을 터미널 옆 작은 칸(64x96, 320x480과 같은 비율)으로 낮춘다.
                둘 다 늘 마운트해 둔다. 터미널은 4단계에서 uptime 숫자가 바뀌는 것을 보여 준다. */}
            {/* 비어 있는 동안에도 무엇인지 알 수 있게 칸마다 이름표를 단다. 화면 칸 이름은 aria-label과 같은 낱말이라 낭독에서는 숨긴다. */}
            <Stack direction='row' align='start' className='gap-3'>
              <Stack className='min-w-0 flex-1 gap-1'>
                <Text size='sm' tone='muted'>
                  터미널
                </Text>
                {/* xterm은 열 수만큼만 그리므로 좁은 칸에서는 가로로 넘긴다. */}
                <div ref={terminalRef} className='overflow-x-auto rounded-md' />
              </Stack>
              <Stack className='shrink-0 gap-1'>
                <span aria-hidden='true' className='text-sm text-fg-muted'>
                  화면
                </span>
                {/* 칸 바탕은 canvas가 첫 프레임을 그리기 전까지만 보인다. 그 뒤 색은 게스트가 그린 프레임이다. */}
                <div
                  ref={screenRef}
                  role='img'
                  aria-label='에뮬레이터 화면'
                  className='relative h-24 w-16 overflow-hidden rounded-md bg-surface-muted'
                />
              </Stack>
            </Stack>
            <Text size='sm' tone='muted'>
              {status}
            </Text>
          </Stack>
        </Box>
      </Stack>
    </Card>
  );
};
