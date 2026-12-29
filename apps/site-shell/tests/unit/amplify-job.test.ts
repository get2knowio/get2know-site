/** @jest-environment node */
import { waitUntilLive } from '@/lib/build/amplify-job';

const statuses = (...values: string[]) => {
  const queue = [...values];
  return jest.fn(() => Promise.resolve(queue.length > 1 ? queue.shift() : queue[0]));
};
const sleep = (): Promise<void> => Promise.resolve();

describe('waitUntilLive', () => {
  it('waits for the deployment to succeed', async () => {
    const status = statuses('PENDING', 'RUNNING', 'SUCCEED');
    await waitUntilLive({ status, sleep });
    expect(status).toHaveBeenCalledTimes(3);
  });

  it("counts a started deployment as live when its status can't be read", async () => {
    const warn = jest.fn();
    await waitUntilLive({ status: () => Promise.reject(new Error('AccessDenied')), sleep, warn });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('AccessDenied'));
  });

  it('fails when Amplify does, or never finishes', async () => {
    await expect(waitUntilLive({ status: statuses('RUNNING', 'FAILED'), sleep })).rejects.toThrow('FAILED');
    await expect(waitUntilLive({ status: statuses('RUNNING'), sleep, attempts: 3 })).rejects.toThrow('not finished');
  });
});
