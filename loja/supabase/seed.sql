-- Dados sintéticos, só para teste e demonstração. Nenhum preço, marca, estoque ou encaixe aqui é da Mutley Motos.
-- As motos são inventadas de propósito: dizer que uma peça serve em modelo real exige conferência.
update public.loja_config set aceita_pedidos = true, demonstracao = true;

insert into public.categorias (slug, nome, ordem) values
  ('motor', 'Motor', 1), ('freios', 'Freios', 2), ('suspensao', 'Suspensão', 3),
  ('pneus', 'Pneus', 4), ('escapamentos', 'Escapamentos', 5), ('acessorios', 'Acessórios', 6);

with p (cat, slug, nome, resumo, descricao, marca, serve, etiquetas, alt) as (values
  ('freios', 'pistao-da-pinca', 'Pistão da pinça', 'Empurra a pastilha contra o disco.', 'Par de pistões com canaleta para o retentor. Confira o diâmetro antes de pedir.', 'Exemplo A', array['Exemplo 125', 'Exemplo 160'], array['freio', 'reparo'], 'Dois pistões de pinça de freio em aço'),
  ('freios', 'disco-de-freio', 'Disco de freio', 'Disco furado com centro flutuante.', 'Vendido por unidade, sem os parafusos.', 'Exemplo A', array['Exemplo 160', 'Exemplo 300'], array['freio'], 'Disco de freio furado com centro vermelho'),
  ('freios', 'pastilha-de-freio', 'Pastilha de freio', 'Par de pastilhas para uma roda.', 'Troque sempre o par. A escolha entre dianteira e traseira muda a peça.', 'Exemplo B', array['Exemplo 125', 'Exemplo 160', 'Exemplo 300'], array['freio', 'revisão'], 'Par de pastilhas de freio'),
  ('pneus', 'camara-de-ar', 'Câmara de ar', 'Para roda raiada.', 'Válvula reta. Não serve em roda sem câmara.', 'Exemplo B', array['Exemplo 125'], array['roda'], 'Câmara de ar preta com válvula'),
  ('pneus', 'pneu-traseiro', 'Pneu traseiro', 'Desenho misto, para asfalto e terra batida.', 'Sem câmara. Vendido por unidade.', 'Exemplo B', array['Exemplo 160', 'Exemplo 300'], array['roda'], 'Pneu de moto deitado'),
  ('escapamentos', 'protetor-de-escapamento', 'Protetor de escapamento', 'Separa a perna do cano quente.', 'Chapa vazada, com furos para abraçadeira.', 'Exemplo C', array['Exemplo 125', 'Exemplo 160'], array['chapa'], 'Protetor de escapamento vazado'),
  ('escapamentos', 'junta-do-escapamento', 'Junta do escapamento', 'Veda a saída do motor.', 'Par em cobre. Troque sempre que soltar o cano.', 'Exemplo A', array['Exemplo 125', 'Exemplo 160', 'Exemplo 300'], array['vedação'], 'Duas juntas de cobre'),
  ('escapamentos', 'ponteira', 'Ponteira', 'Parte final do escapamento.', 'Sem o cano e sem a abraçadeira.', 'Exemplo C', array['Exemplo 300'], array['silencioso'], 'Ponteira de escapamento cilíndrica'),
  ('escapamentos', 'abracadeira', 'Abraçadeira', 'Prende ponteira e protetor.', 'Aço com parafuso de aperto.', 'Exemplo C', '{}', array['fixação'], 'Abraçadeira redonda com parafuso'),
  ('acessorios', 'capacete', 'Capacete fechado', 'Casco fechado com viseira.', 'Escolha o tamanho pela medida da cabeça.', 'Exemplo C', '{}', array['proteção'], 'Capacete fechado vermelho com viseira escura'),
  ('acessorios', 'viseira', 'Viseira de capacete', 'Viseira fumê de reposição.', 'Só para o capacete fechado desta loja.', 'Exemplo C', '{}', array['proteção', 'reposição'], 'Viseira fumê curva'),
  ('suspensao', 'retentor-de-bengala', 'Retentor de bengala', 'Segura o óleo da suspensão dianteira.', 'Par. Troque junto com o óleo.', 'Exemplo A', array['Exemplo 125', 'Exemplo 160'], array['vedação', 'dianteira'], 'Dois retentores pretos com anel de aço'),
  ('suspensao', 'par-de-molas', 'Par de molas', 'Molas para o amortecedor traseiro.', 'Vendidas em par, para os dois lados ficarem iguais.', 'Exemplo B', array['Exemplo 125', 'Exemplo 160'], array['amortecedor'], 'Duas molas vermelhas'),
  ('motor', 'junta-do-cabecote', 'Junta do cabeçote', 'Veda o cilindro.', 'Uso único: não reaproveite.', 'Exemplo A', array['Exemplo 160'], array['vedação', 'retífica'], 'Junta plana com um furo grande e quatro pequenos'),
  ('motor', 'kit-de-aneis', 'Kit de anéis', 'Dois anéis de compressão e um de óleo.', 'Medida padrão, para cilindro sem retífica.', 'Exemplo A', array['Exemplo 125', 'Exemplo 160'], array['retífica'], 'Três anéis de tamanhos diferentes')
), novos as (
  insert into public.produtos (categoria_id, slug, nome, resumo, descricao, marca, serve, etiquetas, ativo, sintetico)
  select c.id, p.slug, p.nome, p.resumo, p.descricao, p.marca, p.serve, p.etiquetas, true, true
  from p join public.categorias c on c.slug = p.cat returning id, slug
)
insert into public.imagens_produto (produto_id, caminho, alt, origem)
select n.id, 'pecas/' || case n.slug when 'pneu-traseiro' then 'pneu' else n.slug end || '.svg', p.alt, 'Ilustração original da loja; não é foto da peça'
from novos n join p on p.slug = n.slug;

