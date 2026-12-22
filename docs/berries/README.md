# Cultivo de berries no PokeMMO

**Guia para o POKEGIO** · 64 berries · 10 sementes · 5 ciclos · Revisão de 21/12/2026

[Memória para o desenvolvimento](MEMORIA.md) · [Catálogo em JSON](catalogo.json) · [Casos de teste](casos.json) · [Fontes e divergências](FONTES.md)

## Prévia interativa

Abra [POKEGIO-Berries.html](POKEGIO-Berries.html) no GitHub, use **Download raw file** (ícone de seta para baixo) e abra o arquivo salvo no navegador. A prévia funciona offline e mantém os lotes neste navegador quando o armazenamento está disponível.

- **Para testar em minutos**, toque em **Simular**, escolha a berry e a quantidade de canteiros, confira as sementes e confirme o plantio de teste. Use **Avançar** para visitar as regas e a colheita. Cada ação pede confirmação. Os lotes simulados são temporários e independentes dos reais.
- **Para acompanhar um lote real**, saia da simulação, plante no jogo e regue ao plantar. Use **Confirmar plantio**. A primeira rega programada ocorre **8 horas após o plantio** e a segunda, **8 horas após a confirmação da primeira**. Se o lote já estiver maduro, o aviso será de colheita. Os exemplos da pesquisa abaixo documentam outras estratégias de rega.
- **Para receber avisos**, mantenha a prévia aberta. Em **Alertas**, configure o som e as notificações disponíveis no navegador. Em **Meus lotes → Receita e opções do lote → Salvar agenda**, baixe os horários em formato de calendário. Importe o arquivo e confira os lembretes. Refaça a importação se os horários mudarem.

A prévia não instala nem atualiza o POKEGIO. A pesquisa original segue abaixo.

## Exemplo de uma safra de Leppa

