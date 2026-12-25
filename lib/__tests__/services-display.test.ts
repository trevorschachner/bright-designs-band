import { describe, expect, it } from 'vitest';
import {
  fillTemplate,
  firstSentences,
  quoteSentences,
  parseInline,
  splitHighlight,
} from '@/lib/services-display';
import { servicesContent as copy } from '@/lib/content/services';
import { testimonials } from '@/lib/data/testimonials';

describe('services display helpers', () => {
  it('parses emphasis and links, leaving stray markers literal', () => {
    expect(parseInline('See the [process sheet](#process) **now**. a ** b [x]')).toEqual([
      { kind: 'text', text: 'See the ' },
      { kind: 'link', text: 'process sheet', href: '#process' },
      { kind: 'text', text: ' ' },
      { kind: 'em', text: 'now' },
      { kind: 'text', text: '. a ** b [x]' },
    ]);
    expect(parseInline('plain')).toEqual([{ kind: 'text', text: 'plain' }]);
  });

  it('takes the first n sentences', () => {
    const t = 'One thing! Two things. Three? Four.';
    expect(firstSentences(t, 1)).toBe('One thing!');
    expect(firstSentences(t, 2)).toBe('One thing! Two things.');
    expect(firstSentences(t, 9)).toBe(t);
    expect(firstSentences('no stop at all', 1)).toBe('no stop at all');
    expect(quoteSentences(t, 2, 1)).toBe('Three?');
    expect(quoteSentences(t, 3, 5)).toBe('Four.');
  });

  it('splits around a highlight, or returns null', () => {
    expect(splitHighlight('a big win here', 'big win')).toEqual({ before: 'a ', mark: 'big win', after: ' here' });
    expect(splitHighlight('a big win', 'loss')).toBeNull();
    expect(splitHighlight('a', '')).toBeNull();
  });

  it('fills templates', () => {
    expect(fillTemplate('{title} show art', { title: 'Ignite' })).toBe('Ignite show art');
    expect(fillTemplate('{nope}', {})).toBe('{nope}');
  });

});

describe('services content', () => {
  const showRefs = copy.music.paths.map(path => path.show);

  it('only references shows that are listed', () => {
    for (const slug of showRefs) expect(copy.shows[slug], slug).toBeDefined();
  });

  it('quotes testimonials that exist, with highlights inside the quoted text', () => {
    for (const q of copy.testimonials.quotes) {
      const t = testimonials.find((x) => x.author === q.author);
      expect(t, q.author).toBeDefined();
      expect(quoteSentences(t!.content, q.from ?? 0, q.sentences)).toContain(q.highlight);
    }
  });

  const serviceIds = [...copy.music.paths.map((w) => w.id), ...copy.visual.rows.map((r) => r.id), copy.coordination.id, copy.judging.id];

  it('gives every service a unique anchor', () => {
    expect(new Set(serviceIds).size).toBe(serviceIds.length);
  });

  it('keeps the delivery milestones and separates catalog music from drill', () => {
    expect(copy.hero.body).toContain('music before summer and drill before Labor Day');
    expect(copy.music.paths.find(path => path.id === 'resale')?.summary).toContain('Drill is separate');
  });
});
