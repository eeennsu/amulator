import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

// 챕터 화면 전용 기본 부품이다. DS 대신 이 파일과 chapter.css의 역할 색만 쓴다.

const ICON_PATHS = {
  'arrow-left': 'M19 12H5m7 7-7-7 7-7',
  'arrow-right': 'M5 12h14m-7-7 7 7-7 7',
  'rotate-ccw': 'M3 12a9 9 0 1 0 2.64-6.36L3 8m0-5v5h5',
  'chevron-down': 'm6 9 6 6 6-6',
  'check': 'M20 6 9 17l-5-5',
  'pause': 'M8 5v14m8-14v14',
  'step': 'M6 5l9 7-9 7zM18 5v14',
  'play': 'M7 5l12 7-12 7z',
} as const;

export type IconName = keyof typeof ICON_PATHS;

export const Icon = ({ name, className = 'size-4' }: { name: IconName; className?: string }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={1.75}
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
    className={`shrink-0 ${className}`}
  >
    <path d={ICON_PATHS[name]} />
  </svg>
);

const BUTTON_VARIANTS = {
  primary: 'bg-accent text-on-accent font-semibold hover:bg-accent/90',
  secondary: 'border border-line bg-ground text-ink hover:bg-sunk',
  ghost: 'text-ink-2 hover:bg-sunk hover:text-ink',
  // 계기판 위의 도구 버튼이다.
  tool: 'border border-panel-line bg-panel-2 text-panel-ink hover:border-panel-ink-2',
} as const;

const BUTTON_SIZES = {
  md: 'h-10 gap-2 px-4 text-[0.9375rem]',
  sm: 'h-8 gap-1.5 px-3 text-sm',
} as const;

type ButtonProps = {
  label: string;
  variant?: keyof typeof BUTTON_VARIANTS;
  size?: keyof typeof BUTTON_SIZES;
  icon?: IconName;
  // 아이콘을 글자 뒤에 둔다. 다음 단계처럼 앞으로 가는 동작이다.
  trailing?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

export const Button = ({
  label,
  variant = 'secondary',
  size = 'md',
  icon,
  trailing = false,
  disabled = false,
  onClick,
}: ButtonProps) => (
  <button
    type='button'
    disabled={disabled}
    onClick={onClick}
    className={`inline-flex shrink-0 items-center justify-center rounded-md whitespace-nowrap ${BUTTON_SIZES[size]} ${BUTTON_VARIANTS[variant]} transition-[background-color,border-color,color] [-webkit-tap-highlight-color:transparent] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 disabled:active:translate-y-0`}
  >
    {icon !== undefined && !trailing && <Icon name={icon} />}
    {label}
    {icon !== undefined && trailing && <Icon name={icon} />}
  </button>
);

export const TextLink = ({ label, href }: { label: string; href: string }) => (
  <a
    href={href}
    className='inline-flex items-center gap-1.5 rounded-sm text-sm text-ink-2 underline-offset-4 hover:text-ink hover:underline'
  >
    <Icon name='arrow-left' />
    {label}
  </a>
);

export type TabItem<T extends string> = { value: T; label: string; content: ReactNode };

type TabsProps<T extends string> = {
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onValueChange: (value: T) => void;
};

// 화살표로 탭을 옮기면 바로 그 탭을 연다. 숨은 패널은 그리지 않는다.
export const Tabs = <T extends string>({ label, items, value, onValueChange }: TabsProps<T>) => {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const active = items.find((item) => item.value === value);

  const onKeyDown = (event: KeyboardEvent) => {
    const index = items.findIndex((item) => item.value === value);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const target =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : step === undefined
            ? undefined
            : (index + step + items.length) % items.length;
    const next = target === undefined ? undefined : items[target];
    if (next === undefined) return;
    event.preventDefault();
    onValueChange(next.value);
    listRef.current?.querySelector<HTMLElement>(`[data-value="${next.value}"]`)?.focus();
  };

  return (
    <div>
      <div
        ref={listRef}
        role='tablist'
        aria-label={label}
        className='flex gap-1 border-b border-panel-line px-1'
      >
        {items.map((item) => {
          const selected = item.value === value;
          return (
            <button
              key={item.value}
              type='button'
              role='tab'
              id={`${id}-tab-${item.value}`}
              data-value={item.value}
              aria-selected={selected}
              aria-controls={`${id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onValueChange(item.value)}
              onKeyDown={onKeyDown}
              className='-mb-px border-b-2 border-transparent px-3 py-2.5 text-sm whitespace-nowrap text-panel-ink-2 transition-colors hover:text-panel-ink aria-selected:border-pc aria-selected:text-panel-ink'
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {active !== undefined && (
        <div
          role='tabpanel'
          id={`${id}-panel`}
          aria-labelledby={`${id}-tab-${active.value}`}
          tabIndex={0}
          className='pt-4'
        >
          {active.content}
        </div>
      )}
    </div>
  );
};

export type Column = { label: string; align?: 'end' };

type DataTableProps = {
  label: string;
  columns: readonly Column[];
  rows: readonly ReactNode[][];
  // 칸 위에 표지를 띄우는 표는 줄 높이를 넉넉히 둔다.
  roomy?: boolean;
};

// 값은 고정폭 숫자로 줄을 맞춘다. 표 이름은 탭 이름과 같아서 화면에는 숨긴다.
export const DataTable = ({ label, columns, rows, roomy = false }: DataTableProps) => {
  const cell = roomy ? 'px-3 pt-5 pb-2' : 'px-3 py-1.5';
  return (
    <div className='max-w-full overflow-x-auto'>
      <table className='w-full border-collapse font-mono text-[0.8125rem] tabular-nums'>
        <caption className='sr-only'>{label}</caption>
        <thead>
          <tr className='border-b border-panel-line'>
            {columns.map((column, index) => (
              <th
                key={index}
                scope='col'
                className={`px-3 py-1.5 font-sans text-xs font-medium text-panel-ink-2 ${column.align === 'end' ? 'text-end' : 'text-start'}`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, row) => (
            <tr key={row} className='border-b border-panel-line/70 last:border-b-0'>
              {cells.map((content, index) => (
                <td
                  key={index}
                  className={`${cell} whitespace-nowrap text-panel-ink ${columns[index]?.align === 'end' ? 'text-end' : 'text-start'}`}
                >
                  {content}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// 탭 안의 빈 상태·대기 문구다.
export const Muted = ({ children }: { children: string }) => (
  <p className='py-2 text-sm text-panel-ink-2'>{children}</p>
);

type DisclosureProps = { label: string; children?: ReactNode; className?: string };

// 네이티브 details라서 키보드와 낭독기가 그대로 동작한다.
export const Disclosure = ({ label, children, className = '' }: DisclosureProps) => (
  <details className={`ch-disclosure group ${className}`}>
    <summary className='flex cursor-pointer items-center justify-between gap-3 rounded-sm py-3 text-start text-[0.9375rem] font-medium text-ink hover:text-ink-2'>
      {label}
      <span className='ch-chevron inline-flex text-ink-2'>
        <Icon name='chevron-down' />
      </span>
    </summary>
    <div className='pb-4'>{children}</div>
  </details>
);
