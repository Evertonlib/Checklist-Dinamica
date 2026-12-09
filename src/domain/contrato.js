// Regra do número de contrato: sigla da loja seguida só de números.
// Usada pelas identificações do Cliente (e Venda Futura) e do Projetista.

const REGEX_CONTRATO = /^(IT|SM|TA|PIN|STA|IN)\d+$/
const MENSAGEM_CONTRATO = 'O contrato deve começar com IT, SM, TA, PIN, STA ou IN seguido dos números'

// Devolve null quando o contrato é aceito; senão, a mensagem de erro.
export function obterErroContrato(contrato) {
  return REGEX_CONTRATO.test(contrato.trim()) ? null : MENSAGEM_CONTRATO
}
