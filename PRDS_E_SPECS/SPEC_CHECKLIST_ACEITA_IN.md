# SPEC — Aceitar contratos da loja Interlagos (IN)

**Status:** Aprovado pelo Everton em 08/12/2026 (revisão no PR 2 do GitHub)
**Data:** 2026-12-08
**Base:** `PRDS_E_SPECS/PRD_CHECKLIST_ACEITA_IN.md`, aprovado em 08/12/2026
**Card:** CHECKLIST_ACEITA_IN

---

## 1. Resumo da solução

A regra do contrato e a mensagem de erro saem das duas telas de identificação e passam a existir uma vez só, em `src/domain/contrato.js`. Depois disso, a sigla **IN** entra na regra e na mensagem.

**Porquê (trade-off):** mexe um pouco mais nas duas telas, em troca de a regra que bloqueia contrato poder ser testada e de a lista de lojas existir uma vez só neste repositório.

---

## 2. Mudanças de código

Linhas medidas em 08/12/2026 no código atual (branch já com a `main`).

### 2.1 Arquivo novo `src/domain/contrato.js`

Exporta **uma única função**, `obterErroContrato(contrato)`:

- recebe o texto do contrato como está guardado;
- ignora espaços no começo e no fim, só para validar (não altera o valor guardado);
- não converte maiúsculas (isso continua nas telas);
- contrato aceito: devolve `null`;
- contrato recusado: devolve o texto da mensagem de erro.

A expressão e a mensagem ficam dentro do arquivo, sem serem exportadas. Assim o teste confere a mensagem pelo retorno da função, sem importar constante de `src/`.

| Momento | Regra (depois de ignorar os espaços das pontas) | Mensagem |
|---|---|---|
| Ao mover (Task 2) | a mesma de hoje: `^(IT\|SM\|TA\|PIN\|STA)\d+$` | "O contrato deve começar com IT, SM, TA, PIN ou STA seguido dos números" |
| Ao incluir IN (Task 7) | `^(IT\|SM\|TA\|PIN\|STA\|IN)\d+$` | "O contrato deve começar com IT, SM, TA, PIN, STA ou IN seguido dos números" |

(A barra antes de `|` é só da tabela.)

### 2.2 `src/steps/StepIdentificacao/StepIdentificacao.jsx` (Cliente e Venda Futura)

- Linha 10: remover `REGEX_CONTRATO` e importar `obterErroContrato`.
- Linhas 34-36: passar a usar a função.

### 2.3 `src/steps/vendedor/StepIdentificacaoVendedor/StepIdentificacaoVendedor.jsx` (Projetista)

- Linha 9: remover `REGEX_CONTRATO` e importar `obterErroContrato`.
- Linhas 17-19: passar a usar a função, para cada contrato (`contrato_${index}`).

**Atenção nas duas telas:** a chave de erro só pode ser criada quando a função devolver uma mensagem. Nunca gravar `erros.contrato = null` (ou `contrato_N = null`): as telas decidem se avançam pela **quantidade de chaves** em `erros`, e uma chave vazia travaria o "Avançar" sem mensagem.

### 2.4 Documentação

`especificacao-checklist-dinamica.md:28`: a lista `IT, SM, TA, PIN, STA` passa a `IT, SM, TA, PIN, STA, IN`. Só isso muda na linha.

### 2.5 O que não será tocado

Os demais arquivos de `src/domain/`, os três PDFs, `importacaoPdf.js` (formato V1), `App.jsx`, o exemplo do campo ("Ex: IT01234"), a conversão para maiúscula, os demais campos das telas, os testes existentes, `replay_jules/` e `CLAUDE.md`. Nenhuma dependência nova.

---

## 3. Observações (código × PRD)

