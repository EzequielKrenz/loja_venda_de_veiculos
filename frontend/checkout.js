import {api,dinheiro,esc,itens,gravar} from './api.js';
function campo(nome,label,tipo='text',extra=''){
 return `<label>${label}<input name="${nome}" type="${tipo}" required ${extra}></label>`;
}
export async function checkout(view){
 const lista=itens(),c=await api('carrinho',{itens:lista});
 view.innerHTML=`<a class="voltar" href="#/carrinho">← Voltar ao carrinho</a><h1>Finalizar pedido</h1><div class="checkout sub"><form>
 <fieldset><legend>Dados do cliente</legend><div class="formgrid">
 ${campo('nome','Nome completo','text','minlength="3" maxlength="120" autocomplete="name"')}
 ${campo('cpf','CPF','text','inputmode="numeric" maxlength="14" placeholder="000.000.000-00"')}
 ${campo('email','E-mail','email','autocomplete="email" maxlength="180"')}</div></fieldset>
 <fieldset><legend>Endereço de entrega</legend><div class="formgrid">
 ${campo('cep','CEP','text','inputmode="numeric" maxlength="9" autocomplete="postal-code"')}
 ${campo('rua','Rua ou avenida')}${campo('numero','Número')}${campo('bairro','Bairro')}${campo('cidade','Cidade')}
 <label>UF<select name="uf" required><option value="">Selecione</option>${'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').map(u=>'<option>'+u+'</option>').join('')}</select></label></div></fieldset>
 <fieldset><legend>Pagamento simulado</legend><div class="formgrid"><label>Forma de pagamento<select name="pagamento"><option>Pix</option><option>Boleto</option><option>Cartão</option></select></label><label id="parcelamento" style="display:none">Parcelas<select name="parcelas">${Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'× sem juros</option>').join('')}</select></label></div></fieldset>
 <p role="alert" class="erro"></p><button class="primario">Confirmar pedido</button></form><aside class="resumo"><h2>Resumo do pedido</h2>${c.itens.map(l=>`<p class="linha"><span>${l.quantidade} × ${esc(l.produto.nome)}</span><strong>${dinheiro(l.subtotal)}</strong></p>`).join('')}<p class="linha"><span>Entrega</span><span>Grátis</span></p><p class="linha"><b>Total</b><b>${dinheiro(c.total)}</b></p></aside></div>`;
 const f=view.querySelector('form');
 f.elements.pagamento.onchange=()=>{
  const cartao=f.elements.pagamento.value==='Cartão';view.querySelector('#parcelamento').style.display=cartao?'grid':'none';
  if(!cartao)f.elements.parcelas.value='1';
 };
 f.onsubmit=async e=>{
  e.preventDefault();const btn=f.querySelector('button');if(btn.disabled)return;
  btn.disabled=true;btn.textContent='Registrando…';const erro=f.querySelector('.erro');erro.textContent='';
  try{
   const dados=Object.fromEntries(new FormData(f));dados.parcelas=Number(dados.parcelas);
   const pedido=await api('pedidos',{...dados,itens:lista});
   sessionStorage.setItem('ultimo-pedido',JSON.stringify(pedido));gravar([]);location.hash='/confirmacao';
  }catch(e){erro.textContent=e.message;btn.disabled=false;btn.textContent='Confirmar pedido';}
 };
}