insert into public.variacoes (produto_id, sku, nome, preco_centavos, estoque, ordem)
select p.id, v.sku, v.nome, v.preco, v.estoque, v.ordem from (values
  ('pistao-da-pinca', 'EX-PISTAO-P', '25 mm', 1900, 6, 1), ('pistao-da-pinca', 'EX-PISTAO-G', '32 mm', 3200, 2, 2),
  ('disco-de-freio', 'EX-DISCO', '240 mm', 15900, 3, 1),
  ('pastilha-de-freio', 'EX-PAST-D', 'Dianteira', 4200, 4, 1), ('pastilha-de-freio', 'EX-PAST-T', 'Traseira', 4200, 0, 2),
  ('camara-de-ar', 'EX-CAMARA', 'Aro 18', 2800, 5, 1),
  ('pneu-traseiro', 'EX-PNEU', 'Aro 17', 28900, 4, 1),
  ('protetor-de-escapamento', 'EX-PROT-ACO', 'Aço pintado', 3600, 8, 1), ('protetor-de-escapamento', 'EX-PROT-INOX', 'Aço inox', 9600, 3, 2),
  ('junta-do-escapamento', 'EX-JUNTA-E', 'Par', 2400, 7, 1),
  ('ponteira', 'EX-PONTEIRA', 'Unidade', 23900, 0, 1),
  ('abracadeira', 'EX-ABRAC-1', 'Unidade', 900, 20, 1), ('abracadeira', 'EX-ABRAC-5', 'Pacote com 5', 3900, 4, 2),
  ('capacete', 'EX-CAP-58', 'Tamanho 58', 21900, 2, 1), ('capacete', 'EX-CAP-60', 'Tamanho 60', 21900, 1, 2),
  ('viseira', 'EX-VISEIRA', 'Fumê', 5400, 6, 1),
  ('retentor-de-bengala', 'EX-RETENTOR', 'Par', 3400, 9, 1),
  ('par-de-molas', 'EX-MOLAS', 'Par', 14600, 5, 1),
  ('junta-do-cabecote', 'EX-JUNTA-C', 'Unidade', 2900, 6, 1),
  ('kit-de-aneis', 'EX-ANEIS', 'Medida padrão', 6500, 3, 1)
) v (slug, sku, nome, preco, estoque, ordem) join public.produtos p on p.slug = v.slug;
