# Memória secundária do POKEGIO · Berries

**Consulta rápida para retomar o desenvolvimento** · v1.0.0 · 21/12/2026

O jogador registra um lote e recebe sugestões de quando verificar a água e colher. As plantas continuam crescendo com o guia fechado. O cronômetro deve funcionar a partir da hora real do plantio, mesmo quando a pessoa volta dias depois.

| Para consultar | Arquivo |
| --- | --- |
| Receitas, exemplos de plantio e orientações para o jogador | [README.md](README.md) |
| Dados de 64 berries, 10 sementes, 79 combinações e perfis de rega | [catalogo.json](catalogo.json) |
| Evidências, divergências e links fixos dos repositórios | [FONTES.md](FONTES.md) |
| 18 casos de tempo e 5 de insumos e rendimento | [casos.json](casos.json) |

**Estado do trabalho.** Pesquisa e especificação para o guia 1.15.8. O aplicativo ainda não lê estes arquivos. Esta memória fica versionada junto do projeto e pode ser consultada em sessões futuras. Para retomar o trabalho, abrir primeiro este arquivo e carregar o catálogo da mesma versão.

## Decisão para a prévia interativa

A [prévia HTML](POKEGIO-Berries.html) agenda a primeira rega para **8 h após o plantio** e a segunda para **8 h após a confirmação da primeira rega**. Em um lote de Leppa regado no horário, os avisos acontecem em +8 h e +16 h, com colheita em +20 h. Nos ciclos de 16 h, a colheita substitui a segunda rega. A orientação é já regar ao preparar o canteiro no jogo. Sem essa hidratação inicial, 8 h podem exceder a janela de segurança. A primeira rega agendada fica registrada separadamente dessa preparação.

- Da terceira rega em diante, contar 12 h desde cada confirmação nos ciclos longos e 11 h em Pamtre e Watmel. Com 5 gotas, oferecer adiamento de 30 minutos. A maturação prevalece sobre todos os avisos de rega.
- Os dados da prévia usam a chave local `pokegio.berries.previa.v1`. A simulação tem relógio próprio e não altera os lotes reais. O HTML oferece avisos na tela, som, notificações condicionadas à permissão e exportação de uma agenda estática por lote.
- O catálogo e os casos JSON originais preservam as referências de pesquisa. Para testar a prévia, esperar **8 h de intervalo para a primeira e a segunda regas**, se ainda houver tempo até a maturação, em vez de aplicar os prazos iniciais dos exemplos abaixo. O POKEGIO instalado ainda não incorpora a prévia.


## Regras que afetam o jogador

1. Uma Plain vale 1 ponto e uma Very vale 2 **do mesmo sabor**. Cabem até três sementes físicas por canteiro. Os cinco sabores são independentes. Selecionar uma única receita por plantio.
2. O solo começa com 2 de 5 gotas. Regar em condições normais repõe até 5. Só sugerir uma nova rega se houver no máximo 4 gotas e o canteiro estiver crescendo. Com 5 gotas ou indicador azul piscando, avisar sobre o encharcamento. Se o indicador parecer diferente do previsto, prevalece o que a pessoa vê no jogo.
3. O plantio determina a maturação. A rega efetivamente realizada determina a próxima checagem de água. Abrir a tela, dispensar um aviso ou perder uma notificação não conta como rega.
4. A maturação encerra as regas. Avisar para colher de imediato, repetir após 6 h e indicar risco de perda após 7 h. Há relatos de 8 h. Não marcar a planta como morta por tempo decorrido.
5. Os limites de produção são nominais por canteiro bem cuidado. Uma colheita menor continua sendo um registro válido. Separar quantidade colhida, quantidade processada e sementes obtidas.

### Horários que o app pode usar

| Perfil | Crescimento | Checar se nunca regou | Checar após rega real | Limites comunitários da primeira e das demais regas |
| --- | --- | --- | --- | --- |
| `short` | 16 e 20 h | +4 h | +10 h | 7 h e 12 h |
| `long` | 42, 44 e 67 h | +5 h | +12 h | 8 h e 15 h |
| `check42` | Pamtre e Watmel | +4 h | +11 h | Sem máximo individual validado |

Os horários de checagem incluem margem escolhida para o POKEGIO. As janelas comunitárias ficam apenas como referência. Não usar os máximos como momento ideal para disparar um aviso. As sequências em `exampleWaterHoursFromPlanting` são exemplos fixos de organização do dia. O cálculo dinâmico abaixo usa as regas reais, sem emitir um segundo conjunto de alertas pelo exemplo.

## Contrato de dados

- Usar `berry.id` como chave estável, por exemplo `leppa`. Os campos `hubItemId` permitem consultar a edição do Hub referenciada em [FONTES.md](FONTES.md). Outros projetos adotam IDs distintos.
- `recipes` contém opções. Dentro de cada uma, cada ocorrência de um ID consome uma semente. A opção de índice 0 é a combinação conferida com MM. A de índice 1, quando existe, é a variante de dois espaços obtida por equivalência de pontos. Não afirmar que será mais barata. Guardar a sequência de IDs escolhida no lote para sobreviver a reordenações.
- `flavorPoints` omite os sabores de valor zero. A soma por sabor de cada receita precisa reproduzi-lo. Para busca inversa, comparar o conjunto de sementes com multiplicidade, ignorando a ordem. Uma combinação ausente significa “não catalogada”. O jogo pode aceitar outras combinações com excesso de pontos.
- `yieldPerPlot` contém mínimo e máximo. Multiplicar ambos pelo número inteiro positivo de canteiros. Multiplicar também a quantidade de cada semente pelo número de canteiros. Nunca substituir uma Very por duas Plain quando o total passaria de três.
- `review` identifica uma divergência documentada. Aplicar `scheduleOverride` antes de procurar o ciclo pelo número de horas. Os campos de referência nulos significam ausência de consenso. Não converter em zero.
- `sources` usa as siglas de [FONTES.md](FONTES.md). O catálogo não depende de GTL, conexão externa ou leitura do cliente do jogo.

