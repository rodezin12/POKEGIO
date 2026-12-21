# Fontes e decisões de pesquisa

[Guia de cultivo](README.md) · [Memória secundária](MEMORIA.md) · [Dados](catalogo.json)

**Revisão de 21/12/2026** · PokeMMO · referência comunitária v1.0.0

## O que foi conferido

Para identificar cada berry, cruzamos os nomes em inglês e chinês do cadastro de itens **HI** com o registro de cultivo **HB**. Em seguida, somamos os pontos de cada sabor das receitas do **MM** e comparamos com a tabela chinesa **ZH**. O total de pontos sozinho é insuficiente. Picante 2 e Seca 1, por exemplo, formam um perfil diferente de Picante 1 e Seca 2.

| Comparação | Resultado |
| --- | --- |
| HB × MM | 64 de 64 coincidem nos cinco sabores, no crescimento e nos dois extremos de produção. |
| HB × ZH | 64 de 64 perfis e durações coincidem. Em 63 coincidem também os rendimentos. A exceção é Enigma. |
| HB × PP | As 64 durações coincidem. O planejador inclui ainda uma flor. |
| HB × PC | 63 perfis coincidem, com diferença em Wepear. Há divergência no tempo de Rowap e na média de Colbur. |
| HB × PK | 63 durações coincidem. Belue aparece com 20 h. As 64 faixas de produção coincidem. |
| HB × DT | Todos os perfis de sabor, ciclos, rendimentos e campos de água coincidem. Os identificadores diferem entre os projetos. |

O catálogo registra fatos normalizados e decisões de planejamento. Não reproduz código, preços dinâmicos, tabelas de lucro, imagens ou planilhas de terceiros. As fontes podem depender umas das outras. A concordância entre guias não equivale à confirmação pelo servidor.

**Força da evidência.** OF documenta uma mudança oficial em 2017. As demais fontes de cultivo são comunitárias, inclusive as publicadas na seção de guias do fórum. Os valores propostos para as notificações são escolhas de produto. Não houve medição no cliente do PokeMMO. Para o fórum, consultamos trechos indexados dos tópicos em diferentes idiomas, sem executar planilhas, macros ou programas externos.

## Pontos de atenção no catálogo

| Berry | Decisão desta versão | Motivo e verificação no jogo |
| --- | --- | --- |
| Razz | Picante 1 + Seca 2. | HB, MM, ZH e PC coincidem. FR e versões de BG trocam as intensidades. Confirmar a prévia com 1 Plain Spicy e 1 Very Dry. |
| Wepear | Amarga 1 + Azeda 2. | HB, MM e ZH coincidem. FR, BG e PC também mostram uma combinação com Very Bitter. Testar o custo mínimo com Plain Bitter. A receita com pontos extras pode funcionar, mas está fora do catálogo. |
| Belue | 42 h, Picante 1 + Azeda 4. | HB, MM, PP, PC e ZH sustentam 42 h. FR e PK trazem 20 h. A mistura de FR soma Azeda 3, igual à de Nomel. Ver também RD. Conferir o resultado previsto antes de plantar. |
| Rowap | 44 h, 7–10. | HB, MM, ZH, FR, PP e PK concordam. PC e BG dizem 42 h. BS informa 67 h. Conferir na primeira safra, inclusive perto de 42 h. |
| Colbur | 42 h, 7–9. | HB, MM, ZH, FR e PK coincidem. PC usa média 6,5 e perfil 5–8. Não estimar o intervalo por uma única colheita. |
| Enigma | 42 h, 7–10. | OF, MM, HB e PK sustentam 7–10. ZH dá 7–9 e BS diverge também na duração. Registrar a maior colheita observada sem penalidades. |
| Pamtre e Watmel | 42 h, checagem proposta após 11 h de cada rega. | HB e DT registram 2,5 h em `other_water_time`. HT desenha o grupo todo em passos de 3 h. WG e FR também agrupam as duas. Não encontramos medição independente que resolva a diferença. Conferir as quedas de gota nas duas espécies. |

A propriedade `review` aponta para as linhas acima. As últimas duas berries usam `scheduleOverride`. Não há prazo máximo específico validado para elas.

## Por que há mais de um relógio

