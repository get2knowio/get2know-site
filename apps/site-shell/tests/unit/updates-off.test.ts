/** @jest-environment node */
import { readFileSync } from 'fs';
import path from 'path';

import { describeStatus } from '@/components/admin/SiteStatus';

jest.mock('@payloadcms/ui/elements/Button', () => ({ Button: () => null }));

/** Until launch, a CMS made from the redesign can't change the live site (spec 016, FR-003). */
describe('updates to the live site, switched off', () => {
  it('is how the CMS image is made', () => {
    const dockerfile = readFileSync(path.resolve(__dirname, '../../../../deploy/Dockerfile'), 'utf8');
    const lastStage = dockerfile.slice(dockerfile.lastIndexOf('\nFROM '));
    expect(lastStage).toMatch(/^ENV DISABLE_PUBLISH_PIPELINE=1$/m);
  });

  it('is what the dashboard says, whatever happened before', () => {
    const site = { standing: 'behind', lastLiveAt: null, lastRun: null, stillLive: [], notLiveYet: [] };
    const report = { state: 'idle', stalled: false, runningForMs: null, queued: 0, step: null, site };
    expect(describeStatus({ ...report, updatesOff: true } as never).text).toMatch(/switched off/);
    expect(describeStatus({ ...report, updatesOff: false } as never).text).toMatch(/out of date/);
  });
});
