let debtEditing=null;

const debtTypes=[
"Empréstimo pessoal",
"Financiamento de veículo",
"Financiamento imobiliário",
"Empréstimo consignado",
"Renegociação",
"Dívida pessoal",
"Outros"
];

function dtItems(){
return list("finance").filter(r=>r.debtId);
}

function dtGroups(){

const groups=new Map();

for(const r of dtItems()){

if(!groups.has(r.debtId)){
groups.set(r.debtId,[]);
}

groups.get(r.debtId).push(r);

}

return groups;

}

function dtPending(items){
return items.filter(r=>r.paid===false);
}

function dtPage(c){

const items=dtItems();

const pending=dtPending(items);

const total=fSum(items);

const remaining=fSum(pending);

const paid=fNumber(total-remaining);

const monthly=fSum(
pending.filter(r=>
r.date.slice(0,7)===financeMonth
)
);

const grid=el("div",undefined,"grid");

grid.append(
metric("Total contratado",money(total),"#b59afa"),
metric("Saldo a pagar",money(remaining),"#f47e91"),
metric("Total pago",money(paid),"#55d6a0"),
metric("A pagar no mês",money(monthly),"#f4ce70")
);

c.append(grid);

const box=fCard("Cadastrar dívida");

box.hidden=true;

const add=btn("+ Nova dívida",()=>{

if(busy)return;

box.hidden=!box.hidden;

add.textContent=box.hidden
?"+ Nova dívida":"Fechar formulário";

});

add.style.marginBottom="15px";

c.append(add);

const a=fForm(box,"Cadastrar dívida",async()=>{

const n=Number(count.value);

const already=Number(previous.value);

const cents=Math.round(
Number(totalValue.value)*100
);

const principalValue=fNumber(principal.value);

if(
!title.value.trim()||
!Number.isInteger(n)||
n<1||n>360||
!Number.isInteger(already)||
already<0||already>n||
!Number.isSafeInteger(cents)||
cents<n||
!first.value||
principalValue<=0||
principalValue>cents/100
){

return alert("Confira os dados da dívida.");

}

const id=crypto.randomUUID();

const base=Math.floor(cents/n);

const remainder=cents%n;

const additions=[];

for(let i=0;i<n;i++){

const date=fDate(first.value,i);

if(i<already&&date>dateKey()){

return alert(
"Existem parcelas informadas como pagas com vencimento futuro. Confira as datas."
);

}

additions.push({

id:crypto.randomUUID(),

debtId:id,

debtTitle:title.value.trim(),

debtType:type.value,

creditor:creditor.value.trim(),

principal:principalValue,

contractTotal:cents/100,

title:title.value.trim()+
" ("+(i+1)+"/"+n+")",

category:"Despesa",

group:"Dívidas e financiamentos",

value:(base+(i<remainder?1:0))/100,

date,

payment:"Transferência",

frequency:"Variável",

paid:i<already,

done:i<already,

historicalPayment:i<already,

accountId:"",

installment:i+1,

installments:n,

notes:notes.value.trim()

});

}

if(!confirm(
"Cadastrar "+n+
" parcelas, totalizando "+
money(cents/100)+"?"
))return;

if(await save("finance",[
...list("finance"),...additions
])){

render();

}

});

const f=a.form;

const title=fField(
f,"Nome da dívida","text",""
);

title.required=true;

const type=fSelect(
f,"Tipo de dívida",
debtTypes,
"Empréstimo pessoal"
);

const creditor=fField(
f,"Banco ou credor","text",""
);

const principal=fAmount(
f,"Valor originalmente contratado"
);

const totalValue=fAmount(
f,"Valor total com juros e encargos"
);

const count=fField(
f,"Quantidade total de parcelas",
"number",12
);

count.min="1";
count.max="360";
count.step="1";
count.required=true;

const previous=fField(
f,"Parcelas já pagas",
"number",0
);

previous.min="0";
previous.step="1";
previous.required=true;

const first=fField(
f,"Vencimento da primeira parcela",
"date",dateKey()
);

first.required=true;

const notes=el("textarea");

notes.placeholder="Observações sobre o contrato";

f.append(notes);

const preview=el("div",undefined,"card");

f.append(preview);

function update(){

const p=Number(principal.value||0);

const t=Number(totalValue.value||0);

const n=Number(count.value||1);

const already=Number(previous.value||0);

preview.replaceChildren(

el("small","Resumo da contratação"),

el("p","Parcela aproximada: "+
money(t/Math.max(n,1))),

el("p","Juros e encargos totais: "+
money(t-p)),

el("p","Parcelas restantes: "+
Math.max(0,n-already))

);

}

for(const field of [
principal,totalValue,count,previous
]){

field.addEventListener("input",update);

}

update();

f.append(el("p",
"As parcelas serão incluídas no orçamento mensal. Pagamentos anteriores ao cadastro não serão descontados novamente das contas.",
"muted"));

a.finish();

c.append(box);

const groups=dtGroups();

if(!groups.size){

const empty=fCard("Minhas dívidas");

empty.append(el("p",
"Nenhuma dívida cadastrada.",
"muted"));

c.append(empty);

}

for(const [id,group] of groups){

dtDebtCard(c,id,group);

}

const info=fCard("Como funciona");

info.append(

el("p",
"As parcelas futuras são consideradas no planejamento financeiro."
),

el("p",
"Os pagamentos realizados pelo módulo de dívidas descontam o saldo da conta selecionada."
),

el("p",
"O valor contratado não é registrado automaticamente como receita."
),

el("small",
"Controle baseado nos valores informados. Não calcula automaticamente juros por atraso, descontos por antecipação ou saldo devedor bancário."
)

);

c.append(info);

}

