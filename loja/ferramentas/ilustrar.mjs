// Desenha as peças da loja em vista isométrica, sobre um pedaço de asfalto com a faixa quadriculada.
// Uso: npm run pecas  → public/pecas/*.svg
import { writeFileSync } from 'node:fs'

const C = Math.cos(Math.PI / 6), S = 0.5, PI = Math.PI
const ACO = '#b9c0c6', FERRO = '#7c848b', BORRACHA = '#3b3d40', VERMELHO = '#d42a2a', OURO = '#e0b62a', COBRE = '#c07a46', FUNDO = '#29292c'
const n = (v) => +v.toFixed(1)
const tom = (hex, f) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('')
const P = (x, y, z) => `${n(200 + (x - y) * C)} ${n(232 + (x + y) * S - z)}`
const laco = (pts, z) => `M${pts.map(([x, y]) => P(x, y, z)).join('L')}z`
const nivel = (v) => Math.round(v * 24) / 24
const parede = (lista) => { // quadriláteros já em ordem, juntos por cor
  const por = new Map()
  for (const [cor, d] of lista) por.set(cor, (por.get(cor) ?? '') + d)
  return [...por].map(([cor, d]) => `<path fill="${cor}" stroke="${cor}" stroke-width=".5" d="${d}"/>`).join('')
}
const circulo = (cx, cy, r, lados = 40, de = 0, ate = 2 * PI) => Array.from({ length: lados + (ate - de < 6.28 ? 1 : 0) }, (_, k) => { const a = de + (k / lados) * (ate - de); return [cx + r * Math.cos(a), cy + r * Math.sin(a)] })

