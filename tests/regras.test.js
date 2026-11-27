const test = require('node:test');
const assert = require('node:assert/strict');
const { calcularCarga, dataCivil, semanaDe, idPositivo } = require('../src/domain/regras');

test('calcula as cargas física, técnica e estratégica, incluindo centésimos', () => {
  assert.equal(calcularCarga(60, 8, 'F'), 72);
  assert.equal(calcularCarga(50, 6, 'T'), 36);
  assert.equal(calcularCarga(50, 8, 'E'), 40);
  assert.equal(calcularCarga(1, 1, 'T'), 0.12);
});

test('rejeita tipo, duração e intensidade inválidos', () => {
  for (const args of [[60, 11, 'F'], [60, 0, 'F'], [60, 1.5, 'F'], [0, 8, 'F'], [60, 8, 'X']]) {
    assert.throws(() => calcularCarga(...args), { status: 400 });
  }
});

test('aceita ano bissexto e rejeita datas inexistentes ou em outro formato', () => {
  assert.equal(dataCivil('2024-02-29').toISOString(), '2024-02-29T00:00:00.000Z');
  for (const data of ['2026-02-29', '2026-10-32', '05/10/2026', '', undefined]) {
    assert.throws(() => dataCivil(data), { status: 400 });
  }
});

test('inclui o domingo na mesma semana e encerra o intervalo na segunda seguinte', () => {
  const { inicio, fim, fimExclusivo } = semanaDe('2026-10-11');
  assert.equal(inicio.toISOString(), '2026-10-05T00:00:00.000Z');
  assert.equal(fim.toISOString(), '2026-10-11T00:00:00.000Z');
  assert.equal(fimExclusivo.toISOString(), '2026-10-12T00:00:00.000Z');
  assert.deepEqual(semanaDe('2026-10-05'), semanaDe('2026-10-11'));
});

test('valida o intervalo de IDs do MySQL', () => {
  assert.equal(idPositivo('12'), 12);
  for (const id of [0, -5, '1.2', '1e3', 2147483648]) {
    assert.throws(() => idPositivo(id), { status: 400 });
  }
});
