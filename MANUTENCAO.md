# Manutenção

A referência oficial é a branch `main` de [rodezin12/POKEGIO](https://github.com/rodezin12/POKEGIO). As compilações são feitas no GitHub Actions. Para lançar uma nova versão do guia, altere `app/index.html`, aumente o valor da meta `pokegio-version` no formato X.Y.Z e atualize o rodapé visível. Preserve os identificadores de navegação, o marcador de versão e as chaves de progresso. Revise as mudanças e envie para main. O envio de uma revisão com versão igual e conteúdo diferente é bloqueado.

- O teste de navegador confere as variações por ginásio, os itens do time e da mochila, a retomada parcial e o reinício após Pastoria. Também abre Red e testa a rejeição de um pacote corrompido e a atualização com retomada offline. Ao mudar a rota, confira as quantidades esperadas em `tools/browser.mjs`.
- O processo escreve os downloads e o manifesto na branch `stable`. Os campos da raiz de channel.json identificam o guia 1.9.0 que os carregadores antigos instalam automaticamente. Conserve esse commit. O objeto latest aponta para a publicação atual e fornece versão, commit, tamanho e SHA-256. O guia consulta latest, oferece Atualizar ou Depois e guarda a versão verificada no mesmo IndexedDB que o carregador lê na abertura. A versão em latest precisa avançar a cada mudança. Não mova a raiz para outra versão sem uma migração planejada. Os links de Releases permanecem constantes. A segurança depende do controle da conta e das branches do GitHub. Mantenha o acesso de escrita restrito, proteja main e reserve stable para a publicação.
- Para reverter uma mudança, recupere o guia anterior e publique com uma versão maior. Não reescreva o histórico.
- O carregador de `shell/loader.html` abre o guia embutido e consulta apenas o repositório definido no código. O app usa HTTPS. O WebView Android não fornece acesso direto a arquivos nem uma ponte Java para o guia.
- `windows/POKEGIO.exe` é o executável existente da janela 1.5. O ZIP inclui esse arquivo e o novo carregador HTML. O código-fonte da janela nativa não está incluído.
- `android/` contém o projeto nativo para Android 8 ou mais recente. Para construir localmente, use JDK 17, SDK Android 35, Node 20 ou superior, zip, Git e Bash. Execute `node tools/check.mjs` e depois `bash tools/android.sh`.

## Assinatura Android

O fluxo aceita os secrets de Actions `POKEGIO_KEYSTORE_B64` e `POKEGIO_KEYSTORE_PASSWORD` com um arquivo PKCS12 privado, alias `pokegio` e a mesma senha para chave e arquivo. Nunca inclua esses dados no repositório, logs ou conversas.

Sem esses secrets, o primeiro instalador usa uma chave temporária e a compilação preserva o mesmo APK nas publicações seguintes. A chave privada não é publicada nem guardada. O conteúdo é atualizado dentro do carregador. Não remova a branch stable nem descarte a cópia do primeiro APK. Uma nova compilação nativa com assinatura diferente exigirá instalação separada ou reinstalação. Uma chave permanente adicionada depois não reproduz a assinatura antiga.

O APK Flex 1.8.0 usa o identificador `br.com.pokegio.flex`. A edição 1.7 usava `br.com.pokegio.live`. As duas consultam o mesmo canal e têm armazenamento local separado. O script `tools/android.sh` confere a identidade e a versão nativa do instalador antes de reutilizá-lo. Mudanças nativas futuras exigem revisar a versão do manifesto, a identidade esperada no script e a continuidade da assinatura. O teste de dimensões em `tools/PanelSizeTest.java` usa a mesma classe de limites do serviço Android.

## Verificação dos pacotes

Use o arquivo SHA256SUMS.txt da release. O SHA-256 serve para conferir os arquivos. Ele não substitui uma assinatura independente do editor.

## Calculadora de dano

O guia mantém os dois arquivos originais de `@smogon/calc` 0.12.0 dentro de `loadDamageEngine`, na ordem `dist/data/production.min.js` e `dist/production.min.js`. O motor é inicializado no primeiro acesso. O painel usa Shadow DOM. Para adaptar regras específicas do PokeMMO, separe-as em `battle` em vez de editar os arquivos minificados. Ao atualizar a biblioteca, revise a licença, os dois arquivos, o número da versão e os testes de referência.

O comando `node tools/browser.mjs` após a preparação habitual chama `tools/damage.mjs`. Apenas o ambiente de testes usa npm para comparar os arquivos e as saídas com uma instalação separada. O navegador roda os testes da calculadora sem rede, inclusive nos tamanhos mínimos do Flex.

O APK adicional `br.com.pokegio.offline` incorpora o guia 1.11.0 e usa as mesmas classes do Flex com um manifesto separado. Seu armazenamento é independente. O fluxo preserva a cópia assinada em `stable` e distribui novos guias pelo canal comum. Assim como no Flex original, a chave inicial é temporária. Alterações nativas futuras exigem planejar a assinatura e a migração. Use a atualização pelo próprio aplicativo para manter o progresso.