// Chapa ou anel: contorno de fora, furos e altura. A cor pode mudar com o ângulo.
function placa(fora, furos, z, h, cor) {
  const lados = [], dentro = [], corDe = typeof cor === 'function' ? cor : () => cor
  const face = (p, sinal, destino) => p.forEach((a, k) => {
    const b = p[(k + 1) % p.length], nx = (b[1] - a[1]) * sinal, ny = (a[0] - b[0]) * sinal, m = Math.hypot(nx, ny) || 1
    if (nx + ny <= 1e-6) return
    destino.push([tom(corDe(k), nivel(0.55 + 0.4 * (nx / m))), `M${P(...a, z)}L${P(...b, z)} ${P(...b, z + h)} ${P(...a, z + h)}z`])
  })
  for (const f of furos) face(f, -1, dentro)
  face(fora, 1, lados)
  return parede(dentro) + parede(lados) + `<path fill="${tom(corDe(-1), 1.1)}" fill-rule="evenodd" d="${laco(fora, z + h)}${furos.map((f) => laco(f, z + h)).join('')}"/>`
}
const anel = (cx, cy, z, R, r, h, cor) => placa(circulo(cx, cy, R), r ? [circulo(cx, cy, r)] : [], z, h, cor)
// Corpo de revolução em pé: raio de fora e de dentro mudam com a altura.
function torno(cx, cy, z0, z1, raios, cor, passos = 16) {
  let s = ''
  const h = (z1 - z0) / passos
  for (let i = 0; i < passos; i++) { const t = (i + 0.5) / passos, [R, r] = raios(t); s += placa(circulo(cx, cy, R), r ? [circulo(cx, cy, r)] : [], z0 + i * h, h, typeof cor === 'function' ? (k) => cor(t, k) : cor) }
  return s
}
// Cilindro deitado no eixo x, do fundo para a frente; arco em graus, 90 é o topo.
function deitado(x0, x1, cy, cz, raio, cor, { de = -60, ate = 160, passos = 1, tampa = true, lados = 28 } = {}) {
  let s = ''
  for (let i = 0; i < passos; i++) {
    const a0 = x0 + ((x1 - x0) * i) / passos, a1 = x0 + ((x1 - x0) * (i + 1)) / passos, r0 = raio(i / passos), r1 = raio((i + 1) / passos), q = []
    for (let k = 0; k < lados; k++) {
      const [u, v] = [k, k + 1].map((j) => ((de + ((ate - de) * j) / lados) * PI) / 180), m = (u + v) / 2, luz = nivel(0.62 + 0.5 * Math.max(0, Math.sin(m)) - 0.12 * Math.cos(m))
      const pt = (x, r, a) => P(x, cy + r * Math.cos(a), cz + r * Math.sin(a))
      q.push([tom(cor, luz), `M${pt(a0, r0, u)}L${pt(a1, r1, u)} ${pt(a1, r1, v)} ${pt(a0, r0, v)}z`])
    }
    s += parede(q)
  }
  return tampa ? s + roda(x1, cy, cz, raio(1), tom(cor, 0.9)) : s
}
const roda = (x, cy, cz, r, cor) => `<path fill="${cor}" d="M${circulo(0, 0, r, 32).map(([a, b]) => P(x, cy + a, cz + b)).join('L')}z"/>`
const bola = (x, y, z, r, cor) => { const [a, b] = P(x, y, z).split(' '); return `<ellipse cx="${a}" cy="${b}" rx="${n(r * 1.22)}" ry="${n(r * 0.7)}" fill="${cor}"/>` }
const arredondado = (x, y, w, d, r) => [[x + w - r, y + r, -PI / 2], [x + w - r, y + d - r, 0], [x + r, y + d - r, PI / 2], [x + r, y + r, PI]].flatMap(([a, b, g]) => circulo(a, b, r, 6, g, g + PI / 2))
function mola(cx, cy, r, h, voltas, cor) {
  const tras = [], frente = []
  const passos = voltas * 32
  for (let i = 0; i < passos; i++) {
    const [a, b] = [i, i + 1].map((j) => { const g = (j / 32) * 2 * PI; return P(cx + r * Math.cos(g), cy + r * Math.sin(g), 8 + (h * j) / passos) })
    const g = ((i + 0.5) / 32) * 2 * PI
    ;(Math.cos(g) + Math.sin(g) < 0 ? tras : frente).push(`M${a}L${b}`)
  }
  const fio = (d, c, w) => `<path fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" d="${d.join('')}"/>`
  return anel(cx, cy, 0, r + 6, r - 8, 6, FERRO) + fio(tras, tom(cor, 0.42), 9) + fio(tras, tom(cor, 0.6), 6) + fio(frente, tom(cor, 0.55), 10) + fio(frente, cor, 6.5) + fio(frente, tom(cor, 1.3), 1.6)
}
const pastilha = (x, y) => {
  const forma = (R, r, de, ate) => [...circulo(x, y, R, 14, de, ate), ...circulo(x, y, r, 14, de, ate).reverse()]
  return placa(forma(104, 58, 0.16, 1.41), [], 0, 6, FERRO) + placa(forma(98, 64, 0.24, 1.33), [], 6, 15, '#5a4a42') +
    `<path stroke="#2a211d" stroke-width="3" d="M${P(x + 64 * Math.cos(0.785), y + 64 * Math.sin(0.785), 21)}L${P(x + 98 * Math.cos(0.785), y + 98 * Math.sin(0.785), 21)}"/>` +
    [0.2, 1.37].map((a) => bola(x + 81 * Math.cos(a), y + 81 * Math.sin(a), 6, 3.2, FUNDO)).join('')
}

