import { qrShape } from "./qr-matrix";

describe("qrShape", () => {
  const link = "https://ahmedk282005.github.io/uni-radar/app/?join=K7QX3M";

  it("makes a square code of a valid QR size", () => {
    const { size } = qrShape(link);
    // QR versions grow in steps of 4 modules, from 21.
    expect((size - 21) % 4).toBe(0);
    expect(size).toBeLessThanOrEqual(41);
  });

  it("draws the finder square in the top-left corner", () => {
    const { runs } = qrShape(link);
    // Row 0 and row 6 of a finder pattern are 7 dark modules in a row.
    expect(runs).toContainEqual({ row: 0, start: 0, length: 7 });
    expect(runs).toContainEqual({ row: 6, start: 0, length: 7 });
    // Row 1 is dark, light ×5, dark.
    expect(runs).toContainEqual({ row: 1, start: 0, length: 1 });
    expect(runs).toContainEqual({ row: 1, start: 6, length: 1 });
  });

  it("keeps runs inside the code and never touching each other", () => {
    const { size, runs } = qrShape(link);
    for (const run of runs) {
      expect(run.start + run.length).toBeLessThanOrEqual(size);
    }
    const sameRow = runs.filter((run) => run.row === 10);
    for (let i = 1; i < sameRow.length; i++) {
      expect(sameRow[i].start).toBeGreaterThan(sameRow[i - 1].start + sameRow[i - 1].length);
    }
  });
});
