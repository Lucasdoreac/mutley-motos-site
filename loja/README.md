# Loja da Mutley Motos

Loja com catálogo, busca, carrinho, pedido, estoque e painel. **Ainda não vende:** as peças, marcas, motos, preços e estoques são de exemplo, o pagamento está desligado e nada foi publicado na nuvem.

O site em `../` continua no GitHub Pages, sem loja e sem dado de cliente. Esta pasta fica fora do que o Pages publica.

## Estado em 25/12/2026

| Parte | Estado |
|---|---|
| Catálogo, busca, filtro por moto, ficha, carrinho, conta, pedido e painel | Funciona em ambiente isolado |
| Banco, permissões e estoque | Funciona em ambiente isolado |
| Publicação | Só ensaio (`--dry-run`) |
| Produtos, preços, estoque e fotos reais | Não existem em nenhum repositório; faltam |
| Troca de senha e exclusão da conta pelo próprio cliente | Funciona em ambiente isolado |
| Pagamento, frete, termos e privacidade | Fora, à espera de decisão |
| Encaixe em modelos reais de moto | Falta: exige tabela conferida; as motos daqui são inventadas |
| Recuperar senha esquecida e confirmar conta | Fora: dependem de um serviço de e-mail |
| Pedido parado | O estoque fica preso até alguém cancelar; não há prazo automático |
| Erro de digitação na busca | "pastlha" não acha "pastilha"; só acento, caixa e plural são tratados |

Critérios em [EVAL.md](EVAL.md), congelados antes do código.

## Como rodar no Mac, sem Docker

Precisa de Node 22.19 ou mais novo, `postgresql@16` do Homebrew e o binário do [PostgREST 14.3](https://github.com/PostgREST/postgrest/releases/tag/v14.3) (a versão 18 pede uma biblioteca a mais).

```sh
npm ci
POSTGREST_BIN=/caminho/postgrest npm run leve   # terminal 1: banco de teste, some ao fechar
npm run dev                                     # terminal 2: http://localhost:8788
npm run testar                                  # terminal 3: banco e API
NAVEGADOR=http://127.0.0.1:9222 npm run telas   # compra e painel no Chrome já aberto
```

No modo leve, Postgres, permissões e API REST são os de verdade; login e envio de arquivo são imitação. A prova com o Supabase inteiro roda no GitHub Actions (`.github/workflows/loja.yml`), sem segredo.

Primeiro admin, depois de criar a conta pela loja:

```sql
insert into private.papeis (user_id, papel) select id, 'admin' from auth.users where email = 'o e-mail da conta';
```

## Como funciona

- **Páginas** (`public/`): HTML, CSS e JavaScript sem framework. `npm run paginas` monta o HTML e `npm run pecas` desenha as ilustrações.
- **API** (`src/`): um Worker da Cloudflare. Guarda o login em cookie que script não lê, recusa pedido vindo de outro site e repassa ao banco com o login de quem pediu. Não usa chave de administrador.
- **Banco** (`supabase/`): decide preço, estoque e permissão. A compra é uma função só: trava as variações, confere, cria o pedido e baixa o estoque, ou não faz nada.

| Decisão | Por quê |
|---|---|
| O navegador manda só item, quantidade e o total que viu | Preço adulterado não vira preço; se mudou, a loja pede nova confirmação |
| Cada compra leva uma chave única | Clique duplo ou internet caída não cria dois pedidos |
| Estoque só muda por venda, cancelamento ou ajuste com motivo | Todo número tem de onde veio |
| Trocar a senha e excluir a conta pedem a senha de novo | Conta esquecida aberta não basta para tomar ou apagar |
| Conta excluída deixa o pedido encerrado, sem dono e sem recados | A venda e o estoque continuam fechando; o e-mail some |
| Não pede endereço nem telefone | Entrega é combinada depois; menos dado pessoal guardado |
| `pagamento` só aceita `desativado` | Ligar cobrança exige nova migração, de propósito |

## O que veio de onde

- Cores, letras, categorias e nomes de peças: site da Mutley Motos, neste repositório. O vermelho ficou um tom mais escuro para o texto branco ser legível.
- Motor da loja (API, banco e testes): o mesmo da loja da [Taverna da Impressão](https://github.com/Lucasdoreac/taverna-da-impressao-site), copiado em 25/12/2026. Correção em uma precisa ser levada à outra. **Ainda não levado à Taverna:** a migração `20261225213000_maturidade.sql` e as mudanças de API e tela que vieram com ela.
- Ilustrações: desenhadas para esta loja por `ferramentas/ilustrar.mjs`. Não são fotos da peça, e a ficha avisa.
- Letras: Racing Sans One e Open Sans, licença OFL (`public/fontes/LICENCA.txt`).

Ficou de fora, de propósito:

- **As fotos de `../images/`:** os `.jpg` são paisagens e um show, sem peça de moto e sem licença anotada.
- **O cachorro do logo e as Corridas Malucas:** o Mutley é personagem de terceiros. Usar a imagem ou o nome em loja que vende pede autorização ou outra marca.
- **Promessas de garantia, instalação e entrega expressa:** estão no site, mas falta confirmar com a loja.

## Para ir à nuvem

Nada abaixo foi criado. Tudo cabe nos planos gratuitos no começo.

| Recurso | Uso | Limite gratuito que importa |
|---|---|---|
| Cloudflare Workers | Páginas e API | Páginas sem limite; API com 100 mil chamadas por dia e 10 ms de CPU por chamada |
| Supabase, projeto **novo** | Banco, login e imagens | Conferir na criação; o plano gratuito pausa projeto parado |
| OCI | Não é necessário | |

Permissões mínimas:

1. **Cloudflare:** token só com *Workers Scripts: Edit* em uma conta. Domínio próprio pede também a rota da zona.
2. **Supabase:** alguém da conta cria o projeto e aplica as migrações. Não reutilizar Academy nem outro banco existente. **Não rodar `seed.sql` em produção.**
3. No Worker entram só a URL do projeto e a chave publicável, que são públicas. A chave secreta não é usada.

Antes de aceitar pedido real:

- resolver o uso do nome e do personagem Mutley;
- cadastrar peça, preço, estoque, foto e a lista de motos em que cada uma serve, e só então desligar o aviso de teste (`loja_config.demonstracao`);
- ligar a confirmação de e-mail e um serviço de envio, e criar a tela de senha esquecida;
- definir por quanto tempo um pedido parado segura o estoque;
- ajustar os limites de login do Supabase: para ele, todos os clientes chegam com o endereço do Worker;
- escolher pagamento e frete, e publicar termos, trocas e privacidade;
- definir cópia de segurança do banco;
- tirar o `noindex` de `public/_headers` e de `src/index.js`.
