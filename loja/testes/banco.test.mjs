// Fala direto com a API do banco: o que passa aqui vale mesmo para quem ignora a loja.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { api, contaNoBanco, sql, uuid, variacao, estoque } from './apoio.mjs'

const visita = api()
let ana, beto, equipe, admin, abrac, pistao
before(async () => {
  // Sobra de rodada interrompida não pode contar como catálogo.
  await sql(`update public.produtos set ativo = false where slug ~ '^(peca-de-teste|teste|t)-'`)
  ana = await contaNoBanco('ana'); beto = await contaNoBanco('beto')
  equipe = await contaNoBanco('equipe', 'equipe'); admin = await contaNoBanco('admin', 'admin')
  abrac = await variacao('EX-ABRAC-1'); pistao = await variacao('EX-PISTAO-P')
})
const comprar = (quem, itens, total, chave = uuid()) => quem.rpc('criar_pedido', { p_chave: chave, p_itens: itens, p_total_esperado: total })
const preparar = (sku, n) => sql(`update public.variacoes set estoque = ${n} where sku = '${sku}'`)

test('busca ignora acento, caixa e plural, e trata curinga como texto', async () => {
  const achar = async (q, extra = {}) => (await visita.rpc('buscar_produtos', { p_q: q, ...extra })).d
  for (const q of ['pistao', 'PISTÃO', 'pistões', 'pistao pinca']) assert.equal((await achar(q)).produtos[0]?.slug, 'pistao-da-pinca', q)
  assert.equal((await achar('valvula')).total, 1)
  assert.equal((await achar('ex-disco')).total, 1)
  for (const q of ['%', '_', '\\', "' or 1=1 --"]) assert.equal((await achar(q)).total, 0, q)
  assert.equal((await achar('')).total, 15)
})

test('filtros valem juntos e na mesma variação', async () => {
  const f = async (a) => (await visita.rpc('buscar_produtos', a)).d.produtos.map((p) => p.slug).sort()
  assert.deepEqual(await f({ p_categoria: 'escapamentos', p_pronta: true, p_max: 2500 }), ['abracadeira', 'junta-do-escapamento'])
  assert.deepEqual(await f({ p_marca: 'Exemplo C', p_q: 'capacete', p_max: 6000 }), ['viseira'])
  // O protetor tem variações de 36 e 96 reais: nenhuma entre 40 e 90.
  assert.deepEqual(await f({ p_q: 'protetor', p_min: 4000, p_max: 9000 }), [])
  const precos = (await visita.rpc('buscar_produtos', { p_ordem: 'menor' })).d.produtos.map((p) => p.preco_centavos)
  assert.deepEqual(precos, [...precos].sort((a, b) => a - b))
})

test('filtro de moto mostra o que serve nela e o que serve em todas', async () => {
  const f = async (m) => (await visita.rpc('buscar_produtos', { p_moto: m, p_ordem: 'menor' })).d
  const serve = Object.fromEntries((await visita.pedir('GET', 'produtos?select=slug,serve')).d.map((p) => [p.slug, p.serve]))
  for (const m of ['Exemplo 125', 'Exemplo 160', 'Exemplo 300']) {
    const d = await f(m), certo = Object.values(serve).filter((s) => !s.length || s.includes(m)).length
    assert.equal(d.total, certo, m)
    assert.ok(d.produtos.every((p) => !p.serve.length || p.serve.includes(m)))
  }
  assert.equal((await f('Moto que não existe')).total, 3, 'só as universais')
  assert.deepEqual((await visita.rpc('buscar_produtos', { p_q: 'capacete' })).d.filtros.motos, ['Exemplo 125', 'Exemplo 160', 'Exemplo 300'])
})

test('segunda página continua de onde a primeira parou', async () => {
  const [a, b] = await Promise.all([1, 2].map(async (p) => (await visita.rpc('buscar_produtos', { p_ordem: 'menor', p_pagina: p })).d.produtos.map((x) => x.slug)))
  assert.equal(a.length, 12); assert.equal(b.length, 3); assert.equal(new Set([...a, ...b]).size, 15)
})