1. **Linhas conferem:** `StepIdentificacao.jsx:10`, `:35`, `:151`; `StepIdentificacaoVendedor.jsx:9`, `:18`, `:43`; `App.jsx:165` e `:187`; `especificacao-checklist-dinamica.md:28`. A lista de siglas só existe nessas duas telas.
2. **Diferença de linha:** o PRD cita `pdfVendedor.js:167` para o nome do PDF. A linha 167 escolhe o primeiro contrato; o nome do arquivo é montado na linha 168. Sem efeito.
3. **Documento macro:** a linha 28 chama a lista de "placeholder com siglas das lojas", mas o exemplo real do campo é só "Ex: IT01234". Imprecisão anterior a este card; não é corrigida aqui.
4. **Inventário:** `INVENTARIO_FEATURES_CHECKLIST_DINAMICA.md:179` diz que a expressão `IT|SM|TA|PIN|STA` está "hoje em dois `.jsx`". Ficaria desatualizado, então a troca entra na Task 8 (acréscimo ao PRD, feito na revisão deste Spec).
5. **Contagem da suíte:** medida em 08/12/2026 rodando `npm test` na revisão deste Spec: **197** passando, 0 falhando, 0 pulados. Com os 4 novos, o total esperado é **201**.

---

## 4. Testes

### 4.1 Testes novos — `testes/D_contrato.test.js`

Runner nativo do Node (`npm test`). Como os demais grupos, o arquivo importa `auxiliares/travas.js` primeiro e confere que não houve rede. De `src/` importa só `obterErroContrato`; todo esperado é escrito por extenso. Sem `skip`, `todo` ou `only`.

"Aceito" = a função devolve `null`. "Recusado" = devolve um texto de erro.

| ID | Critério do PRD | Entrada (uma por vez) | Esperado |
|---|---|---|---|
| T-D01 | seção 4; C-01, C-03, C-07, C-11, C-14 | `IT9001`, `SM9001`, `TA9001`, `PIN9001`, `STA9001`, `IN9001` | todos aceitos |
| T-D02 | seção 4 e seção 6 (espaços) | `"  IN9001  "` e `"  TA9001  "` | aceitos |
| T-D03 | seção 4; C-05, C-06, C-08, C-16 | vazio, `IN`, `XX9001`, `IN90A1`, `XIN9001`, `9001`, `IN 9001` | todos recusados |
| T-D04 | seção 4; C-04, C-15, C-19 | `XX9001` | o texto devolvido é exatamente "O contrato deve começar com IT, SM, TA, PIN, STA ou IN seguido dos números" |

`"  TA9001  "` é o único acréscimo à tabela do PRD: prova que a regra movida continua ignorando espaços antes de IN existir.

**Montagem em duas etapas:**

- **Antes de IN:** T-D01 com as 5 lojas atuais, T-D02 só com `TA9001` e T-D03 completo. Os três passam.
- **Depois:** acrescentar `IN9001` em T-D01 e em T-D02 e criar T-D04. Com a regra ainda sem IN, T-D01, T-D02 e T-D04 **falham** e T-D03 passa. Com IN na regra, os quatro passam.

### 4.2 Conferência de tela (manual)

Motivo: a suíte não lê telas, e testá-las exigiria ferramenta e código fora do escopo.

**Como:** Claude, no navegador interno do app, com `npm run dev` e dados fictícios. O download é interceptado no navegador (sem alterar `src/`): nome e conteúdo do PDF são lidos em memória, sem baixar arquivo. Em C-10, esse mesmo conteúdo é entregue ao campo de arquivo do botão "Importar PDF".

"Aceito" = com os demais obrigatórios preenchidos, "Avançar" vai para a próxima etapa sem mensagem no contrato. "Recusado" = aparece a mensagem e a tela não avança. "Mensagem nova" = o texto de T-D04.

**Cliente (`/identificacao`)**

| ID | Entrada | Esperado |
|---|---|---|
| C-01 | `IN9001` | aceito; vai para Ambientes |
| C-02 | digitar `in9001` | campo mostra `IN9001`; aceito |
| C-03 | `IT9001`, `SM9001`, `TA9001`, `PIN9001`, `STA9001` | todos aceitos |
| C-04 | `XX9001` | recusado, mensagem nova |
| C-05 | `IN` | recusado, mensagem nova |
| C-06 | em branco | recusado, mensagem nova |
| C-07 | `PIN9001` até o PDF final | aceito; `Checklist_Cliente_PIN9001_<data>.pdf` |
| C-08 | `IN90A1` e `XIN9001` | recusados, mensagem nova |
| C-09 | checklist completo com `IN9001`; repetir as mesmas respostas com `TA9001` para comparar | `Checklist_Cliente_IN9001_<data>.pdf`; capa "Contrato: IN9001"; score e CCs iguais nos dois |
| C-10 | importar o PDF de C-09 | Revisão com `IN9001`; voltar à identificação e avançar sem erro no contrato |
| C-23 | nome, CEP, UF e telefone inválidos | "Campo obrigatório", "CEP inválido", "UF deve ter exatamente 2 caracteres", "Telefone incompleto" |

