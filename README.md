# DevKit Cadastros

<img src="icons/icon128.png" alt="Logo do DevKit Cadastros" width="64">

Extensão para Google Chrome que gera dados de teste para cadastros e chamadas de API e formata JSON e XML no próprio navegador.

## Recursos

| Categoria | Tipos disponíveis |
| --- | --- |
| Identificadores | UUID v4 |
| Documentos | CPF, CNH, RG no padrão SSP-SP, CNPJ numérico e alfanumérico |
| Veículos | Placas nos padrões antigo e Mercosul |
| Cadastro | CEP sintético, nome completo, e-mail de exemplo e celular com DDD |
| Formatadores | JSON e XML com indentação de 2 ou 4 espaços, compactação e cópia do resultado |

Os dados são gerados para testes. O CEP segue o formato brasileiro sem consulta de endereço, e os e-mails usam o domínio de exemplo `example.com`.

## Instalação no Chrome

1. Clone o repositório ou baixe e extraia o ZIP do projeto.
2. Abra `chrome://extensions` na barra de endereços do Chrome.
3. Ative o **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação** e selecione a pasta que contém o arquivo `manifest.json`.
5. Abra o **DevKit Cadastros** pelo menu de extensões. Você também pode fixá-lo na barra do Chrome.

## Como usar

### Geradores

1. Na aba **Geradores**, escolha o tipo de dado e informe uma quantidade de **1 a 500**. O popup abre com um UUID v4 já gerado.
2. Clique em **Gerar**. Para os campos com máscara, use **Com pontuação** para alternar entre os formatos.
3. Use o ícone ao lado de um resultado para copiar um valor ou **Copiar todos** para copiar a lista, com um valor por linha.

### JSON e XML

1. Abra a aba **JSON** ou **XML** e cole o conteúdo.
2. Escolha a indentação e clique em **Formatar**, ou use **Compactar**.
3. Clique em **Copiar resultado**. Se a entrada for inválida, a extensão exibe uma mensagem de erro.

O formatador de JSON preserva números grandes e chaves repetidas. O de XML preserva conteúdo misto e trechos marcados com `xml:space="preserve"`.

## Código e privacidade

A extensão usa **Manifest V3**, HTML, CSS e JavaScript. Você pode carregá-la diretamente no Chrome, sem instalar dependências ou executar uma etapa de build.

| Arquivo | Função |
| --- | --- |
| [manifest.json](manifest.json) | Configuração, ícones e permissões da extensão |
| [popup.html](popup.html), [popup.css](popup.css) e [popup.js](popup.js) | Interface e controles do popup |
| [generators.js](generators.js) | Geração de dados, máscaras e dígitos verificadores |
| [formatters.js](formatters.js) | Formatação e compactação de JSON e XML |

A geração e a formatação acontecem localmente, sem envio de dados a serviços externos. A permissão `clipboardWrite` é usada pelos botões de copiar.
