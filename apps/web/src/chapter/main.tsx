import { Icon, Link, Stack, Text } from '@eeennsu/web';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import '../site/site.css';

import { CHAPTERS } from '../site/chapters';
import { ChapterPage } from './ChapterPage';
import type { ChapterContent } from './types';

type Loaded = { content: ChapterContent } | { failure: string };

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

  if (loaded === undefined) return <Text tone='muted'>불러오는 중</Text>;
  if ('failure' in loaded) {
    return (
      <Text tone='danger'>{`챕터를 불러오지 못했다: ${loaded.failure}. 새로 고쳐 다시 연다.`}</Text>
    );
  }
  return <ChapterPage content={loaded.content} />;
};

const ChapterRoute = () => {
  const n = new URLSearchParams(window.location.search).get('n');
  const chapter = CHAPTERS.find((entry) => String(entry.number) === n);

  // 장 이름은 목차 다음의 빵부스러기 길로 낮춘다. 가장 큰 글자는 지금 단계 제목이다.
  // 폭은 7xl보다 넓게 둔다. 1440 화면에서 오른쪽 패널에 메모리 16바이트 한 줄이 넘치지 않고 들어간다.
  return (
    <Stack className='mx-auto w-full max-w-screen-2xl gap-6 p-4 lg:px-8 lg:py-6'>
      <Stack direction='row' align='center' className='gap-2'>
        <Link label='목차' href='./' size='sm' />
        <Icon name='chevron-right' size='sm' tone='muted' />
        <Text heading='1' size='sm' tone='muted' className='font-semibold'>
          {chapter === undefined ? '없는 챕터다' : `${chapter.number}장 ${chapter.title}`}
        </Text>
      </Stack>
      {chapter !== undefined &&
        (chapter.load === undefined ? <Text>준비 중</Text> : <LoadedChapter load={chapter.load} />)}
    </Stack>
  );
};

const root = document.getElementById('root');
if (root === null) throw new Error('#root 요소를 찾을 수 없다');

createRoot(root).render(
  <StrictMode>
    <ChapterRoute />
  </StrictMode>,
);