test('visitante lê o catálogo e nada além dele', async () => {
  assert.equal((await visita.pedir('GET', 'produtos?select=slug')).d.length, 15)
  for (const t of ['pedidos', 'pedido_itens', 'pedido_eventos', 'carrinho_itens', 'movimentos_estoque', 'papeis'])
    assert.ok((await visita.pedir('GET', t)).status >= 400, t)
  for (const [f, a] of [['criar_pedido', { p_chave: uuid(), p_itens: [{ variacao_id: abrac, quantidade: 1 }], p_total_esperado: 900 }],
    ['ajustar_estoque', { p_variacao: abrac, p_delta: 1, p_motivo: 'teste', p_chave: uuid() }], ['painel_pedidos', {}],
    ['definir_papel', { p_email: ana.email, p_papel: 'admin' }], ['guardar_carrinho', { p_itens: [] }]])
    assert.ok([401, 403].includes((await visita.rpc(f, a)).status), f)
})

test('produto oculto e variação inativa somem para quem não é da equipe', async () => {
  await sql(`update public.produtos set ativo = false where slug = 'camara-de-ar'; update public.variacoes set ativa = false where sku = 'EX-PISTAO-G'`)
  try {
    const v = await variacao('EX-CAMARA')
    for (const quem of [visita, ana]) {
      assert.equal((await quem.pedir('GET', 'produtos?slug=eq.camara-de-ar')).d.length, 0)
      assert.equal((await quem.pedir('GET', 'variacoes?sku=in.(EX-CAMARA,EX-PISTAO-G)')).d.length, 0)
      assert.equal((await quem.pedir('GET', 'imagens_produto?caminho=eq.pecas/camara-de-ar.svg')).d.length, 0)
    }
    assert.equal((await visita.rpc('buscar_produtos', { p_q: 'valvula' })).d.total, 0)
    assert.equal((await visita.rpc('cotar', { p_itens: [{ variacao_id: v, quantidade: 1 }] })).d.itens[0].situacao, 'indisponivel')
    assert.equal((await comprar(ana, [{ variacao_id: v, quantidade: 1 }], 2800)).d.message, 'ESTOQUE_INSUFICIENTE')
    assert.equal((await equipe.pedir('GET', 'produtos?slug=eq.camara-de-ar')).d.length, 1)
  } finally {
    await sql(`update public.produtos set ativo = true where slug = 'camara-de-ar'; update public.variacoes set ativa = true where sku = 'EX-PISTAO-G'`)
  }
})

test('preço enviado não conta e subtotal divergente é recusado', async () => {
  await preparar('EX-ABRAC-1', 20)
  const itens = [{ variacao_id: abrac, quantidade: 2, preco_centavos: 1 }]
  assert.equal((await visita.rpc('cotar', { p_itens: itens })).d.subtotal_centavos, 1800)
  const barato = await comprar(ana, itens, 2)
  assert.equal(barato.status, 409); assert.equal(barato.d.message, 'PRECO_MUDOU')
  assert.equal(await estoque('EX-ABRAC-1'), 20)
  const certo = await comprar(ana, itens, 1800)
  assert.equal(certo.d.subtotal_centavos, 1800); assert.equal(certo.d.itens[0].preco_centavos, 900)
})

test('entradas tortas são recusadas', async () => {
  for (const p_itens of [null, {}, 'x', [1], [{ variacao_id: abrac, quantidade: 0 }], [{ variacao_id: abrac, quantidade: -1 }], [{ variacao_id: abrac, quantidade: 1.5 }],
    [{ variacao_id: abrac, quantidade: 21 }], [{ variacao_id: '1;drop', quantidade: 1 }], Array(51).fill({ variacao_id: abrac, quantidade: 1 })])
    assert.equal((await visita.rpc('cotar', { p_itens })).d.message, 'ITENS_INVALIDOS', JSON.stringify(p_itens)?.slice(0, 60))
  assert.equal((await comprar(ana, [], 0)).d.message, 'CARRINHO_VAZIO')
})

