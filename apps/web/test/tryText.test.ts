import { describe, expect, it } from 'vitest';

import { hintText, tryResult } from '../src/chapter/tryText';

const A2 = 12;
const REGISTER_COUNT = 32;

const view = (pc: number, a2 = 0, paused = true, mepc = 0) => {
  const x = Array.from({ length: REGISTER_COUNT }, () => 0);
  x[A2] = a2;
  const csr = { mstatus: 0, mtvec: 0, mepc, mcause: 0, mie: 0, mip: 0 };
  return { paused, cpu: { pc, x, csr } };
};

describe('hintText', () => {
  it('명령어 하나를 실행하는 동작', () => {
    expect(hintText({ label: 'x', kind: 'step', count: 1 })).toBe(
      '누르면 에뮬레이터가 명령어 하나를 실행한다',
    );
  });

  it('명령어 여럿을 실행하는 동작', () => {
    expect(hintText({ label: 'x', kind: 'step', count: 4 })).toBe(
      '누르면 에뮬레이터가 명령어 4개를 실행한다',
    );
  });

  it('주소까지 실행하는 동작은 8자리 16진수를 쓴다', () => {
    expect(hintText({ label: 'x', kind: 'runTo', address: 0x8000_004c, expect: 'addi' })).toBe(
      '누르면 에뮬레이터가 8000004c에 올 때까지 실행하고 멈춘다',
    );
  });

  it('레지스터를 바꾸는 동작은 ABI 이름과 값을 쓴다', () => {
    expect(hintText({ label: 'x', kind: 'setRegister', target: A2, value: 12_345 })).toBe(
      '누르면 레지스터 a2 값을 12345로 바꾼다',
    );
  });
});

describe('tryResult', () => {
  it('pc가 바뀐 앞뒤를 보인다', () => {
    const action = { label: '명령어 1개 실행', kind: 'step', count: 1 } as const;
    expect(tryResult(action, view(0x8000_0000), view(0x8000_0004))).toEqual({
      label: '명령어 1개 실행',
      name: 'pc',
      value: '80000000 → 80000004',
      changed: [],
    });
  });

  it('pc 밖에 바뀐 레지스터와 CSR은 보이는 이름으로 덧붙인다', () => {
    const action = { label: '명령어 3개 실행', kind: 'step', count: 3 } as const;
    expect(tryResult(action, view(0x8000_0000), view(0x8000_000c, 7, true, 0x8000_0040))).toEqual({
      label: '명령어 3개 실행',
      name: 'pc',
      value: '80000000 → 8000000c',
      changed: ['a2', 'mepc'],
    });
  });

  it('레지스터를 바꾸면 pc 없이 새 값만 보인다', () => {
    const action = {
      label: 'a2를 12345로 고치기',
      kind: 'setRegister',
      target: A2,
      value: 12_345,
    } as const;
    expect(tryResult(action, view(0x8000_0154), view(0x8000_0154, 12_345))).toEqual({
      label: 'a2를 12345로 고치기',
      name: 'a2',
      value: '00003039',
      changed: [],
    });
  });

  it('pc를 바꾸면 pc의 새 값이 보인다', () => {
    const action = {
      label: 'pc 고치기',
      kind: 'setRegister',
      target: 'pc',
      value: 0x8000_0100,
    } as const;
    expect(hintText(action)).toBe('누르면 레지스터 pc 값을 2147483904로 바꾼다');
    expect(tryResult(action, view(0x8000_0000), view(0x8000_0100))).toEqual({
      label: 'pc 고치기',
      name: 'pc',
      value: '80000100',
      changed: [],
    });
  });

  it('표 밖 번호는 x{번호} 이름으로 보인다', () => {
    const action = { label: 'x40 고치기', kind: 'setRegister', target: 40, value: 1 } as const;
    expect(hintText(action)).toBe('누르면 레지스터 x40 값을 1로 바꾼다');
    expect(tryResult(action, view(0x8000_0000), view(0x8000_0000))).toEqual({
      label: 'x40 고치기',
      name: 'x40',
      value: '00000000',
      changed: [],
    });
  });

  it('앞 상태가 멈춘 상태가 아니면 뒤 pc만 보인다', () => {
    const action = {
      label: 'trap_entry까지 실행',
      kind: 'runTo',
      address: 0x8000_004c,
      expect: 'addi',
    } as const;
    const expected = { label: 'trap_entry까지 실행', name: 'pc', value: '8000004c', changed: [] };
    expect(tryResult(action, view(0x8000_0200, 0, false), view(0x8000_004c))).toEqual(expected);
    expect(tryResult(action, undefined, view(0x8000_004c))).toEqual(expected);
  });
});