### Um lote de exemplo

```json
{
  "id": "lote-001",
  "catalogVersion": "1.0.0",
  "character": "Exemplo",
  "location": "Mistralton City",
  "berryId": "leppa",
  "plots": 50,
  "recipe": ["very-spicy-seed", "plain-sweet-seed", "plain-bitter-seed"],
  "plantedAt": "2026-12-21T12:00:00Z",
  "wateredAt": ["2026-12-21T12:00:00Z", "2026-12-21T22:00:00Z"],
  "closed": false,
  "actualYield": null
}
```

A colheita está prevista para **22/12 às 08h UTC**. São 50 sementes de cada tipo e 250 a 350 frutos nominais. Com a segunda rega confirmada, o próximo evento é a colheita. Guardar horários em UTC e exibi-los na hora local com a data. Separar lotes com horários, berries ou condições de rega diferentes.

## Cálculo para os casos de teste

Use instantes em milissegundos e durações em horas reais. O exemplo de pseudocódigo considera regas confirmadas, ordenadas, anteriores à maturação e sem duplicatas.

```js
const H = 3_600_000
const plan = db.water.schedules[berry.scheduleOverride ?? String(berry.growthHours)]
const profile = db.water.profiles[plan.profile]
const start = Date.parse(lot.plantedAt)
const readyAt = start + berry.growthHours * H
const last = lot.wateredAt[lot.wateredAt.length - 1]
const candidate = last
  ? Date.parse(last) + profile.repeatCheckHours * H
  : start + profile.firstCheckHours * H
const checkAt = !lot.closed && now < readyAt && candidate < readyAt ? candidate : null
```

O relógio `now` também é numérico. Um `checkAt` vencido continua pendente até a confirmação ou até amadurecer. A hora registrada de uma ação pode ser corrigida pelo jogador. Ao corrigir, recalcular sem deslocar o plantio original. Se a nova checagem cair no instante da maturação ou depois dela, o alerta de colheita tem prioridade.

| Prioridade | Condição | Estado previsto | Ação |
| --- | --- | --- | --- |
| 1 | Lote encerrado | `closed` | Cancelar alertas e manter o histórico. |
| 2 | Pelo menos 7 h após amadurecer | `harvest_risk` | Conferir o canteiro e registrar o resultado. |
| 3 | De 6 h até antes de 7 h após amadurecer | `harvest_reminder` | Lembrar de colher, se pendente. |
| 4 | Maduro há menos de 6 h | `ripe` | Colher. |
| 5 | Checagem vencida e 5 gotas observadas agora | `check_full` | Aguardar a queda da água. |
| 6 | Checagem vencida | `check` | Verificar gotas. Um aviso sozinho não confirma uma rega. |
| 7 | Demais casos | `growing` | Mostrar a próxima checagem ou a maturação. |

Nos [casos de teste](casos.json), usar `defaultPlantedAt` como plantio, interpretar `now` e `wateredAt` como instantes UTC e comparar com `expected`. `observedDrops` é uma observação atual ou nula. Uma observação antiga não deve bloquear o lote indefinidamente. O índice de receita em `batches` começa em zero. Esses casos são exemplos calculados, sem medições no servidor.

## Integração futura

- Em [app/index.html](../../app/index.html), considerar os auxiliares existentes `readData` e `writeData`. Reservar uma chave como `pokegio.berries.v1` para lotes e preferências. Incluir uma cópia validada do catálogo no HTML distribuído para uso offline. Evitar depender de buscar arquivos relativos quando o HTML é aberto diretamente.
- Recalcular ao abrir, retomar a janela ou alterar um lote. O registro persistido é a origem do cálculo. Um temporizador de tela pode ser suspenso. Checar a capacidade de notificação em cada plataforma antes de prometer alertas com a janela fechada.
- Oferecer “Plantei” e “Plantei e reguei” como ações distintas. Permitir desfazer rega duplicada, editar horário, marcar colheita parcial, desmembrar um lote e confirmar encerramento. Após manutenção do servidor, pedir conferência das gotas. Não inventar uma rega.
- Registrar a versão do catálogo com o lote. Antes de trocar uma duração em lotes em andamento, manter o valor anterior ou pedir ao jogador que confirme o ajuste.

## Validação em campo e manutenção

1. Registrar data, versão do cliente, berry, receita, hora de plantio, gotas iniciais e horas de cada rega. Capturar a prévia da receita antes de consumir sementes. Conferir Razz, Wepear, Belue e Nomel primeiro.
2. Medir pelo menos um ciclo de cada duração. Comparar Pamtre e Watmel com outra berry de 42 h e registrar a hora aproximada de cada queda. Conferir Rowap perto de 42 e 44 h. Evitar provocar perdas de propósito.
3. Anotar quando surgem os frutos, a hora da coleta e o rendimento real. Um lote colhido tarde ajuda a investigar a janela de 7–8 h. Um único resultado não estabelece uma taxa ou um máximo.
4. Quando houver atualização do PokeMMO, revisar os avisos oficiais e comparar com as fontes fixadas. Atualizar o catálogo, as justificativas, as tabelas e os casos em conjunto. Mudar a versão e repetir as verificações de chaves únicas, pontos, limites de três sementes, horários e totais.
