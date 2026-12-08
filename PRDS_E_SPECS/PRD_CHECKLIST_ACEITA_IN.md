# PRD — Aceitar contratos da loja Interlagos (IN)

**Status:** Aprovado pelo Everton em 08/12/2026, já com o teste automático
**Data:** 2026-12-05
**Origem:** card Trello "CHECKLIST_ACEITA_IN"
**Autor:** Claude (gerado após pesquisa da base de código)

---

## 1. Objetivo

Hoje um vendedor freelancer da loja Interlagos não consegue preencher o checklist: o campo "Número do contrato" só aceita contratos que começam com IT, SM, TA, PIN ou STA. Sem checklist, o e-mail de liberação desse contrato vira Pendência.

A meta é que contratos começando com **IN** (Interlagos) passem a ser aceitos nas telas de identificação, e que a mensagem de erro do campo passe a citar as 6 lojas. Nada mais muda.

É um ajuste pequeno. Como essa validação **bloqueia contrato**, ela ganha teste automático; para isso, a regra e a mensagem saem das duas telas e passam a existir uma vez só, em `src/domain/contrato.js`.

---

## 2. Relação com os arquivos existentes

A lista de siglas aceitas existe em **dois lugares** do `src/`, sempre no mesmo formato (sigla seguida de um ou mais números, sem nada antes nem depois):

- **Tela de identificação do Cliente** — `src/steps/StepIdentificacao/StepIdentificacao.jsx`. Regra de validação na linha 10; mensagem de erro na linha 35. O que o usuário digita é convertido para maiúscula na linha 151.
- **Tela de identificação do Projetista** (fluxo "Normal") — `src/steps/vendedor/StepIdentificacaoVendedor/StepIdentificacaoVendedor.jsx`. Regra de validação na linha 9; mensagem de erro na linha 18 (vale para cada um dos contratos, inclusive os adicionais). Conversão para maiúscula na linha 43.

**Atenção — a tela do Cliente é usada em dois fluxos.** O mesmo componente `StepIdentificacao` aparece em `src/App.jsx:165` (rota `/identificacao`, fluxo do Cliente) e em `src/App.jsx:187` (rota `/futura/identificacao`, **Venda Futura**, acessada por Projetista → Venda futura). O card fala só em Cliente e Projetista, mas a Venda Futura **passa a aceitar IN automaticamente**, porque é o mesmo arquivo. Isso é desejado (um contrato de Interlagos também pode ser venda futura) e ganha critério de aceite próprio na seção 9.

**Padrão seguido:** a regra e a mensagem passam para `src/domain/contrato.js`, e as duas telas usam esse arquivo (o CLAUDE.md do projeto manda deixar regra de negócio em `src/domain/`). Isso substitui a duplicação registrada de propósito em `SPEC_CHECKLIST_VENDEDOR.md:323`. O trade-off é mexer um pouco mais nas duas telas em troca de a regra poder ser testada e de a lista de lojas existir uma vez só neste repositório. A unificação das siglas entre repositórios está prevista no card #121 BIBLIOTECA_COMUM (`PRDS_E_SPECS/INVENTARIO_FEATURES_CHECKLIST_DINAMICA.md:179`) e fica para ele.

---

## 3. Verificação pedida pelo card: a sigla IN afeta algo além das 2 regras e 2 mensagens?

**Resultado: não.** A sigla só é lida nas duas telas de identificação. Detalhe da verificação:

| O que foi verificado | Onde | Conclusão |
|---|---|---|
| Lista de siglas em outro lugar do `src/` | busca por `IT|SM|TA|PIN|STA` em todo o `src/` | só aparece em `StepIdentificacao.jsx:10` e `StepIdentificacaoVendedor.jsx:9` |
| Score de risco | `src/domain/scoreEngine.js` | não lê o contrato |
| Regras de negócio (CCs, schemas, validação do Projetista) | `src/domain/` inteiro | o contrato só aparece como valor inicial vazio (`schema.js:90`, `schemaVendedor.js:44`); nenhuma regra olha a sigla |
| Status por loja | `src/` inteiro | não existe nenhuma regra por loja neste app |
| Nome do PDF do Cliente | `src/services/pdf.js:576` | usa o contrato digitado como está, sem olhar a sigla → `Checklist_Cliente_IN9001_<data>.pdf` |
| Nome do PDF da Venda Futura | `src/services/pdfFutura.js:56` | idem → `Checklist_Futura_IN9001_<data>.pdf` |
| Nome do PDF do Projetista | `src/services/pdfVendedor.js:167` | usa o primeiro contrato preenchido, sem olhar a sigla → `Checklist_Projetista_IN9001_<data>.pdf` |
| Capa do PDF | `pdf.js:125`, `pdfFutura.js:44`, `pdfVendedor.js:86` | imprime o contrato como texto, sem olhar a sigla |
| Telas de revisão | `StepRevisaoFutura.jsx:45`, `StepRevisaoVendedor.jsx:91` | só exibem o contrato |
| Perfis (escolha Cliente / Projetista / Venda futura) | `SelecaoPerfil.jsx`, `EscolhaProjetista.jsx` | não dependem do contrato |
| Dados escondidos no PDF do Cliente (lidos por programas Python externos) | `src/services/importacaoPdf.js:3` e `:8` | o contrato vai dentro da identificação, como texto; o formato V1 não muda |
| Lado Python (repo irmão Nucleo-Liberacao) | `Nucleo-Liberacao/biblioteca_comum/lojas.py:6` e `:15` | já inclui `"IN"` → `"INTERLAGOS"`; há teste lá cobrindo `IN9006` (`tests/test_lojas.py:20`) |

---

## 4. O que será adicionado

1. Nas duas telas de identificação, a sigla **IN** passa a fazer parte das siglas aceitas no número do contrato.
2. Nas duas telas, a mensagem de erro do contrato passa a citar as 6 lojas. Texto proposto (igual nas duas telas): "O contrato deve começar com IT, SM, TA, PIN, STA ou IN seguido dos números".
3. Atualização de uma linha de documentação: `especificacao-checklist-dinamica.md:28` cita as siglas das lojas ("IT, SM, TA, PIN, STA") e passa a citar também IN, para o documento não ficar desatualizado.
4. Arquivo novo `src/domain/contrato.js`, com a regra do contrato e a mensagem de erro, usado pelas duas telas. O comportamento é o de hoje, mais a sigla IN.
5. Teste novo `testes/D_contrato.test.js`, com os casos abaixo.

| Caso | Entrada | Esperado |
|---|---|---|
| T-D01 | `IT9001`, `SM9001`, `TA9001`, `PIN9001`, `STA9001`, `IN9001` | todos aceitos |
| T-D02 | `IN9001` com espaços no começo e no fim | aceito, como hoje |
| T-D03 | vazio, `IN`, `XX9001`, `IN90A1`, `XIN9001`, `9001`, `IN 9001` | todos recusados |
| T-D04 | mensagem de erro | "O contrato deve começar com IT, SM, TA, PIN, STA ou IN seguido dos números" |

**O teste não cobre** se cada tela usa a regra e mostra a mensagem no campo certo; isso fica com a conferência de tela da seção 9.

**Ordem na implementação:** primeiro mover a regra ainda sem IN e confirmar que as 5 lojas atuais passam (prova de que nada mudou); só então acrescentar IN. Antes de começar, atualizar a branch com a `main`, que já tem a correção do card #133.

---

## 5. O que será removido

Nada. As 5 siglas atuais continuam aceitas.

---

## 6. O que não será tocado

- Score de risco e as regras que já existem em `src/domain/`. O card pedia para não mexer ali: entra só um arquivo novo, e nenhuma regra existente muda.
- Geração e nome dos três PDFs (`pdf.js`, `pdfFutura.js`, `pdfVendedor.js`).
- Formato V1 dos dados escondidos no PDF (`importacaoPdf.js`).
- Demais campos das telas de identificação (nome, telefone, CEP, endereço, UF, botões de adicionar/remover contrato).
- O exemplo do campo ("Ex: IT01234") continua o mesmo.
- A conversão para maiúscula já existente.
- O comportamento atual de espaços: a validação ignora espaços no começo e no fim, mas o valor guardado continua como foi digitado (comportamento atual, fora do escopo).
- Testes existentes em `testes/` e o `replay_jules/`.
- Nenhuma dependência nova; em `src/`, o único arquivo novo é `src/domain/contrato.js`.

