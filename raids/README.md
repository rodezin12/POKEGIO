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
| ★★★★★ | Jirachi |

#### Notas e recomendações

As seis primeiras raids de três estrelas têm guias em `pg-christmas-guides` no HTML. A chave combina o nome e a dificuldade, como `Glaceon/3`. As demais fichas mantêm o aviso de estratégia pendente. Os marcos de HP e as orientações vêm do guia da equipe, com notas agrupadas por assunto. Raichu e Stantler oferecem 15 opções cada. As outras quatro fichas oferecem 12 cada. A escolha depende da função de cada jogador.

Para Tailwind e Haze, a lista inclui Murkrow com Prankster. Whimsicott combina Tailwind e Fake Tears. Stantler usa Trick Room e Sweet Scent na abertura e tem uma seleção própria. Na [raid de Raichu](https://mmobreeder.com/raids/raichu), [Sableye](https://pokemmo.info/pokedex/302) pode usar Gravity contra Magnet Rise para viabilizar [Krookodile](https://pokemmo.info/pokedex/553) e [Excadrill](https://pokemmo.info/pokedex/530). [Tyranitar](https://mmoshowdown.com/dex/pokemon/tyranitar/ou/) oferece Rock Slide e Brick Break. Se Sand Stream substituir o sol, restaure o clima antes dos ataques de Fogo.

Contra Raichu, [Rhyperior](https://pokemmo.info/pokedex/464) oferece Earthquake e Rock Slide. [Excadrill](https://pokemmo.info/pokedex/530) usa Earthquake e Brick Break. Enquanto Magnet Rise estiver ativo sem Gravity, prefira os golpes alternativos.

Os dois lendários de suporte são [Suicune](https://pokemmo.info/pokedex/245) com Tailwind contra Beartic e [Articuno](https://pokemmo.info/pokedex/144) com Haze contra Chimecho e Sawsbuck. Suicune também usa Hydro Pump contra o Flareon de Glaceon. Os demais lendários só entram como atacantes. [Raikou](https://pokemmo.info/pokedex/243) usa Aura Sphere contra Stantler. [Entei](https://mmoshowdown.com/dex/pokemon/entei/ou/), [Moltres](https://pokemmo.info/pokedex/146) e Heatran oferecem ataques de Fogo.

Contra Stantler, Slowbro usa Trick Room e Smeargle ou Mawile podem usar Sweet Scent. Ambos os usuários precisam de Iron Ball. Para Chimecho, Zoroark entra com Assurance e Sucker Punch na mesma configuração física.

Cada opção em `team` referencia o nome exato do catálogo, uma lista de golpes e, quando necessário, a habilidade ou o item. A ficha busca a sprite pelo ID do HUB. A mesma configuração precisa atender a todos os requisitos. A ficha indica **Set do HUB** para sets completos e **Golpes do HUB** para listas de golpes avulsos. **Preparar** indica um ajuste, inclusive para espécies que só têm função e natureza cadastradas. As sugestões não alteram os Poképastes originais.

As combinações adicionais foram conferidas nas fichas de [Aerodactyl](https://pokemmo.info/pokedex/142) e [Bronzong](https://pokemmo.info/pokedex/437) para Rock Slide, controle de cura e Trick Room, de [Murkrow](https://pokemmo.info/pokedex/198) e [Whimsicott](https://pokemmo.info/pokedex/547) para apoio com Prankster, e de [Primeape](https://www.mmoshowdown.com/dex/pokemon/primeape/tcou/) para Vital Spirit e Close Combat. As opções de Sucker Punch incluem [Absol](https://pokemmo.info/pokedex/359), [Bisharp](https://pokemmo.info/pokedex/625), [Honchkrow](https://pokemmo.info/pokedex/430) e Murkrow.

### Pokémons e Itens

O catálogo tem 18 filtros. Todos mostra uma entrada por espécie ou forma. Os outros 17 são Fogo, Água, Planta, Inseto, Voador, Dragão, Gelo, Lutador, Fantasma, Veneno, Psíquico, Elétrico, Normal, Pedra, Aço, Terra e Sombrio. Um Pokémon de dupla tipagem aparece nos dois filtros. A tipagem do Pokémon determina o filtro, independentemente dos golpes.

Cada cartão reúne nome, sprite local, tipagens, categoria de ataque, natureza, nível, habilidade, item, IVs, EVs e até quatro golpes. A seleção das configurações muda os dados dentro do cartão. A paginação se adapta à janela.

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
