import { describe, expect, test } from 'vitest';
import { newer, parseVersion, pickUpdate } from './update';

const url = (v: string) => `https://github.com/FerraroGage/cadet-compass/releases/download/v${v}/cadet-compass-${v}.apk`;
const rel = (v: string, extra: object = {}) => ({ tag_name: `v${v}`, assets: [{ name: `cadet-compass-${v}.apk`, browser_download_url: url(v), size: 9 }], ...extra });

describe('app updates', () => {
  test('versions compare by number, not as text', () => {
    expect(newer(parseVersion('v0.10.0')!, parseVersion('0.9.9')!)).toBe(true);
    expect(newer(parseVersion('1.0.0')!, parseVersion('1.0.0')!)).toBe(false);
    expect(parseVersion('test-41')).toBeNull();
    expect(parseVersion('dev')).toBeNull();
  });
  test('offers only a newer, published release', () => {
    expect(pickUpdate(rel('0.11.0'), '0.10.1')).toEqual({ version: '0.11.0', url: url('0.11.0'), size: 9, current: '0.10.1' });
    expect(pickUpdate(rel('0.10.1'), '0.10.1')).toBeNull();
    expect(pickUpdate(rel('0.9.0'), '0.10.1')).toBeNull();
    expect(pickUpdate(rel('0.11.0', { prerelease: true }), '0.10.1')).toBeNull();
    expect(pickUpdate(rel('0.11.0'), 'test-12')).toBeNull(); // test builds are not updated
  });
  test('the file must come from this repository’s releases', () => {
    const bad = { tag_name: 'v0.11.0', assets: [{ name: 'cadet-compass.apk', browser_download_url: 'https://example.com/cadet-compass.apk' }] };
    expect(pickUpdate(bad, '0.10.1')).toBeNull();
    expect(pickUpdate({ tag_name: 'v0.11.0', assets: [] }, '0.10.1')).toBeNull();
  });
});
