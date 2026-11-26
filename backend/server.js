import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { listar,produto,cadastrar,calcular,finalizar,exigir } from './loja.js';
const raiz=fileURLToPath(new URL('../frontend/',import.meta.url));
const mime={'.css':'text/css','.html':'text/html','.js':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png'};
async function corpo(req){
 exigir((req.headers['content-type']||'').split(';')[0]==='application/json','Envie JSON.',415);
 let partes=[],bytes=0;
 for await(const p of req){bytes+=p.length;exigir(bytes<=65536,'Conteúdo muito grande.',413);partes.push(p);}
 let obj;try{obj=JSON.parse(Buffer.concat(partes).toString());}catch{exigir(false,'JSON inválido.');}
 exigir(obj&&typeof obj==='object'&&!Array.isArray(obj),'Objeto JSON inválido.');return obj;
}
const porta=Number(process.env.PORT||8000);
const servidor=http.createServer(async(req,res)=>{
 function json(status,d){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(d));}
 try {
  const url=new URL(req.url,'http://localhost'),p=url.pathname,m=req.method;
  if(m==='GET'&&p==='/api/produtos')return json(200,listar(url.searchParams.get('q')||''));
  if(m==='GET'&&/^\/api\/produtos\/\d+$/.test(p))return json(200,produto(Number(p.split('/').pop())));
  if(m==='POST'&&p==='/api/produtos')return json(201,cadastrar(await corpo(req)));
  if(m==='POST'&&p==='/api/carrinho')return json(200,calcular((await corpo(req)).itens));
  if(m==='POST'&&p==='/api/pedidos')return json(201,finalizar(await corpo(req)));
  exigir(!p.startsWith('/api/'),'Endpoint ou método inexistente.',404);
  exigir(m==='GET'||m==='HEAD','Método inválido.',405);
  const arquivo=path.resolve(raiz,'.'+(p==='/'?'/index.html':decodeURIComponent(p)));
  exigir(arquivo.startsWith(raiz)&&mime[path.extname(arquivo)],'Arquivo inexistente.',404);
  const bytes=await readFile(arquivo);
  res.writeHead(200,{'Content-Type':mime[path.extname(arquivo)]});res.end(m==='HEAD'?undefined:bytes);
 } catch(e){const s=e.status||(e.code==='ENOENT'?404:500);if(s===500)console.error(e);json(s,{erro:e.status?e.message:s===404?'Arquivo inexistente.':'Erro interno.'});}
});
servidor.listen(porta,'127.0.0.1',()=>console.log('Loja em http://127.0.0.1:'+servidor.address().port));
