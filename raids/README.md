# Raid HUB do POKEGIO

## O que fica no aplicativo

Na segunda página vertical, a Plantação fica acima de RAIDS. A grade de Raids usa duas colunas com o mesmo tamanho dos botões do menu. O Raid HUB ocupa o primeiro quadrado, com o escudo acima do nome. Acrescente os próximos botões ao fim de `#pg-raids-grid` com as classes `pg-tile pg-pair-tile`. A segunda coluna fica livre até a próxima inclusão. Ao voltar, o jogador retorna à segunda página. A primeira tela continua com os quatro guias e, abaixo deles, as três calculadoras.

O [primeiro Poképaste](https://pokepast.es/376f96f6be663a70) inclui Infernape, Charizard, Volcarona, Hydreigon, Raichu e Politoed. O filtro Todos mostra as seis espécies. Os Pokémon de testes ficam fora do catálogo.

Dentro do Raid HUB (`#raid-hub`), os dois atalhos ficam lado a lado em `#pg-raid-choices`. **Pokémons e Itens** mantém o endereço `#raids` para o catálogo. **Raids Seazonais** abre `#seasonal-raids` e dá acesso a **Raids de Natal** (`#christmas-raids`). Os ícones estão disponíveis offline.

### Raids de Natal

A grade de três colunas segue a ordem dos grupos de `initChristmas`. Cada ficha usa o nome e a dificuldade em conjunto para distinguir as duas entradas da Jirachi. Os [sprites frontais da PokéAPI](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon) ficam em `pg-christmas-icons`. Cada espécie tem só uma imagem, mesmo quando aparece em mais de um grupo.

| Dificuldade | Pokémon |
| --- | --- |
| ★★★ | Glaceon, Raichu, Stantler, Chimecho, Sawsbuck, Beartic, Clefable |
| ★★★★ | Tangrowth, Vanilluxe, Togekiss, Gardevoir, Salamence, Jirachi |
| ★★★★★ | Jirachi, Suicune Alfa |

#### Suicune Alfa

O [guia do Natal de 2026](https://forums.pokemmo.com/index.php?/topic/202257-xmas-2026-the-ultimate-christmas-event-guide/) indica cinco estrelas. A estratégia segue as duas tabelas fornecidas para o POKEGIO. A imagem de [Shaymin-Sky](https://github.com/PokeAPI/sprites/blob/master/sprites/pokemon/10006.png) também fica embutida para uso offline.

Em `pg-suicune-data`, cada entrada de `teams` corresponde a um jogador. Mantenha as seis posições na ordem original e os atributos em HP, Atk, Def, SpA, SpD e Spe. Preserve os valores parciais, os IVs marcados com `x` e as restrições de natureza. A sexta vaga do P1 aceita qualquer Pokémon de Planta com Velocidade acima de 255 e um golpe forte de Planta. Roserade e Virizion são as opções preferidas.

O Raid HUB lê as equipes desse mesmo bloco. Depois de alterar as fichas, rode `node tools/raids.mjs --write` e confira com `node tools/raids.mjs`. O importador associa `player` e `slot` a cada configuração e mantém inclusive as opções idênticas de jogadores diferentes. A função é calculada pelas categorias dos golpes, como nos Poképastes. A lista `choices` registra as duas opções da sexta vaga do P1 sem atribuir item, natureza, habilidade, nível, IVs ou EVs. No filtro P1, as duas ficam juntas. Nos cartões de Roserade e Virizion, cada uma aparece como alternativa do P1.

As quatro posições de `turns[].actions` correspondem a P1, P2, P3 e P4. O campo `slot` identifica a vaga na equipe daquele jogador, de 1 a 6. O campo `order` indica a ordem da ação, inclusive 3/4 no turno 3 e 2/3 no turno 4. O item vem da ficha da equipe. O campo `omitItem` preserva os espaços sem item da tabela de turnos.

No turno 5, P3 pode usar Captivate com Roserade ou Ampharos. P4 escolhe Thunder com Ampharos ou Close Combat com Virizion. O asterisco de Leaf Storm do P2 no turno 9 foi mantido sem explicação adicional porque a tabela não inclui uma nota para ele. O HP aproximado chega a 0% no turno 10. O turno 11 só indica ação para P1 e não informa HP.

#### Notas e recomendações

As sete raids de três estrelas e Tangrowth de quatro estrelas têm guias em `pg-christmas-guides` no HTML. A chave combina o nome e a dificuldade, como `Tangrowth/4`. As fichas sem guia mantêm o aviso de estratégia pendente. Em `events`, só os rótulos terminados em `%` recebem o sufixo de HP. As listas têm 11 opções para Glaceon, 13 para Raichu, 15 para Stantler, 10 para Chimecho, 11 para Sawsbuck, 12 para Beartic, 11 para Clefable e 14 para Tangrowth.

No Raid HUB, a opção **Tangrowth** de Volcarona mantém os atributos do conjunto original e reúne Incinerate, Fiery Dance e Flamethrower. O conjunto original continua em **Especial**. Para Serperior, selecione **Especial** para usar Leaf Storm após a inversão. A opção **Suporte** mantém Glare.

Contra Tangrowth, abra com Tailwind e Incinerate. Use Fogo no turno 2 e combine Fogo com Heal Block no turno 3. Aos 40% de HP, Tangrowth inverte as fraquezas. No turno 4, mantenha um Pokémon de Fogo se a inversão ainda não ocorreu. Após a inversão, ataque com Planta ou Terra até o turno 6. No turno 5, renove Tailwind e use Heal Block se necessário. Priorize Cherrim para impedir Heal Pulse. Sem Cherrim, use golpes de alvo único em Tangrowth. Exeggutor pode usar Explosion.

Contra Clefable, use Heal Block com Smeargle ou Sableye nos turnos 1 e 3. Repita no turno 5 apenas se necessário. Haze não remove o buff da Clefable. Ataque em todos os turnos com Close Combat. Gallade também pode usar Sacred Sword.

Cada sugestão deve cumprir uma função indicada no guia. Os ataques visam o chefe. Contra Glaceon, [Aerodactyl](https://pokemmo.info/pokedex/142) usa Rock Slide porque acerta Glaceon e Flareon ao mesmo tempo. Contra Sawsbuck, após a abertura com Incinerate, use ataques especiais de Fogo de alvo único e sem contato.

[Murkrow](https://pokemmo.info/pokedex/198) atua exclusivamente como suporte com Quash, Defog, Tailwind e Haze no HUB. Cada guia mostra apenas os golpes indicados para a raid. [Whimsicott](https://pokemmo.info/pokedex/547) oferece Tailwind, com Fake Tears contra Raichu e Sunny Day contra Sawsbuck se houver neve.

Contra Raichu, Krookodile, Excadrill, Tyranitar, Garchomp e Rampardos usam Earthquake. Flygon tem duas opções separadas no mesmo cartão. A física usa Earthquake e a especial usa Earth Power. Essas indicações vêm da lista da equipe e estão registradas em [golpes.txt](golpes.txt). A tipagem da espécie ou do ataque pedido no guia, por si só, não determina os golpes do Pokémon.

Os dois lendários de suporte são [Suicune](https://pokemmo.info/pokedex/245) com Tailwind contra Beartic e [Articuno](https://pokemmo.info/pokedex/144) com Haze contra Chimecho e Sawsbuck. Os demais lendários só entram como atacantes. [Raikou](https://pokemmo.info/pokedex/243) usa Aura Sphere contra Stantler. [Entei](https://mmoshowdown.com/dex/pokemon/entei/ou/), [Moltres](https://pokemmo.info/pokedex/146) e Heatran oferecem ataques de Fogo.

Contra Stantler, Slowbro usa Trick Room e Smeargle ou Mawile podem usar Sweet Scent. Ambos os usuários precisam de Iron Ball. Para Chimecho, Zoroark entra com Assurance e Sucker Punch na mesma configuração física.

Cada opção em `team` referencia o nome exato do catálogo, uma lista de golpes e, quando necessário, a habilidade ou o item. A ficha busca a sprite pelo ID do HUB. Por padrão, a mesma configuração precisa atender a todos os requisitos. Quando o campo `alternatives` é `true`, cada golpe representa uma opção independente. O cartão busca a função de cada opção no HUB e a exibe junto ao golpe. A ficha indica **Set do HUB** para sets completos e **Golpes do HUB** para listas de golpes avulsos. **Preparar** indica um ajuste, inclusive para espécies que só têm função e natureza cadastradas. As sugestões não alteram os Poképastes originais.

Os testes em [raids-test.mjs](../tools/raids-test.mjs) conferem a espécie no catálogo e comparam os golpes de cada ficha com as funções do guia. O motor local fornece a tipagem, a categoria e os dados de alvo e contato. Contra Chimecho, Murkrow usa apenas Haze. Sucker Punch é obrigatório para os atacantes do tipo Sombrio.

### Pokémons e Itens

O catálogo tem 18 filtros gerais. Todos mostra uma entrada por espécie ou forma. Os outros 17 são Fogo, Água, Planta, Inseto, Voador, Dragão, Gelo, Lutador, Fantasma, Veneno, Psíquico, Elétrico, Normal, Pedra, Aço, Terra e Sombrio. Um Pokémon de dupla tipagem aparece nos dois filtros. A tipagem do Pokémon determina o filtro, independentemente dos golpes. A linha **Suicune Alfa** filtra as opções da raid ou as seis vagas de um único jogador.

Cada cartão reúne nome, sprite local, tipagens, categoria de ataque, natureza, nível, habilidade, item, IVs, EVs e até quatro golpes. A seleção das configurações muda os dados dentro do cartão. A paginação se adapta à janela.

## Guias de raid

O [índice de fontes](FONTES.md) reúne os links e as espécies que ficaram sem golpes confirmados. Em [guias.json](guias.json), cada entrada de `sets` deve corresponder a uma função publicada para uma espécie existente. O campo `source` identifica a fonte na tabela `sources`. Mantenha variações incompatíveis em entradas separadas. Os campos `ivs` e `evs` aceitam HP, Atk, Def, SpA, SpD e Spe. Omita valores que o guia não indicar. O conversor preserva zeros, mínimos e intervalos de IVs.

O importador só substitui uma referência parcial quando os golpes que ela já contém estão juntos na nova opção. Os sets de Poképaste permanecem intactos. Atualize o índice de fontes, rode `node tools/raids.mjs --write` e depois `node tools/raids.mjs`. As convenções de IVs e EVs omitidos nos Poképastes valem apenas para esse formato.

## Lista de referência

[catalogo.txt](catalogo.txt) traz espécies ainda sem set completo, no formato `Nome | Função | Naturezas`. Quando um Poképaste da mesma espécie é incluído, o set completo substitui a referência. Rode `node tools/raids.mjs --write` após editar.

## Golpes avulsos

Em [golpes.txt](golpes.txt), use uma linha por espécie e função no formato `Nome | Função opcional | Golpe, Golpe`. Deixe a coluna do meio vazia para separar os golpes pela categoria do motor de geração 5. Por exemplo, `Lucario | | Close Combat, Aura Sphere` gera opções de ataque físico e especial. Golpes de status vão para Suporte. É possível indicar a função explicitamente.

O importador ignora golpes já registrados naquela espécie, preserva configurações completas e mantém no máximo quatro golpes por opção. Uma referência com natureza continua a exibi-la quando ganha golpes da mesma função. Os demais campos só aparecem quando há um set completo. Depois de editar, execute `node tools/raids.mjs --write` e `node tools/raids.mjs` e salve o HTML junto com as fontes.

## Como incorporar os próximos Poképastes

1. Ler o texto do Poképaste recebido. Para importar um link público autorizado, acrescentar ao fim de `raids/pokepastes.txt` uma linha com `# Importar: ` seguida da URL. Usar `node tools/raids.mjs --write` e conferir o texto gerado. O comando troca a indicação de importação pela fonte e pelos sets, preservando os zeros explícitos, a ordem e o número de golpes. A consulta ao Poképaste ocorre apenas na importação. O app e as compilações seguintes usam o texto local.
2. Para incluir texto manualmente, inserir os blocos no fim de [pokepastes.txt](pokepastes.txt), com uma linha vazia entre configurações. As linhas iniciadas com `#` são comentários. Para corrigir um set existente, alterar o bloco correspondente. Conferir a origem antes de remover um set. Não incluir identificadores pessoais.
3. Manter cada configuração física e especial em um bloco próprio. Usar o nome em inglês reconhecido pelo motor do POKEGIO. O importador aceita apelido, sexo, item, `Ability:`, `Level:`, `EVs:`, `IVs:`, natureza seguida de `Nature` e os golpes iniciados por `- `. Características como Shiny e Happiness não são exibidas.
4. Na raiz do repositório, executar `node tools/raids.mjs --write`. O comando atualiza apenas o JSON de `pg-raids-data` no HTML. Salvar o texto e o HTML na mesma revisão. A compilação confere se permanecem sincronizados.
5. Conferir os cartões no filtro Todos e em cada tipagem, a troca de configuração e o retorno ao menu. Rodar `node tools/raids.mjs` e os testes do projeto. Para uma versão distribuída, seguir [MANUTENCAO.md](../MANUTENCAO.md).

## Convenções de leitura

- A ordem é HP, Atk, Def, SpA, SpD e Spe. Pelo formato de exportação, os IVs omitidos valem 31, os EVs omitidos valem zero e o nível omitido vale 100. Limites por atributo de 31 IVs e 252 EVs, com até 510 EVs no total.
- A categoria parte dos golpes ofensivos do motor de geração 5 já presente no app. Para exceções do PokeMMO ou um uso específico, incluir uma linha `Role: Físico`, `Role: Especial`, `Role: Misto` ou `Role: Suporte`. Uma configuração mista é distinta de duas configurações separadas.
- Conferir manualmente a legalidade da combinação e se ela serve à raid indicada. O importador organiza os dados e sinaliza problemas de formato. Ele não avalia o desempenho de uma estratégia.
- Formas com nome próprio ficam separadas e usam o ícone da espécie base quando a folha de sprites só contém esse ícone. O HUB usa a mesma folha local de Egg Moves e funciona offline.