Para cada canteiro, combine **1 Very Spicy + 1 Plain Sweet + 1 Plain Bitter**. A previsão é de **20 horas** para amadurecer e **5 a 7 frutos** por planta bem cuidada. A receita e a produção coincidem na [tabela do MMOBreeder](https://mmobreeder.com/pt/berries) e na [base do PokeMMO Hub](https://github.com/PokeMMO-Tools/pokemmo-hub/blob/a174b8d9c25ecc01af88983c128cdc3748fc270c/src/data/pokemmo/item-berry.json). O [changelog de 2017](https://forums.pokemmo.com/index.php?/topic/74850-changelog-24122017/) registra a mudança de rendimento da Leppa.

| Horário local de exemplo | O que fazer |
| --- | --- |
| Segunda, 12h | Plantar, conferir as 2 gotas iniciais e regar uma vez. |
| Segunda, 22h | Após 10 h, conferir as gotas. Regar se houver no máximo 4 e a planta estiver crescendo. |
| Terça, 8h | Após 20 h de crescimento, colher assim que os frutos aparecerem. |
| Terça, 14h | Se ainda não colheu, conferir o lote com prioridade. |
| Terça, 15h | A partir daqui, considerar possível perda de rendimento. |

Outra opção é começar às **8h**, conferir a água às **18h** e encontrar a planta madura às **4h** do dia seguinte. Colher às **7h** nesse exemplo significa chegar 3 h depois da maturação. O horário da segunda rega não muda a hora em que os frutos ficam prontos.

## Quando verificar a água

Os horários de exemplo abaixo são **horas acumuladas desde o plantio**. O zero representa uma rega feita na hora de plantar. Os intervalos da primeira e das demais regas são limites de referência relatados no [guia de MightyBoxer](https://forums.pokemmo.com/index.php?/topic/131470-berry-guide-watering-guide/) e no [guia de LeZenor](https://forums.pokemmo.com/index.php?/topic/77219-fr-guide-des-baies-2026/). Dê preferência às checagens com antecedência e ao indicador do jogo.

| Colher em | Primeira rega se só plantou | Entre regas | Exemplo com rega inicial | Mínimo de regas relatado¹ |
| ---: | ---: | ---: | --- | ---: |
| 16 h | até 7 h | até 12 h | 0 e 8 h | 1 |
| 20 h | até 7 h | até 12 h | 0 e 10 h | 2 |
| 42 h | até 8 h | até 15 h | 0, 12, 24 e 36 h | 3 |
| 44 h | até 8 h | até 15 h | 0, 12, 24 e 36 h | 3 |
| 67 h | até 8 h | até 15 h | 0, 12, 24, 36, 48 e 60 h | 4 |

¹ Os mínimos dependem de adiar a primeira rega e aproveitar quase toda a janela. Para 16 h, uma única rega perto de +5 h é uma opção relatada. Para 67 h, quatro regas deixam pouca margem. As sequências de exemplo priorizam intervalos menores. **Pamtre e Watmel** têm um dado de drenagem divergente. Para elas, a proposta é verificar em 0, 11, 22 e 33 h. [Entenda a diferença](FONTES.md).

### Como ler as gotas

- **2 de 5 ao plantar.** É possível regar imediatamente. Se só plantou, sugerimos conferir em +4 h nos ciclos de 16 e 20 h e +5 h nos demais. Para Pamtre e Watmel, conferir em +4 h.
- **Até 4 gotas.** Uma rega normal repõe até 5. Depois de regar, contar o novo intervalo desde a hora real da ação. Como lembrete, usar +10 h nas curtas, +12 h nas longas e +11 h em Pamtre e Watmel. Se a planta amadurecer antes ou na mesma hora, conferir a colheita.
- **5 gotas ou azul piscando.** Evitar nova rega. O excesso de água pode encharcar o solo e prejudicar a colheita.
- **Vermelho piscando.** Verificar imediatamente. A seca prolongada reduz a produção. O início do vermelho, por si só, não confirma que a planta morreu.
- **Frutos prontos.** Parar de regar e colher assim que possível. Há relatos de queda da produção após **7 a 8 horas**. Para os lembretes, usamos 7 h como início do risco e 6 h para um aviso antecipado.

### Quanto tempo dura cada gota

O modelo de [XiaoJueSe](https://forums.pokemmo.com/index.php?/topic/196875-berries-query-form/) estima os seguintes tempos em horas. A última coluna mostra quando as gotas podem acabar. A planta pode ficar vermelha antes de perder frutos.

| Ciclo | As 2 gotas iniciais | As 5 gotas após a rega, em ordem | Solo sem gotas após a rega |
| --- | --- | --- | --- |
| 16 e 20 h | 3 + 2 = 5 h | (2 + fração) + 2 + 2 + 2 + 3 | de 11 h a menos de 12 h |
| 42, 44 e 67 h | 3 + 3 = 6 h | (2 + fração) + 3 + 3 + 3 + 3 | de 14 h a menos de 15 h |

A fração é o que sobra de minutos e segundos no tempo que falta até amadurecer no momento da rega. Se faltam 12 h 40 min, a primeira gota duraria 2 h 40 min. É um modelo experimental. Os relatos sobre a duração de cada gota variam, especialmente para Pamtre e Watmel. Por isso os avisos recomendados acima são mais simples.

## Sementes e replantio

O canteiro tem até **três espaços**. Uma semente **Plain** fornece 1 ponto e uma **Very** fornece 2 pontos do seu sabor. A semente Very ocupa um só espaço. Os nomes em inglês ajudam a localizar os itens no jogo. Os cinco sabores seguem o [guia de receitas](https://forums.pokemmo.com/index.php?/topic/65868-pokeblocks-and-berry-recipes-updated-with-gen-4-berries/) e a [lista de itens do Hub](https://github.com/PokeMMO-Tools/pokemmo-hub/blob/a174b8d9c25ecc01af88983c128cdc3748fc270c/src/data/pokemmo/item.json).

| Sabor | 1 ponto | 2 pontos | Berries de um só sabor para produzir sementes |
| --- | --- | --- | --- |
| Picante | Plain Spicy | Very Spicy | Cheri, Figy |
| Seca | Plain Dry | Very Dry | Chesto, Wiki |
| Doce | Plain Sweet | Very Sweet | Pecha, Mago |
| Amarga | Plain Bitter | Very Bitter | Rawst, Aguav |
| Azeda | Plain Sour | Very Sour | Aspear, Iapapa |

É possível comprar sementes na GTL ou extrair sementes usando uma **Harvesting Tool** na bolsa. Segundo os [registros de cultivo](https://forums.pokemmo.com/index.php?/topic/62262-the-berry-farming-guide/), cada berry processada gera uma semente. A ferramenta é consumida no processo. O [Crimson Core](https://www.crimsoncoremmo.co.uk/guides/berry-farming) indica 350 Pokéyen por unidade. Confira o preço no jogo antes de calcular custos.

**Colher frutos e extrair sementes são ações separadas.** Com 50 canteiros de Leppa, reserve 50 Very Spicy, 50 Plain Sweet e 50 Plain Bitter. O lote pode render de 250 a 350 frutos nas condições de referência. Se processar 100, retire esses 100 do estoque disponível para venda ou uso.

### Como estimar quais sementes podem sair

O [guia chinês de cultivo](https://forums.pokemmo.com/index.php?/topic/126716-种树攻略/) e o [modelo do PaulusBerryCalculator](https://github.com/PaulusPanthera/PaulusBerryCalculator/blob/637bcf6534b918df153ac7a77071fe1c2a77c635/assets/js/modules/seed-harvest/logic.js) indicam que a participação de um sabor é a sua pontuação dividida pelo total. Com apenas 1 ponto, a semente daquele sabor sai Plain. Com 2 ou mais, a estimativa é de aproximadamente 70% Plain e 30% Very **dentro daquele sabor**.

Em 100 Leppas processadas, a estimativa é de 35 Plain Spicy, 15 Very Spicy, 25 Plain Sweet e 25 Plain Bitter. O sorteio real varia. Para conseguir Very Spicy de forma mais concentrada, Cheri e Figy só têm sabor picante. Evite lançar estimativas como saldo já disponível.

## Receitas por tempo de colheita

Escolha **uma coluna de receita** por canteiro. Cada nome sem multiplicador vale uma unidade. As opções de três sementes foram conferidas com o MMOBreeder. As 15 alternativas de dois espaços foram calculadas mantendo os mesmos pontos de sabor, com base na [equivalência entre Very e Plain](https://github.com/PaulusPanthera/PaulusBerryCalculator/blob/637bcf6534b918df153ac7a77071fe1c2a77c635/assets/js/modules/recipes/variants.js). Confira a prévia antes de gastar sementes. O traço indica que não há segunda opção com a mesma pontuação e até três espaços.

Os rendimentos são faixas nominais por canteiro. O símbolo [†](FONTES.md) indica uma divergência relevante de receita, rega, duração ou produção. As escolhas e as fontes correspondentes estão no [registro de pesquisa](FONTES.md).

### 16 horas · 12 berries

| Berry | Receita por canteiro | Alternativa de 2 sementes | Frutos |
| --- | --- | --- | ---: |
| Cheri | 3× Plain Spicy | Very Spicy + Plain Spicy | 3–6 |
| Chesto | 3× Plain Dry | Very Dry + Plain Dry | 3–6 |
| Pecha | 3× Plain Sweet | Very Sweet + Plain Sweet | 3–6 |
| Aspear | 3× Plain Sour | Very Sour + Plain Sour | 3–6 |
| Rawst | 3× Plain Bitter | Very Bitter + Plain Bitter | 3–6 |
| Persim | Plain Spicy + Plain Dry + Plain Sweet | — | 3–6 |
| Oran | Plain Dry + Plain Bitter + Plain Sour | — | 3–6 |
| Razz [†](FONTES.md) | Plain Spicy + 2× Plain Dry | Plain Spicy + Very Dry | 3–6 |
| Bluk | Plain Dry + 2× Plain Sweet | Plain Dry + Very Sweet | 3–6 |
| Nanab | 2× Plain Sweet + Plain Bitter | Very Sweet + Plain Bitter | 3–6 |
| Wepear [†](FONTES.md) | Plain Bitter + 2× Plain Sour | Plain Bitter + Very Sour | 3–6 |
| Pinap | Plain Spicy + 2× Plain Sour | Plain Spicy + Very Sour | 3–6 |

### 20 horas · 10 berries

| Berry | Receita por canteiro | Alternativa de 2 sementes | Frutos |
| --- | --- | --- | ---: |
| Leppa | Very Spicy + Plain Sweet + Plain Bitter | — | 5–7 |
| Figy | Very Spicy + 2× Plain Spicy | 2× Very Spicy | 4–7 |
| Wiki | Very Dry + 2× Plain Dry | 2× Very Dry | 4–7 |
| Mago | Very Sweet + 2× Plain Sweet | 2× Very Sweet | 4–7 |
| Aguav | Very Bitter + 2× Plain Bitter | 2× Very Bitter | 4–7 |
| Iapapa | Very Sour + 2× Plain Sour | 2× Very Sour | 4–7 |
| Cornn | Very Dry + Plain Dry + Plain Sweet | — | 4–7 |
| Magost | Very Sweet + Plain Sweet + Plain Bitter | — | 4–7 |
| Rabuta | Very Bitter + Plain Bitter + Plain Sour | — | 4–7 |
| Nomel | Plain Spicy + Very Sour + Plain Sour | — | 4–7 |

### 42 horas · 23 berries

| Berry | Receita por canteiro | Alternativa de 2 sementes | Frutos |
| --- | --- | --- | ---: |
| Spelon | 2× Very Spicy + Plain Dry | — | 7–9 |
| Pamtre [†](FONTES.md) | 2× Very Dry + Plain Sweet | — | 7–9 |
| Watmel [†](FONTES.md) | 2× Very Sweet + Plain Bitter | — | 7–9 |
| Durin | 2× Very Bitter + Plain Sour | — | 7–9 |
| Belue [†](FONTES.md) | Plain Spicy + 2× Very Sour | — | 7–9 |
| Occa | Very Spicy + Plain Spicy + Very Sweet | — | 7–9 |
| Passho | Very Dry + Plain Dry + Very Bitter | — | 7–9 |
| Wacan | Very Sweet + Plain Sweet + Very Sour | — | 7–9 |
| Rindo | Very Spicy + Very Bitter + Plain Bitter | — | 7–9 |
| Yache | Very Dry + Very Sour + Plain Sour | — | 7–9 |
| Chople | Very Spicy + Plain Spicy + Very Bitter | — | 7–9 |
| Kebia | Very Dry + Plain Dry + Very Sour | — | 7–9 |
| Shuca | Very Spicy + Very Sweet + Plain Sweet | — | 7–9 |
| Coba | Very Dry + Very Bitter + Plain Bitter | — | 7–9 |
| Payapa | Very Sweet + Very Sour + Plain Sour | — | 7–9 |
| Tanga | Very Spicy + Plain Spicy + Very Sour | — | 7–9 |
| Charti | Very Spicy + Very Dry + Plain Dry | — | 7–9 |
| Kasib | Very Dry + Very Sweet + Plain Sweet | — | 7–9 |
| Haban | Very Sweet + Very Bitter + Plain Bitter | — | 7–9 |
| Colbur [†](FONTES.md) | Very Spicy + Very Sour + Plain Sour | — | 7–9 |
| Babiri | Very Spicy + Plain Spicy + Very Dry | — | 7–9 |
| Chilan | Very Dry + Plain Dry + Very Sweet | — | 7–9 |
| Enigma [†](FONTES.md) | 2× Very Spicy + Very Dry | — | 7–10 |

### 44 horas · 12 berries

| Berry | Receita por canteiro | Alternativa de 2 sementes | Frutos |
| --- | --- | --- | ---: |
| Pomeg | Very Spicy + Plain Spicy + Plain Bitter | — | 7–9 |
| Kelpsy | Very Dry + Plain Dry + Plain Sour | — | 7–9 |
| Qualot | Plain Spicy + Very Sweet + Plain Sweet | — | 7–9 |
| Hondew | Plain Dry + Very Bitter + Plain Bitter | — | 7–9 |
| Grepa | Plain Sweet + Very Sour + Plain Sour | — | 7–9 |
| Tamato | Very Spicy + Plain Spicy + Plain Dry | — | 7–9 |
| Micle | 2× Very Dry + Very Sweet | — | 7–10 |
| Custap | 2× Very Sweet + Very Bitter | — | 7–10 |
| Jaboca | 2× Very Bitter + Very Sour | — | 7–10 |
| Rowap [†](FONTES.md) | Very Spicy + 2× Very Sour | — | 7–10 |
| Lum | Very Spicy + Very Dry + Very Sweet | — | 7–10 |
| Sitrus | Very Sweet + Very Bitter + Very Sour | — | 7–10 |

### 67 horas · 7 berries

| Berry | Receita por canteiro | Alternativa de 2 sementes | Frutos |
| --- | --- | --- | ---: |
| Liechi | Very Spicy + Plain Dry + Very Sweet | — | 10–13 |
| Ganlon | Very Dry + Plain Sweet + Very Bitter | — | 10–13 |
| Salac | Very Sweet + Plain Bitter + Very Sour | — | 10–13 |
| Petaya | Very Spicy + Very Bitter + Plain Sour | — | 10–13 |
| Apicot | Plain Spicy + Very Dry + Very Sour | — | 10–13 |
| Starf | Very Dry + Very Sweet + Very Bitter | — | 11–13 |
| Lansat | Very Spicy + Very Sweet + Very Sour | — | 11–13 |
