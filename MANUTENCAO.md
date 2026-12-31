# Manutenção

A referência oficial é a branch `main` de [rodezin12/POKEGIO](https://github.com/rodezin12/POKEGIO). As compilações são feitas no GitHub Actions. Para lançar uma nova versão do guia, altere `app/index.html`, aumente o valor da meta `pokegio-version` no formato X.Y.Z e atualize o rodapé visível. Preserve os identificadores de navegação, o marcador de versão e as chaves de progresso. Revise as mudanças e envie para main. O envio de uma revisão com versão igual e conteúdo diferente é bloqueado.

- O teste de navegador confere as variações por ginásio, os itens do time e da mochila, a retomada parcial e o reinício após Pastoria. Também abre Red e testa a rejeição de um pacote corrompido e a atualização com retomada offline. Ao mudar a rota, confira as quantidades esperadas em `tools/browser.mjs`.
- O processo escreve os downloads e o manifesto na branch `stable`. Os campos da raiz de channel.json identificam o guia 1.9.0 que os carregadores antigos instalam automaticamente. Conserve esse commit. O objeto latest aponta para a publicação atual e fornece versão, commit, tamanho e SHA-256. O guia consulta latest, oferece Atualizar ou Depois e guarda a versão verificada no mesmo IndexedDB que o carregador lê na abertura. A versão em latest precisa avançar a cada mudança. Não mova a raiz para outra versão sem uma migração planejada. Os links de Releases permanecem constantes. A segurança depende do controle da conta e das branches do GitHub. Mantenha o acesso de escrita restrito, proteja main e reserve stable para a publicação.
- Para reverter uma mudança, recupere o guia anterior e publique com uma versão maior. Não reescreva o histórico.
- O carregador de `shell/loader.html` abre o guia embutido e consulta apenas o repositório definido no código. O app usa HTTPS. No APK 1.17.0 o WebView permite mensagens de alarmes apenas no documento local de appassets.androidplatform.net. O cliente valida a origem e restringe as operações ao protocolo POKEGIO.berries/1. Mantenha o acesso a arquivos desabilitado.
- O ZIP mantém a janela original 1.5 como `POKEGIO-Janela.exe`. `windows/Opacidade.cs` compila o novo `POKEGIO.exe` para Windows x64. Ele inicia o executável original e só ajusta a opacidade da janela do processo iniciado. A compilação de `tools/check.mjs` requer SDK .NET e acesso ao pacote de referências do .NET Framework 4.7.2.
- `android/` contém o projeto nativo para Android 8 ou mais recente. Para construir localmente, use JDK 17, SDK Android 35, Node 20 ou superior, zip, Git e Bash. Execute `node tools/check.mjs` e depois `bash tools/android.sh`.

## Suporte

No APK 2.0.5, `apk` na URL local informa a versão instalada e `supportWindow=1` habilita a abertura direta da janela do Android. Na sobreposição, os botões **Teclado** enviam `POKEGIO.support/1/window/message` ou `POKEGIO.support/1/window/email` pelo mesmo canal local dos campos. Sem essa capacidade, o guia mantém o comportamento da versão instalada. As versões sem editor nativo exibem um aviso de atualização.

No Android com `?floating=1`, a janela usa `FLAG_NOT_FOCUSABLE` para manter o foco no jogo. A partir do APK 2.0.3, a WebView flutuante anuncia `POKEGIO-Support/1`. A página local solicita um `EditText` com `POKEGIO.support/1/message` ou `POKEGIO.support/1/email`. Durante a edição, a janela aceita o foco do teclado. Ao terminar, restaura as configurações anteriores. O formulário continua responsável pela validação e pelo envio. Mantenha as teclas internas para sobreposições antigas.

O APK 2.0.4 sinaliza o editor também com `supportIme=1` na URL local. A sobreposição aguarda o foco e repete o pedido de teclado por tempo limitado. No Android 11 ou superior, consulta a visibilidade da IME pelos insets. O botão **Teclado** transfere o editor para a atividade privada `SupportWindow`, mantendo o texto em memória. O teste em `tools/support-test.mjs` cobre o protocolo, cancelamento e a compatibilidade com o guia. Em `tools/overlay-test.py`, o APK de teste usa `OverlayProbe` para verificar a digitação e a devolução do foco nos dois campos e nos dois modos, mantendo a preferência original de teclado do emulador.

O formulário em `app/index.html` usa `fetch` com POST, `FormData` e resposta JSON. O destino do Formspree precisa coincidir no formulário, no `connect-src` de `tools/check.mjs` e em `SUPPORT` de `android/Main.java`. Mantenha a permissão limitada ao endereço exato e, no Android, ao POST fora da navegação principal. A política continua bloqueando a navegação por formulário. O carregador em `shell/loader.html` aplica a política embutida mesmo quando abre um guia mais recente do cache.

Ao trocar o destino, atualize também `tools/support-test.mjs` e publique juntos o guia e os instaladores com uma nova versão em `native/VERSION`. O teste no Chrome intercepta os envios no pacote local e na origem simulada do Android. Confere a mensagem com e sem e-mail, a recuperação de falhas de rede, HTTP 429 e 503 e o reenvio, sem encaminhar conteúdo real ao suporte.

## Rotação de Lendários

O atalho `pg-legends` abre `#legends`. Em `mountLegends`, cada par de `cycle` está na ordem Kanto e Johto. Janeiro usa o índice zero. O resto da divisão de `getUTCMonth()` por três identifica o par do mês. A sequência segue o [calendário anual do PikaMMO](https://www.pikammo.fr/Pokemmo/en/guide/erratiques) e a [referência de troca às 00:00 UTC](https://www.pokemewcanicos.com/rotacion-de-legendarios-errantes-pokemmo/). Os [sprites frontais da PokéAPI](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon) ficam em `pg-legends-icons` para funcionar offline.

O próximo limite é `Date.UTC(ano, mês + 1, 1)`, inclusive em dezembro. Só a hora exibida ao jogador usa o fuso local. O temporizador recalcula na próxima virada de minuto enquanto o documento estiver visível. A abertura da tela, a retomada, o foco e a mudança de visibilidade também atualizam os dados. A data UTC vem do aparelho e independe da hora acelerada do jogo.

Ao alterar a sequência, confira primeiro os meses nas fontes e atualize os testes em `tools/legends-test.mjs`. A suíte `node tools/browser.mjs` testa as 12 transições de um ano bissexto, os ícones do menu, as regiões e o retorno por botão e teclado.

Os links `#legends/<nome>` abrem uma ficha sem alterar o mês ativo. Em `mountLegends`, `spots` agrupa as rotas por região, `surfSpot` acrescenta o lago de Johto apenas para Suicune e `tips` associa cada nome aceito à dica de captura. A disponibilidade e os quatro meses de cada espécie vêm do mesmo `cycle` do calendário. Mantenha as frases no dicionário do guia e as referências em [Spots e captura](README.md#spots-e-captura). A estimativa é da chance base do primeiro encontro. Não a use como taxa de reencontro.

As sugestões de False Swipe consideram resistências, imunidades e golpes disponíveis para [Empoleon](https://mmobreeder.com/pokemon/empoleon), [Sandslash](https://mmobreeder.com/pokemon/sandslash), [Samurott](https://mmobreeder.com/pokemon/samurott), [Kingler](https://mmobreeder.com/pokemon/kingler) e [Breloom](https://mmobreeder.com/pokemon/breloom). Revise-as caso mudem os tipos ou golpes. Os testes das fichas cobrem as seis espécies, os três pontos de entrada, a atualização com a ficha aberta, a rolagem, o foco e o retorno ao calendário.

## Shiny Hunting

O catálogo de 29/12/2026 reúne 320 espécies e 677 spots. Os locais, níveis e taxas vêm da [Pokédex do PokeMMO Hub](https://pokemmohub.com/tools/pokedex/). Para conferir as janelas e o rendimento, consulte o [guia sazonal](https://forums.pokemmo.com/index.php?/topic/200533-the-seasonal-shiny-hunting-guide/), o [levantamento de Kanto](https://forums.pokemmo.com/index.php?/topic/200701-the-ultimate-2026-all-hordes-kanto-summer-edition/) e o [guia do MMOBreeder](https://mmobreeder.com/guides/shiny-hunting). O botão usa o [sprite shiny de Typhlosion do PokeAPI](https://github.com/PokeAPI/sprites/blob/master/sprites/pokemon/shiny/157.png).

O bloco `pg-shiny-data` em `app/index.html` contém todos os dados necessários para o app. Para importar outra revisão do catálogo, rode `node tools/shiny.mjs --write caminho/hordas-pokegio.json` na raiz do repositório. O importador lê `consulta`, `estacoes`, `ordemTaxas`, `spots` e `hordas`. Ele agrupa registros idênticos por espécie e spot, preservando as diferenças de estação, forma, nível, golpes e taxas. Cada tripla segue a ordem manhã, dia e noite. Zero indica ausência e `null` indica taxa desconhecida.

Execute `node tools/shiny.mjs` para verificar o catálogo embutido. Ao atualizar a cobertura, confira as novas contagens e ajuste as expectativas desse teste. A interface calcula o rendimento antes de arredondar os números e usa o horário do jogo. Em caso de empate, prioriza a frequência, locais sem ressalvas, mais períodos com a taxa máxima e menor nível máximo. Os testes em `tools/shiny-test.mjs` rodam junto com `node tools/browser.mjs`.

### Relógio do Shiny Hunting

O [relógio de jogo](https://pikammo.fr/Pokemmo/en/tools/heure) completa quatro dias por dia real, com meia-noite às 00h, 06h, 12h e 18h UTC. Cada minuto leva 15 segundos reais. A manhã começa às 04h do jogo, o dia às 11h e a noite às 21h. O [calendário regular](https://www.pikammo.fr/Pokemmo/en/guide/saisons) começa em janeiro com a primavera e avança uma estação a cada mês. O guia usa a virada do mês em UTC, sem comunicação com o cliente do jogo. Eventos podem mudar esse calendário.

Em `mountShiny`, o valor manual `null` acompanha o relógio, zero inclui todas as opções e os valores positivos fixam um filtro. O relógio volta a consultar `Date.now()` a cada minuto do jogo e ao retomar a janela. A troca de minuto por si só preserva a busca, a paginação e os detalhes abertos. Quando o horário é automático, o guia considera o acesso aos subsolos de [Shoal Cave](https://pikammo.fr/Pokemmo/en/locations/shoal-cave) apenas durante a [maré baixa](https://forums.pokemmo.com/index.php?/topic/145374-pokemon-encounter-index-for-pokemmo/), das 03h às 08h59 e das 15h às 20h59 do jogo. O filtro manual permite consultar o catálogo completo.

## Janela nativa e instaladores

O guia (`app/index.html`) e a janela nativa têm versões separadas. Mudanças no guia chegam pelo aviso **Atualizar**, sem instalador. Ao mudar `windows/`, `linux/`, `android/` ou o executável clássico, aumente `native/VERSION` (X.Y.Z, cada parte de 0 a 99). Sem isso, os apps instalados não recebem a mudança.

O fluxo `instaladores.yml` gera os pacotes, testa o Setup no Windows, publica a release `native-vX.Y.Z` e só então atualiza `native.properties` na branch `native-channel`. Uma versão publicada não é recompilada. Os links fixos ficam na release `instaladores`. Nenhuma dessas releases é marcada como *latest*.

Os apps conferem tamanho e SHA-256 do manifesto antes de instalar. A segurança também depende de quem tem acesso de escrita ao repositório. Proteja `main`, `native-channel`, `stable` e use autenticação em dois fatores.

No Android, `Updater` tenta instalar o APK verificado ao fechar. Ao reabrir pelo ícone, retoma a atualização autorizada antes da sobreposição. Desde o APK 2.0.6 o app solicita [instalação automática](https://developer.android.com/reference/android/content/pm/PackageInstaller.SessionParams#setRequireUserAction(int)) também na retomada, quando disponível. Se o Android exigir confirmação, a tela da sessão fica em memória até a janela receber foco. **Depois** e as falhas de instalação interrompem a tentativa automática dessa versão até nova decisão do usuário. O instalador confere a sessão ativa e o código da versão antes de reutilizar a confirmação. A notificação é opcional.

Em `tools/overlay-test.py`, o emulador descartável verifica a migração da versão pública 2.0.1 pelo canal oficial, com autorização prévia e sem tocar no instalador. O teste confere o SHA-256 do APK inicial e lê a versão instalada pelo gerenciador de pacotes. A etapa local instala três versões de teste com a mesma chave descartável. O primeiro salto ocorre ao fechar, sem interação com o instalador. O segundo exige a confirmação do Android. O teste também verifica os botões do formulário, o teclado do sistema e a preservação dos dois rascunhos.

No Windows, a atualização só age na cópia instalada pelo Setup (arquivo `instalado.txt`). No Linux, vale para o `.run`, o DEB e o RPM. No Android, só para `br.com.pokegio.app`, que exige a chave permanente.

## Assinatura Android

O fluxo aceita os secrets de Actions `POKEGIO_KEYSTORE_B64` e `POKEGIO_KEYSTORE_PASSWORD` com um arquivo PKCS12 privado, alias `pokegio` e a mesma senha para chave e arquivo. Nunca inclua esses dados no repositório, logs ou conversas.

Sem esses secrets, o primeiro instalador usa uma chave temporária e a compilação preserva o mesmo APK nas publicações seguintes. A chave privada não é publicada nem guardada. O conteúdo é atualizado dentro do carregador. Não remova a branch stable nem descarte a cópia do primeiro APK. Uma nova compilação nativa com assinatura diferente exigirá instalação separada ou reinstalação.

**Para o Android se atualizar sozinho, crie a chave uma única vez** e guarde uma cópia fora do GitHub. Perdê-la obriga todos a reinstalar.

```sh
keytool -genkeypair -alias pokegio -keystore pokegio.p12 -storetype PKCS12 -keyalg RSA -keysize 3072 -validity 10950 -dname 'CN=POKEGIO'
base64 -w0 pokegio.p12   # valor do secret POKEGIO_KEYSTORE_B64
```

Com os secrets configurados, o APK passa a ser `br.com.pokegio.app`, com código derivado de `native/VERSION`. Ele é instalado ao lado do antigo, com progresso próprio, porque a chave anterior não foi guardada. Sem os secrets, a publicação do guia continua mantendo o APK anterior. Uma chave permanente adicionada depois não reproduz a assinatura antiga.

A edição Android 1.17.0 chama-se POKEGIO. O pacote `br.com.pokegio.berries` tem código 11700 e preserva as instalações anteriores. Distribua `POKEGIO.apk` e mantenha as cópias idênticas nos links históricos. A atividade de teste AlarmProbe existe apenas no APK descartável do emulador.

Os lotes ativos enviam só identificador, nome da berry, próxima rega, número da rega e vencimento. BerryAlarm guarda a fila no dispositivo. Uma única próxima ocorrência usa AlarmManager com um segundo agendamento inexato de reserva. A confirmação de rega recalcula a próxima. Adiar, cancelar e colher também sincronizam a fila. O receptor reprograma os horários ao reiniciar, trocar o horário do sistema, atualizar o pacote e conceder acesso a alarmes exatos. O canal de alta importância usa o toque local e vibração. Teste a permissão de notificações e o acesso a alarmes exatos separadamente. Consulte a documentação do [AlarmManager](https://developer.android.com/develop/background-work/services/alarms/schedule) e dos [canais](https://developer.android.com/develop/ui/views/notifications/channels).

A edição Opacidade usa `br.com.pokegio.opacidade`, versão 1.15.0, código 11500. Sua preferência de opacidade é independente da orientação. O APK é instalado em paralelo ao anterior. O POKEGIO Janela usa `br.com.pokegio.janela`, versão nativa 1.13.0, código 11300. A distribuição inclui o guia e usa o mesmo APK nos links padrão e Offline. As edições Flex (`br.com.pokegio.flex`), Offline (`br.com.pokegio.offline`) e 1.7 (`br.com.pokegio.live`) continuam no mesmo canal de conteúdo, com armazenamento independente e controles nativos antigos. Os dois instaladores anteriores permanecem na release v1.12.0.

O script `tools/android.sh` verifica o identificador, a atividade inicial, a assinatura e o alinhamento. Para uma alteração nativa, revise a versão no manifesto e a identidade esperada no script antes de compilar. Se a chave da versão instalada não estiver disponível, preserve a instalação antiga e use outra identidade. O teste `tools/PanelSizeTest.java` cobre os limites do arraste, a tela cheia e a restauração em retrato e paisagem.

O teste `tools/overlay-test.py` também verifica a minimização repetida e a rotação com o guia recolhido. Somente no emulador, ele compila uma segunda cópia com o serviço de teste `tools/OverlayProbe.java` e pacote próprio. Essa cópia simula a perda da janela, a interrupção do renderizador e uma falha transitória ao redimensionar. Em cada caso o ícone deve continuar acessível e o guia precisa responder após a restauração, sem trocar o processo do aplicativo. O log local usa a etiqueta `PokegioOverlay`.

## Equipes adversárias

O bloco `e4-rivals` em `app/index.html` contém as formações por região e treinador em ordem numérica. Cada Pokémon tem nome, item e golpes. O nome Blue corresponde a Gary e o nome do treinador sem sufixo é usado dentro de cada região. Conserve a numeração e as seis posições por formação ao revisar. O filtro atribui ao inicial apenas o golpe da primeira reação. Entradas inequívocas contam pelo nome. Nos blocos `elite-data` e `oni-data`, uma escolha pode ter um quarto campo opcional, como `{"by":"Bronzong","moves":["Explosion"],"entered":"Nidoking"}`. O autor precisa conhecer ao menos um dos golpes listados e o Pokémon que entrou, quando indicado, deve integrar o mesmo time. Registre só o que o jogador observou. Ao voltar um passo, o app refaz o filtro pelas escolhas restantes. O sexto campo opcional do nó substitui o crédito da abertura quando uma variação tem outra fonte. Se não houver correspondência, a nota indica que o time não foi identificado. O bloco `e4-icons` complementa os ícones dos iniciais e traz os itens para uso offline. Os testes de `tools/extras.mjs` verificam as 204 equipes, a ordem dos seis integrantes, a navegação por mouse e o toque nas duas estratégias.

## Verificação dos pacotes

Use o arquivo SHA256SUMS.txt da release. O SHA-256 serve para conferir os arquivos. Ele não substitui uma assinatura independente do editor.

## Calculadora de dano

O guia mantém os dois arquivos originais de `@smogon/calc` 0.12.0 dentro de `loadDamageEngine`, na ordem `dist/data/production.min.js` e `dist/production.min.js`. O motor é inicializado no primeiro acesso. O painel usa Shadow DOM. Para adaptar regras específicas do PokeMMO, separe-as em `battle` em vez de editar os arquivos minificados. Ao atualizar a biblioteca, revise a licença, os dois arquivos, o número da versão e os testes de referência.

O comando `node tools/browser.mjs` após a preparação habitual chama `tools/damage.mjs`. Apenas o ambiente de testes usa npm para comparar os arquivos e as saídas com uma instalação separada. O navegador roda os testes da calculadora sem rede, inclusive nos tamanhos mínimos do Flex.

## Raid HUB

A fonte do catálogo é [raids/pokepastes.txt](raids/pokepastes.txt). Ao receber Poképastes para o Raid HUB, siga o [guia de inclusão](raids/README.md) e gere o catálogo offline com `node tools/raids.mjs --write`. O comando `node tools/check.mjs` confere a sincronização antes de empacotar o guia.
