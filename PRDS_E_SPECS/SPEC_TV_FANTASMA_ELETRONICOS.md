# SPEC — TV fantasma nos eletrônicos (Home/Sala/Office e Outros)

**Status:** Aprovado pelo Everton e implementado em 07/12/2026
**Data:** 2026-12-07
**Base:** `PRDS_E_SPECS/PRD_TV_FANTASMA_ELETRONICOS.md`, aprovado em 07/12/2026 com a **opção B**. Nada de "Só A" entra aqui.
**Card:** #133 TV_FANTASMA_ELETRONICOS (item K-01 do inventário)

---

## 1. Resumo da solução

**Regra única:** nos ambientes de formulário "home" (Home / Sala e Office) e "outros", a lista de eletrônicos e a resposta do ponto da TV só valem quando a resposta de eletrônicos é **"Sim"**. "Não" e "sem resposta" são tratados igual.

São duas condições alteradas, em dois arquivos. Revisão, CCs e PDF se corrigem sozinhos porque usam essas funções. O dado do cliente não é apagado.

**Porquê (trade-off):** corrige também PDFs e rascunhos antigos sem apagar nada; o preço é a lista continuar guardada, sem contar, nos dados escondidos do PDF (ver seção 5).

---

## 2. Mudanças de código

Linhas remedidas em 07/12/2026 no código atual. Conferem com o PRD.

### 2.1 `src/domain/scoreEngine.js` — bloco "TV ponto → Home, Outros" (linhas 84-92)

**Antes**
- Linha 84 (comentário): `// TV ponto → Home, Outros (baseado em eletronicosList)`
- Linha 87 (condição): `if (hasTv && resp.tvPontoFinal === false) {`
- Efeito: o gatilho de ponto de TV nasce com TV na lista e ponto "Não", qualquer que seja a resposta de eletrônicos.

**Depois**
- Linha 87: o gatilho só nasce quando as **três** coisas forem verdadeiras: resposta de eletrônicos (`resp.eletronicos`) estritamente igual a "Sim" (verdadeiro), TV na lista e ponto da TV "Não". É o mesmo teste estrito já usado em `formUtils.js:198` e `pdf.js:515`.
- Linha 84: o comentário passa a dizer que a lista só vale com eletrônicos "Sim".
- A alteração fica dentro das linhas existentes (sem inserir nem remover linhas).

**Não muda no arquivo:** TV do Dormitório (`:76-83`), DIV-07 (`:73-74` e `:89`), eletrônicos indefinidos (`:102-108`), pontos, níveis e classificação.

### 2.2 `src/steps/StepPerguntasPorAmbiente/formUtils.js` — bloco do ponto da TV de Home/Outros (linhas 167-172)

**Antes**
- Linha 169: `if (hasTv) {`
- Efeito: com TV na lista e ponto sem resposta, há erro "Selecione uma opção" no ponto da TV mesmo com eletrônicos "Não" ou sem resposta. O campo está escondido e o "Avançar" trava sem mensagem.

**Depois**
- Linha 169: o ponto da TV só é exigido quando a resposta de eletrônicos for estritamente "Sim" **e** houver TV na lista.
- A alteração fica dentro da linha existente.

**Não muda no arquivo:** validação da própria pergunta de eletrônicos e da lista (`:196-201`), TV do Dormitório (`:159-165`), eletros, demais campos. Este arquivo também é importado por `pdf.js` e por telas (constantes e limitadores), que não são afetados.

### 2.3 O que não será tocado

`pdf.js`, `importacaoPdf.js` (formato V1 idêntico: nenhuma chave nova, renomeada ou versão nova), `ccBuilder.js`, `checklistTextos.js`, `StepRevisao.jsx`, `FormHomeSalaOffice.jsx`, `FormOutros.jsx`, `FormProvider.jsx`, `schema.js`, Dormitório, eletros, fluxo do Projetista (`/vendedor/*`), Venda futura (`/futura/*`) e `CLAUDE.md`. Nenhuma dependência nova.

