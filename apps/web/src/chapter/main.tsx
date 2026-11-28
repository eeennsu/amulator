import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import './chapter.css';

import { CHAPTERS } from '../site/chapters';
import { ChapterPage } from './ChapterPage';
import type { ChapterContent } from './types';
import { TextLink } from './ui';

type Loaded = { content: ChapterContent } | { failure: string };

const Notice = ({ children, tone }: { children: string; tone: 'muted' | 'danger' }) => (
  <p className={`p-6 ${tone === 'danger' ? 'text-danger' : 'text-ink-2'}`}>{children}</p>
);

// load가 있는 챕터만 글과 에뮬레이터를 불러온다.
const LoadedChapter = ({ load }: { load: () => Promise<ChapterContent> }) => {
  const [loaded, setLoaded] = useState<Loaded>();

  useEffect(() => {
    let cancelled = false;
    void load().then(
      (content) => {
        if (!cancelled) setLoaded({ content });
      },
      (error: unknown) => {
        if (!cancelled) {
          setLoaded({ failure: error instanceof Error ? error.message : '알 수 없는 오류가 났다' });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [load]);

  if (loaded === undefined) return <Notice tone='muted'>불러오는 중</Notice>;
  if ('failure' in loaded) {
    return (
      <Notice tone='danger'>{`챕터를 불러오지 못했다: ${loaded.failure}. 새로 고쳐 다시 연다.`}</Notice>
    );
  }
  return <ChapterPage content={loaded.content} />;
};

const ChapterRoute = () => {
  const n = new URLSearchParams(window.location.search).get('n');
  const chapter = CHAPTERS.find((entry) => String(entry.number) === n);

  return (
    <>
      {/* 화면 끝까지 쓰는 머리 띠다. 장 제목이 이 화면에서 가장 큰 글자다. */}
      <header className='flex flex-col gap-2 border-b border-line px-5 pt-5 pb-6 lg:px-8 lg:pt-6'>
        <TextLink label='목차' href='./' />
        <h1 className='text-[2rem] leading-tight font-bold tracking-[-0.02em] text-ink lg:text-[2.5rem]'>
          {chapter === undefined ? '없는 챕터다' : `${chapter.number}장 ${chapter.title}`}
        </h1>
      </header>
      {chapter !== undefined &&
        (chapter.load === undefined ? (
          <Notice tone='muted'>준비 중</Notice>
        ) : (
          <LoadedChapter load={chapter.load} />
        ))}
    </>
  );
};

const root = document.getElementById('root');
if (root === null) throw new Error('#root 요소를 찾을 수 없다');

createRoot(root).render(
  <StrictMode>
    <ChapterRoute />
  </StrictMode>,
);