function dtDebtCard(c,id,items){

items=[...items].sort(
(a,b)=>a.installment-b.installment
);

const first=items[0];

const pending=dtPending(items);

const paid=items.filter(
r=>r.paid!==false
);

const total=fSum(items);

const remaining=fSum(pending);

const percentage=total>0
?(total-remaining)/total*100:0;

const box=fCard(first.debtTitle);

box.style.borderTop="4px solid "+
(pending.length?"#b59afa":"#55d6a0");

box.append(

el("small",
first.debtType+
(first.creditor?" • "+first.creditor:"")
),

el("p","Saldo restante"),

el("div",money(remaining),"metric"),

progress(percentage),

el("small",
paid.length+" de "+items.length+
" parcelas pagas • "+
percentage.toFixed(1)+"%"
),

el("p","Valor contratado: "+
money(first.principal)),

el("p","Total com encargos: "+
money(total)),

el("p","Total pago: "+
money(total-remaining))

);

if(pending.length){

const next=pending[0];

box.append(

el("h2","Próxima parcela"),

el("strong",money(next.value)),

el("p","Vencimento: "+
dateBR(next.date))

);

if(next.date<dateKey()){

const warning=el("p",
"Existem parcelas vencidas."
);

warning.style.color="#f47e91";

box.append(warning);

}

}else{

const success=el("p","Dívida quitada");

success.style.color="#55d6a0";

box.append(success);

}

const details=el("details");

details.append(
el("summary","Visualizar todas as parcelas")
);

for(const r of items){

const entry=el("div",undefined,"entry");

const row=el("div",undefined,"row");

row.append(

el("strong",
"Parcela "+r.installment+
"/"+r.installments
),

el("strong",money(r.value))

);

entry.append(row);

const status=el("small",

r.paid!==false
?"Paga":
r.date<dateKey()
?"Vencida":"Pendente"

);

status.style.color=
r.paid!==false?"#55d6a0":
r.date<dateKey()?"#f47e91":"#f4ce70";

entry.append(

el("p",dateBR(r.date),"muted"),

status

);

if(r.paid===false){

const payment=el("details");

payment.append(
el("summary","Registrar pagamento")
);

dtPaymentForm(payment,r);

entry.append(payment);

}else if(r.debtPaymentDate){

const account=acAccounts().find(
x=>x.id===r.accountId
);

entry.append(

el("p",
"Pago em "+dateBR(r.debtPaymentDate),
"muted"
),

el("small",
account?.title||"Conta não encontrada"
)

);

entry.append(btn(
"Estornar pagamento",
async()=>{

if(busy)return;

if(!confirm(
"Estornar o pagamento desta parcela?"
))return;

const next=list("finance").map(x=>

x.id===r.id?{

...x,

paid:false,

done:false,

date:x.debtDueDate||x.date,

accountId:"",

debtPaymentDate:"",

debtDueDate:""

}:x

);

if(await save("finance",next)){
render();
}

},"danger"));

}else{

entry.append(el("p",
"Pagamento anterior ao cadastro.",
"muted"));

}

details.append(entry);

}

box.append(details);

if(!paid.length){

box.append(btn("Excluir dívida",async()=>{

if(busy)return;

if(!confirm(
"Excluir esta dívida e todas as parcelas?"
))return;

if(await save(
"finance",
list("finance").filter(r=>r.debtId!==id)
)){

render();

}

},"danger"));

}

c.append(box);

}

