# PRD — TV fantasma nos eletrônicos (Home/Sala/Office e Outros)

**Status:** Aprovado pelo Everton em 07/12/2026, com a **opção B** (seção 5). Tudo o que estiver marcado "Só A" ou "Se a opção for A" não se aplica
**Data:** 2026-12-05
**Projeto:** Checklist Dinâmica — By Arabi Planejados
**Origem:** card Trello "Fix: TV_FANTASMA_ELETRONICOS" (#133), item K-01 de `PRDS_E_SPECS/INVENTARIO_FEATURES_CHECKLIST_DINAMICA.md`, confirmado como bug pelo Everton em 19/10/2026.
**Autor:** Claude (gerado após pesquisa da base de código e medição com as funções reais)

Todos os números de linha abaixo foram medidos em 05/12/2026 no código atual. Os valores "hoje" dos cenários foram obtidos **rodando** as funções reais de score, CC, validação e PDF (o mesmo empacotamento da suíte `testes/`), fora do repositório.

---

## 1. Objetivo

No fluxo do **Cliente**, nos ambientes Home / Sala, Office (os dois usam o formulário "home") e Outros, a pergunta "Possui ou pretende adquirir eletrônicos para este ambiente?" abre uma lista de eletrônicos quando a resposta é "Sim". Se o cliente adiciona uma TV, responde que o ponto elétrico **não** está na posição final e depois muda a resposta para "Não", a lista some da tela, mas continua guardada. Hoje o sistema continua contando essa TV que o cliente disse não existir:

- o ambiente ganha +2 pontos de "ponto da TV fora do painel";
- a Revisão mostra a CC "deslocar os pontos elétricos para dentro da posição do painel de TV" no bloco "Risco Médio";
- o PDF mostra "Ponto fora do painel" no Resumo Executivo e soma os 2 pontos no "RISCO … (x pts)" do ambiente, sem mostrar a pergunta da TV que justificaria isso;
- a validação pode **travar o avanço** com um erro num campo que não aparece na tela.

O objetivo é: **quando a resposta de eletrônicos não for "Sim", nada que dependa da lista de eletrônicos (TV, ponto da TV) pode pontuar, gerar CC, aparecer no resumo ou ser exigido na validação.** O resto continua igual.

---

## 2. Divergências entre o card e o código medido

O card pediu para conferir e documentar. Resultado:

1. **O PDF não imprime o texto completo da CC da TV.** Medido: no cenário fantasma, o PDF da Sala sai com "RISCO BAIXO (3 pts)", com a linha do Resumo Executivo "Home / Sala — Ponto fora do painel — Eletrônicos indefinidos — BAIXO" e com **uma única** CC impressa: a de eletrônicos indefinidos. A frase "DEVERÁ DESLOCAR OS PONTOS ELÉTRICOS PARA DENTRO DA POSIÇÃO DO PAINEL DE TV" **não aparece** no PDF, porque no PDF a CC só é impressa embaixo da pergunta do ponto da TV, e essa pergunta só sai com eletrônicos "Sim" (`pdf.js:515-522`). Onde o texto completo aparece é na **tela de Revisão**, no bloco "Risco Médio" (`StepRevisao.jsx:98-108`). Ou seja: o cliente assina um PDF com "Ponto fora do painel" no resumo e pontos a mais, e viu a CC completa na Revisão antes de gerar.
2. **A CC e o ponto de "eletrônicos indefinidos" na Sala NÃO fazem parte do bug.** O card cita o gatilho de eletrônicos indefinidos (+1) da Sala junto com o da TV. Esse +1 é o comportamento correto da resposta "Não" (regra S-15 do inventário, teste T-S18) e continua depois da correção, nas duas opções. Em Outros esse gatilho não existe (regra S-15, teste T-S19) e continua não existindo.
3. **`formUtils.js` não fica em `src/domain/`.** O card fala em "regra no domain/ (scoreEngine.js e formUtils.js)". Medido: o arquivo fica em `src/steps/StepPerguntasPorAmbiente/formUtils.js`. Ele é um arquivo comum (não é tela), já testado pela suíte (T-F01 a T-F17), então a regra pode morar nele sem refatoração. Não é preciso mover o arquivo.
4. **Linhas citadas no inventário andaram.** O inventário (K-01) cita `FormHomeSalaOffice.jsx:64` e `FormOutros.jsx:396`. Hoje a pergunta de eletrônicos está em `FormHomeSalaOffice.jsx:66` e `FormOutros.jsx:401`.
5. **O "Não" de todos os formulários tem um encaixe pronto para limpar respostas, mas ninguém usa.** O botão Sim/Não dos formulários aceita uma ação extra ao clicar "Não" (`FormHomeSalaOffice.jsx:45-58`, `FormOutros.jsx:32-45`, igual em Cozinha e Dormitório). Busca em `src/steps/StepPerguntasPorAmbiente/`: nenhuma chamada passa essa ação. Nenhum "Não" do Cliente limpa resposta dependente hoje.
6. **A trava da validação foi confirmada** (detalhe na seção 3.4).
7. **A TV fantasma pode mudar a classificação, não só os pontos.** Medido: Sala com eletrônicos "Não", rodapé ausente e cortineiro não instalado deveria ter 3 pontos (BAIXO); com a TV fantasma fica com 5 pontos (**MÉDIO**), e a capa do PDF passa a dizer "RISCO MÉDIO".

---

## 3. Como funciona hoje (medido)

### 3.1 Tela (formulários Home/Sala/Office e Outros)

- A lista de eletrônicos e o cartão de cada TV (com a pergunta "O ponto elétrico da TV já está na posição final?" e a mensagem de erro dela) só aparecem com eletrônicos "Sim": `FormHomeSalaOffice.jsx:71` (bloco) e `:93-122` (cartão da TV, erro em `:106`); `FormOutros.jsx:403` (bloco) e `:430-465` (cartão da TV, erro em `:443`).
- Clicar "Não" só grava a resposta "Não"; a lista de eletrônicos e a resposta do ponto da TV continuam guardadas (`FormProvider.jsx:176-189`, ação que grava uma resposta só).
- Remover a TV da lista não limpa a resposta do ponto da TV (`FormProvider.jsx:254-263`), mas isso já é inofensivo hoje: sem TV na lista, nada conta o ponto.
- O rascunho inteiro é salvo no navegador a cada mudança (`FormProvider.jsx:325-328`), então a lista fantasma sobrevive a recarregar a página.

### 3.2 Score (`src/domain/scoreEngine.js`)

- TV de Home/Outros (`scoreEngine.js:84-92`): conta a TV se **existe TV na lista** e o ponto está "Não". **Não confere a resposta de eletrônicos.** Este é o defeito.
- Compare com a TV do Dormitório (`scoreEngine.js:76-83`), que só conta com "Terá TV" = Sim. É o mesmo padrão usado no rebaixo (`:49-51`, só com G5 = Sim, teste T-S08 "G5 desligado ignora a lista preenchida"), no granito (`:59`) e no tanque (`:67`): a resposta de cima manda, a de baixo só vale se a de cima liberar.
- Regra DIV-07 (`scoreEngine.js:73-74`): se o ambiente está nos "pontos pendentes" do G4, a TV vale 0 pontos, mas o gatilho e a CC continuam. Medido no cenário fantasma com G4: o ambiente fica com "Pontos pendentes — Ponto fora do painel — Eletrônicos indefinidos".
- Eletrônicos indefinidos (`scoreEngine.js:102-108`): só Home, só com resposta "Não". Correto, não muda.

### 3.3 CCs (`src/domain/ccBuilder.js`)

A CC da TV (`ccBuilder.js:119-128`) nasce **só** do gatilho do score. Não lê a lista. Corrigindo o score, a CC some sozinha; `ccBuilder.js` não precisa mudar.

### 3.4 Validação (`src/steps/StepPerguntasPorAmbiente/formUtils.js`)

- `formUtils.js:167-172`: em Home e Outros, se **existe TV na lista** e o ponto da TV está sem resposta, dá erro "Selecione uma opção" no ponto da TV. **Também não confere a resposta de eletrônicos.**
- `formUtils.js:196-201`: a validação da lista (itens, medidas, polegadas) já só roda com eletrônicos "Sim". Correto.
- **Trava confirmada (medido):** Sala ou Outros com eletrônicos "Não", TV na lista e ponto da TV sem resposta, todas as outras perguntas respondidas → a validação devolve exatamente um erro, no ponto da TV. Esse erro só é desenhado dentro do cartão da TV, que está escondido. O botão "Avançar" chama a validação (`StepPerguntasPorAmbiente.jsx:47-51` e `:64-65`), que barra; a rolagem até o primeiro erro procura a mensagem na tela (`scrollUtils.js:1-6`) e não acha nada. **Resultado para o cliente: clica "Avançar" e nada acontece, sem nenhuma mensagem.** Só sai se voltar para "Sim" e responder o ponto da TV.
- Como chegar nisso: o cliente marca "Sim", clica "+ TV" (o cartão aparece com a pergunta do ponto), não responde o ponto e troca para "Não".
- Com o ponto da TV respondido ("Não"), a validação passa (medido), e o problema vira só o de score/CC/PDF.

### 3.5 Revisão (`src/steps/StepRevisao/StepRevisao.jsx`)

Calcula score e CCs na hora (`StepRevisao.jsx:23-24`) e mostra a CC completa da TV no bloco "Risco Médio" (`:98-108`) e os pontos inflados no selo do ambiente (`:69-82`). Corrigindo o score, a Revisão se corrige sozinha; o arquivo não precisa mudar.

### 3.6 PDF do Cliente (`src/services/pdf.js`)

- Score e CCs vêm das mesmas funções (`pdf.js:94-95`).
- Resumo Executivo: monta uma linha por ambiente com gatilho, com os textos curtos (`pdf.js:215-229`, "Ponto fora do painel" em `:220`; linhas em `:240-258`). Corrigindo o score, "Ponto fora do painel" sai sozinho.
- "RISCO … (x pts)" por ambiente: `pdf.js:338`, também vem do score.
- Checklist completa: a pergunta do ponto da TV e a tabela de eletrônicos **já** só saem com eletrônicos "Sim" (`pdf.js:515`). Correto, não muda.
- Dados escondidos (formato V1): `pdf.js:574-575` grava as respostas exatamente como estão no estado, inclusive a lista fantasma.

**`pdf.js` não precisa mudar em nenhuma das duas opções.**

### 3.7 Importação de PDF (`src/services/importacaoPdf.js`)

`lerDadosPdf` devolve as respostas exatamente como foram gravadas (`importacaoPdf.js:35-73`), e a importação leva direto para a Revisão (`SelecaoPerfil.jsx:31`). Medido: gerando o PDF do cenário fantasma, lendo de volta os dados escondidos e recalculando, o score volta com a TV fantasma (3 pontos na Sala). **Todo PDF já gerado com a lista fantasma reabre com o erro.** O mesmo vale para rascunhos já salvos no navegador de quem está no meio de um preenchimento.

---

## 4. Relação com scripts existentes

| Item | Relação |
|---|---|
| `npm test` (suíte em `testes/`, 182 casos passando em 05/12/2026) | Recebe os casos novos do cenário fantasma (seção 9). Nenhum caso existente deve mudar de valor esperado (lista na seção 9.3) |
| `npm run build` e teste manual no `npm run dev` | Obrigatórios antes do commit, como manda o `CLAUDE.md` |
| Leitores Python dos dados escondidos (Assistente de E-mail, ficha do contrato #126, Conferência Preventiva #119) | O formato V1 **não muda** em nenhuma opção. Ver risco R-1 sobre o conteúdo |
| `replay_jules/` | Não afetado (a rodada 2 usa eletrônicos "Não" com lista vazia) |
| Sessão paralela (card CHECKLIST_ACEITA_IN) | Sem sobreposição de código: aquele PRD declara não tocar `src/domain/`, `pdf.js` nem `importacaoPdf.js` (seção 6 dele), e não mexe em `formUtils.js` nem nos formulários de ambiente |

---

## 5. DECISÃO TOMADA — opção B (Everton, 07/12/2026)

Há duas formas de corrigir. As duas resolvem o caso de quem preenche **daqui para frente** na tela. A diferença está no que acontece com o dado e com os PDFs e rascunhos que já existem.

### Opção A — Limpar a lista ao clicar "Não"

Ao clicar "Não" em eletrônicos, a lista de eletrônicos e a resposta do ponto da TV são apagadas na hora.

- **A favor:** o dado some de verdade; o PDF novo não carrega mais a lista nos dados escondidos.
- **Contra:**
  - se o cliente clicar "Não" por engano, perde todas as TVs e eletrônicos cadastrados (medidas, modelos, links) e precisa digitar tudo de novo;
  - **não corrige PDFs já gerados nem rascunhos já salvos**: quem importar um PDF antigo com a lista fantasma continua vendo a TV no score, na Revisão e no PDF novo — a não ser que se acrescente também uma limpeza na hora de importar/restaurar (mais escopo);
  - a regra fica dentro das telas (`FormHomeSalaOffice.jsx` e `FormOutros.jsx`), contrariando a orientação do `CLAUDE.md` ("Ao mudar comportamento de score, CC ou perguntas, editar o `domain/`");
  - **sem teste automatizado** na suíte atual: os testes não leem telas (item "Limpeza de respostas ao trocar Sim/Não" da lista N do `PRD_TESTES_REGRESSAO_CHECKLIST_DINAMICA.md`). Para ter teste, o Spec teria de tirar a limpeza da tela para um arquivo testável (refatoração pequena, mas extra).

### Opção B — Score e validação ignoram a lista quando eletrônicos não é "Sim"

O score (TV de Home/Outros) e a validação (ponto da TV) passam a exigir eletrônicos = "Sim", do mesmo jeito que a TV do Dormitório já exige "Terá TV" = Sim.

- **A favor:**
  - a regra fica em dois pontos de cálculo (`scoreEngine.js` e `formUtils.js`), e Revisão, CC e PDF se corrigem sozinhos porque todos usam essas funções;
  - se o cliente voltar para "Sim", as TVs reaparecem como ele deixou;
  - **corrige também PDFs já gerados, PDFs importados e rascunhos salvos**, sem mexer neles;
  - segue o padrão que o projeto já usa (Dormitório, rebaixo, granito, tanque e o próprio PDF, que já ignora a lista com "Não");
  - **tem teste automatizado direto** na suíte que já existe, sem refatorar.
- **Contra:** a lista "fantasma" continua guardada no rascunho e nos dados escondidos do PDF (só deixa de contar). Quem ler esses dados por fora precisa olhar a resposta de eletrônicos antes da lista (risco R-1).

### Recomendação

**Opção B.** Em uma frase: ela corrige o cálculo num lugar só e cobre também os PDFs e rascunhos antigos sem apagar nada do cliente; o preço é a lista continuar guardada (sem contar) nos dados do PDF. Combinar A e B é possível, mas soma o risco de perda de dados da A sem proteger nada além do que a B já protege.

**Os critérios de aceitação (seção 10) estão marcados com a opção a que se aplicam: "Ambas", "Só B" ou "Só A".**

---

## 6. Arquivos afetados

### Se a opção escolhida for B (recomendada)

| Arquivo | O que muda |
|---|---|
| `src/domain/scoreEngine.js` | **Alterado** — no bloco da TV de Home/Outros (`:84-92`), a TV da lista só conta com eletrônicos = "Sim". Nada mais muda no arquivo |
| `src/steps/StepPerguntasPorAmbiente/formUtils.js` | **Alterado** — no bloco do ponto da TV de Home/Outros (`:167-172`), o ponto só é exigido com eletrônicos = "Sim". Nada mais muda no arquivo |
| `testes/S_score.test.js`, `testes/C_ccs.test.js`, `testes/F_validacao.test.js`, `testes/P_pdf_cliente.test.js` | **Casos novos** (seção 9). Casos existentes não mudam |
| `PRDS_E_SPECS/INVENTARIO_FEATURES_CHECKLIST_DINAMICA.md` e `PRDS_E_SPECS/PRD_TESTES_REGRESSAO_CHECKLIST_DINAMICA.md` | **Atualizados ao fim do ciclo** — K-01 passa a "corrigido", regras S-12 e F-08 ganham "só com eletrônicos Sim" (troca de texto nas linhas existentes, sem linhas novas soltas) |

### Se a opção escolhida for A

| Arquivo | O que muda |
|---|---|
| `src/steps/StepPerguntasPorAmbiente/FormHomeSalaOffice.jsx` | **Alterado** — o "Não" de eletrônicos (`:66`) passa a apagar a lista de eletrônicos e a resposta do ponto da TV, usando o encaixe que já existe (`:45-58`) |
| `src/steps/StepPerguntasPorAmbiente/FormOutros.jsx` | **Alterado** — mesma coisa no "Não" de eletrônicos (`:401`), encaixe em `:32-45` |
| Arquivo testável para a limpeza (só se o Everton quiser teste automatizado) | **Novo ou alterado** — o Spec define onde; sem isso, a opção A fica sem teste automatizado |
| Os dois documentos da tabela acima | **Atualizados ao fim do ciclo**, como na B |

### Em nenhuma das opções

`CLAUDE.md`: nenhuma mudança prevista (não descreve esta regra). Se o Spec achar necessário, perguntar ao Everton antes.

---

## 7. O que será adicionado, removido e não tocado

### Adicionado
- Na B: a condição "eletrônicos = Sim" nos dois pontos de cálculo. Na A: a limpeza ao clicar "Não".
- Casos de teste de regressão do cenário fantasma (seção 9).

### Removido
- Nada é removido do código. Nenhuma pergunta, texto, CC, pontuação ou campo sai.
- Na A, o que "some" é o **dado** do cliente (lista e ponto da TV) no momento do clique em "Não".

### Não será tocado (em hipótese alguma)
- **Formato V1 dos dados escondidos** (`importacaoPdf.js` e `pdf.js:574-575`): contrato com leitores Python. Nenhuma chave nova, nenhuma chave renomeada, nenhuma versão nova.
- `src/services/pdf.js`: não precisa mudar (seção 3.6). A pergunta da TV, a tabela de eletrônicos, o Resumo e os textos curtos ficam como estão.
- `src/domain/ccBuilder.js`, `src/domain/checklistTextos.js`: nenhum texto de CC muda; a CC só deixa de nascer porque o gatilho não nasce.
- `src/steps/StepRevisao/StepRevisao.jsx`: se corrige sozinha.
- Pontuação e níveis: TV continua +2 (Médio) e a CC continua nível MÉDIO quando a TV é real; eletrônicos indefinidos continua +1 na Sala; Outros continua sem gatilho de eletrônicos indefinidos; regra DIV-07 continua igual.
- **Dormitório** (score já exige "Terá TV" = Sim), **eletros da Cozinha/Outros** (PDF e validação já exigem a resposta "Sim"), **fluxo do Projetista/Vendedor** (`/vendedor/*`), **Venda futura** (`/futura/*`).
- `schema.js` (valores iniciais) e o restante do `FormProvider.jsx`.
- Na B, as telas `FormHomeSalaOffice.jsx` e `FormOutros.jsx` não mudam. Na A, só o "Não" de eletrônicos muda; nenhum outro botão.

---

## 8. Pesquisa de padrões externos (resumo)

O guia oficial do React sobre estrutura de estado recomenda evitar estados que possam "se contradizer" e calcular o que dá para derivar, em vez de guardar cópias. As duas opções atendem isso de formas diferentes: a A elimina a contradição apagando o dado; a B faz o cálculo derivar sempre da resposta de cima. Para este projeto, a B é a mais simples porque o próprio código já faz assim em cinco lugares (Dormitório, rebaixo, granito, tanque e o PDF dos eletrônicos), não precisa de biblioteca nem de mudança de tela, e não exige migrar dados antigos. Nenhuma dependência nova em nenhuma opção.

---

## 9. Testes de regressão

Seguem as regras do `PRD_TESTES_REGRESSAO_CHECKLIST_DINAMICA.md` (seção 5): esperado escrito por extenso (sem importar textos, listas ou constantes do código), dados fictícios (contrato TA9001, "CLIENTE FICTICIO TESTE"), sem `skip`/`todo`/`only`, texto completo de CC só no grupo C. A entrada "TV fantasma" é sempre: eletrônicos "Não", lista com uma TV de 55 polegadas com medidas (o construtor de teste que já existe), ponto da TV "Não". Os IDs abaixo são sugestão; o Spec confirma.

### 9.1 Casos novos (opção B)

| Caso | Arquivo | O que confere |
|---|---|---|
| T-S30 | S_score | Sala com TV fantasma: 1 ponto, BAIXO, único gatilho "eletrônicos indefinidos" |
| T-S31 | S_score | Outros com TV fantasma: 0 pontos, BAIXO, nenhum gatilho |
| T-S32 | S_score | Office com TV fantasma + rodapé ausente + cortineiro não instalado: 3 pontos, BAIXO (hoje 5, MÉDIO) |
| T-S33 | S_score | Sala com TV fantasma e ambiente nos pontos pendentes do G4: gatilhos "pontos indefinidos" e "eletrônicos indefinidos", 3 pontos, nenhum gatilho de TV |
| T-S34 | S_score | Outros com eletrônicos sem resposta e TV na lista com ponto "Não": nenhum gatilho de TV |
| T-C17 | C_ccs | Sala com TV fantasma: exatamente uma CC, a de eletrônicos indefinidos, nível BAIXO, texto completo; Outros com TV fantasma: nenhuma CC |
| T-F18 | F_validacao | Sala e Outros com eletrônicos "Não", TV na lista, ponto da TV sem resposta e as demais perguntas obrigatórias respondidas: nenhum erro |
| T-F19 | F_validacao | Sala com eletrônicos sem resposta e TV na lista sem ponto: erro só em eletrônicos ("Selecione uma opção"), nenhum erro no ponto da TV |
| T-P38 | P_pdf_cliente | PDF da Sala com TV fantasma: Resumo com a linha "Home / Sala", "Eletrônicos indefinidos", "BAIXO"; "RISCO BAIXO (1 pts)"; sem "Ponto fora do painel" em lugar nenhum; sem a pergunta do ponto da TV; sem tabela de eletrônicos; sem o subtítulo de seção "Eletrônicos" (`pdf.js:524`, impresso logo antes da tabela). A ausência do subtítulo é conferida pelo texto **igual** a "Eletrônicos", sozinho (como em T-P25), e **não** por "contém" ou "começa com": "Eletrônicos indefinidos" continua aparecendo no Resumo e o trecho "ELETRÔNICOS NÃO FORAM DEFINIDOS" continua na CC, e os dois têm de estar presentes |
| T-P39 | P_pdf_cliente | PDF só com Outros com TV fantasma: Resumo Executivo sem tabela; "RISCO BAIXO (0 pts)"; sem "Ponto fora do painel" |

### 9.2 Se a opção for A

Os casos da 9.1 **não podem ser escritos** como estão: na A o cálculo não muda, então uma entrada com a lista fantasma continua dando TV (e o teste falharia). Teste automatizado na A só existe se o Spec mover a limpeza para um arquivo testável; aí o caso confere "eletrônicos 'Não' → lista vazia e ponto da TV sem resposta". Sem isso, a A fica só com conferência manual.

### 9.3 Testes existentes que podem ser afetados

Todos usam eletrônicos "Sim" com TV, ou "Não" com lista vazia/sem TV, então **devem continuar verdes sem mudar nada** nas duas opções. Se algum ficar vermelho, parar e registrar no Spec antes de mexer no esperado.

- `S_score`: T-S14 (TV da Sala pela lista), T-S15 (TV de Outros pela lista), T-S18 (eletrônicos indefinidos na Sala), T-S19 (Outros sem eletrônicos indefinidos), T-S26 (global ALTO com Sala "Não").
- `C_ccs`: T-C09 (CC da TV em Dormitório, Sala e Outros), T-C11 (CC de eletrônicos indefinidos).
- `F_validacao`: T-F03 e T-F05 (defaults de Home e Outros), T-F08 e T-F09 (lista vazia e medidas), T-F13 (ponto da TV e polegadas obrigatórios com "Sim").
- `P_pdf_cliente`: T-P05 (capa ALTO com Sala "Não"), T-P24 (tabela de eletrônicos), T-P25 (lista residual sem TV com "Não"), T-P26 e T-P27 (ponto da TV com CC em Sala e Outros), T-P36 (CC de eletrônicos sob a pergunta).
- `I_importacao_pdf`: T10 (usa eletrônicos "Não" com lista vazia).

---

## 10. Critérios de aceitação

Coluna "Opção": **Ambas** = vale para A e B; **Só B** / **Só A** = só para a opção escolhida. "TV fantasma" = o cliente marca eletrônicos "Sim", adiciona uma TV de 55 polegadas com medidas, responde "Não" ao ponto da TV e depois troca eletrônicos para "Não". Os critérios marcados "(tela)" são conferidos à mão no `npm run dev`; os demais têm caso automatizado na seção 9 (na opção B).

### 10.1 Cenário principal

| # | Opção | Entrada | Resultado esperado |
|---|---|---|---|
| CA-01 | Ambas | Sala (Home / Sala) com TV fantasma, rodapé "Sim", cortineiro "Não" | Ambiente com **1 ponto, BAIXO**. Único motivo: eletrônicos indefinidos. Nenhum ponto de TV |
| CA-02 | Ambas | Outros com TV fantasma, granito "Não", tanque "Não", eletrodomésticos "Não", rodapé "Sim", cortineiro "Não" | Ambiente com **0 pontos, BAIXO**, sem nenhum motivo |
| CA-03 | Ambas | Office com TV fantasma, rodapé "Não", cortineiro "Sim" e não instalado | **3 pontos, BAIXO** (hoje sai 5 pontos, MÉDIO). Capa do PDF: "RISCO BAIXO" |
| CA-04 | Ambas | Sala com TV fantasma | Lista de CCs: **exatamente uma**, nível BAIXO, texto "CLIENTE CIENTE E DE ACORDO QUE OS ELETRÔNICOS NÃO FORAM DEFINIDOS NO PROJETO E DEVERÃO SER ADQUIRIDOS DE ACORDO COM OS VÃOS PREVISTOS." Nenhuma CC com "DEVERÁ DESLOCAR OS PONTOS ELÉTRICOS PARA DENTRO DA POSIÇÃO DO PAINEL DE TV" |
| CA-05 | Ambas | Outros com TV fantasma (como CA-02) | Nenhuma CC |
| CA-06 | Ambas (tela) | Sala com TV fantasma, chega na Revisão | Não existe bloco "Risco Médio" com a CC do painel de TV; o selo da Sala mostra BAIXO com 1 ponto; a CC de eletrônicos indefinidos aparece no bloco "Risco Baixo" |
| CA-07 | Ambas | PDF da Sala com TV fantasma (como CA-01) | Resumo Executivo com a linha: "Home / Sala" — "Eletrônicos indefinidos" — "BAIXO". Na seção da Sala: "RISCO BAIXO (1 pts)"; pergunta de eletrônicos com "Resposta: Não" e a CC de eletrônicos indefinidos logo abaixo. **Em nenhum lugar** do PDF: "Ponto fora do painel", a pergunta "O ponto elétrico da TV já está na posição final?", a tabela de eletrônicos, nem o **subtítulo de seção "Eletrônicos" sozinho** (o que `pdf.js:524` imprime antes da tabela). Atenção: o texto "Eletrônicos indefinidos" **continua aparecendo** no Resumo Executivo, e a CC de eletrônicos indefinidos continua embaixo da pergunta. O ausente é só a linha cujo texto inteiro é "Eletrônicos" |
| CA-08 | Ambas | PDF só com Outros com TV fantasma (como CA-02) | Título "Resumo Executivo" sem tabela (nenhum ambiente com motivo); "RISCO BAIXO (0 pts)"; nenhum "Ponto fora do painel" |
| CA-09 | Ambas | Sala com TV fantasma e a Sala marcada no G4 (pontos pendentes) | Motivos: pontos indefinidos e eletrônicos indefinidos; **3 pontos, BAIXO**. Resumo: "Pontos pendentes — Eletrônicos indefinidos" (hoje: "Pontos pendentes — Ponto fora do painel — Eletrônicos indefinidos"). Nenhuma CC de TV |

### 10.2 Validação (cenários de erro)

| # | Opção | Entrada | Resultado esperado |
|---|---|---|---|
| CA-10 | Ambas (tela) | Cliente marca "Sim", clica "+ TV", **não** responde o ponto da TV, preenche as medidas, troca para "Não", responde rodapé e cortineiro e clica "Avançar" | Avança para o próximo ambiente (ou para a Revisão). Hoje: o botão não faz nada e nenhuma mensagem aparece |
| CA-11 | Só B | Validação da Sala e de Outros com eletrônicos "Não", TV na lista, ponto da TV sem resposta, demais perguntas obrigatórias respondidas | Nenhum erro |
| CA-12 | Ambas | Sala com eletrônicos "Sim", TV de 55 polegadas com medidas, ponto da TV sem resposta | Continua o erro "Selecione uma opção" no ponto da TV, **visível** embaixo da pergunta (comportamento atual mantido, T-F13) |
| CA-13 | Só B | Sala com eletrônicos sem resposta e TV na lista sem ponto (só acontece com dado alterado ou importado) | Erro "Selecione uma opção" só em eletrônicos; nenhum erro no ponto da TV. Score sem gatilho de TV |
| CA-14 | Ambas (tela) | Sala com eletrônicos "Não" e nenhum eletrônico cadastrado antes | Avança normalmente; Sala com 1 ponto e CC de eletrônicos indefinidos (comportamento atual mantido) |

### 10.3 Voltar para "Sim" (muda conforme a opção)

| # | Opção | Entrada | Resultado esperado |
|---|---|---|---|
| CA-15 | Só B (tela) | Depois da TV fantasma, o cliente volta eletrônicos para "Sim" | A TV reaparece com as medidas e polegadas que tinha, e o ponto da TV aparece marcado "Não" com o aviso de CC. Score volta a ter a TV: Sala com 2 pontos de TV; CC do painel de TV volta na Revisão e no PDF, embaixo da pergunta do ponto |
| CA-16 | Só A (tela) | Cliente clica "Não" em eletrônicos depois de cadastrar uma TV | A lista de eletrônicos e a resposta do ponto da TV são apagadas na hora (inclusive no rascunho salvo: recarregar a página não traz a TV de volta) |
| CA-17 | Só A (tela) | Depois de CA-16, o cliente volta para "Sim" e clica "Avançar" sem cadastrar nada | Lista vazia, ponto da TV sem resposta; erro "Adicione ao menos um eletrônico" visível. Ele precisa cadastrar a TV e responder o ponto de novo |

### 10.4 PDFs e rascunhos que já existem

| # | Opção | Entrada | Resultado esperado |
|---|---|---|---|
| CA-18 | Só B (tela) | Importar um PDF do Cliente gerado **antes** da correção com a TV fantasma na Sala (eletrônicos "Não", TV na lista, ponto "Não") | Revisão mostra a Sala com 1 ponto, BAIXO, sem CC de TV; PDF novo sem "Ponto fora do painel". Com a opção A, este cenário **continua com o erro** (risco R-3) |
| CA-19 | Só B (tela) | Rascunho salvo no navegador antes da atualização, com TV fantasma; cliente escolhe "Sim, continuar" | Mesmo resultado de CA-18 |
| CA-20 | Ambas | PDF novo de qualquer cenário deste PRD, lido de volta pelos dados escondidos | Continuam as mesmas 4 chaves (identificação, ambientes, globais, respostas) com a marca "V1:". Na B, as respostas da Sala trazem eletrônicos "Não" **e** a lista com a TV como o cliente deixou. Na A, trazem eletrônicos "Não" e lista vazia |

### 10.5 Não regressão

| # | Opção | Entrada | Resultado esperado |
|---|---|---|---|
| CA-21 | Ambas | Sala com eletrônicos "Sim", TV de 55 polegadas, ponto "Não" | Igual a hoje: 2 pontos de TV, CC do painel de TV nível MÉDIO; no PDF, pergunta do ponto com "Resposta: Não", a CC logo abaixo e depois a tabela de eletrônicos (T-S14, T-C09, T-P26) |
| CA-22 | Ambas | Outros com eletrônicos "Sim", TV, ponto "Não" | Igual a hoje: 2 pontos de TV, CC impressa embaixo da pergunta do ponto (T-S15, T-P27) |
| CA-23 | Ambas | Dormitório com "Terá TV" = Sim e ponto "Não"; Dormitório com "Terá TV" = Não | Igual a hoje: 2 pontos e CC no primeiro; nada de TV no segundo |
| CA-24 | Ambas | Cozinha e Outros com eletrodomésticos "Não" e lista de eletros preenchida antes | Igual a hoje (fora do escopo; nenhum comportamento de eletros muda) |
| CA-25 | Ambas | Fluxo do Projetista e Venda futura | Nenhuma mudança (arquivos não tocados) |
| CA-26 | Ambas | `npm test` depois da implementação | Todos os casos passam, 0 pulados, 0 falhando; os casos da seção 9.3 sem alteração de esperado; os casos novos da 9.1 presentes (na B) |
| CA-27 | Ambas | `npm run build` | Compila sem erro |

---

## 11. Premissas assumidas

1. Só a resposta "Sim" dá valor à lista de eletrônicos. "Não" e "sem resposta" são tratados igual: a lista não conta.
2. A pergunta do ponto da TV de Home/Outros só faz sentido com TV na lista **e** eletrônicos "Sim" (a tela já pensa assim; o cálculo passa a pensar igual).
3. A CC e o +1 de eletrônicos indefinidos na Sala com resposta "Não" estão certos e ficam (regra S-15, decidida antes deste card).
4. A suíte tem 182 casos passando em 05/12/2026 (medido com `npm test`).
5. Os leitores Python não calculam score nem CC a partir dos dados escondidos (o formato V1 não leva score nem CC, `importacaoPdf.js:5`). Não foi possível conferir o código desses leitores daqui.
6. A sessão paralela (CHECKLIST_ACEITA_IN) não altera `scoreEngine.js`, `formUtils.js` nem os formulários de ambiente.

---

## 12. Riscos identificados

| # | Risco | Efeito | Mitigação |
|---|---|---|---|
| R-1 | (B) A lista fantasma continua nos dados escondidos do PDF | Um leitor Python que leia a lista de eletrônicos sem olhar a resposta "eletrônicos" veria uma TV que o cliente negou | Formato não muda. Registrar no Spec um aviso curto aos donos dos leitores: "a lista de eletrônicos só vale com eletrônicos = Sim" (mesma regra que o PDF impresso já segue) |
| R-2 | (A) Clique em "Não" por engano | Cliente perde TVs e eletrônicos cadastrados (medidas, modelos, links) | Nenhuma no escopo; seria preciso pedir confirmação antes de apagar (mais escopo) |
| R-3 | (A) PDFs já gerados e rascunhos salvos continuam com a lista fantasma | Bug continua aparecendo para quem importa PDF antigo ou retoma rascunho | Exigiria limpeza também na importação/restauração (mais escopo, em arquivo de tela) |
| R-4 | (A) Sem teste automatizado | Regressão não é pega pelo `npm test` | Só com refatoração pequena (seção 9.2) |
| R-5 | O teste novo copiar um erro | Teste "protege" o comportamento errado | Esperados escritos por extenso neste PRD (seção 10), conferidos contra o cálculo à mão; valores "hoje" medidos para comparação |
| R-6 | O Spec mexer em `pdf.js` ou no formato V1 "para garantir" | Risco de quebrar o contrato com os leitores Python e casos P que hoje passam | Seção 7 proíbe; `pdf.js` já se corrige pelo score (seção 3.6) |
| R-7 | (B) Cliente que volta para "Sim" estranhar a TV reaparecer | Pequena surpresa na tela | É o comportamento desejado (o dado é dele); a TV volta exatamente como ele deixou |
| R-8 | Números de linha deste PRD andarem até a implementação | Referência errada no Spec | O Spec remede as linhas antes de usar |

---

## 13. Fora de escopo

- Dormitório (score já exige "Terá TV" = Sim).
- Eletros da Cozinha e de Outros (PDF e validação já exigem a resposta "Sim").
- Fluxo do Projetista/Vendedor e Venda futura.
- Formato V1 dos dados escondidos do PDF.
- Limpar outras respostas dependentes (cortineiro, tanque, granito, G1-G5): o padrão do projeto é o cálculo ignorar a resposta de baixo, e isso já funciona nesses casos.
- Mudar textos de CC, pontuação, níveis ou o Resumo Executivo.

---

**Fim do PRD. Aprovado com a opção B em 07/12/2026.**