- **Solo sem água.** XQ estima 5 h ou 6 h desde o plantio sem rega. Depois de encher, estima de 11 h a menos de 12 h ou de 14 h a menos de 15 h, dependendo do ciclo e do minuto da rega. São projeções de gotas.
- **Perda de rendimento.** WG, FR, MM e PP usam limites de referência de 7/12 h e 8/15 h para primeira e demais regas. Há comentários com 6/7 h para a primeira. ZH descreve tolerância no vermelho e outros limites. Não há base para somar uma tolerância fixa a todos os horários.
- **Maturação.** O prazo para colher corre desde o plantio. WG e FR recomendam colher antes de passar 7 h da maturação. ZH aponta 8 h para início de perdas, enquanto HB registra `wither_time = 8`. Os campos `reduce_time = 2` e `wither_time = 8` não demonstram em qual instante se perde tudo.
- **Decisão para o POKEGIO.** Avisar ao amadurecer, repetir em +6 h se ainda pendente e indicar risco a partir de +7 h. Manter o lote disponível para a pessoa confirmar o resultado. Uma queda de gota, o limite de rega e a perda total são eventos distintos.

## Referências de jogo e comunidade

- **OF** · [PokeMMO · changelog de 24/12/2017](https://forums.pokemmo.com/index.php?/topic/74850-changelog-24122017/) — Kyu revisou os rendimentos de Leppa, frutas de 20 h, redutoras de EV e outros grupos. Também igualou a demanda de água das plantas de 20 h à das de 16 h. É um registro de mudança, sem especificação integral dos tempos atuais.

- **WG** · [MightyBoxer · Watering Guide](https://forums.pokemmo.com/index.php?/topic/131470-berry-guide-watering-guide/) — O texto principal, com verificação registrada em janeiro de 2023, traz as cinco durações, os intervalos de 7/12 h e 8/15 h, a colheita em até 7 h e o risco de encharcar. Respostas no mesmo tópico mencionam prazos iniciais menores. As margens propostas levam isso em conta.

- **FR** · [LeZenor · Guide des baies (2026)](https://forums.pokemmo.com/index.php?/topic/77219-fr-guide-des-baies-2026/) — Confere as condições de rega, as janelas de referência, as quantidades mínimas de regas e a queda de produção depois de madura. Comparamos também as receitas ilustradas. Veja os conflitos de Razz, Wepear e Belue.

- **XQ** · [XiaoJueSe · Berries Query Form](https://forums.pokemmo.com/index.php?/topic/196875-berries-query-form/) — O tópico de março de 2026 detalha o tempo de cada gota e o resto da hora até a maturação. Usamos o texto publicado no fórum. A fórmula permanece experimental.

- **ZH** · [种树攻略 · guia de cultivo em chinês](https://forums.pokemmo.com/index.php?/topic/126716-种树攻略/) — A tabela associa os cinco sabores à duração e à produção de cada berry. O autor descreve como estimar as sementes extraídas e relata perda após 8 h de maturação. Os limites de seca diferem dos de WG.

- **BG** · [The Berry Farming Guide](https://forums.pokemmo.com/index.php?/topic/62262-the-berry-farming-guide/) — Histórico de receitas, colheita de sementes e mudanças no jogo. Há trechos de épocas diferentes, inclusive durações substituídas. Serve de contexto histórico.

- **PV** · [BIRDMANDERSON · Pokeblocks and Berry Recipes](https://forums.pokemmo.com/index.php?/topic/65868-pokeblocks-and-berry-recipes-updated-with-gen-4-berries/) — Explica a potência relativa de Plain e Very e o custo de exceder a receita mínima. O catálogo limita as variantes à mesma pontuação exata.

- **MM** · [MMOBreeder · Cultivo de frutos](https://mmobreeder.com/pt/berries) — Tabela em português com 64 berries, receitas influenciadas pelo preço, rendimento nominal e rega. A comparação usa os pontos de sabor. Preços da GTL não fazem parte desta memória.

- **PK** · [PikaMMO · Berry Guide](https://www.pikammo.fr/Pokemmo/en/money/berries) — Verificação auxiliar de duração, rendimento e água. A coluna de sabores omite distinções necessárias entre Plain e Very. Não a usamos para gerar receitas.

- **LP** · [PokeMMO Companion · Leppa Profit Guide](https://pokemmo.wiki/guides/pokemmo-berry-farming) — Exemplo de plantio e rega de Leppa, com nova visita em 8 a 10 h. Alerta para as diferenças entre guias antigos e práticos.

- **CC** · [Crimson Core · Berry Farming Guide](https://www.crimsoncoremmo.co.uk/guides/berry-farming) — Ferramenta de extração consumível por 350 Pokéyen e indicadores coloridos. Há inconsistências nas receitas e nos ciclos, como Enigma.

- **AZ** · [Crescent’s Chaos · Berries](https://crescentschaos.github.io/pokemmo-resources/tools/farming/berries/) — Mostra alternativas de duas sementes e exemplos de rega imediata. A tabela é parcial e repete a receita de Qualot em Hondew.

- **RD** · [Discussão sobre Belue no r/pokemmo](https://www.reddit.com/r/pokemmo/comments/1h1tcor/) — Relato de confusão com Nomel e sugestão de usar duas Very Sour. É uma verificação auxiliar da diferença entre as duas receitas.

## Repositórios e arquivos consultados

Os links abaixo apontam para os commits consultados. HB e DT pertencem à mesma organização. PG identifica o aplicativo de destino.

- **HB** · [PokeMMO Hub · parâmetros de cultivo](https://github.com/PokeMMO-Tools/pokemmo-hub/blob/a174b8d9c25ecc01af88983c128cdc3748fc270c/src/data/pokemmo/item-berry.json) — Dados das 64 berries. Conferimos os cinco graus, o crescimento, os campos de água, murcha e os extremos de rendimento. O termo wither_time não esclarece, sozinho, se há perda gradual.

- **HI** · [PokeMMO Hub · itens e nomes](https://github.com/PokeMMO-Tools/pokemmo-hub/blob/a174b8d9c25ecc01af88983c128cdc3748fc270c/src/data/pokemmo/item.json) — Relação entre item_id e id, nomes ingleses e chineses e chaves para as dez sementes. Os números são referências da versão do Hub consultada.

- **HT** · [PokeMMO Hub · componente de acompanhamento](https://github.com/PokeMMO-Tools/pokemmo-hub/blob/a174b8d9c25ecc01af88983c128cdc3748fc270c/src/components/Berries/BerryAccountItem.jsx) — O componente diferencia 42/44/67 h de 16/20 h e aplica etapas de 3 ou 2 horas. Não usa um ramo separado para Pamtre ou Watmel.

- **DT** · [PokeMMO Data · items-berry](https://github.com/PokeMMO-Tools/pokemmo-data/blob/58b840b3014e2c2162c38c460cd4464589aa07af/data/items-berry.json) — Segunda publicação da mesma organização, com outro esquema de identificadores. Usada para verificar a consistência da família de dados do Hub. Não conta como fonte independente.

- **PP** · [Poly’s Berry Planner · agenda](https://github.com/PolyBerry-mew/Poly-Planner/blob/2949e111709453a85a114721b001394e8522789e/index.html#L545-L562) — Os cinco ciclos coincidem com HB para as 64 berries. Os limites de rega e coleta coincidem com WG. A flor Gracidea fica fora do catálogo de berries.

- **PC** · [PaulusBerryCalculator · catálogo](https://github.com/PaulusPanthera/PaulusBerryCalculator/blob/637bcf6534b918df153ac7a77071fe1c2a77c635/assets/js/modules/catalog/data.js) — Verificação de receitas, duração e médias. Os horários de coleta consideram 8 h adicionais. Há diferenças em Wepear, Rowap e Colbur.

- **PS** · [PaulusBerryCalculator · sementes extraídas](https://github.com/PaulusPanthera/PaulusBerryCalculator/blob/637bcf6534b918df153ac7a77071fe1c2a77c635/assets/js/modules/seed-harvest/logic.js) — Modelo de probabilidade por pontos, com a mesma regra de intensidade descrita em ZH. O resultado de um lote individual varia.

- **PR** · [PaulusBerryCalculator · variantes de receita](https://github.com/PaulusPanthera/PaulusBerryCalculator/blob/637bcf6534b918df153ac7a77071fe1c2a77c635/assets/js/modules/recipes/variants.js) — Mostra como trocar uma Very por duas Plain quando ainda há espaço. A pesquisa usa essa equivalência apenas para as combinações que cabem no canteiro.

- **BM** · [BerryMaster · healingUtilityBerries](https://github.com/abhijeet-mishra34/BerryMaster/blob/dc32030dff82d64ce0d79ce56c16fa8884ec3eb6/src/data/berries/healingUtilityBerries.ts) — Leppa está cadastrada com 20 h e 5 a 7 frutos. O arquivo também mostra uma janela de 8 h. Usamos os registros de cada berry com cautela.

- **BS** · [BerryMaster · specialBerries](https://github.com/abhijeet-mishra34/BerryMaster/blob/dc32030dff82d64ce0d79ce56c16fa8884ec3eb6/src/data/berries/specialBerries.ts) — Enigma e Rowap aparecem com 67 h e 11 a 13 frutos, em desacordo com os dados cruzados. Essa hipótese foi descartada.

- **PG** · [POKEGIO 1.15.8 · guia HTML](https://github.com/rodezin12/POKEGIO/blob/ecdde4c244393c31199a873530d684118f1b21f6/app/index.html#L2051-L2052) — O guia já tem readData e writeData para armazenamento local. A proposta de integração mantém o catálogo disponível sem conexão e os lotes separados do progresso dos outros guias.
