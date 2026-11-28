type Props = {
  on: boolean;
  // changed는 방금 바뀐 값(호박색), pc는 pc가 가리키는 명령어(청록)다.
  tone: 'changed' | 'pc';
  // 화면 낭독기가 강조된 이유를 읽는다. 예: 바뀜. 이어진 강조에서는 첫 칸에만 준다.
  // pc 힌트는 강조 위에 표지로도 보인다. 표를 쓰는 쪽이 줄 위 여백을 둔다.
  hint?: string;
  children: string;
};

// 음수 바깥 여백으로 칩의 안쪽 여백을 상쇄해 고정폭 열이 어긋나지 않게 한다.
const TONES = {
  changed: '-mx-1 bg-changed-soft px-1 text-changed',
  pc: '-mx-1 bg-pc-soft px-1 text-pc',
} as const;

export const Emphasis = ({ on, tone, hint, children }: Props) =>
  on ? (
    <strong className={`relative rounded-[3px] font-semibold ${TONES[tone]}`}>
      {children}
      {hint !== undefined && tone === 'pc' && (
        <span
          aria-hidden='true'
          className='absolute bottom-full left-1 mb-1 font-mono text-[0.6875rem] leading-none text-pc'
        >
          {hint}
        </span>
      )}
      {hint !== undefined && <span className='sr-only'>{`(${hint})`}</span>}
    </strong>
  ) : (
    <>{children}</>
  );
