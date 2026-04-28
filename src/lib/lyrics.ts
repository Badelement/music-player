export type TimedLyricLine = {
  time: number;
  text: string;
};

export type ParsedLyrics =
  | { type: 'timed'; lines: TimedLyricLine[] }
  | { type: 'plain'; lines: string[] };

const TIMESTAMP_PATTERN = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

const parseTimestamp = (minutes: string, seconds: string, fraction?: string) => {
  const baseSeconds = Number(minutes) * 60 + Number(seconds);

  if (!fraction) {
    return baseSeconds;
  }

  const normalizedFraction = fraction.padEnd(3, '0').slice(0, 3);
  return baseSeconds + Number(normalizedFraction) / 1000;
};

export const parseLyrics = (lyrics: string): ParsedLyrics => {
  const normalizedLyrics = lyrics.replace(/\r\n/g, '\n').trim();

  if (!normalizedLyrics) {
    return { type: 'plain', lines: [] };
  }

  const timedLines: TimedLyricLine[] = [];
  const sourceLines = normalizedLyrics.split('\n');

  for (const line of sourceLines) {
    const timestamps = [...line.matchAll(TIMESTAMP_PATTERN)];

    if (timestamps.length === 0) {
      continue;
    }

    const text = line.replace(TIMESTAMP_PATTERN, '').trim() || '...';

    for (const match of timestamps) {
      timedLines.push({
        time: parseTimestamp(match[1], match[2], match[3]),
        text,
      });
    }
  }

  if (timedLines.length > 0) {
    return {
      type: 'timed',
      lines: timedLines.sort((a, b) => a.time - b.time),
    };
  }

  return {
    type: 'plain',
    lines: normalizedLyrics.split('\n'),
  };
};

export const getActiveLyricIndex = (lines: TimedLyricLine[], currentTime: number) => {
  if (lines.length === 0) {
    return -1;
  }

  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (currentTime >= lines[index].time) {
      return index;
    }
  }

  return 0;
};
