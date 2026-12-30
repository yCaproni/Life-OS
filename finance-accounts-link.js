const acOriginalTransactions=fTransactions;

fTransactions=function(c){

acOriginalTransactions(c);

const form=c.querySelector("form");

if(!form)return;

const old=list("finance").find(r=>r.id===editing);

const container=el("div");

const account=acSelect(
container,
"Conta vinculada",
old?.accountId||""
);

account.options[0].textContent="Sem conta vinculada";

const info=el("p","","muted");

container.append(info);

const selects=[...form.querySelectorAll("select")];

const type=selects.find(s=>
[...s.options].some(o=>o.value==="Receita")&&
[...s.options].some(o=>o.value==="Despesa")
);

const payment=selects.find(s=>
[...s.options].some(o=>o.value==="Pix")&&
[...s.options].some(o=>o.value==="Crédito")
);

const date=form.querySelector('input[type="date"]');

const submit=form.querySelector('button[type="submit"]');

form.insertBefore(container,submit);

function updateAccount(){

const selected=acAccounts().find(
r=>r.id===account.value
);

const isCredit=
type?.value==="Despesa"&&
payment?.value==="Crédito";

account.disabled=isCredit;

if(isCredit){

info.textContent=
"Compras no crédito não descontam imediatamente da conta bancária. O pagamento da fatura será integrado posteriormente.";

}else if(selected){

info.textContent=
"Saldo atual estimado: "+
money(acBalance(selected.id));

if(selected.type==="Benefício"){

info.textContent+=
" • Recurso de utilização restrita.";

}

}else{

info.textContent=
"Lançamentos sem conta vinculada afetam o orçamento, mas não alteram os saldos das contas.";

}

}

account.addEventListener("change",updateAccount);

type?.addEventListener("change",updateAccount);

payment?.addEventListener("change",updateAccount);

updateAccount();

const originalSubmit=form.onsubmit;

form.onsubmit=async function(e){

e.preventDefault();

if(busy)return;

const isCredit=
type?.value==="Despesa"&&
payment?.value==="Crédito";

const selected=acAccounts().find(
r=>r.id===account.value
);

if(old?.accountId&&isCredit){

return alert(
"Desvincule a conta bancária antes de transformar este lançamento em uma compra no crédito."
);

}

if(!isCredit&&selected&&
date?.value<selected.openingDate){

return alert(
"A data do lançamento é anterior ao saldo inicial da conta."
);

}

if(!isCredit&&selected&&
selected.type==="Benefício"&&
type?.value==="Despesa"){

if(!confirm(
"Confirma que esta despesa pode ser paga com o benefício selecionado?"
))return;

}

const previousStore=fStore;

fStore=async function(key,record){

if(key==="finance"){

record={
...record,
accountId:isCredit?"":account.value
};

}

return previousStore(key,record);

};

try{

await originalSubmit.call(form,e);

}finally{

fStore=previousStore;

}

};

};

function acLinkedSummary(c){

const items=fItems();

const unlinked=items.filter(r=>
!r.accountId&&
r.payment!=="Crédito"
);

const box=fCard("Vinculação de contas");

box.append(
el("p",
unlinked.length+
" lançamento(s) deste mês sem conta vinculada."
),
el("small",
"Vincule os registros às contas para acompanhar seus saldos individuais."
),
btn("Revisar lançamentos",()=>{
financeNavigate("Lançamentos");
},"secondary")
);

c.append(box);

}

// FIM DO FINANCE-ACCOUNTS-LINK 2.1
