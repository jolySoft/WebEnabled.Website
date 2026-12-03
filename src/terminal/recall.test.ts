import { describe, expect, it } from 'vitest';
import { emptyRecall, newer, older, remember, type Recall } from './recall.ts';

const typed = (...inputs: string[]) => inputs.reduce<Recall>(remember, emptyRecall);

describe('recall', () => {
  it('walks back through commands with older, and forward with newer', () => {
    let recall = typed('about', 'cv', 'contact');
    const steps: string[] = [];
    // The prompt passes whatever it is showing: first the draft, then each recalled entry.
    for (let i = 0; i < 4; i++) {
      const step = older(recall, steps.at(-1) ?? 'draft');
      recall = step.recall;
      steps.push(step.text);
    }
    for (let i = 0; i < 4; i++) {
      const step = newer(recall, steps.at(-1) ?? '');
      recall = step.recall;
      steps.push(step.text);
    }

    expect(steps).toEqual(['contact', 'cv', 'about', 'about', 'cv', 'contact', 'draft', 'draft']);
  });

  it('keeps blank input and repeats of the last command out, trimmed', () => {
    expect(typed('about', '  about ', '', '  ', 'cv ', 'about').entries).toEqual([
      'about',
      'cv',
      'about',
    ]);
  });

  it('starts again from the newest after a command runs', () => {
    let recall = typed('about', 'cv');
    recall = older(older(recall, '').recall, '').recall;
    recall = remember(recall, 'contact');

    expect(older(recall, '').text).toBe('contact');
  });

  it('does nothing with no history', () => {
    expect(older(emptyRecall, 'typed').text).toBe('typed');
    expect(newer(emptyRecall, 'typed').text).toBe('typed');
  });

  it('keeps edits to a recalled command while walking the history', () => {
    const recall = typed('about', 'cv');
    let step = older(recall, '');
    expect(step.text).toBe('cv');
    step = older(step.recall, 'cv --d');
    expect(step.text).toBe('about');
    step = newer(step.recall, 'about');

    expect(step.text).toBe('cv --d');
  });
});
