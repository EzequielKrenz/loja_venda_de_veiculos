import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

mkdirSync(new URL('./dados/', import.meta.url), { recursive:true });
export const db = new DatabaseSync(process.env.LOJA_DB || fileURLToPath(new URL('./dados/loja.sqlite', import.meta.url)));
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS produtos (
 id INTEGER PRIMARY KEY, nome TEXT NOT NULL, descricao TEXT NOT NULL, preco INTEGER NOT NULL CHECK(preco>0),
 categoria TEXT NOT NULL, img1 TEXT NOT NULL, img2 TEXT NOT NULL, img3 TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pedidos (
 id INTEGER PRIMARY KEY, criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, nome TEXT NOT NULL,
 cpf TEXT NOT NULL, email TEXT NOT NULL, endereco TEXT NOT NULL, pagamento TEXT NOT NULL,
 parcelas INTEGER NOT NULL, total INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS itens_pedido (
 pedido_id INTEGER REFERENCES pedidos(id), produto_id INTEGER REFERENCES produtos(id),
 nome TEXT NOT NULL, quantidade INTEGER NOT NULL, preco_unitario INTEGER NOT NULL,
 PRIMARY KEY(pedido_id,produto_id)
);`);

export const inserirProduto=db.prepare('INSERT INTO produtos(nome,descricao,preco,categoria,img1,img2,img3) VALUES(?,?,?,?,?,?,?)');
if (!db.prepare('SELECT id FROM produtos LIMIT 1').get()){
 db.exec('BEGIN');
 try {
  for(const [i,[nome,categoria,preco,descricao]] of [
   ['Prisma GT','Sedã',14990000,'Sedã de perfil esportivo com acabamento grafite, câmbio automático e espaço para cinco pessoas.'],
   ['Brava Sport','Hatch',8990000,'Hatch compacto em laranja metálico, com direção elétrica e bancos traseiros rebatíveis.'],
   ['Atlas Cross','SUV',17990000,'SUV branco com posição de dirigir elevada, câmbio automático e amplo porta-malas.']
  ].entries()) inserirProduto.run(nome,descricao,preco,categoria,...[1,2,3].map(n=>'/imagens/veiculo-'+(i+1)+'-'+n+'.webp'));
  db.exec('COMMIT');
 } catch(e){db.exec('ROLLBACK'); throw e;}
}
