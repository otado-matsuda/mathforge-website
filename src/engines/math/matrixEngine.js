const isFiniteMatrix = (matrix) => matrix.every((row) => row.every((value) => Number.isFinite(value)));

export function parseMatrix(source) {
  let value;
  try { value = JSON.parse(String(source)); } catch { throw new Error('format'); }
  if (!Array.isArray(value) || !value.length || !value.every(Array.isArray)) throw new Error('format');
  const width = value[0].length;
  if (!width || !value.every((row) => row.length === width)) throw new Error('shape');
  if (!value.every((row) => row.every((cell) => typeof cell === 'number'))) throw new Error('number');
  if (value.length > 10 || width > 10) throw new Error('size');
  if (!isFiniteMatrix(value)) throw new Error('number');
  return value;
}

const sameShape = (a, b) => a.length === b.length && a[0].length === b[0].length;

export function transposeMatrix(a) {
  return a[0].map((_, col) => a.map((row) => row[col]));
}

export function addMatrices(a, b, sign = 1) {
  if (!sameShape(a, b)) throw new Error('shape');
  return a.map((row, i) => row.map((value, j) => value + sign * b[i][j]));
}

export function multiplyMatrices(a, b) {
  if (a[0].length !== b.length) throw new Error('shape');
  return a.map((row) => b[0].map((_, col) =>
    row.reduce((sum, value, k) => sum + value * b[k][col], 0)
  ));
}

export function determinantMatrix(input) {
  if (input.length !== input[0].length) throw new Error('square');
  const a = input.map((row) => [...row]);
  let determinant = 1;
  for (let col = 0; col < a.length; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < a.length; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-12) return 0;
    if (pivot !== col) { [a[pivot], a[col]] = [a[col], a[pivot]]; determinant *= -1; }
    const value = a[col][col];
    determinant *= value;
    for (let row = col + 1; row < a.length; row += 1) {
      const factor = a[row][col] / value;
      for (let j = col + 1; j < a.length; j += 1) a[row][j] -= factor * a[col][j];
    }
  }
  return determinant;
}

export function inverseMatrix(input) {
  if (input.length !== input[0].length) throw new Error('square');
  const n = input.length;
  const a = input.map((row, i) => [...row, ...row.map((_, j) => i === j ? 1 : 0)]);
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-12) throw new Error('singular');
    [a[pivot], a[col]] = [a[col], a[pivot]];
    const divisor = a[col][col];
    a[col] = a[col].map((value) => value / divisor);
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = a[row][col];
      a[row] = a[row].map((value, j) => value - factor * a[col][j]);
    }
  }
  return a.map((row) => row.slice(n));
}

export function performMatrixOperation(a, b, operation) {
  if (operation === 'transpose') return transposeMatrix(a);
  if (operation === 'determinant') return determinantMatrix(a);
  if (operation === 'inverse') return inverseMatrix(a);
  if (operation === 'add') return addMatrices(a, b);
  if (operation === 'subtract') return addMatrices(a, b, -1);
  if (operation === 'multiply') return multiplyMatrices(a, b);
  throw new Error('operation');
}

export function summarizeData(values) {
  if (!Array.isArray(values) || !values.length || values.some((value) => !Number.isFinite(value))) throw new Error('number');
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const median = sorted.length % 2
    ? sorted[(sorted.length - 1) / 2]
    : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  const counts = new Map();
  values.forEach((value) => counts.set(value, (counts.get(value) || 0) + 1));
  const maxCount = Math.max(...counts.values());
  const modes = [...counts].filter(([, count]) => count === maxCount && maxCount > 1).map(([value]) => value);
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return {
    count: values.length,
    mean,
    median,
    mode: modes.length ? modes.join(', ') : '—',
    min: sorted[0],
    max: sorted[sorted.length - 1],
    range: sorted[sorted.length - 1] - sorted[0],
    variance,
    deviation: Math.sqrt(variance),
  };
}
