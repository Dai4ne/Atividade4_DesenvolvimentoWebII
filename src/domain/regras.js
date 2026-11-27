// As regras de entrada são compartilhadas entre serviços e modelos.
const POSICOES = ['G', 'Z', 'M', 'A'];
const MULTIPLICADORES_CENTESIMAIS = { F: 15, T: 12, E: 10 };
const TIPOS = Object.keys(MULTIPLICADORES_CENTESIMAIS);
const INTEIRO_MAXIMO = 2147483647;
const CARGA_MAXIMA = 9999999999.99;

class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

function dataCivil(valor, campo = 'data') {
  const formato = typeof valor === 'string' && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(valor);
  const data = formato ? new Date(valor + 'T00:00:00.000Z') : new Date(NaN);
  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== valor) {
    throw new ErroHttp(400, campo + ' deve ser uma data válida no formato AAAA-MM-DD.');
  }
  return data;
}

function somarDias(data, dias) {
  const resultado = new Date(data);
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado;
}

function semanaDe(valor) {
  const data = dataCivil(valor);
  const inicio = somarDias(data, -((data.getUTCDay() + 6) % 7));
  const fim = somarDias(inicio, 6);
  const fimExclusivo = somarDias(inicio, 7);
  // O intervalo precisa caber no tipo DATE/DATETIME do MySQL.
  if (inicio.getUTCFullYear() < 1000 || fimExclusivo.getUTCFullYear() > 9999) {
    throw new ErroHttp(400, 'A semana de referência está fora do intervalo suportado.');
  }
  return { inicio, fim, fimExclusivo };
}

function idPositivo(valor, campo = 'id') {
  const numero = typeof valor === 'string' && /^[1-9]\d*$/.test(valor) ? Number(valor) : valor;
  if (!Number.isInteger(numero) || numero < 1 || numero > INTEIRO_MAXIMO) {
    throw new ErroHttp(400, campo + ' deve ser um inteiro positivo válido.');
  }
  return numero;
}

function texto(valor, campo, tamanho) {
  if (typeof valor !== 'string' || !valor.trim() || valor.trim().length > tamanho) {
    throw new ErroHttp(400, campo + ' deve ter entre 1 e ' + tamanho + ' caracteres.');
  }
  return valor.trim();
}

function escolha(valor, opcoes, campo) {
  if (!opcoes.includes(valor)) {
    throw new ErroHttp(400, campo + ' deve ser um dos valores: ' + opcoes.join(', ') + '.');
  }
  return valor;
}

function objeto(valor) {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) {
    throw new ErroHttp(400, 'Envie um objeto JSON no corpo da requisição.');
  }
  return valor;
}

function calcularCarga(duracaoMin, intensidade, tipo) {
  if (!Number.isInteger(duracaoMin) || duracaoMin < 1 || duracaoMin > INTEIRO_MAXIMO) {
    throw new ErroHttp(400, 'duracaoMin deve ser um inteiro positivo válido.');
  }
  if (!Number.isInteger(intensidade) || intensidade < 1 || intensidade > 10) {
    throw new ErroHttp(400, 'intensidade deve ser um inteiro de 1 a 10.');
  }
  escolha(tipo, TIPOS, 'tipo');
  // Incorporamos a divisão por 10 na escala, calculando em centésimos de ponto.
  return (duracaoMin * intensidade * MULTIPLICADORES_CENTESIMAIS[tipo]) / 100;
}

module.exports = {
  POSICOES, TIPOS, INTEIRO_MAXIMO, CARGA_MAXIMA, ErroHttp, dataCivil, somarDias,
  semanaDe, idPositivo, texto, escolha, objeto, calcularCarga,
};
