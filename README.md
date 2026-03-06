# editor-vol-extensao

## Empacotamento

Para gerar localmente o pacote da extensão em zip:

```sh
./scripts/build-extension.sh
```

Para gerar o zip com a versão no nome do arquivo:

```sh
./scripts/build-extension.sh 1.2.3
```

O artefato será criado em dist/.

## Release automática

O workflow do GitHub Actions roda quando uma tag é enviada no formato:

```text
v0.0.0
```

Exemplo:

```sh
git tag v1.2.3
git push origin v1.2.3
```

Ao executar, o pipeline:

- valida o formato da tag
- gera o arquivo zip da extensão
- cria uma release como rascunho no GitHub com o artefato anexado

Observação: o versionamento da tag não altera automaticamente o campo version do manifest.json. Se você quiser manter ambos sincronizados, atualize o arquivo antes de criar a tag.
