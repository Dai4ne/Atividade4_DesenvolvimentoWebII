const express = require('express');
const swagger = require('swagger-ui-dist');
const { UniqueConstraintError, ValidationError } = require('sequelize');
const { ErroHttp } = require('./domain/regras');
const rotas = require('./routes');
const openapi = require('./docs/openapi');

const app = express();
app.disable('x-powered-by');
app.use(express.json());

app.get('/', (req, res) => res.redirect('/docs/'));
app.get('/openapi.json', (req, res) => res.json(openapi));
app.get('/docs/swagger-initializer.js', (req, res) => {
  res.type('js').send(
    "window.onload = () => SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui', presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset], layout: 'StandaloneLayout', validatorUrl: null });",
  );
});
app.use('/docs', express.static(swagger.getAbsoluteFSPath()));
app.use(rotas);

app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
app.use((erro, req, res, next) => {
  if (res.headersSent) return next(erro);
  if (erro instanceof ErroHttp) return res.status(erro.status).json({ erro: erro.message });
  if (erro instanceof UniqueConstraintError) return res.status(409).json({ erro: 'Código de treino já cadastrado.' });
  if (erro instanceof ValidationError) return res.status(400).json({ erro: 'Dados inválidos.' });
  if (erro.status === 400) return res.status(400).json({ erro: 'Requisição inválida.' });
  if (erro.status === 413) return res.status(413).json({ erro: 'Corpo da requisição excede o limite permitido.' });
  // Registra a categoria da falha sem imprimir SQL ou credenciais.
  console.error('Falha interna:', erro.name);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
});

module.exports = app;
