# Manutenção

A referência oficial é a branch `main` de [rodezin12/POKEGIO](https://github.com/rodezin12/POKEGIO). As compilações são feitas no GitHub Actions. Para lançar uma nova versão do guia, altere `app/index.html`, aumente o valor da meta `pokegio-version` no formato X.Y.Z e atualize o rodapé visível. Preserve os identificadores de navegação, o marcador de versão e as chaves de progresso. Revise as mudanças e envie para main. O envio de uma revisão com versão igual e conteúdo diferente é bloqueado.

- O teste de navegador abre Gym Rerun e Red, verifica a navegação, testa a rejeição de um pacote corrompido e valida a atualização com retomada offline.
- O processo escreve os downloads e o manifesto na branch `stable`. O manifesto identifica o commit exato, tamanho e SHA-256 do guia. Os links de Releases permanecem constantes. A segurança depende do controle da conta e das branches do GitHub. Mantenha o acesso de escrita restrito, proteja main e reserve stable para a publicação.
- Para reverter uma mudança, recupere o guia anterior e publique com uma versão maior. Não reescreva o histórico.
- O carregador de `shell/loader.html` abre o guia embutido e consulta apenas o repositório definido no código. O app usa HTTPS. O WebView Android não fornece acesso direto a arquivos nem uma ponte Java para o guia.
- `windows/POKEGIO.exe` é o executável existente da janela 1.5. O ZIP inclui esse arquivo e o novo carregador HTML. O código-fonte da janela nativa não está incluído.
- `android/` contém o projeto nativo para Android 8 ou mais recente. Para construir localmente, use JDK 17, SDK Android 35, Node 20 ou superior, zip, Git e Bash. Execute `node tools/check.mjs` e depois `bash tools/android.sh`.

## Assinatura Android

O fluxo aceita os secrets de Actions `POKEGIO_KEYSTORE_B64` e `POKEGIO_KEYSTORE_PASSWORD` com um arquivo PKCS12 privado, alias `pokegio` e a mesma senha para chave e arquivo. Nunca inclua esses dados no repositório, logs ou conversas.

Sem esses secrets, o primeiro instalador usa uma chave temporária e a compilação preserva o mesmo APK nas publicações seguintes. A chave privada não é publicada nem guardada. O conteúdo é atualizado dentro do carregador. Não remova a branch stable nem descarte a cópia do primeiro APK. Uma nova compilação nativa com assinatura diferente exigirá instalação separada ou reinstalação. Uma chave permanente adicionada depois não reproduz a assinatura antiga.

## Verificação dos pacotes

Use o arquivo SHA256SUMS.txt da release. O SHA-256 serve para conferir os arquivos. Ele não substitui uma assinatura independente do editor.
