import { Badge, Card, Link, Stack, Text } from '@eeennsu/web';

import { CHAPTERS, type ChapterEntry } from './chapters';

// 링크는 상대경로다. Pages 하위 경로에서도 깨지지 않는다.
const ChapterItem = ({ chapter }: { chapter: ChapterEntry }) => {
  const heading = `${chapter.number}장 ${chapter.title}`;
  return (
    <Card className='p-4'>
      <Stack className='gap-2'>
        {chapter.status === 'soon' ? (
          <Text heading='2' size='lg' tone='muted'>
            {heading}
          </Text>
        ) : (
          <h2>
            <Link label={heading} href={`chapter.html?n=${chapter.number}`} size='lg' />
          </h2>
        )}
        <Text size='sm'>{chapter.summary}</Text>
        {chapter.status === 'soon' && (
          <Text size='sm' tone='muted'>
            준비 중
          </Text>
        )}
        {chapter.status === 'review' && <Badge variant='secondary'>검수 중</Badge>}
      </Stack>
    </Card>
  );
};

export const SiteHome = () => (
  <Stack className='mx-auto max-w-3xl gap-6 p-4 lg:p-8'>
    <Text heading='1' size='2xl'>
      amulator
    </Text>
    <Stack className='gap-4'>
      {CHAPTERS.map((chapter) => (
        <ChapterItem key={chapter.number} chapter={chapter} />
      ))}
    </Stack>
    <Link label='에뮬레이터 열기' href='emulator.html' className='self-start' />
  </Stack>
);