test('mesma chave em paralelo: um pedido, uma baixa', async () => {
  await preparar('EX-PISTAO-P', 10)
  const chave = uuid(), itens = [{ variacao_id: pistao, quantidade: 2 }]
  const r = await Promise.all(Array.from({ length: 12 }, () => comprar(ana, itens, 3800, chave)))
  assert.deepEqual([...new Set(r.map((x) => x.status))], [200])
  assert.equal(new Set(r.map((x) => x.d.id)).size, 1)
  assert.equal(await estoque('EX-PISTAO-P'), 8)
  assert.equal((await comprar(ana, [{ variacao_id: pistao, quantidade: 3 }], 5700, chave)).d.message, 'CHAVE_COM_OUTROS_ITENS')
  // A mesma chave na mão de outra pessoa é outro pedido, não o de Ana.
  const outro = await comprar(beto, itens, 3800, chave)
  assert.equal(outro.status, 200); assert.notEqual(outro.d.id, r[0].d.id)
})

test('disputa: vende exatamente o estoque e nunca fica negativo', async () => {
  await preparar('EX-PISTAO-P', 5)
  const gente = await Promise.all(Array.from({ length: 12 }, (_, i) => contaNoBanco(`disputa${i}`)))
  const r = await Promise.all(gente.map((g) => comprar(g, [{ variacao_id: pistao, quantidade: 1 }], 1900)))
  assert.equal(r.filter((x) => x.status === 200).length, 5)
  assert.equal(r.filter((x) => x.d.message === 'ESTOQUE_INSUFICIENTE').length, 7)
  assert.equal(await estoque('EX-PISTAO-P'), 0)
})

test('compras cruzadas não travam uma à outra', async () => {
  await preparar('EX-PISTAO-P', 50); await preparar('EX-ABRAC-1', 50)
  const r = await Promise.all(Array.from({ length: 16 }, (_, i) => {
    const itens = [{ variacao_id: pistao, quantidade: 1 }, { variacao_id: abrac, quantidade: 1 }]
    return comprar(i % 2 ? ana : beto, i % 4 < 2 ? itens : itens.reverse(), 2800)
  }))
  const certos = r.filter((x) => x.status === 200).length
  assert.ok(r.every((x) => x.status === 200 || x.d.message === 'MUITOS_PEDIDOS_ABERTOS'), JSON.stringify(r.map((x) => x.d.message)))
  assert.ok(certos >= 8)
  assert.equal(await estoque('EX-PISTAO-P'), 50 - certos); assert.equal(await estoque('EX-ABRAC-1'), 50 - certos)
  await sql(`update public.pedidos set status = 'entregue'`)
})

test('um item em falta desfaz o pedido inteiro', async () => {
  await preparar('EX-ABRAC-1', 20)
  const ponte = await variacao('EX-PONTEIRA')
  const antes = await sql('select count(*) from public.pedidos')
  const r = await comprar(ana, [{ variacao_id: abrac, quantidade: 1 }, { variacao_id: ponte, quantidade: 1 }], 24800)
  assert.equal(r.d.message, 'ESTOQUE_INSUFICIENTE')
  assert.deepEqual(JSON.parse(r.d.details), [{ variacao_id: ponte, pedido: 1, disponivel: 0 }])
  assert.equal(await estoque('EX-ABRAC-1'), 20)
  assert.equal(await sql('select count(*) from public.pedidos'), antes)
})

test('duas contas: Beto não vê nem mexe no que é de Ana', async () => {
  await preparar('EX-ABRAC-1', 20)
  const { d: p } = await comprar(ana, [{ variacao_id: abrac, quantidade: 1 }], 900)
  await ana.rpc('guardar_carrinho', { p_itens: [{ variacao_id: abrac, quantidade: 3 }] })
  assert.equal((await beto.pedir('GET', `pedidos?id=eq.${p.id}`)).d.length, 0)
  assert.equal((await beto.pedir('GET', `pedido_itens?pedido_id=eq.${p.id}`)).d.length, 0)
  assert.equal((await beto.pedir('GET', `pedido_eventos?pedido_id=eq.${p.id}`)).d.length, 0)
  assert.equal((await beto.rpc('ver_pedido', { p_id: p.id })).d, null)
  assert.equal((await beto.rpc('mudar_status', { p_id: p.id, p_status: 'cancelado' })).status, 404)
  assert.equal((await beto.pedir('GET', `carrinho_itens?user_id=eq.${ana.id}`)).d.length, 0)
  assert.equal((await beto.pedir('POST', 'carrinho_itens', { user_id: ana.id, variacao_id: pistao, quantidade: 1 })).status, 403)
  assert.equal((await beto.pedir('DELETE', `carrinho_itens?user_id=eq.${ana.id}`)).d.length, 0)
  assert.equal((await ana.pedir('GET', 'carrinho_itens')).d.length, 1)
  assert.equal((await ana.pedir('GET', `pedidos?id=eq.${p.id}`)).d.length, 1)
})

