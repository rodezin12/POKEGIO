# POKEGIO

Guia de PokeMMO da Lobos Brancos Guild para Android, Windows e Linux. Inclui os 33 ginásios de **Delibird’s Starry Dance**, as estratégias de **Red · Colored**, a **Elite 4** com a equipe DingXianYou e as calculadoras de **dano** e **IV**.

## Downloads

| Aparelho | Arquivo |
| --- | --- |
| Android 8 ou superior | [Instalar o APK](https://github.com/rodezin12/POKEGIO/releases/latest/download/POKEGIO-Android.apk) · [APK em ZIP](https://github.com/rodezin12/POKEGIO/releases/latest/download/POKEGIO-Android.zip) |
| Android 8 ou superior, instalação inicial sem internet | [POKEGIO Offline](https://github.com/rodezin12/POKEGIO/releases/latest/download/POKEGIO-Android-Offline.apk) · progresso separado do Flex |
| Windows x64 | [Baixar ZIP com o executável](https://github.com/rodezin12/POKEGIO/releases/latest/download/POKEGIO-Windows-x64.zip) |
| Ubuntu, Linux Mint ou Debian x86_64 | [Instalar o DEB](https://github.com/rodezin12/POKEGIO/releases/latest/download/POKEGIO-Linux-x86_64.deb) |
| Fedora x86_64 | [Instalar o RPM](https://github.com/rodezin12/POKEGIO/releases/latest/download/POKEGIO-Linux-x86_64.rpm) |
| Linux x86_64 sem instalação | [Extrair o TAR.GZ](https://github.com/rodezin12/POKEGIO/releases/latest/download/POKEGIO-Linux-x86_64.tar.gz) · [SHA-256](https://github.com/rodezin12/POKEGIO/releases/latest/download/SHA256SUMS-Linux.txt) |
| Navegador | [Baixar guia HTML](https://github.com/rodezin12/POKEGIO/releases/latest/download/POKEGIO.html) |

**Linux.** Abra o pacote da sua distribuição com o instalador de aplicativos, clique em **Instalar** e procure **POKEGIO** no menu de aplicativos. Se preferir o terminal, abra-o na pasta do download e use `sudo apt install ./POKEGIO-Linux-x86_64.deb` no Ubuntu, Mint ou Debian, ou `sudo dnf install ./POKEGIO-Linux-x86_64.rpm` no Fedora.

- Arraste o topo para mover e as bordas para redimensionar. A janela guarda o tamanho. **Fixar** pede ao sistema que mantenha o guia acima das outras janelas.
- Use **−** para recolher o guia. Arraste o ícone para movê-lo ou clique para voltar. No Wayland, a posição e a sobreposição dependem do ambiente gráfico.
- O pacote portátil usa GTK 3 e WebKitGTK 4.1. Extraia a pasta e abra **POKEGIO**. A cópia **POKEGIO.html** funciona no navegador e tem progresso próprio.
- O programa recebe as atualizações do guia pelo GitHub. Para mudanças na janela nativa, instale o novo pacote da distribuição.

**Windows.** Extraia o ZIP inteiro e abra o POKEGIO.exe. Mantenha o HTML na mesma pasta. O executável usa o Microsoft Edge WebView2 e não tem certificado de editor. Se você já tem a janela 1.5, pode substituir apenas o POKEGIO.html na mesma pasta após guardar a cópia anterior.

**Android.** Se já usa o Flex ou a edição 1.7, mantenha o aplicativo instalado e toque em **Atualizar** no menu para preservar seu progresso. Em uma instalação nova, o Flex precisa de conexão para obter o guia atualizado. Aguarde a primeira sincronização no menu e aceite a atualização. O **POKEGIO Offline** já vem com o guia 1.11.0 e pode ser aberto sem conexão desde a primeira vez. Tem armazenamento próprio, separado do Flex. Para receber o guia 1.12.0 no Flex ou no Offline, conecte-se à internet e toque em **Atualizar**. Depois, o guia atualizado funciona sem conexão. Para usar a janela flutuante, permita a sobreposição.

- Arraste a barra pelo lado esquerdo para mover a janela.
- Toque em **Tamanho** e use **−** ou **+**. Para ajustar largura e altura separadamente, puxe o canto azul. Toque em **OK** para terminar. Você também pode arrastar o próprio botão **Tamanho**.
- Use **Padrão** para voltar ao tamanho inicial. A janela salva a posição e as medidas de cada orientação.
- Na barra normal, **−** minimiza o guia. Toque no ícone para restaurar. A notificação e o botão **×** permitem fechar o guia.

## Elite 4

Abra **Elite 4** e confira os seis Pokémon em **Equipe e preparo**. Mantenha Politoed no nível 25 e desligue o Exp. Reamplifier antes de começar.

Toque em **DingXianYou** para escolher a região, o treinador e o Pokémon que ele enviou primeiro. A lista mostra a última seleção. Para acompanhar uma luta com decisões, abra **Kanto → Lorelei → Bronzong**. Depois de Stealth Rock, escolha a reação do adversário. Use **Passo anterior** para rever uma decisão ou **Trocar inicial** para consultar outra abertura.

Há 622 opções de abertura, com 221 Pokémon e formas nas cinco regiões. Três rotas estão em teste (Lorelei com Dewgong ou Weavile e Alder com Accelgor). Shauntal com Jellicent ou Persian aparece sem rota confirmada.

## Calculadora de IV

Em **CALCULADORAS**, toque em **Calculadora de IV**. No **Simulador de cruzamento**, informe os IVs, a natureza e o item de cada progenitor. Cada linha mostra os valores possíveis para um atributo. Nem todas as combinações ocorrem juntas.

Com pelo menos dois IVs garantidos, toque em **Planejar com os IVs garantidos**. Também é possível abrir **Planejador de breed** diretamente. Escolha de dois a seis atributos e, se quiser, uma natureza. Abra **Custos e materiais** para editar os preços unitários em Pokéyens. O valor é um subtotal enquanto faltar algum preço. A árvore permite consultar os pais, os itens e o resultado de cada cruzamento.

A calculadora considera um breed comum entre pais compatíveis. Ela não valida a espécie, o grupo de ovos nem cruzamentos shiny. Na janela flutuante, toque no campo para abrir os números ou opções dentro do guia.

## Calculadora de dano

Em **CALCULADORAS**, toque em **Calculadora de dano**. Escolha o atacante e o defensor e ajuste o nível de cada um. Em **Atributos, habilidade e item**, selecione a natureza, a habilidade e o item. Cada lado tem até 510 EVs. O contador mostra quantos você já distribuiu.

Escolha o golpe, o clima e, se necessário, marque **Crítico**. A faixa mostra o dano mínimo e máximo contra um defensor com HP cheio. O trecho mais claro da barra representa o mínimo e a extensão indica até onde o dano pode chegar. **Inverter** troca os dois Pokémon com seus atributos e mantém o golpe, o clima e a opção de crítico.

Na janela flutuante do Android, toque no campo desejado. Use **A–Z** para navegar pelas listas longas. **Voltar** retorna ao menu. Os ajustes da calculadora ficam disponíveis enquanto o guia estiver aberto.

Os resultados usam as regras de batalhas individuais da Geração V (Black/White). As mecânicas próprias do PokeMMO podem mudar o resultado. Os cálculos funcionam offline.

## Gym Rerun

Abra **Delibird’s Starry Dance** e toque em **Itens da run** para conferir as quantidades. O inventário cobre uma rota inteira desde Mahogany. Com a equipe montada, separe uma Choice Band, uma Choice Scarf e a reserva de consumíveis. A quantidade de itens X usada depende das RNGs.

Separe **2 Leppa Berries** para a rota completa. Depois de **Castelia**, use uma no **Vanilluxe** para recuperar os PPs de **Blizzard** antes de seguir para **Opelucid**. Em **Mistralton**, use a outra no **Blastoise** para recuperar os PPs de **Water Spout**.

Ao tocar em **Iniciar run**, escolha **Padrão** ou o adversário na lista vertical. A tela mostra só a estratégia selecionada, os turnos e os avisos daquela batalha. A seta ao lado do nome volta à mesma opção na lista. Os ginásios com uma única estratégia abrem direto nos turnos.

**Anterior** e **Próximo** mudam de ginásio em ambas as telas. Toque no ícone central para abrir o mapa. Fechar o mapa preserva a estratégia selecionada.

**Fim da rota** volta ao menu e deixa o próximo início em Mahogany. As marcações manuais de **Feito** são preservadas. Se sair antes de terminar, você retoma do ginásio em que parou.

## Como as atualizações chegam

O guia procura novas versões ao abrir, ao recuperar a conexão e a cada cinco minutos em primeiro plano. Quando houver uma versão disponível, você verá um aviso na própria janela. Toque em **Atualizar** para baixar e aplicar o guia ou em **Depois** para continuar jogando. O atalho **Atualizar** fica disponível no menu. A atualização preserva o ginásio e as marcações locais. Se o aparelho estiver offline, o app carrega a última cópia válida.

Quem já usa o POKEGIO Flex ou a edição com atualizações automáticas do Windows recebe a transição para 1.9.0 pelo mecanismo anterior. Com internet, abra o menu e aguarde essa primeira sincronização. Os avisos com confirmação valem a partir da próxima versão. Mudanças no executável ou no serviço Android podem exigir instalação.

## Na janela compacta

Se a lista ou as instruções ocuparem mais de uma página, use as setas numeradas para percorrê-las sem mudar de ginásio. Acesse **Rota → Progresso** para marcar o ginásio atual como feito ou desfazer uma marcação. Toque na imagem do mapa para ampliar.

Os golpes de cada Pokémon ficam juntos na ficha do time, com os avisos de PP e Ocarina quando aplicáveis. No guia **Red → Colored**, procure o adversário em **Aberturas**.

[Histórico de versões](https://github.com/rodezin12/POKEGIO/releases) · [Verificações](https://github.com/rodezin12/POKEGIO/actions) · [Manutenção](MANUTENCAO.md)

## Créditos

- Lobos Brancos Guild · POKEGIO.
- [Pokémon Showdown Damage Calculator](https://github.com/smogon/damage-calc) · Honko e colaboradores. `@smogon/calc` 0.12.0, licença MIT incluída na calculadora.
- [DelibirdEmpire](https://pokepast.es/cc320d9ad651cf76) · Delibird’s Starry Dance.
- [Equipe de z彼其娘之](https://pokepast.es/433ccc371e07d52c) e guia Colored de qpsychop. Estratégias complementares do [PokeMMO Guides Hub](https://adefz5ds.github.io/PokeMMO-Guides-Hub/guides/derrotar-red.html).
- [H4zelcord · breeding-calc.pokemmo](https://github.com/H4zelcord/breeding-calc.pokemmo) · adaptação do simulador e planejador de IV. Licença MIT incluída no painel.
- [Equipe DingXianYou](https://pokepast.es/e356ee22f26cf6dc) · 616 aberturas do [PokeMMO Compendium](https://github.com/SolaneHub/PokeMMO-Compendium/tree/main/public/data/teams/dingxianyou) e quatro do [WillØwisp](https://github.com/Yulikkkkk/willowisp-APP/tree/main/guide). [FarmOracleMMO](https://github.com/atendimentoreload-boop/FarmOracleMMO/tree/main/data) para equipe e treinadores.
- Mapas e imagens do projeto e sprites adicionais da [PokéAPI](https://github.com/PokeAPI/sprites).

Projeto de fãs independente. As marcas e imagens pertencem aos respectivos titulares.
