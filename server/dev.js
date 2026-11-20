// Servidor local que imita las funciones serverless de Vercel (/api/*).
import 'dotenv/config';
import express from 'express';
import evaluaciones from '../api/evaluaciones.js';
import respuestas from '../api/respuestas.js';
import resultados from '../api/resultados.js';
import borradores from '../api/borradores.js';

const app = express();
app.use(express.json());
app.all('/api/evaluaciones', evaluaciones);
app.all('/api/respuestas', respuestas);
app.all('/api/resultados', resultados);
app.all('/api/borradores', borradores);

const PORT = process.env.API_PORT || 3001;
app.listen(PORT, () => console.log(`API local en http://localhost:${PORT}`));