**Projetista, fluxo Normal (`/vendedor/identificacao`)**

| ID | Entrada | Esperado |
|---|---|---|
| C-11 | principal `IN9001` | aceito; vai para Ambientes |
| C-12 | digitar `in9001` | campo mostra `IN9001`; aceito |
| C-13 | principal `TA9001`, adicional `IN9002` | ambos aceitos |
| C-14 | `IT9001`, `SM9001`, `TA9001`, `PIN9001`, `STA9001` | todos aceitos |
| C-15 | principal `IN9001`, adicional `XX9002` | só o adicional mostra a mensagem nova; não avança |
| C-16 | `IN` | recusado, mensagem nova |
| C-17 | checklist completo com `IN9001` primeiro | `Checklist_Projetista_IN9001_<data>.pdf`; capa "Contrato(s): IN9001" |

**Venda Futura (`/projetista` → Venda futura)**

| ID | Entrada | Esperado |
|---|---|---|
| C-18 | `IN9001` e demais campos | aceito; Revisão mostra "Contrato: IN9001" |
| C-19 | `XX9001` | recusado, mensagem nova |
| C-20 | gerar o PDF com `IN9001` | `Checklist_Futura_IN9001_<data>.pdf` |

C-21 (`npm test`) e C-22 (`npm run build`) são a última task do plano.

### 4.3 Testes existentes afetados

**Nenhum.** Nenhum arquivo de `testes/` importa as telas de identificação nem passa pela validação do contrato.

---

## 5. Plano de Execução

- [x] Task 1 — Rodar `npm test` antes de qualquer mudança (esperado: 197 passando, 0 falhando, 0 pulados)
- [x] Task 2 — Criar `src/domain/contrato.js` **ainda sem IN** e com a mensagem atual (seção 2.1)
- [x] Task 3 — Criar `testes/D_contrato.test.js` na versão "antes de IN" (seção 4.1) e rodar: T-D01 a T-D03 passam
- [x] Task 4 — Fazer a tela do Cliente usar `contrato.js` (seção 2.2)
- [x] Task 5 — Fazer a tela do Projetista usar `contrato.js` (seção 2.3); rodar `npm test` (esperado: 200 passando) e `npm run build`
- [x] Task 6 — Completar o teste com `IN9001` e T-D04. Rodar o arquivo: T-D01, T-D02 e T-D04 falham, T-D03 passa
- [x] Task 7 — Acrescentar IN à regra e à mensagem em `contrato.js`. Rodar o arquivo: os quatro passam
- [x] Task 8 — Atualizar `especificacao-checklist-dinamica.md:28` (seção 2.4) e, em `INVENTARIO_FEATURES_CHECKLIST_DINAMICA.md:179`, trocar o trecho sobre a expressão "hoje em dois `.jsx`" por "a regra de `src/domain/contrato.js`"
- [x] Task 9 — Conferência de tela do Cliente: C-01 a C-10 e C-23
- [x] Task 10 — Conferência de tela do Projetista: C-11 a C-17
- [x] Task 11 — Conferência de tela da Venda Futura: C-18 a C-20
- [x] Task 12 — Perguntar ao Everton se o `CLAUDE.md` deve citar `contrato.js` (sem editar antes da resposta) e sugerir o texto de commit (sem executar)
- [x] Task 13 — rodar a suíte inteira (`npm test`): verde e sem teste pulado (esperado: 201); rodar `npm run build`: compila sem erro

"Se um teste novo falhar porque o código faz diferente do esperado acima, não ajuste o esperado para ficar verde: registre em Desvios e pare. Se um teste existente que não está na lista de afetados falhar, corrija o código, não o teste."

As falhas previstas na Task 6 são a prova de que o teste pega a falta de IN e não contam como desvio. Uma falha diferente da prevista conta.

---

## 6. Desvios

Nenhum desvio. Conferência de tela feita em 08/12/2026 no navegador interno: C-01 a C-20 e C-23 conforme o esperado.
