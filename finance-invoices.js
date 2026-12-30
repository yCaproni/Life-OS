function ivPayments(){
return list("finance_invoice_payments");
}

function ivCents(value){
return Math.round(Number(value||0)*100);
}

function ivItems(cardId,month){
return list("finance").filter(r=>
r.cardId===cardId&&
r.category==="Despesa"&&
r.date?.slice(0,7)===month
);
}

function ivPaidForItem(id){
return ivPayments().reduce((sum,p)=>{
return sum+(p.allocations||[])
.filter(a=>a.id===id)
.reduce((s,a)=>s+ivCents(a.value),0);
},0)/100;
}

function ivRemaining(r){
if(r.paid!==false)return 0;

return Math.max(
0,
ivCents(r.value)-ivCents(ivPaidForItem(r.id))
)/100;
}

function ivSummary(cardId,month){

const items=ivItems(cardId,month);

const total=fSum(items);

const pending=fNumber(
items.reduce((s,r)=>s+ivRemaining(r),0)
);

return {
items,
total,
pending,
paid:fNumber(total-pending)
};

}

function ivUsed(cardId){

return fNumber(
list("finance")
.filter(r=>
r.cardId===cardId&&
r.category==="Despesa"
)
.reduce((s,r)=>s+ivRemaining(r),0)
);

}

const ivOriginalBalance=acBalance;

acBalance=function(id){

const account=acAccounts().find(r=>r.id===id);

if(!account)return 0;

const paid=ivPayments()
.filter(p=>
p.accountId===id&&
p.date>=account.openingDate&&
p.date<=dateKey()
)
.reduce((s,p)=>s+ivCents(p.value),0);

return (
ivCents(ivOriginalBalance(id))-paid
)/100;

};

function ivPaymentForm(c,card,month){

const summary=ivSummary(card.id,month);

const box=fCard("Pagamento da fatura");

box.append(
el("p","Total da fatura: "+money(summary.total)),
el("p","Valor pago: "+money(summary.paid)),
el("p","Restante: "+money(summary.pending))
);

if(summary.pending<=0){

box.append(el("p",
"Nenhum valor pendente.",
"muted"));

c.append(box);
return;

}

const accounts=acAccounts().filter(r=>
["Conta corrente","Poupança","Carteira"]
.includes(r.type)
);

if(!accounts.length){

box.append(
el("p","Cadastre uma conta para registrar o pagamento."),
btn("Cadastrar conta",()=>{
financeNavigate("Contas");
})
);

c.append(box);
return;

}

const a=fForm(box,"Registrar pagamento",async()=>{

if(!account.value){
return alert("Selecione uma conta.");
}

const origin=acAccounts().find(
r=>r.id===account.value
);

if(!origin)return;

if(!date.value||
date.value>dateKey()||
date.value<origin.openingDate){

return alert("Data de pagamento inválida.");

}

const cents=ivCents(value.value);

const current=ivSummary(card.id,month);

if(!Number.isSafeInteger(cents)||
cents<=0||
cents>ivCents(current.pending)){

return alert("Valor de pagamento inválido.");

}

if(cents>ivCents(acBalance(origin.id))){

return alert("Saldo estimado insuficiente.");

}

let remaining=cents;

const allocations=[];

const items=[...current.items].sort(
(a,b)=>a.date.localeCompare(b.date)
);

for(const item of items){

if(remaining<=0)break;

const available=ivCents(ivRemaining(item));

const part=Math.min(available,remaining);

if(part<=0)continue;

allocations.push({
id:item.id,
value:part/100
});

remaining-=part;

}

if(remaining!==0){

return alert("Não foi possível distribuir o pagamento.");

}

if(!confirm(
"Registrar pagamento de "+
money(cents/100)+
" utilizando "+origin.title+"?"
))return;

const payment={
id:crypto.randomUUID(),
cardId:card.id,
month,
accountId:origin.id,
date:date.value,
value:cents/100,
allocations,
notes:notes.value.trim()
};

if(await save(
"finance_invoice_payments",
[...ivPayments(),payment]
)){

render();

}

});

const f=a.form;

const account=acSelect(
f,"Conta utilizada","",accounts
);

account.required=true;

const value=fAmount(
f,"Valor do pagamento",summary.pending
);

value.max=String(summary.pending);

const date=fField(
f,"Data do pagamento","date",dateKey()
);

date.required=true;
date.max=dateKey();

const notes=el("textarea");

notes.placeholder="Observações";

f.append(notes);

const info=el("p","","muted");

f.append(info);

account.onchange=()=>{

info.textContent=account.value
?"Saldo atual estimado: "+
money(acBalance(account.value))
:"";

};

a.finish();

c.append(box);

}

function ivHistory(c,cardId,month){

const box=fCard("Histórico de pagamentos");

const payments=ivPayments()
.filter(p=>
p.cardId===cardId&&p.month===month
)
.sort((a,b)=>b.date.localeCompare(a.date));

if(!payments.length){

box.append(el("p",
"Nenhum pagamento registrado.",
"muted"));

}

for(const p of payments){

const entry=el("div",undefined,"entry");

const account=acAccounts().find(
r=>r.id===p.accountId
);

entry.append(
el("strong",money(p.value)),
el("p",dateBR(p.date)),
el("small",account?.title||"Conta não encontrada")
);

if(p.notes){

entry.append(el("p",p.notes));

}

entry.append(btn("Estornar registro",async()=>{

if(busy)return;

if(!confirm(
"Estornar este registro? O saldo da conta e a dívida do cartão serão recalculados."
))return;

if(await save(
"finance_invoice_payments",
ivPayments().filter(x=>x.id!==p.id)
)){

render();

}

},"danger"));

box.append(entry);

}

c.append(box);

}

// FIM DO FINANCE-INVOICES 2.2
