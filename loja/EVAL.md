# EVAL da loja (congelada em 25/12/2026, antes do código)

Os itens 1 a 13 vêm da loja da Taverna. O item 14 foi escrito com a adaptação para motos, no mesmo dia.

**GOAL:** loja que funciona de ponta a ponta em ambiente isolado, com dados sintéticos e pagamento desativado.

| # | Critério | Passa se |
|---|---|---|
| 1 | Busca | "pistao" acha "Pistão"; categoria, marca, moto, preço e pronta entrega filtram juntos; vazio explica |
| 2 | Ficha | SKU, variações, preço e estoque de cada uma; variação inativa ou produto oculto não aparece |
| 3 | Carrinho | sobrevive a fechar a página; junta com o da conta ao entrar; subtotal e disponibilidade vêm do servidor |
| 4 | Preço adulterado | valor mandado pelo navegador nunca vira preço do pedido; preço que mudou pede nova confirmação |
| 5 | Pedido idempotente | mesma chave repetida ou em paralelo gera 1 pedido e baixa o estoque 1 vez; mesma chave com outros itens é recusada |
| 6 | Estoque | N compras simultâneas de um estoque menor que N: vendem exatamente o estoque, nunca negativo; pedido com 1 item em falta não baixa nada |
| 7 | Duas contas | uma não lê, cancela nem altera pedido ou carrinho da outra, pela loja nem direto na API do banco |
| 8 | Papéis | visitante, cliente, equipe e admin fazem só o que lhes cabe; ninguém se promove |
| 9 | Painel | criar, editar, ocultar e excluir muda o catálogo público; estoque ajustado uma vez por chave; situação segue a ordem e cancelar devolve estoque |
| 10 | Imagens | só admin envia; tipo real e tamanho conferidos; origem obrigatória |
| 11 | Falhas | banco fora do ar vira mensagem clara, sem perder carrinho; repetir depois funciona |
| 12 | Telas | 390 e 1280 sem estouro, axe 0 violações, teclado, sem erro no console |
| 13 | Entrega | migração do zero, `wrangler deploy --dry-run`, CI sem segredo, testes contra o Supabase de verdade em contêiner |
| 14 | Sua moto | escolher a moto mostra o que serve nela e as peças universais; a escolha fica guardada e a ficha diz se serve |

## Acrescentados na revisão de 25/12/2026

Cada item nasceu de um defeito reproduzido no código `b00ac8f`.

| # | Critério | Passa se |
|---|---|---|
| 15 | Plural na busca | "anel", "retentores", "amortecedores" e "protetores" acham o mesmo que a outra forma da palavra (davam zero) |
| 16 | Carrinho cheio | juntar dois carrinhos para em 50 linhas e ainda dá para cotar e tirar itens (passava de 50 e travava a página) |
| 17 | Rede cai ao entrar | o carrinho do visitante chega à conta na página seguinte, sem apagar o que ela já tinha (perdia o do visitante) |
| 18 | Painel com mais de 1000 produtos | lista em páginas, busca por nome, SKU ou marca, e mostra o que está acabando (o Supabase cortaria em 1000) |
| 19 | Pedido e equipe no painel | acha pedido por número ou e-mail; o admin vê quem tem acesso; o histórico do estoque aparece |
| 20 | Conta do cliente | tela sem pedidos legível; troca de senha pede a atual e derruba os outros aparelhos; excluir a conta apaga a pessoa e preserva a venda |
| 21 | Busca antiga no painel | se ela falha depois que a pessoa já mudou de tela, a tela nova e o foco do teclado ficam como estão (o erro tomava o lugar da tela) |

**Fora do alcance até o Hako decidir:** preço, estoque e fotos reais; frete; pagamento; termos e política de privacidade da loja; projeto Supabase e conta Cloudflare de produção.