---

## 7. Premissas assumidas

1. **IN é a sigla da loja Interlagos** e os contratos dela seguem o mesmo formato das outras lojas (sigla + números). Evidência: `Nucleo-Liberacao/biblioteca_comum/lojas.py:6` e `:15`.
   **Contexto de negócio (informado pelo Everton em 06/12/2026):** a loja Interlagos não existe mais como loja física. De vez em quando a diretoria passa o login da loja IN para vendedores freelancers, por isso a sigla está sendo reativada. Consequência: IN passa a ser aceita como sigla de contrato, sem recriar nenhuma regra própria de loja. O guia oficial de processos (Processos-liberacao) ainda não cita a IN e está desatualizado nesse ponto; atualizá-lo fica fora deste PRD.
2. **Os leitores Python externos já aceitam IN.** O cadastro único de lojas do Nucleo-Liberacao já tem IN, e a identificação da loja testa as siglas mais longas primeiro (`lojas.py:6`, comentário na linha 5), então `PIN9001` continua sendo Pinheiros e `IN9001` é Interlagos.
3. **A Venda Futura também deve aceitar IN.** É efeito automático do componente compartilhado e não há motivo de negócio para bloquear Interlagos ali.
4. A ordem das siglas na mensagem (IN por último) é só texto; não afeta a validação.

---

## 8. Riscos identificados

| Risco | Impacto | Mitigação |
|---|---|---|
| Alterar só uma das duas telas e esquecer a outra | Interlagos continua barrado no Cliente ou no Projetista | critérios de aceite cobrem as 3 telas (Cliente, Projetista, Venda Futura) |
| Confundir IN com PIN (IN está "dentro" de PIN) | `PIN9001` deixar de ser aceito ou ser tratado como IN | a regra exige que a sigla esteja no começo do texto; critério C-07 confere que `PIN9001` continua aceito |
| Mover a regra mudar o comportamento sem querer | contrato de loja atual passa a ser barrado | a regra é movida antes de incluir IN, com o teste das 5 lojas atuais passando (T-D01 a T-D03), e depois há a conferência nas 3 telas |
| Mensagem de erro com textos diferentes nas duas telas | inconsistência visual | mesmo texto nas duas (seção 4, item 2) |

**Testes existentes afetados: nenhum.** Verificado: `testes/F_validacao.test.js` testa só a validação dos formulários de ambiente (`formUtils.js`) e `testes/V_validacao_projetista.test.js` testa só `validacaoVendedor.js` — nenhum dos dois toca o contrato. Nenhum arquivo de `testes/` importa as telas de identificação. Os contratos fixos usados nos testes (`TA9001` em `testes/auxiliares/construtores.js:20` e `:88`, `SM9002`, `IT9001`) servem para nome e capa dos PDFs e não passam pela validação; continuam válidos.

---

## 9. Critérios de aceitação

**Decisões do Everton (07/12/2026):** a atualização da linha de documentação (seção 4, item 3) está aceita; o comportamento de espaços continua fora do escopo.

**Decisões do Everton (08/12/2026), que substituem as de 07/12 sobre teste e conferência:** entra teste automático (seção 4, item 5); a conferência de tela é feita como no card #133.

**Quem confere:** Claude, no navegador interno do app, rodando o projeto no computador do Everton, com dados fictícios e sem baixar arquivo. Os cenários C-21 e C-22 são comandos de terminal e rodam fora do navegador.

Conferência de tela no `npm run dev`. Em cada cenário, "aceito" significa que, com os demais campos obrigatórios preenchidos, o botão Avançar leva para a próxima etapa sem mensagem no campo do contrato; "recusado" significa que aparece a mensagem de erro do contrato e a tela não avança.

### Tela do Cliente (`/identificacao`)

