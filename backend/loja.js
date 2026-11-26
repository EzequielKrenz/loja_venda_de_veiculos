import { existsSync } from 'node:fs';
import { db, inserirProduto } from './banco.js';
export function exigir(condicao,mensagem,status=400){
 if(!condicao) throw Object.assign(new Error(mensagem),{status});
}
function texto(v,min,max,campo){
 exigir(typeof v==='string' && v.trim().length>=min && v.trim().length<=max,'Confira o campo '+campo+'.');
 return v.trim();
}
function normalizar(p){
 return {id:p.id,nome:p.nome,descricao:p.descricao,categoria:p.categoria,preco:p.preco,imagens:[p.img1,p.img2,p.img3]};
}
export function listar(q){
 const chave=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR');
 return db.prepare('SELECT * FROM produtos ORDER BY id').all().filter(p=>chave(p.nome+' '+p.categoria).includes(chave(q.trim()))).map(normalizar);
}
export function produto(id){
 const p=db.prepare('SELECT * FROM produtos WHERE id=?').get(id);
 exigir(p,'Veículo não encontrado.',404);return normalizar(p);
}
export function cadastrar(d){
 const nome=texto(d.nome,2,120,'nome'), desc=texto(d.descricao,5,1500,'descrição'),cat=texto(d.categoria,2,50,'categoria');
 exigir(Number.isSafeInteger(d.preco)&&d.preco>0&&d.preco<=1000000000,'Preço inválido. Use centavos inteiros.');
 exigir(Array.isArray(d.imagens)&&d.imagens.length===3&&new Set(d.imagens).size===3,'Informe três imagens diferentes.');
 for(const p of d.imagens){
  exigir(typeof p==='string'&&/^\/imagens\/[a-zA-Z0-9_-]+\.(webp|jpe?g|png)$/i.test(p)&&existsSync(new URL('../frontend'+p,import.meta.url)),'Imagem local inexistente ou inválida.');
 }
 return produto(Number(inserirProduto.run(nome,desc,d.preco,cat,...d.imagens).lastInsertRowid));
}
export function calcular(itens){
 exigir(Array.isArray(itens)&&itens.length<=100,'Carrinho inválido.');
 const vistos=new Set();
 const linhas=itens.map(i=>{
  exigir(i&&Number.isSafeInteger(i.produtoId)&&!vistos.has(i.produtoId),'Item inválido ou repetido.');
  vistos.add(i.produtoId);
  exigir(Number.isInteger(i.quantidade)&&i.quantidade>=1&&i.quantidade<=99,'A quantidade deve estar entre 1 e 99.');
  const p=produto(i.produtoId);
  return {produto:p,quantidade:i.quantidade,subtotal:p.preco*i.quantidade};
 });
 return {itens:linhas,total:linhas.reduce((s,i)=>s+i.subtotal,0)};
}
function validarCPF(cpf){
 if(!/^\d{11}$/.test(cpf)||/^(\d)\1{10}$/.test(cpf))return false;
 for(const n of [9,10]){
  let soma=0;for(let i=0;i<n;i++)soma+=Number(cpf[i])*(n+1-i);
  if((soma*10%11)%10!==Number(cpf[n]))return false;
 }
 return true;
}
export function finalizar(d){
 const c=calcular(d.itens);
 exigir(c.itens.length,'Seu carrinho está vazio.');
 const nome=texto(d.nome,3,120,'nome'), email=texto(d.email,3,180,'e-mail');
 exigir(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'E-mail inválido.');
 const cpf=texto(d.cpf,11,14,'CPF').replace(/[.-]/g,'');
 exigir(validarCPF(cpf),'CPF inválido. Confira os dígitos.');
 const cep=texto(d.cep,8,9,'CEP').replace('-','');
 exigir(/^\d{8}$/.test(cep),'CEP inválido.');
 const endereco={cep};
 for(const campo of ['rua','numero','bairro','cidade','uf'])endereco[campo]=texto(d[campo],1,120,campo);
 exigir('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').includes(endereco.uf),'UF inválida.');
 exigir(['Pix','Boleto','Cartão'].includes(d.pagamento),'Escolha uma forma de pagamento.');
 const parcelas=d.parcelas;
 exigir(Number.isInteger(parcelas)&&parcelas>=1&&parcelas<=(d.pagamento==='Cartão'?12:1),'Parcelamento inválido.');
 db.exec('BEGIN');
 try{
  const id=Number(db.prepare('INSERT INTO pedidos(nome,cpf,email,endereco,pagamento,parcelas,total) VALUES(?,?,?,?,?,?,?)').run(nome,cpf,email,JSON.stringify(endereco),d.pagamento,parcelas,c.total).lastInsertRowid);
  const inserir=db.prepare('INSERT INTO itens_pedido VALUES(?,?,?,?,?)');
  for(const l of c.itens)inserir.run(id,l.produto.id,l.produto.nome,l.quantidade,l.produto.preco);
  db.exec('COMMIT');return {id,total:c.total};
 }catch(e){db.exec('ROLLBACK');throw e;}
}
