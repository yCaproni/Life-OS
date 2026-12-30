function ivIsCredit(r){
return r.category==="Despesa"&&
(r.payment==="Crédito"||Boolean(r.cardId));
}

function ivOutstanding(r){
if(r.category!=="Despesa")return 0;
if(ivIsCredit(r))return ivRemaining(r);
return r.paid===false?Number(r.value||0):0;
}

function ivHasPayment(id){
return ivPayments().some(p=>
(p.allocations||[]).some(a=>a.id===id)
);
}

function ivProtectRecords(key,next){

if(key==="finance"){

const previous=list("finance");

for(const old of previous){

const updated=next.find(r=>r.id===old.id);

if(ivHasPayment(old.id)){

if(!updated){
throw Error(
"Esta compra possui pagamentos vinculados. Estorne os registros antes de excluí-la."
);
}

const protectedFields=[
"value","date","category","cardId",
"payment","paid","done","accountId",
"batch","installment","installments"
];

for(const field of protectedFields){

if(updated[field]!==old[field]){
throw Error(
"Esta compra possui pagamentos vinculados. Estorne os registros antes de alterar seus dados financeiros."
);
}

}

}

if(updated&&ivIsCredit(updated)&&
updated.cardId&&
old.paid===false&&
updated.paid!==false){

throw Error(
"Registre o pagamento pela opção Cartões e faturas."
);

}

}

for(const r of next){

if(!ivIsCredit(r)||!r.cardId)continue;

const old=previous.find(x=>x.id===r.id);

if(r.accountId){
throw Error(
"Compras no cartão não devem descontar diretamente de uma conta bancária."
);
}

if(r.paid!==false&&
(!old||old.paid===false||!ivIsCredit(old))){

throw Error(
"Cadastre a compra como pendente e registre o pagamento na fatura."
);

}

}

}

if(key==="finance_accounts"){

for(const p of ivPayments()){

const account=next.find(r=>r.id===p.accountId);

if(!account){

throw Error(
"Esta conta possui pagamentos de faturas vinculados."
);

}

const old=acAccounts().find(r=>r.id===p.accountId);

if(old&&account.openingDate!==old.openingDate){

throw Error(
"Não altere a data inicial de uma conta com pagamentos vinculados."
);

}

if(!["Conta corrente","Poupança","Carteira"]
.includes(account.type)){

throw Error(
"Uma conta utilizada para pagar faturas não pode ser convertida em benefício ou investimento."
);

}

}

}

if(key==="finance_cards"){

for(const p of ivPayments()){

if(!next.some(r=>r.id===p.cardId)){

throw Error(
"Este cartão possui pagamentos registrados."
);

}

}

}

}

const ivPreviousSave=save;

save=async function(key,items){

if(busy||!ready)return false;

try{

ivProtectRecords(key,items);

}catch(error){

alert(error.message);

return false;

}

return ivPreviousSave(key,items);

};

fPlan=function(m=financeMonth){

const items=fItems(m);
const b=fBudget(m);

const income=fSum(
items.filter(r=>r.category==="Receita")
);

const expense=fSum(
items.filter(r=>r.category==="Despesa")
);

const received=fSum(
items.filter(r=>
r.category==="Receita"&&
r.paid!==false&&
r.date<=dateKey()
)
);

const pending=fNumber(
items.reduce((s,r)=>s+ivOutstanding(r),0)
);

const fixed=fSum(
items.filter(r=>
r.category==="Despesa"&&
r.frequency==="Fixa"
)
);

const extra=Math.max(
0,Number(b.fixed||0)-fixed
);

const plannedIncome=Math.max(
income,Number(b.income||0)
);

const opening=Number(b.opening||0);
const saving=Number(b.saving||0);

const directPaid=fSum(
items.filter(r=>
r.category==="Despesa"&&
!ivIsCredit(r)&&
r.paid!==false&&
r.date<=dateKey()
)
);

const legacyPaid=fSum(
items.filter(r=>
ivIsCredit(r)&&
r.paid!==false&&
r.date<=dateKey()
)
);

const invoicePaid=fSum(
ivPayments().filter(p=>
p.date?.slice(0,7)===m&&
p.date<=dateKey()
)
);

return {
income,
expense,
received,
pending,
fixed,
plannedIncome,
opening,
saving,
fixedExtra:extra,
invoicePaid,

available:fNumber(
opening+plannedIncome-expense-extra-saving
),

cash:fNumber(
opening+received-directPaid-legacyPaid-invoicePaid
),

safe:fNumber(
opening+received-expense-extra-saving
)
};

};

function ivPaymentIndicators(c){

const p=fPlan();

const box=fCard("Pagamentos de cartões");

box.append(

metric(
"Faturas pagas neste mês",
money(p.invoicePaid),
"#55d6a0"
),

el("p",
"Os pagamentos reduzem o caixa na data em que ocorreram, sem duplicar as despesas das compras.",
"muted")

);

c.append(box);

}

const ivPreviousOverview=fOverview;

fOverview=function(c){

ivPreviousOverview(c);

ivPaymentIndicators(c);

};

const ivPreviousTransactions=fTransactions;

fTransactions=function(c){

ivPreviousTransactions(c);

const form=c.querySelector("form");

if(!form)return;

const selects=[...form.querySelectorAll("select")];

const type=selects.find(s=>
[...s.options].some(o=>o.value==="Receita")&&
[...s.options].some(o=>o.value==="Despesa")
);

const payment=selects.find(s=>
[...s.options].some(o=>o.value==="Pix")&&
[...s.options].some(o=>o.value==="Crédito")
);

const situation=selects.find(s=>
[...s.options].some(o=>o.value==="Realizado")&&
[...s.options].some(o=>o.value==="Pendente")
);

const old=list("finance").find(r=>r.id===editing);

const info=el("p","","muted");

form.append(info);

function update(){

const credit=
type?.value==="Despesa"&&
payment?.value==="Crédito";

if(!situation)return;

if(credit){

if(!old||old.paid===false){

situation.value="Pendente";
situation.disabled=true;

}

info.textContent=
"Registre o pagamento das compras no crédito pela opção Cartões e faturas.";

}else{

situation.disabled=false;
info.textContent="";

}

}

type?.addEventListener("change",update);
payment?.addEventListener("change",update);

update();

};

// FIM DO FINANCE-INVOICE-RULES 2.2