- **C-01 — IN aceito.** Entrada: contrato `IN9001`. Resultado: aceito; segue para Ambientes.
- **C-02 — minúscula vira maiúscula.** Entrada: digitar `in9001`. Resultado: o campo mostra `IN9001` e é aceito.
- **C-03 — lojas atuais continuam aceitas.** Entrada: `IT9001`, `SM9001`, `TA9001`, `PIN9001`, `STA9001` (um de cada vez). Resultado: todos aceitos.
- **C-04 — sigla inexistente continua recusada.** Entrada: `XX9001`. Resultado: recusado, com a mensagem "O contrato deve começar com IT, SM, TA, PIN, STA ou IN seguido dos números".
- **C-05 — IN sem número continua recusado.** Entrada: `IN`. Resultado: recusado, mesma mensagem.
- **C-06 — campo vazio continua recusado.** Entrada: contrato em branco. Resultado: recusado, mesma mensagem.
- **C-07 — PIN não é confundido com IN.** Entrada: `PIN9001`. Resultado: aceito (como hoje), e o PDF final sai como `Checklist_Cliente_PIN9001_<data>.pdf`.
- **C-08 — texto no meio continua recusado.** Entrada: `IN90A1` ou `XIN9001`. Resultado: recusado, mesma mensagem.
- **C-09 — PDF com contrato IN.** Entrada: preencher o checklist completo com `IN9001` e gerar o PDF. Resultado: arquivo `Checklist_Cliente_IN9001_<data>.pdf`, capa com "Contrato: IN9001", score e CCs iguais aos que sairiam com qualquer outra sigla para as mesmas respostas.
- **C-10 — importar o PDF gerado.** Entrada: importar pelo botão "Importar PDF" o arquivo gerado em C-09. Resultado: a revisão abre com o contrato `IN9001` preenchido; voltar à identificação e avançar não mostra erro no contrato.

### Tela do Projetista — fluxo Normal (`/vendedor/identificacao`)

- **C-11 — IN aceito.** Entrada: contrato principal `IN9001`. Resultado: aceito; segue para Ambientes.
- **C-12 — minúscula vira maiúscula.** Entrada: digitar `in9001`. Resultado: o campo mostra `IN9001` e é aceito.
- **C-13 — IN em contrato adicional.** Entrada: principal `TA9001`, adicional `IN9002`. Resultado: ambos aceitos.
- **C-14 — lojas atuais continuam aceitas.** Entrada: `IT9001`, `SM9001`, `TA9001`, `PIN9001`, `STA9001`. Resultado: todos aceitos.
- **C-15 — erro em contrato adicional.** Entrada: principal `IN9001`, adicional `XX9002`. Resultado: só o adicional mostra a mensagem "O contrato deve começar com IT, SM, TA, PIN, STA ou IN seguido dos números"; a tela não avança.
- **C-16 — IN sem número recusado.** Entrada: `IN`. Resultado: recusado, mesma mensagem.
- **C-17 — PDF do Projetista.** Entrada: checklist completo com `IN9001` como primeiro contrato. Resultado: arquivo `Checklist_Projetista_IN9001_<data>.pdf`, capa com "Contrato(s): IN9001".

### Tela da Venda Futura (`/projetista` → Venda futura → `/futura/identificacao`)

- **C-18 — IN aceito (efeito automático).** Entrada: contrato `IN9001` e demais campos preenchidos. Resultado: aceito; segue para a Revisão da Venda Futura, que mostra "Contrato: IN9001".
- **C-19 — sigla inexistente recusada.** Entrada: `XX9001`. Resultado: recusado, com a mensagem nova citando as 6 lojas.
- **C-20 — PDF da Venda Futura.** Entrada: gerar o PDF com `IN9001`. Resultado: arquivo `Checklist_Futura_IN9001_<data>.pdf`.

### Regressão geral

- **C-21 — suíte automática.** Entrada: `npm test`. Resultado: todos os testes passam, os existentes sem alteração e os novos T-D01 a T-D04, nenhum pulado.
- **C-22 — build.** Entrada: `npm run build`. Resultado: compila sem erro.
- **C-23 — demais campos inalterados.** Entrada: deixar nome, CEP, UF ou telefone inválidos na tela do Cliente. Resultado: as mesmas mensagens de hoje ("Campo obrigatório", "CEP inválido", "UF deve ter exatamente 2 caracteres", "Telefone incompleto").
