self.onmessage = ({ data: cells }: MessageEvent<number[]>) => {
  const box = (i: number) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
  self.postMessage(
    cells.map((v, i) => {
      if (v) return [];
      const used = new Set(
        cells.filter(
          (_, j) =>
            j % 9 === i % 9 ||
            Math.floor(j / 9) === Math.floor(i / 9) ||
            box(j) === box(i),
        ),
      );
      return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !used.has(n));
    }),
  );
};
export {};
