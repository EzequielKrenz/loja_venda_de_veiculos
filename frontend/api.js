export async function api(rota,dados){
 const r=await fetch('/api/'+rota,dados?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)}:{});
 const resposta=await r.json();
 if(!r.ok)throw Error(resposta.erro||'Falha na solicitação.');
 return resposta;
}
export const dinheiro=v=>(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function itens(){try{return JSON.parse(localStorage.getItem('vertice-carrinho')||'[]');}catch{return [];}}
export function gravar(lista){localStorage.setItem('vertice-carrinho',JSON.stringify(lista));contador();}
export function contador(){const n=itens().reduce((s,i)=>s+i.quantidade,0);document.querySelector('#navcart').textContent='Carrinho'+(n?' ('+n+')':'');}
let timer;
export function avisar(msg){const el=document.querySelector('#aviso');el.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>el.textContent='',3200);}
