/**
 * MathForge engine smoke tests.
 *
 * Run with: npm test
 *
 * Exercises the real mathematical engines (parser, numerical analysis,
 * symbolic helpers, scientific calculator) in Node — no browser required.
 */
import { parseExpression } from '../src/engines/parser/expressionParser.js';
import {
  findExtrema,
  findIntersections,
  findRoots,
  estimateDomain,
  estimateRange,
  implicitSegments,
  sampleParametric,
} from '../src/engines/math/numericalEngine.js';
import { exactRoots, symbolicDerivative } from '../src/engines/math/symbolicEngine.js';
import { evaluateScientific, formatNumber } from '../src/engines/math/scientificEngine.js';
import { solveEquation } from '../src/engines/math/solverEngine.js';
import { parseMatrix, performMatrixOperation, summarizeData } from '../src/engines/math/matrixEngine.js';

let passed = 0;
let failed = 0;

function check(name, condition) {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.error(`  ✗ ${name}`);
  }
}

function close(a, b, eps = 1e-6) {
  return Math.abs(a - b) < eps;
}

console.log('— parser —');
{
  const e = parseExpression('y = x^2 - 4');
  check('explicit kind', e.kind === 'explicit' && !e.error);
  check('explicit value', close(e.y(3, {}), 5));

  const trig = parseExpression('sin(x) + cos(x)');
  check('function names are not parameters', !trig.error && trig.params.length === 0);
  check('trigonometric graph evaluation', close(trig.y(0, {}), 1));

  const trigParam = parseExpression('sin(a*x) + cos(x)');
  check('real parameter remains detectable', trigParam.params.length === 1 && trigParam.params[0] === 'a');
  check('trigonometric graph with parameter', close(trigParam.y(0, { a: 2 }), 1));

  const plain = parseExpression('2x + 3');
  check('implicit multiplication', !plain.error && close(plain.y(2, {}), 7));

  const imp = parseExpression('x^2 + y^2 = 25');
  check('implicit kind', imp.kind === 'implicit' && !imp.error);
  check('implicit on circle', close(imp.fxy(3, 4, {}), 0));

  const par = parseExpression('(cos(t), sin(t))');
  check('parametric kind', par.kind === 'parametric' && !par.error);
  check('parametric values', close(par.px(0, {}), 1) && close(par.py(0, {}), 0));

  const pol = parseExpression('r = 2*cos(theta)');
  check('polar kind', pol.kind === 'polar' && !pol.error);
  check('polar at theta=0', close(pol.px(0, {}), 2) && close(pol.py(0, {}), 0));

  const vert = parseExpression('x = 4');
  check('vertical line', vert.kind === 'vertical' && close(vert.xValue, 4));

  const params = parseExpression('y = a*x^2 + b*x + c');
  check('parameter detection', params.params.length === 3 && params.params.includes('a'));
  check('parameter eval', close(params.y(1, { a: 1, b: 2, c: 3 }), 6));

  const abs = parseExpression('|x| + 1');
  check('bars to abs', !abs.error && close(abs.y(-3, {}), 4));

  const sqrtGlyph = parseExpression('√x');
  check('sqrt glyph', !sqrtGlyph.error && close(sqrtGlyph.y(9, {}), 3));

  const bad = parseExpression('y = ((((');
  check('invalid expression reports error', !!bad.error);

  const greek = parseExpression('y = sin(θ)');
  check('theta glyph normalization', !greek.error);

  const pw = parseExpression('y = x^2 (x < 0), -x (x >= 0)');
  check('piecewise kind', pw.kind === 'piecewise' && !pw.error);
  check('piecewise branch 1', close(pw.y(-3, {}), 9));
  check('piecewise branch 2', close(pw.y(4, {}), -4));

  const pwPlain = parseExpression('1 (x < 1), x (x >= 1)');
  check('piecewise without y =', pwPlain.kind === 'piecewise' && close(pwPlain.y(5, {}), 5));
}

console.log('— numerical engine —');
{
  const f = (x) => x * x - 4;
  const roots = findRoots(f, -5, 5);
  check('roots of x^2-4', roots.length === 2 && close(roots[0], -2) && close(roots[1], 2));

  const repeatedRoot = findRoots((x) => (x - 0.123) ** 2, -1, 1);
  check('even-multiplicity root without sign change', repeatedRoot.length === 1 && close(repeatedRoot[0], 0.123, 1e-6));

  const smallNonzero = findRoots(() => 1e-12, -1, 1);
  check('small nonzero constant is not a root', smallNonzero.length === 0);

  const endpointRoot = findRoots((x) => x, 0, 2);
  check('root at interval endpoint', endpointRoot.length === 1 && close(endpointRoot[0], 0));

  const ext = findExtrema((x) => x * x - 2 * x, -2, 4);
  check('extremum of x^2-2x', ext.length === 1 && ext[0].type === 'min' && close(ext[0].x, 1));

  const inter = findIntersections((x) => x, (x) => -x + 2, -5, 5);
  check('intersection at x=1', inter.length === 1 && close(inter[0].x, 1));

  const dom = estimateDomain((x) => Math.sqrt(x), -5, 5);
  check('domain of sqrt on [-5,5]', dom.length === 1 && dom[0][0] > -5.1 && dom[0][1] > 4.9);

  const range = estimateRange((x) => x * x, -2, 2);
  check('range of x^2 on [-2,2]', close(range.min, 0, 1e-2) && close(range.max, 4, 1e-2));

  const segs = implicitSegments((x, y) => x * x + y * y - 25, -8, 8, -8, 8, 40);
  check('implicit circle produces segments', segs.length > 0);

  const psegs = sampleParametric(Math.cos, Math.sin, 0, Math.PI * 2, 100);
  check('parametric sampling', psegs.length > 0);
}

