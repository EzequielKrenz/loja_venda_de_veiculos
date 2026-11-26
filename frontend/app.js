import {api,dinheiro,esc,itens,gravar,contador,avisar} from './api.js';
import {checkout} from './checkout.js';
const main=document.querySelector('main');
const voltar='<a class="voltar" href="#/">← Voltar ao catálogo</a>';
const vazio='<div class="vazio"><p>Seu carrinho está vazio.</p><a class="botao" href="#/">Explorar veículos</a></div>';
async function catalogo(view){
 view.innerHTML='<section class="hero"><h1>Veículos selecionados</h1></section><section><div class="barra"><div class="tit"><h2>Catálogo</h2><span class="muted" id="contagem" aria-live="polite"></span></div><label class="busca"><span class="sr">Buscar veículo por nome ou categoria</span><input type="search" placeholder="Buscar veículo" id="buscar"></label></div><div class="grade"></div></section>';
 let consulta=0;
 async function pesquisar(){
  const atual=++consulta;
  try{
   const lista=await api('produtos?q='+encodeURIComponent(view.querySelector('#buscar').value));
   if(atual!==consulta)return;
   view.querySelector('#contagem').textContent=lista.length+(lista.length===1?' veículo':' veículos');
   view.querySelector('.grade').innerHTML=lista.map(p=>`<a class="card" href="#/veiculos/${p.id}"><img src="${esc(p.imagens[0])}" alt="${esc(p.nome)} de frente"><div><h3>${esc(p.nome)}</h3><p>${dinheiro(p.preco)}</p></div></a>`).join('')||'<p>Nenhum veículo encontrado.</p>';
  }catch(e){if(atual===consulta)view.querySelector('.grade').textContent=e.message;}
 }
 view.querySelector('#buscar').oninput=pesquisar;
 await pesquisar();
}
async function detalhe(view,id){
 const p=await api('produtos/'+id);
 const nomes=['Frente','Lateral','Traseira'];
 view.innerHTML=voltar+`<section class="detalhe"><div><img class="foto" src="${esc(p.imagens[0])}" alt="Frente de ${esc(p.nome)}"><div class="miniaturas">${p.imagens.map((img,i)=>`<button aria-label="Ver ${nomes[i].toLowerCase()}" aria-pressed="${i===0}"><img src="${esc(img)}" alt="${nomes[i]}"></button>`).join('')}</div></div><article><p class="muted">${esc(p.categoria)}</p><h1>${esc(p.nome)}</h1><p class="preco">${dinheiro(p.preco)}</p><p class="descricao">${esc(p.descricao)}</p><form class="acoes"><label class="quant">Quantidade<input type="number" min="1" max="99" value="1" required></label><button class="primario">Adicionar ao carrinho</button></form><a class="texto" href="#/carrinho">Ver carrinho</a></article></section>`;
 const botoes=[...view.querySelectorAll('.miniaturas button')];
 botoes.forEach((b,i)=>b.onclick=()=>{
  const img=view.querySelector('.foto');img.src=p.imagens[i];img.alt=nomes[i]+' de '+p.nome;
  botoes.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
 });
 view.querySelector('form').onsubmit=e=>{
  e.preventDefault();const lista=itens(),n=Number(view.querySelector('input').value),l=lista.find(i=>i.produtoId===id);
  if(n+(l?.quantidade||0)>99)return avisar('Limite de 99 unidades por veículo.');
  if(l)l.quantidade+=n;else lista.push({produtoId:id,quantidade:n});
  gravar(lista);avisar('Veículo adicionado ao carrinho.');
 };
}
async function carrinho(view){
 const c=await api('carrinho',{itens:itens()});
 view.innerHTML=voltar+'<h1>Seu carrinho</h1>'+(c.itens.length?`<div class="cartlayout sub"><section>${c.itens.map(({produto:p,quantidade,subtotal})=>`<div class="item" data-id="${p.id}"><img src="${esc(p.imagens[0])}" alt=""><div><a href="#/veiculos/${p.id}"><h3>${esc(p.nome)}</h3></a><p>${dinheiro(p.preco)} por unidade</p><label class="quant">Quantidade<input type="number" min="1" max="99" value="${quantidade}" required></label><button class="texto">Remover</button></div><strong>${dinheiro(subtotal)}</strong></div>`).join('')}</section><aside class="resumo"><h2>Resumo</h2><p class="linha"><span>Entrega</span><span>Grátis</span></p><p class="linha"><b>Total</b><b>${dinheiro(c.total)}</b></p><a class="botao" href="#/finalizar">Finalizar pedido</a></aside></div>`:vazio);
 view.querySelectorAll('.item').forEach(row=>{
  const id=Number(row.dataset.id),input=row.querySelector('input');
  row.querySelector('button').onclick=()=>{gravar(itens().filter(l=>l.produtoId!==id));render();};
  input.onchange=()=>{if(!input.reportValidity()){input.value=itens().find(l=>l.produtoId===id).quantidade;return;}
   gravar(itens().map(l=>l.produtoId===id?{...l,quantidade:Number(input.value)}:l));render();};
 });
}
async function render(){
 const rota=location.hash.slice(1)||'/', view=document.createElement('div');
 main.replaceChildren(view);window.scrollTo(0,0);contador();
 try{
  if(rota==='/')await catalogo(view);
  else if(/^\/veiculos\/\d+$/.test(rota))await detalhe(view,Number(rota.split('/')[2]));
  else if(rota==='/carrinho')await carrinho(view);
  else if(rota==='/finalizar'){if(itens().length)await checkout(view);else view.innerHTML=voltar+vazio;}
  else if(rota==='/confirmacao'){
   const p=JSON.parse(sessionStorage.getItem('ultimo-pedido')||'null');
   view.innerHTML=voltar+(p?`<section class="painel"><h1>Pedido confirmado</h1><p class="sub">Pedido <strong>#${esc(p.id)}</strong> registrado no valor de <strong>${dinheiro(p.total)}</strong>.</p><a class="botao" href="#/">Continuar no catálogo</a></section>`:vazio);
  }else view.innerHTML=voltar+'<h1>Página não encontrada</h1>';
  document.title=(main.querySelector('h1')?.textContent||'Loja')+' · Vértice';
 }catch(e){view.innerHTML=voltar+'<p class="erro" role="alert"></p>';view.querySelector('.erro').textContent=e.message;}
}
window.addEventListener('hashchange',render);render();
