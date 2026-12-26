import { $, h, api, reais, data, avisar, exigirConta, esquecerAparelho, texto, tentarDeNovo, SITUACAO } from './base.js'

async function mostrar() {
  try {
    const conta = await exigirConta()
    if (!conta) return
    const pedidos = await api('GET', 'pedidos')
    $('conta').className = ''
    $('conta').replaceChildren(
      h('p', {}, `Você entrou como ${conta.email}.`),
      h('div', { class: 'acoes' }, h('button', { type: 'button', class: 'leve', onclick: sair }, 'Sair')),
      h('h2', {}, 'Pedidos'),
      ...(pedidos.length ? [h('table', { class: 'empilha' },
        h('thead', {}, h('tr', {}, ['Pedido', 'Data', 'Situação'].map((t) => h('th', { scope: 'col' }, t)), h('th', { scope: 'col', class: 'num' }, 'Subtotal'))),
        h('tbody', {}, pedidos.map((p) => h('tr', {}, h('td', {}, h('a', { href: `/pedido/?id=${p.id}` }, `Pedido ${p.numero}`)), h('td', {}, data(p.criado_em)),
          h('td', { class: 'situacao' }, SITUACAO[p.status]), h('td', { class: 'num' }, reais(p.subtotal_centavos))))))]
        : [h('p', {}, 'Nenhum pedido ainda.'), h('a', { class: 'botao', href: '/' }, 'Ver as peças')]), ...seguranca())
  } catch (e) {
    $('conta').replaceChildren(h('p', { class: 'recado erro', role: 'alert' }, texto(e)), tentarDeNovo(() => location.reload()))
  }
}
// Um formulário que envia, mostra o erro e trava o botão enquanto espera.
const formulario = (titulo, id, campos, botao, enviar) => h('form', { class: 'cartao', 'aria-labelledby': id, onsubmit: async (e) => {
  e.preventDefault()
  const f = e.currentTarget, b = f.querySelector('button')
  avisar(); $('feito').textContent = ''
  b.disabled = true
  try { await enviar(Object.fromEntries(new FormData(f)), f) } catch (x) { avisar(x) } finally { b.disabled = false }
} }, h('h3', { id }, titulo), h('div', { class: 'campos' }, campos), h('div', { class: 'acoes' }, botao))
const senha = (rotulo, name, autocomplete, dica) => h('div', {}, h('label', { for: `s-${name}` }, rotulo), dica && h('p', { class: 'dica', id: `d-${name}` }, dica),
  h('input', { id: `s-${name}`, name, type: 'password', autocomplete, required: true, maxlength: '72', minlength: name === 'nova' ? '8' : null, 'aria-describedby': dica ? `d-${name}` : null }))

const seguranca = () => [h('h2', {}, 'Segurança'),
  formulario('Trocar a senha', 'trocar-senha', [senha('Senha atual', 'atual', 'current-password'), senha('Senha nova', 'nova', 'new-password', 'De 8 a 72 caracteres.')],
    h('button', { type: 'submit' }, 'Trocar a senha'), async (d, f) => {
      const r = await api('POST', 'conta/senha', d)
      f.reset()
      $('feito').textContent = r.outros_sairam ? 'Senha trocada. Os outros aparelhos vão pedir a senha nova em até 1 hora.' : 'Senha trocada, mas não deu para sair dos outros aparelhos. Troque de novo mais tarde se desconfiar de alguém.'
    }),
  formulario('Excluir a conta', 'excluir-conta', [senha('Senha', 'senha', 'current-password', 'Apaga seu e-mail, seu login e o carrinho, sem volta. Pedidos encerrados ficam com a loja, sem o seu nome.')],
    h('button', { type: 'submit', class: 'perigo' }, 'Excluir minha conta'), async (d, f) => {
      const b = f.querySelector('button')
      if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = 'Confirmar: excluir para sempre'; return }
      await api('POST', 'conta/excluir', d)
      esquecerAparelho()
      location.assign('/')
    })]

async function sair() {
  try { await api('POST', 'sair', {}); esquecerAparelho(); location.assign('/') } catch (e) { avisar(e) }
}
mostrar()