function dtPaymentForm(c,r){

const accounts=acAccounts().filter(x=>
["Conta corrente","Poupança","Carteira"]
.includes(x.type)
);

if(!accounts.length){

c.append(el("p",
"Cadastre uma conta bancária primeiro.",
"muted"));

return;

}

const a=fForm(c,"Confirmar pagamento",async()=>{

const current=list("finance").find(
x=>x.id===r.id
);

if(!current||current.paid!==false){

return alert("Esta parcela já foi paga.");

}

const origin=acAccounts().find(
x=>x.id===account.value
);

if(!origin){

return alert("Selecione uma conta.");

}

if(!date.value||
date.value>dateKey()||
date.value<origin.openingDate){

return alert("Data de pagamento inválida.");

}

if(Number(current.value)>acBalance(origin.id)){

return alert("Saldo estimado insuficiente.");

}

if(!confirm(
"Registrar pagamento de "+
money(current.value)+
" pela conta "+origin.title+"?"
))return;

const next=list("finance").map(x=>

x.id===current.id?{

...x,

debtDueDate:x.date,

debtPaymentDate:date.value,

date:date.value,

accountId:origin.id,

paid:true,

done:true

}:x

);

if(await save("finance",next)){

render();

}

});

const f=a.form;

const account=acSelect(
f,"Conta utilizada","",accounts
);

account.required=true;

const date=fField(
f,"Data do pagamento",
"date",dateKey()
);

date.required=true;

date.max=dateKey();

const info=el("p","","muted");

f.append(info);

account.onchange=()=>{

info.textContent=account.value
?"Saldo estimado: "+
money(acBalance(account.value))
:"";

};

a.finish();

}

const dtPreviousSave=save;

save=async function(key,items){

if(key==="finance"){

const previous=list("finance");

for(const old of previous.filter(r=>r.debtId)){

const updated=items.find(r=>r.id===old.id);

if(!updated&&old.paid!==false){

alert(
"Não é possível excluir uma parcela paga."
);

return false;

}

if(!updated)continue;

if(
updated.debtId!==old.debtId||
updated.value!==old.value||
updated.category!==old.category||
updated.cardId!==old.cardId||
updated.payment!==old.payment||
updated.installment!==old.installment||
updated.installments!==old.installments
){

alert(
"Gerencie esta parcela pelo módulo de dívidas."
);

return false;

}

if(updated.paid!==old.paid){

const validPayment=
old.paid===false&&
updated.paid===true&&
updated.debtPaymentDate&&
updated.accountId;

const validReversal=
old.paid===true&&
updated.paid===false&&
old.debtPaymentDate&&
!updated.accountId&&
!updated.debtPaymentDate;

if(!validPayment&&!validReversal){

alert(
"Registre ou estorne o pagamento pelo módulo de dívidas."
);

return false;

}

}else if(
updated.accountId!==old.accountId||
updated.date!==old.date||
updated.debtPaymentDate!==old.debtPaymentDate
){

alert(
"Não altere diretamente os dados de pagamento desta parcela."
);

return false;

}

}

}

return dtPreviousSave(key,items);

};

if(!expenseGroups.includes("Dívidas e financiamentos")){

expenseGroups.push("Dívidas e financiamentos");

}

// FIM DO FINANCE-DEBTS 2.2
