import { assertSemRede } from './auxiliares/travas.js'
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { obterErroContrato } from '../src/domain/contrato.js'

after(() => assertSemRede())

function assertAceito(contrato) {
  assert.equal(obterErroContrato(contrato), null, `deveria aceitar ${JSON.stringify(contrato)}`)
}

function assertRecusado(contrato) {
  const erro = obterErroContrato(contrato)
  assert.equal(typeof erro, 'string', `deveria recusar ${JSON.stringify(contrato)}`)
  assert.notEqual(erro, '')
}

test('T-D01 — contratos das lojas são aceitos', () => {
  for (const contrato of ['IT9001', 'SM9001', 'TA9001', 'PIN9001', 'STA9001', 'IN9001']) assertAceito(contrato)
})

test('T-D02 — espaços no começo e no fim são ignorados', () => {
  assertAceito('  IN9001  ')
  assertAceito('  TA9001  ')
})

test('T-D03 — contratos fora da regra são recusados', () => {
  for (const contrato of ['', 'IN', 'XX9001', 'IN90A1', 'XIN9001', '9001', 'IN 9001']) assertRecusado(contrato)
})

test('T-D04 — a mensagem de erro cita todas as lojas', () => {
  assert.equal(obterErroContrato('XX9001'), 'O contrato deve começar com IT, SM, TA, PIN, STA ou IN seguido dos números')
})
