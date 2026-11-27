const jogadores = [
  { nome: 'Ana Ribeiro', posicao: 'G' },
  { nome: 'Bruno Costa', posicao: 'Z' },
  { nome: 'Caio Lima', posicao: 'M' },
  { nome: 'Daniela Alves', posicao: 'A' },
  { nome: 'Elisa Rocha', posicao: 'Z' },
  { nome: 'Fábio Santos', posicao: 'A' },
];

// Índice do jogador na lista acima, data da sessão, tipo, duração e intensidade.
const sessoes = [
  [0, '2026-10-05', 'F', 60, 8],
  [0, '2026-10-11', 'T', 50, 6],
  [1, '2026-10-05', 'F', 50, 8],
  [1, '2026-10-08', 'E', 50, 8],
  [2, '2026-10-06', 'T', 40, 5],
  [2, '2026-10-09', 'E', 50, 6],
  [3, '2026-10-06', 'F', 20, 6],
  [3, '2026-10-10', 'T', 20, 5],
  [4, '2026-10-07', 'E', 40, 5],
  [4, '2026-10-10', 'E', 20, 5],
  [5, '2026-10-07', 'T', 40, 5],
  [5, '2026-10-11', 'F', 20, 4],
  [0, '2026-10-12', 'E', 30, 5],
  [1, '2026-10-12', 'T', 50, 7],
  [1, '2026-10-15', 'F', 60, 8],
  [2, '2026-10-14', 'F', 40, 6],
  [3, '2026-10-15', 'T', 30, 5],
  [4, '2026-10-16', 'F', 30, 6],
  [5, '2026-10-17', 'E', 40, 6],
  [5, '2026-10-18', 'T', 40, 6],
];

function montarTreinos(atletas) {
  return sessoes.map(([indice, dataTreino, tipo, duracaoMin, intensidade], i) => ({
    codigo: 'DEMO-' + String(i + 1).padStart(2, '0'),
    jogadorId: atletas[indice].id,
    dataTreino, tipo, duracaoMin, intensidade,
  }));
}

module.exports = { jogadores, montarTreinos, limite: 100 };