const PECAS = {
  'pistao-da-pinca': () => anel(-22, -26, 0, 34, 25, 40, ACO) + torno(18, 20, 0, 62, (t) => [t > 0.72 && t < 0.82 ? 41 : 45, 33], (t) => (t > 0.72 && t < 0.82 ? FERRO : ACO), 22),
  'disco-de-freio': () => {
    let s = anel(0, 0, 4, 88, 50, 6, ACO)
    for (let i = 0; i < 24; i++) for (const r of [59, 69, 79]) { const a = (i / 24) * 2 * PI + r * 0.012; if (i % 2 || r === 69) s += bola(r * Math.cos(a), r * Math.sin(a), 10, 2.5, '#3a3d40') }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]]; s += placa([[30, 6], [30, -6], [54, -6], [54, 6]].map(([p, q]) => [u[0] * p + v[0] * q, u[1] * p + v[1] * q]).sort((p, q) => Math.atan2(p[1] - 42 * u[1], p[0] - 42 * u[0]) - Math.atan2(q[1] - 42 * u[1], q[0] - 42 * u[0])), [], 4, 7, VERMELHO) }
    s += anel(0, 0, 4, 36, 18, 11, VERMELHO)
    for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * 2 * PI; s += bola(27 * Math.cos(a), 27 * Math.sin(a), 15, 3, FUNDO) }
    return s
  },
  'pastilha-de-freio': () => pastilha(-88, -88) + pastilha(-34, -34),
  'camara-de-ar': () => torno(0, 0, 0, 34, (t) => { const w = 17 * Math.sin(PI * (0.06 + t * 0.88)); return [66 + w, 66 - w] }, BORRACHA, 14) + torno(-34, -34, 24, 56, () => [4, 0], OURO, 4),
  pneu: () => torno(0, 0, 0, 58, (t) => { const w = 9 * Math.sin(PI * (0.08 + t * 0.84)); return [76 + w, 50 - (t > 0.5 ? (t - 0.5) * -14 : (0.5 - t) * -14)] }, (t, k) => (k >= 0 && t > 0.12 && t < 0.88 && Math.abs(t - 0.5) > 0.05 && (k + (t > 0.5 ? 2 : 0)) % 4 === 0 ? '#1c1d1f' : BORRACHA), 24),
  abracadeira: () => anel(0, 0, 0, 58, 53, 26, ACO) + placa([[36, 40], [56, 40], [56, 62], [36, 62]], [], 0, 26, FERRO) + placa([[40, 62], [52, 62], [52, 74], [40, 74]], [], 8, 10, OURO) + [10, 17].map((z) => `<path stroke="${FERRO}" stroke-width="1.4" fill="none" d="M${circulo(0, 0, 58, 20, -0.5, 0.55).map(([x, y]) => P(x, y, z)).join('L')}"/>`).join(''),
  'junta-do-escapamento': () => anel(-26, -26, 0, 46, 30, 7, COBRE) + anel(24, 24, 0, 46, 30, 7, COBRE) + `<path fill="none" stroke="${tom(COBRE, 0.62)}" stroke-width="1.6" d="${laco(circulo(24, 24, 38), 7)}${laco(circulo(-26, -26, 38), 7).replace(/z$/, '')}"/>`,
  ponteira: () => deitado(-96, -56, 0, 34, () => 13, FERRO) + deitado(-60, -44, 0, 34, (t) => 14 + 17 * t, ACO, { passos: 5 }) + deitado(-44, 62, 0, 34, () => 31, ACO, { passos: 1 }) + deitado(-20, -14, 0, 34, () => 32, FERRO, { tampa: false }) + deitado(38, 44, 0, 34, () => 32, FERRO, { tampa: false }) +
    deitado(62, 74, 0, 34, (t) => 31 - 6 * t, '#2c2d30', { passos: 3 }) + roda(74.2, 0, 34, 17, ACO) + roda(74.4, 0, 34, 14, '#101113'),
  'protetor-de-escapamento': () => {
    let s = `<path fill="#4c5156" d="M${circulo(0, 0, 40, 20, 0, PI).map(([a, b]) => P(80, a, b + 6)).join('L')}L${circulo(0, 0, 36, 20, 0, PI).reverse().map(([a, b]) => P(80, a, b + 6)).join('L')}z"/>`
    s = `<path fill="#1b1c1e" d="M${circulo(0, 0, 37, 20, 0, PI).map(([a, b]) => P(80, a, b + 6)).join('L')}z"/>` + deitado(-80, 80, 0, 6, () => 40, ACO, { de: 0, ate: 180, tampa: false }) + s
    for (let i = 0; i < 6; i++) { const x = -58 + i * 23; s += `<path fill="#33363a" d="M${[[x, 35], [x + 10, 35], [x + 10, 80], [x, 80]].map(([a, g]) => P(a, 40.3 * Math.cos((g * PI) / 180), 6 + 40.3 * Math.sin((g * PI) / 180))).join('L')}z"/>` }
    return s
  },
  capacete: () => {
    const olho = (t, k) => k >= 0 && t > 0.4 && t < 0.68 && Math.abs(k - 5) < 9.5
    return torno(0, 0, 0, 112, (t) => { const v = t < 0.42 ? 0.86 + 0.14 * Math.sin((t / 0.42) * PI / 2) : Math.sqrt(Math.max(0.02, 1 - ((t - 0.42) / 0.6) ** 2)); return [60 * v, 0] },
      (t, k) => (olho(t, k) ? '#33383d' : k >= 0 && Math.abs(t - 0.78) < 0.035 ? '#f1f1ee' : k >= 0 && t < 0.07 ? '#222325' : VERMELHO), 56) +
      `<path fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round" d="M${circulo(0, 0, 59.5, 8, 0.05, 0.6).map(([x, y]) => P(x, y, 70)).join('L')}"/>`
  },
  viseira: () => {
    const arco = [...circulo(-20, -20, 82, 26, -0.45, 2.02), ...circulo(-20, -20, 78, 26, -0.45, 2.02).reverse()]
    return `<g opacity=".82">${placa(arco, [], 0, 62, '#5d6b78')}</g>` + `<path fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round" d="M${circulo(-20, -20, 82, 10, 0.1, 0.6).map(([x, y]) => P(x, y, 46)).join('L')}"/>` +
      [-0.36, 1.93].map((a) => bola(-20 + 82 * Math.cos(a), -20 + 82 * Math.sin(a), 30, 4, FUNDO)).join('')
  },
  'retentor-de-bengala': () => [[-34, -30], [26, 26]].map(([x, y]) => anel(x, y, 0, 46, 27, 16, BORRACHA) + anel(x, y, 12, 35, 27, 5, FERRO)).join(''),
  'par-de-molas': () => mola(26, -30, 24, 104, 7, VERMELHO) + mola(-30, 26, 24, 104, 7, VERMELHO),
  'junta-do-cabecote': () => placa(arredondado(-68, -56, 136, 112, 14), [circulo(-6, 0, 38), ...[[-56, -44], [56, -44], [-56, 44], [56, 44]].map(([x, y]) => circulo(x, y, 5, 14)), arredondado(42, -22, 16, 44, 5)], 0, 5, '#9aa3ab') +
    `<path fill="none" stroke="${COBRE}" stroke-width="4" d="${laco(circulo(-6, 0, 42), 5)}"/>`,
  'kit-de-aneis': () => anel(-10, -10, 0, 74, 67, 7, ACO) + anel(-10, -10, 0, 57, 50, 7, FERRO) + anel(-10, -10, 0, 40, 32, 9, OURO) + [[74, 67, 7], [57, 50, 7], [40, 32, 9]].map(([R, r, h]) => `<path stroke="${FUNDO}" stroke-width="3.4" d="M${P(-10 + r, -10, h)}L${P(-10 + R, -10, h)} ${P(-10 + R, -10, 0)}" fill="none"/>`).join(''),
}

// Asfalto com a faixa quadriculada na beirada da frente.
let chao = `<path fill="${FUNDO}" d="${laco([[-104, -104], [104, -104], [104, 104], [-104, 104]], 0)}"/><path fill="#17171a" d="M${P(-104, 104, 0)}L${P(104, 104, 0)} ${P(104, 104, -7)} ${P(-104, 104, -7)}z"/><path fill="#0f0f11" d="M${P(104, 104, 0)}L${P(104, -104, 0)} ${P(104, -104, -7)} ${P(104, 104, -7)}z"/>`
let quadros = ''
for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) quadros += laco([[78 + j * 13, -104 + i * 13], [91 + j * 13, -104 + i * 13], [91 + j * 13, -91 + i * 13], [78 + j * 13, -91 + i * 13]], 0)
chao += `<path fill="#e9e9e4" d="${quadros}"/>`

for (const [nome, desenhar] of Object.entries(PECAS)) writeFileSync(new URL(`../public/pecas/${nome}.svg`, import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 60 380 290" width="380" height="290">${chao}<ellipse cx="200" cy="236" rx="88" ry="48" fill="#000" opacity=".3"/>${desenhar()}</svg>\n`)
console.log(Object.keys(PECAS).length, 'peças')
