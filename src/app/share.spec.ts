import { decodeShare, encodeShare } from './share';
import { parse, SAMPLE, toData, toText } from './plan';

describe('share', () => {
  it('überträgt einen Plan verlustfrei und URL-tauglich', async () => {
    const data = {
      projectStart: '2026-12-01',
      workdaysOnly: true,
      plan: parse(SAMPLE).map(toData),
    };
    const code = await encodeShare(data);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(code.length).toBeLessThan(JSON.stringify(data).length); // komprimiert
    const back = (await decodeShare(code)) as typeof data;
    expect(back).toEqual(data);
    expect(toText(back.plan)).toBe(SAMPLE);
  });

  it('meldet kaputte Links', async () => {
    await expect(decodeShare('kaputt')).rejects.toThrow();
  });
});
