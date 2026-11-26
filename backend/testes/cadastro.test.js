import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

test('Cadastro HTTP persiste no SQLite com relacionamentos de pedidos e produtos', { timeout: 15000 }, async t => {
  const pasta = await mkdtemp(join(tmpdir(), 'vertice-teste-'));
  const arquivo = join(pasta, 'teste.sqlite');
  const servidor = spawn(process.execPath, [fileURLToPath(new URL('../server.js', import.meta.url))], {
    env: { ...process.env, PORT: '0', LOJA_DB: arquivo },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  t.after(async () => {
    if (servidor.exitCode === null && servidor.signalCode === null) {
      const saiu = once(servidor, 'exit');
      servidor.kill();
      await saiu;
    }
    await rm(pasta, { recursive: true, force: true });
  });

  const [mensagem] = await once(servidor.stdout, 'data');
  const base = mensagem.toString().trim().split(' ').at(-1);
  const veiculo = {
    nome: 'Sedã de teste', descricao: 'Veículo de demonstração.', categoria: 'Sedã', preco: 9200000,
    imagens: [1, 2, 3].map(i => '/imagens/veiculo-1-' + i + '.webp')
  };
  const resposta = await fetch(base + '/api/produtos', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(veiculo)
  });
  assert.equal(resposta.status, 201);
  const criado = await resposta.json();
  assert.ok(Number.isInteger(criado.id));
  const consulta = await fetch(base + '/api/produtos/' + criado.id);
  assert.equal(consulta.status, 200);
  assert.deepEqual(await consulta.json(), { id: criado.id, ...veiculo });

  const banco = new DatabaseSync(arquivo);
  try {
    const linha = banco.prepare('SELECT nome, preco FROM produtos WHERE id = ?').get(criado.id);
    assert.equal(linha.nome, veiculo.nome);
    assert.equal(linha.preco, veiculo.preco);
    const chaves = banco.prepare('PRAGMA foreign_key_list(itens_pedido)').all();
    assert.deepEqual(chaves.map(c => [c.from, c.table, c.to]).sort(), [
      ['pedido_id', 'pedidos', 'id'], ['produto_id', 'produtos', 'id']
    ]);
    assert.deepEqual(banco.prepare('PRAGMA foreign_key_check').all(), []);
  } finally {
    banco.close();
  }
});
