const fs = require('node:fs/promises');
const path = require('node:path');
const db = require('../src/db');

async function executar() {
  const arquivo = path.join(__dirname, '../../database', process.argv[2] + '.sql');
  try {
    await db.query(await fs.readFile(arquivo, 'utf8'));
    console.log('SQL executado.');
  } catch (erro) {
    console.error(erro.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}
executar();
