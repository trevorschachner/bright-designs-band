import { describe, expect, it } from 'vitest';
import {
  firstSentence,
  initials,
  parseEmphasis,
  schoolPlace,
  sentenceAt,
  shortSchoolName,
  splitRole,
} from '@/lib/about-display';
import { team } from '@/lib/data/team';
import { testimonials } from '@/lib/data/testimonials';
import { aboutContent } from '@/lib/content/about';

describe('about display helpers', () => {
  it('builds two-letter initials from first and last name', () => {
    expect(initials('Mark Shelton')).toBe('MS');
    expect(initials('Mary Ann de la Cruz')).toBe('MC');
    expect(initials('Cher')).toBe('C');
  });

  it('splits a role into title and crafts', () => {
    expect(splitRole('Co-Founder & CEO · Arranger, Visual Designer, Educator')).toEqual({
      title: 'Co-Founder & CEO',
      crafts: ['Arranger', 'Visual Designer', 'Educator'],
    });
    expect(splitRole('Business Development · Drill Writer')).toEqual({
      title: 'Business Development',
      crafts: ['Drill Writer'],
    });
    expect(splitRole('Drill Writer')).toEqual({ title: 'Drill Writer', crafts: [] });
  });

  it('shortens school names and drops a city the name already says', () => {
    expect(shortSchoolName('Byrnes High School Winter Guard')).toBe('Byrnes HS Winter Guard');
    expect(schoolPlace('Clinton High School', 'Clinton, SC')).toBe('SC');
    expect(schoolPlace('Dreher High School', 'Columbia, SC')).toBe('Columbia, SC');
  });

  it('takes the first sentence', () => {
    expect(firstSentence('One, two. Three.')).toBe('One, two.');
    expect(firstSentence('No end')).toBe('No end');
  });

  it('parses **emphasis**', () => {
    expect(parseEmphasis('a **b** c')).toEqual([
      { text: 'a ', emphasis: false },
      { text: 'b', emphasis: true },
      { text: ' c', emphasis: false },
    ]);
    expect(parseEmphasis('plain')).toEqual([{ text: 'plain', emphasis: false }]);
  });
});

describe('about content', () => {
  it('quotes testimonials that exist, one sentence each', () => {
    expect(aboutContent.pullQuotes.length).toBeGreaterThan(1);
    for (const pick of aboutContent.pullQuotes) {
      const testimonial = testimonials.find((t) => t.author === pick.author);
      expect(testimonial, pick.author).toBeDefined();
      const sentence = sentenceAt(testimonial!.content, pick.sentence);
      expect(sentence).not.toBe(testimonial!.content);
      expect(testimonial!.content).toContain(sentence);
    }
  });

  it('picks a sentence by position', () => {
    expect(sentenceAt('One. Two! Three?', 1)).toBe('Two!');
    expect(sentenceAt('One. Two.', 5)).toBe('One. Two.');
  });

  it('gives every team member a role title and a bio', () => {
    for (const member of team) {
      expect(splitRole(member.role).title).not.toBe('');
      expect(member.bio.length).toBeGreaterThan(0);
    }
  });
});