---

## 3. Atualização dos documentos (ao fim do ciclo)

Troca de texto nas linhas existentes, sem linhas novas. Números de linha medidos em 07/12/2026.

### 3.1 `PRDS_E_SPECS/INVENTARIO_FEATURES_CHECKLIST_DINAMICA.md`

| Linha | Antes | Depois |
|---|---|---|
| 66 (S-12, coluna "Entrada típica") | "`eletronicosList` contém `{tipo: 'TV'}`, `tvPontoFinal = false`" | "`eletronicos = true`, `eletronicosList` contém `{tipo: 'TV'}`, `tvPontoFinal = false` (só com eletrônicos Sim)" |
| 110 (F-08, coluna "Entrada") | "Home/Outros com TV sem `tvPontoFinal` ou sem polegadas; ..." | "Home/Outros, só com eletrônicos Sim, com TV sem `tvPontoFinal` ou sem polegadas; ..." (o trecho do dormitório fica igual) |
| 159 (última frase) | "**K-01 (#133) continua aberto.**" | "**K-01 (#133) corrigido** (opção B: score e validação ignoram a lista quando eletrônicos não é Sim)." |
| 165 (linha K-01) | descreve o efeito medido do bug | começa com "**Corrigido (#133).**", mantém a descrição como registro e informa os casos que protegem: T-S30 a T-S34, T-C17, T-F18, T-F19, T-P38 a T-P41. A coluna "Fonte" passa a apontar `scoreEngine.js:84-92` e `formUtils.js:167-172` |
| 182 (mapa, #133) | "#133 TV_FANTASMA_ELETRONICOS (SDD)" | "#133 TV_FANTASMA_ELETRONICOS (feito)" |

A linha 161 (decisão de 19/10/2026) é registro histórico e não muda.

### 3.2 `PRDS_E_SPECS/PRD_TESTES_REGRESSAO_CHECKLIST_DINAMICA.md`

| Linha | Antes | Depois |
|---|---|---|
| 58 | "K-01 é bug confirmado e não vira teste (card #133, ainda aberto; ...)" | "K-01 foi corrigido no card #133 e entrou na suíte com a correção" (o restante da linha, sobre K-02 a K-04, fica igual) |
| 74 | "os casos de TV não usam 'eletrônicos = Não' com TV residual (K-01 aberto)" | "o caso 'eletrônicos = Não' com TV residual é coberto pelos casos do #133 (K-01 corrigido)" |
| 106 (S-12) | "#133 (caso 'eletrônicos Não' será acrescentado pelo card)"; casos "T-S14, T-S15, T-C09" | "só com eletrônicos Sim (#133)"; casos "T-S14, T-S15, T-S30 a T-S34, T-C09, T-C17" |
| 151 (F-08) | "#133 (parte Home/Outros; ...)"; casos "T-F13, T-F14" | "Home/Outros só com eletrônicos Sim (#133)"; casos "T-F13, T-F14, T-F18, T-F19" |
| 164 (K-01) | "#133 (aberto)"; "**Lista K** (sem teste)" | "corrigido em #133"; "**Entra**: T-S30 a T-S34, T-C17, T-F18, T-F19, T-P38 a T-P41" |
| 305 (T-P25) | "(a lista residual com TV é o K-01 e não entra)" | "(a lista residual com TV é coberta por T-P38 e T-P39)" |
| 369 | "Só o **K-01** continua aberto. K-02, K-03 e K-04 ficam na tabela como registro do que foi corrigido." | "Nenhum item aberto. K-01 a K-04 ficam na tabela como registro do que foi corrigido." |
| 373 (K-01) | "**Bug confirmado, aberto → card #133** ..." | "**Corrigido (card #133).** Agora é regra viva: a lista só vale com eletrônicos Sim." |
| 385 (lista N) | "Origem do K-01; a correção do #133 traz o teste dela" | "Origem do K-01, corrigido no cálculo (#133); nenhuma limpeza de tela foi criada" |
| 396 (mapa, #133) | "#133 (SDD, único aberto)" e "O card acrescenta o caso ..." | "#133 (feito)" e "Já refletido: casos do card; T-S14, T-S15, T-F13, T-P26 e T-P27 seguem válidos" |

As linhas 455 e 471 (critério de aceitação e fora de escopo daquele ciclo) são registro histórico e não mudam. `SPEC_TESTES_REGRESSAO_CHECKLIST_DINAMICA.md` também não muda.

---

## 4. Observações (código × PRD)

1. **Linhas e comportamento:** conferem com o PRD (`scoreEngine.js:76-92` e `:102-108`; `formUtils.js:167-172` e `:196-201`; `pdf.js:515`, `:524`, `:575`).
2. **Critérios sem caso na seção 9.1 do PRD:** a seção 10 diz que todo critério sem "(tela)" tem caso automatizado, mas faltavam CA-03 (capa do PDF), CA-09 (parte do PDF), CA-20, CA-23 ("Terá TV" = Não) e CA-24. Este Spec acrescenta T-P40, T-P41, T-P42, T-S35 e T-F20. Nenhum pede código fora do escopo.
3. **Armadilha de teste:** "Ponto fora do painel" é impresso dentro de uma **célula de tabela**, e o auxiliar `ausencia` de `testes/auxiliares/leitura_pdf.js` olha só textos soltos. Usando só ele, o teste passaria mesmo com o bug. A ausência tem de ser conferida nos textos **e** em todas as células de todas as tabelas (como T-P18 faz).
4. **Contagem da suíte:** há 182 chamadas de teste em `testes/` (contadas por busca; a suíte não foi rodada para este Spec). Com os 15 casos novos, o total esperado é **197**.
5. **IDs:** os arquivos hoje vão até T-S29, T-C16, T-F17 e T-P37. Os IDs novos não existem em `testes/` nem em `PRDS_E_SPECS/` fora do PRD deste card. Não se usa a numeração "T1, T2" porque ela já é de `I_importacao_pdf.test.js`.

---

## 5. Aviso aos donos dos leitores Python (risco R-1)

Texto para repassar (Assistente de E-mail, ficha do contrato #126, Conferência Preventiva #119):

> Nos dados escondidos do PDF do Cliente, a lista de eletrônicos (`eletronicosList`) e a resposta do ponto da TV (`tvPontoFinal`) de Home/Sala, Office e Outros **só valem quando `eletronicos` for verdadeiro**. Com "Não" ou sem resposta, ignorar as duas. O formato V1 não mudou.

---

## 6. Testes

### 6.1 Testes novos

**Regras:** esperado por extenso, sem importar textos, listas ou constantes de `src/`; dados fictícios (contrato TA9001, "CLIENTE FICTICIO TESTE", construtores já existentes); sem rede; sem `skip`, `todo` ou `only`; o PDF é gerado pela captura que a suíte já usa, sem gravar arquivo no repositório. Texto completo de CC só no grupo C.

**"TV fantasma"** (entrada usada abaixo): eletrônicos "Não"; lista com uma TV de 55 polegadas, 120 × 70 × 8 cm (construtor `tv55`); ponto da TV "Não".

Identificadores: Sala = `home-0`, Office = `office-0`, Outros = `outros-0`.

#### `testes/S_score.test.js`

| ID | Critério | Entrada | Esperado |
|---|---|---|---|
| T-S30 | CA-01 | Sala com TV fantasma, rodapé "Sim", cortineiro "Não" | 1 ponto, não é ALTO direto, BAIXO; único gatilho `ELETRONICOS_NAODEF_home-0` |
| T-S31 | CA-02 | Outros com TV fantasma, granito "Não", tanque "Não", eletrodomésticos "Não", rodapé "Sim", cortineiro "Não" | 0 pontos, BAIXO, nenhum gatilho |
| T-S32 | CA-03 | Office com TV fantasma, rodapé "Não", cortineiro "Sim" e não instalado | 3 pontos, BAIXO; gatilhos, nesta ordem: `ELETRONICOS_NAODEF_office-0`, `RODAPE_AUSENTE_office-0`, `CORTINEIRO_NAOINSTALADO_office-0`; global 3 pontos, BAIXO |
| T-S33 | CA-09 | Sala com TV fantasma e a Sala nos pontos pendentes do G4 | 3 pontos, BAIXO; gatilhos, nesta ordem: `PONTOS_INDEFINIDOS_home-0`, `ELETRONICOS_NAODEF_home-0`; nenhum de TV |
| T-S34 | CA-13 | Em dois cálculos separados, Sala e Outros: eletrônicos **sem resposta**, TV na lista, ponto "Não" | Em cada um: 0 pontos, BAIXO, nenhum gatilho |
| T-S35 | CA-23 | Dormitório Casal com "Terá TV" = Não e ponto da TV "Não" sobrando | 0 pontos, BAIXO, nenhum gatilho (a parte "Terá TV" = Sim já é T-S13) |

#### `testes/C_ccs.test.js`

| ID | Critério | Entrada | Esperado |
|---|---|---|---|
| T-C17 | CA-04, CA-05 | (a) Sala com TV fantasma; (b) Outros com TV fantasma e as respostas de T-S31 | (a) exatamente **uma** CC, tipo CC, nível BAIXO, escopo `home-0`, texto completo: "CLIENTE CIENTE E DE ACORDO QUE OS ELETRÔNICOS NÃO FORAM DEFINIDOS NO PROJETO E DEVERÃO SER ADQUIRIDOS DE ACORDO COM OS VÃOS PREVISTOS."; (b) lista de CCs vazia |

O texto acima é o mesmo já transcrito em `testes/auxiliares/textos_cc.js`, que o grupo C usa por regra da suíte.

#### `testes/F_validacao.test.js`

| ID | Critério | Entrada | Esperado |
|---|---|---|---|
| T-F18 | CA-11 (e o cálculo de CA-10) | Sala e Outros: eletrônicos "Não", TV de 55 polegadas com medidas na lista, ponto da TV **sem resposta**, rodapé "Sim", cortineiro "Não"; em Outros também granito, tanque e eletrodomésticos "Não" | Nenhum erro nos dois |
| T-F19 | CA-13 | Sala: eletrônicos **sem resposta**, TV na lista, ponto sem resposta, rodapé "Sim", cortineiro "Não" | Exatamente um erro: eletrônicos, "Selecione uma opção"; nenhum erro no ponto da TV |
| T-F20 | CA-24 | Cozinha e Outros: eletrodomésticos "Não", lista com um Cooktop sem medidas sobrando, demais obrigatórias respondidas (granito e tanque "Não"; em Outros também eletrônicos "Não", rodapé "Sim", cortineiro "Não") | Nenhum erro nos dois |

CA-12 já é coberto por T-F13, sem alteração.

#### `testes/P_pdf_cliente.test.js`

Em todos os casos abaixo que dizem "sem 'Ponto fora do painel'", conferir textos soltos **e** células de tabela (observação 3).

| ID | Critério | Entrada | Esperado |
|---|---|---|---|
| T-P38 | CA-07 | Sala como em T-S30 | Tabela do Resumo Executivo com uma única linha: "Home / Sala", "Eletrônicos indefinidos", "BAIXO". Na seção da Sala: "RISCO BAIXO (1 pts)"; "Possui ou pretende adquirir eletrônicos para este ambiente?", "Resposta: Não" e logo abaixo a CC que começa com "CC: CLIENTE CIENTE E DE ACORDO QUE OS ELETRÔNICOS NÃO FORAM DEFINIDOS". Em lugar nenhum: "Ponto fora do painel", "PAINEL DE TV", o texto "O ponto elétrico da TV já está na posição final?", tabela cujo cabeçalho começa em "Tipo", nem um texto **igual** a "Eletrônicos" sozinho (não usar "contém" nem "começa com") |
| T-P39 | CA-08 | PDF só com Outros, como em T-S31 | Título "Resumo Executivo" sem nenhuma tabela no PDF; "RISCO BAIXO (0 pts)"; sem "Ponto fora do painel" |
| T-P40 | CA-03 | Office como em T-S32 | Capa: "Classificação de risco global:" seguido de "RISCO BAIXO"; na seção do Office: "RISCO BAIXO (3 pts)"; sem "Ponto fora do painel" |
| T-P41 | CA-09 | Sala como em T-S33 | Linha do Resumo: "Home / Sala", "Pontos pendentes — Eletrônicos indefinidos", "BAIXO"; na seção: "RISCO BAIXO (3 pts)"; nenhuma CC com "PAINEL DE TV"; sem "Ponto fora do painel" |
| T-P42 | CA-20 | Sala como em T-S30; ler o valor gravado nas palavras-chave do PDF e decodificar no próprio teste (como T9 da importação faz) | O valor começa com "V1:"; o conteúdo tem exatamente as chaves `identificacao`, `ambientesSelecionados`, `global`, `respostasPorAmbiente`; as respostas da Sala trazem eletrônicos falso, a lista com a TV (55 polegadas, 120, 70, 8) e ponto da TV falso |

#### Conferência manual (`npm run dev`, dados fictícios)

Motivo comum: a suíte não lê telas nem o armazenamento do navegador, e testar isso exigiria código fora do escopo.

| ID | Critério | Passos | Esperado |
|---|---|---|---|
| M1 | CA-06 | Sala com TV fantasma (rodapé "Sim", cortineiro "Não") e ir até a Revisão | Sem bloco "Risco Médio" com a CC do painel de TV; selo da Sala BAIXO com 1 ponto; CC de eletrônicos indefinidos em "Risco Baixo" |
| M2 | CA-10 | Sala: eletrônicos "Sim", "+ TV", preencher as medidas, **não** responder o ponto, trocar para "Não", responder rodapé e cortineiro, clicar "Avançar". Repetir em Outros | Avança para o próximo ambiente ou para a Revisão |
| M3 | CA-12 | Sala: eletrônicos "Sim", TV de 55 polegadas com medidas, ponto sem resposta, "Avançar" | Erro "Selecione uma opção" visível embaixo da pergunta do ponto |
| M4 | CA-14 | Sala: eletrônicos "Não" sem nunca ter cadastrado nada | Avança; Sala com 1 ponto e CC de eletrônicos indefinidos |
| M5 | CA-15 | Depois de M1, voltar eletrônicos para "Sim" e ir à Revisão; gerar o PDF | A TV reaparece com medidas e polegadas; ponto marcado "Não" com o aviso de CC; Sala com 2 pontos de TV; CC do painel na Revisão e no PDF, embaixo da pergunta do ponto |
| M6 | CA-18 | Gerar um PDF com TV fantasma na Sala no site publicado (que ainda tem a versão antiga até o push) e importá-lo no `npm run dev` já corrigido | Revisão com Sala 1 ponto, BAIXO, sem CC de TV; PDF novo sem "Ponto fora do painel" |
| M7 | CA-19 | Deixar um rascunho com TV fantasma, recarregar a página e escolher "Sim, continuar" (o rascunho tem o mesmo conteúdo antes e depois da correção) | Mesmo resultado de M6 |

#### Critérios cobertos sem caso novo

- CA-21: T-S14, T-C09, T-P26. CA-22: T-S15, T-P27.
- CA-25: nenhum arquivo do Projetista ou da Venda futura é tocado; os casos `V_*` e `Q_pdf_futura` seguem verdes.
- CA-26: última task do plano. CA-27: `npm run build`.

### 6.2 Testes existentes afetados

**Nenhum.** Nenhum caso existente muda de entrada ou de esperado.

Conferidos um a um os que exercitam eletrônicos ou TV; todos usam "Sim" com TV, ou "Não"/sem resposta com lista vazia ou sem TV, e devem continuar verdes:

- `S_score`: T-S14, T-S15, T-S18, T-S19, T-S26
- `C_ccs`: T-C09, T-C11
- `F_validacao`: T-F03, T-F05, T-F08, T-F09, T-F13
- `P_pdf_cliente`: T-P05, T-P24, T-P25, T-P26, T-P27, T-P36
- `I_importacao_pdf`: T10

Os demais casos desses cinco arquivos importam o código alterado, mas não passam pelas duas condições com TV na lista.

---

## 7. Plano de Execução

- [x] Task 1 — Rodar `npm test` antes de qualquer mudança e anotar o ponto de partida (esperado: 182 passando, 0 falhando, 0 pulados)
- [x] Task 2 — Escrever T-S30 a T-S35 em `testes/S_score.test.js`. Rodar o arquivo: antes da correção, T-S30 a T-S34 falham e T-S35 passa
- [x] Task 3 — Escrever T-C17 em `testes/C_ccs.test.js`. Antes da correção, falha
- [x] Task 4 — Escrever T-P38 a T-P42 em `testes/P_pdf_cliente.test.js`. Antes da correção, T-P38 a T-P41 falham e T-P42 passa
- [x] Task 5 — Alterar `src/domain/scoreEngine.js` (seção 2.1). Rodar os arquivos S, C e P: tudo verde
- [x] Task 6 — Escrever T-F18, T-F19 e T-F20 em `testes/F_validacao.test.js`. Antes da correção, T-F18 e T-F19 falham e T-F20 passa
- [x] Task 7 — Alterar `src/steps/StepPerguntasPorAmbiente/formUtils.js` (seção 2.2). Rodar o arquivo F: tudo verde
- [x] Task 8 — Rodar `npm run build`: compila sem erro
- [x] Task 9 — Conferência manual M1 a M7 no `npm run dev`
- [x] Task 10 — Atualizar `PRDS_E_SPECS/INVENTARIO_FEATURES_CHECKLIST_DINAMICA.md` (seção 3.1)
- [x] Task 11 — Atualizar `PRDS_E_SPECS/PRD_TESTES_REGRESSAO_CHECKLIST_DINAMICA.md` (seção 3.2)
- [x] Task 12 — Entregar ao Everton o aviso da seção 5 para repassar aos leitores Python e sugerir o texto de commit (sem executar)
- [x] Task 13 — rodar a suíte inteira (`npm test`): verde e sem teste pulado (esperado: 197 casos)

"Se um teste novo falhar porque o código faz diferente do esperado acima, não ajuste o esperado para ficar verde: registre em Desvios e pare. Se um teste existente que não está na lista de afetados falhar, corrija o código, não o teste."

As falhas previstas nas Tasks 2, 3, 4 e 6, **antes** da correção, são a prova de que os testes pegam o bug e não contam como desvio. Uma falha diferente da prevista conta.

---

## 8. Desvios

- **Task 9, M6:** o PDF "antigo" não foi gerado no site publicado. Foi gerado localmente com o código da `main` (`c628d1d`, o mesmo publicado) e importado na versão corrigida. O PDF antigo tinha "Ponto fora do painel"; o PDF novo, depois de importado, não.
- **Task 9, forma de conferir:** M1 a M7 foram feitas pelo Claude no navegador interno do app, com dados fictícios e o PDF lido em memória, sem baixar arquivo.