test('ninguém escreve pedido, estoque ou papel por fora das funções', async () => {
  for (const quem of [ana, equipe, admin]) {
    assert.equal((await quem.pedir('POST', 'pedidos', { user_id: quem.id, chave: uuid(), itens_pedidos: 'x', subtotal_centavos: 1 })).status, 403)
    assert.equal((await quem.pedir('PATCH', `pedidos?user_id=eq.${ana.id}`, { status: 'entregue' })).status, 403)
    assert.equal((await quem.pedir('PATCH', `variacoes?id=eq.${abrac}`, { estoque: 999 })).status, 403)
    assert.ok((await quem.pedir('POST', 'papeis', { user_id: quem.id, papel: 'admin' })).status >= 400)
    assert.ok((await quem.rpc('papel', {})).status >= 400)
  }
})

test('papéis: cliente nada, equipe opera, admin administra', async () => {
  const novo = { categoria_id: 1, slug: `t-${uuid().slice(0, 8)}`, nome: 'Peça de teste' }
  for (const quem of [ana, equipe]) {
    assert.equal((await quem.pedir('POST', 'produtos', novo)).status, 403)
    assert.equal((await quem.pedir('PATCH', `variacoes?id=eq.${abrac}`, { preco_centavos: 1 })).d.length, 0)
    assert.equal((await quem.pedir('DELETE', 'produtos?slug=eq.disco-de-freio')).d.length, 0)
    assert.equal((await quem.pedir('PATCH', 'loja_config?id=is.true', { aceita_pedidos: false })).d.length, 0)
    assert.equal((await quem.rpc('definir_papel', { p_email: quem.email, p_papel: 'admin' })).status, 403)
  }
  assert.equal((await ana.rpc('painel_pedidos', {})).status, 403)
  assert.equal((await ana.rpc('ajustar_estoque', { p_variacao: abrac, p_delta: 5, p_motivo: 'teste', p_chave: uuid() })).status, 403)
  assert.equal((await ana.pedir('GET', 'movimentos_estoque')).d.length, 0)
  assert.equal((await equipe.rpc('painel_pedidos', {})).status, 200)
  assert.equal((await admin.pedir('POST', 'produtos', novo)).status, 201)
  assert.equal((await admin.pedir('DELETE', `produtos?slug=eq.${novo.slug}`)).d.length, 1)
})

test('papel tirado para de valer na hora, mesmo com o login antigo', async () => {
  const x = await contaNoBanco('vai', 'equipe')
  assert.equal((await x.rpc('meu_papel', {})).d, 'equipe')
  await admin.rpc('definir_papel', { p_email: x.email, p_papel: 'cliente' })
  assert.equal((await x.rpc('painel_pedidos', {})).status, 403)
})

test('ajuste de estoque vale uma vez por chave e não negativa', async () => {
  await preparar('EX-ABRAC-1', 10)
  const chave = uuid(), a = { p_variacao: abrac, p_delta: 5, p_motivo: 'chegou lote', p_chave: chave }
  const r = await Promise.all(Array.from({ length: 6 }, () => equipe.rpc('ajustar_estoque', a)))
  assert.ok(r.every((x) => x.status === 200)); assert.equal(await estoque('EX-ABRAC-1'), 15)
  assert.equal((await equipe.rpc('ajustar_estoque', { ...a, p_delta: 6 })).d.message, 'CHAVE_COM_OUTRO_AJUSTE')
  assert.equal((await equipe.rpc('ajustar_estoque', { ...a, p_delta: -99, p_chave: uuid() })).d.message, 'ESTOQUE_FICARIA_NEGATIVO')
})