console.log('— symbolic engine —');
{
  const d = symbolicDerivative('x^2', 'x');
  check('derivative of x^2', d.ok && d.source.includes('2'));

  const roots = exactRoots('x^2 - 4', 'x').map((r) => r.value).sort((a, b) => a - b);
  check('exact roots of x^2-4', roots.length === 2 && close(roots[0], -2) && close(roots[1], 2));
}

console.log('— scientific engine —');
{
  check('basic precedence', evaluateScientific('1+2*3').value === 7);
  check('nested parentheses', evaluateScientific('2*(3+(4-1))').value === 12);
  check('DEG sin(30)', close(evaluateScientific('sin(30)', { angleMode: 'DEG' }).value, 0.5));
  check('RAD sin(pi/2)', close(evaluateScientific('sin(pi/2)', { angleMode: 'RAD' }).value, 1));
  check('DEG asin(1) = 90', close(evaluateScientific('asin(1)', { angleMode: 'DEG' }).value, 90));
  check('factorial', evaluateScientific('5!').value === 120);
  check('scientific notation EE', evaluateScientific('2E3').value === 2000);
  check('percent', close(evaluateScientific('2+3%').value, 2.03));
  check('sqrt', evaluateScientific('sqrt(16)').value === 4);
  check('cot in DEG', close(evaluateScientific('cot(45)', { angleMode: 'DEG' }).value, 1));
  check('tan singularity is a domain error', evaluateScientific('tan(90)', { angleMode: 'DEG' }).error === 'domain');
  check('sec singularity is a domain error', evaluateScientific('sec(90)', { angleMode: 'DEG' }).error === 'domain');
  check('csc singularity is a domain error', evaluateScientific('csc(0)', { angleMode: 'DEG' }).error === 'domain');
  check('cot singularity is a domain error', evaluateScientific('cot(0)', { angleMode: 'DEG' }).error === 'domain');
  check('log base', close(evaluateScientific('logb(8, 2)').value, 3));
  check('phi constant', close(evaluateScientific('phi').value, 1.618033988749895, 1e-9));
  check('division by zero → error', evaluateScientific('1/0').ok === false);
  check('invalid → error', evaluateScientific('2+*').ok === false);
  check('format trims float noise', formatNumber(0.1 + 0.2) === '0.3');
}

console.log('— equation solver —');
{
  const quadratic = solveEquation('x^2 - 5x + 6 = 0');
  check('quadratic equation roots', quadratic.ok && quadratic.roots.length === 2 && close(quadratic.roots[0].value, 2) && close(quadratic.roots[1].value, 3));
  const linear = solveEquation('2x + 3 = 7');
  check('linear equation root', linear.ok && linear.roots.some((root) => close(root.value, 2)));
  check('invalid equation format rejected', solveEquation('x^2 + 1').ok === false);
}

console.log('— matrix and statistics engine —');
{
  const a = parseMatrix('[[1,2],[3,4]]');
  const b = parseMatrix('[[5,6],[7,8]]');
  check('matrix addition', JSON.stringify(performMatrixOperation(a, b, 'add')) === '[[6,8],[10,12]]');
  check('matrix multiplication', JSON.stringify(performMatrixOperation(a, b, 'multiply')) === '[[19,22],[43,50]]');
  check('matrix determinant', close(performMatrixOperation(a, null, 'determinant'), -2));
  const inv = performMatrixOperation(a, null, 'inverse');
  check('matrix inverse', close(inv[0][0], -2) && close(inv[1][1], -0.5));
  check('matrix transpose', JSON.stringify(performMatrixOperation(a, null, 'transpose')) === '[[1,3],[2,4]]');
  check('ragged matrix rejected', (() => { try { parseMatrix('[[1,2],[3]]'); return false; } catch { return true; } })());
  check('10 by 10 matrix accepted', parseMatrix(JSON.stringify(Array.from({ length: 10 }, () => Array(10).fill(0)))).length === 10);
  check('11 by 11 matrix rejected', (() => { try { parseMatrix(JSON.stringify(Array.from({ length: 11 }, () => Array(11).fill(0)))); return false; } catch (error) { return error.message === 'size'; } })());
  const stats = summarizeData([2, 4, 4, 4, 5, 5, 7, 9]);
  check('descriptive statistics mean and median', close(stats.mean, 5) && close(stats.median, 4.5));
  check('descriptive statistics mode', stats.mode === '4');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
