import { describe, expect, test } from 'vitest';
import { render } from 'svelte/server';
import ContentUpdate from './ContentUpdate.svelte';
import { app } from './store.svelte';
import type { Bundle } from './bundle';

const bundle = { app: 'ready-seats', version: 11, date: '2026-12-02', facts: [], changelog: [
  { version: 11, date: '2026-12-02', branch: 'all', changes: ['Rank Study for every branch.'] },
  { version: 10, date: '2026-12-02', branch: 'usmc', changes: ['Drill commands added.', 'Second line.'] },
  { version: 9, date: '2026-11-25', branch: 'navy', changes: ['Navy only.'] },
] } as Bundle;

describe('content update note on Home', () => {
  test('shows the count for the cadet program and links to What changed', () => {
    Object.assign(app, { bundle, seenVersion: 8, profile: { branch: 'usmc' } });
    const { body } = render(ContentUpdate);
    expect(body).toContain('3 changes to Marine Corps JROTC content since you last looked.');
    expect(body).toContain('href="#/settings/changes"');
  });
  test('stays hidden once seen, and on a first visit', () => {
    Object.assign(app, { bundle, seenVersion: 11, profile: { branch: 'usmc' } });
    expect(render(ContentUpdate).body).not.toContain('Study content updated');
    Object.assign(app, { bundle, seenVersion: 0, profile: { branch: 'usmc' } });
    expect(render(ContentUpdate).body).not.toContain('Study content updated');
  });
});