test('situação do pedido segue a ordem e cancelar devolve o estoque uma vez', async () => {
  await preparar('EX-ABRAC-1', 10)
  const { d: p } = await comprar(beto, [{ variacao_id: abrac, quantidade: 4 }], 3600)
  const ir = (quem, s) => quem.rpc('mudar_status', { p_id: p.id, p_status: s })
  assert.equal(await estoque('EX-ABRAC-1'), 6)
  assert.equal((await ir(beto, 'entregue')).status, 403)
  assert.equal((await ir(equipe, 'entregue')).d.message, 'MUDANCA_INVALIDA')
  assert.equal((await ir(equipe, 'em_producao')).d.status, 'em_producao')
  assert.equal((await ir(beto, 'cancelado')).d.message, 'MUDANCA_INVALIDA')
  const r = await Promise.all(Array.from({ length: 5 }, () => ir(equipe, 'cancelado')))
  assert.ok(r.every((x) => x.status === 200)); assert.equal(await estoque('EX-ABRAC-1'), 10)
  assert.equal((await ir(equipe, 'recebido')).d.message, 'MUDANCA_INVALIDA')
})

test('pedido guarda o preço da compra, e produto vendido não é apagado', async () => {
  await preparar('EX-ABRAC-1', 10)
  const { d: p } = await comprar(beto, [{ variacao_id: abrac, quantidade: 1 }], 900)
  await admin.pedir('PATCH', `variacoes?id=eq.${abrac}`, { preco_centavos: 1500 })
  try {
    assert.equal((await beto.rpc('ver_pedido', { p_id: p.id })).d.itens[0].preco_centavos, 900)
    assert.equal((await admin.pedir('DELETE', 'produtos?slug=eq.abracadeira')).status, 409)
  } finally { await admin.pedir('PATCH', `variacoes?id=eq.${abrac}`, { preco_centavos: 900 }) }
})

test('soma do razão de estoque bate com o saldo', async () => {
  const p = `t-${uuid().slice(0, 8)}`
  const { d: [novo] } = await admin.pedir('POST', 'produtos', { categoria_id: 1, slug: p, nome: 'Razão', ativo: true })
  const { d: [v] } = await admin.pedir('POST', 'variacoes', { produto_id: novo.id, sku: p.toUpperCase(), nome: 'Única', preco_centavos: 100 })
  await equipe.rpc('ajustar_estoque', { p_variacao: v.id, p_delta: 9, p_motivo: 'entrada', p_chave: uuid() })
  const { d: ped } = await comprar(beto, [{ variacao_id: v.id, quantidade: 4 }], 400)
  await beto.rpc('mudar_status', { p_id: ped.id, p_status: 'cancelado' })
  await comprar(beto, [{ variacao_id: v.id, quantidade: 2 }], 200)
  assert.equal(await sql(`select sum(delta) || '=' || (select estoque from public.variacoes where id = ${v.id}) from public.movimentos_estoque where variacao_id = ${v.id}`), '7=7')
  await sql(`update public.produtos set ativo = false where id = ${novo.id}`)
})

test('loja fechada não aceita pedido', async () => {
  await admin.pedir('PATCH', 'loja_config?id=is.true', { aceita_pedidos: false })
  try { assert.equal((await comprar(beto, [{ variacao_id: abrac, quantidade: 1 }], 900)).d.message, 'PEDIDOS_FECHADOS') }
  finally { await admin.pedir('PATCH', 'loja_config?id=is.true', { aceita_pedidos: true }) }
})

test('toda tabela tem RLS e nenhuma função de dono fica exposta', async () => {
  assert.equal(await sql(`select string_agg(relname, ',') from pg_class c join pg_namespace n on n.oid = relnamespace where nspname in ('public','private') and relkind = 'r' and not relrowsecurity`), '')
  assert.equal(await sql(`select string_agg(proname, ',') from pg_proc p join pg_namespace n on n.oid = pronamespace where nspname = 'public' and prosecdef`), '')
  assert.equal(await sql(`select string_agg(proname, ',') from pg_proc p join pg_namespace n on n.oid = pronamespace where nspname in ('public','private') and proconfig is null`), '')
})
