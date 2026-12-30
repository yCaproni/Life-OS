const accountTypes=[
"Conta corrente",
"Poupança",
"Carteira",
"Benefício",
"Investimento"
];

const accountColors={
"Conta corrente":"#b59afa",
"Poupança":"#69a8f5",
"Carteira":"#55d6a0",
"Benefício":"#f4ce70",
"Investimento":"#55cfcf"
};

let accountEditing=null;

function acAccounts(){
return list("finance_accounts");
}

function acTransfers(){
return list("finance_transfers");
}

function acBalance(id){

const account=acAccounts().find(r=>r.id===id);

if(!account)return 0;

let cents=Math.round(Number(account.opening||0)*100);

for(const r of list("finance")){

if(r.accountId!==id||
r.paid===false||
r.date>dateKey()||
r.date<account.openingDate)continue;

const value=Math.round(Number(r.value||0)*100);

if(r.category==="Receita")cents+=value;
if(r.category==="Despesa")cents-=value;

}

for(const r of acTransfers()){

if(r.date>dateKey()||
r.date<account.openingDate)continue;

const value=Math.round(Number(r.value||0)*100);

if(r.from===id)cents-=value;
if(r.to===id)cents+=value;

}

return cents/100;

}

function acSelect(c,label,value,accounts=acAccounts()){

const l=el("label",label);
const s=el("select");

const empty=el("option","Selecione uma conta");
empty.value="";
s.append(empty);

for(const r of accounts){

const o=el("option",r.title);
o.value=r.id;
s.append(o);

}

s.value=value||"";

l.append(s);
c.append(l);

return s;

}

function acTotals(){

let available=0;
let benefits=0;
let investments=0;

for(const r of acAccounts()){

const balance=acBalance(r.id);

if(r.type==="Benefício"){
benefits+=balance;
}else if(r.type==="Investimento"){
investments+=balance;
}else{
available+=balance;
}

}

return {
available:fNumber(available),
benefits:fNumber(benefits),
investments:fNumber(investments),
total:fNumber(available+benefits+investments)
};

}

function acRender(){

render();

}

function acPage(c){

const totals=acTotals();

const grid=el("div",undefined,"grid");

grid.append(
metric("Dinheiro disponível",money(totals.available),"#55d6a0"),
metric("Benefícios",money(totals.benefits),"#f4ce70"),
metric("Investimentos",money(totals.investments),"#55cfcf"),
metric("Total em contas",money(totals.total),"#b59afa")
);

c.append(grid);

const old=acAccounts().find(r=>r.id===accountEditing);

const box=fCard(old?"Editar conta":"Cadastrar conta");

box.hidden=!old;

const add=btn("+ Nova conta",()=>{

if(busy)return;

box.hidden=!box.hidden;

add.textContent=box.hidden
?"+ Nova conta":"Fechar formulário";

});

add.style.marginBottom="15px";

c.append(add);

const a=fForm(box,"Salvar conta",async()=>{

if(!title.value.trim()){
return alert("Informe o nome da conta.");
}

if(!date.value||date.value>dateKey()){
return alert("Informe uma data inicial válida.");
}

if(old&&date.value!==old.openingDate){

const linked=list("finance").some(
r=>r.accountId===old.id
)||acTransfers().some(
r=>r.from===old.id||r.to===old.id
);

if(linked){
return alert("Não altere a data inicial de uma conta com movimentações.");
}

}

const r={
...old,
id:old?.id||crypto.randomUUID(),
title:title.value.trim(),
type:type.value,
opening:fNumber(opening.value),
openingDate:date.value,
notes:notes.value.trim()
};

const next=old
?acAccounts().map(x=>x.id===old.id?r:x)
:[...acAccounts(),r];

if(await save("finance_accounts",next)){

accountEditing=null;
acRender();

}

});

const f=a.form;

const title=fField(f,"Nome da conta","text",old?.title);
title.required=true;

const type=fSelect(
f,"Tipo de conta",accountTypes,
old?.type||"Conta corrente"
);

const opening=fField(
f,"Saldo inicial em R$","number",
old?.opening??0
);

opening.required=true;

const date=fField(
f,"Data do saldo inicial","date",
old?.openingDate||dateKey()
);

date.required=true;
date.max=dateKey();

const notes=el("textarea");

notes.placeholder="Observações";
notes.value=old?.notes||"";

f.append(notes);

f.append(el("p",
"Informe o saldo no início da data escolhida, antes das movimentações desse dia.",
"muted"));

a.finish();

f.append(btn("Cancelar",()=>{

accountEditing=null;
acRender();

},"secondary"));

c.append(box);

const accounts=fCard("Minhas contas");

if(!acAccounts().length){

accounts.append(el("p",
"Nenhuma conta cadastrada.",
"muted"));

}

for(const r of acAccounts()){

const card=el("div",undefined,"card");

const color=accountColors[r.type]||"#b59afa";

card.style.borderLeft="4px solid "+color;

const row=el("div",undefined,"row");

const info=el("div");

info.append(
el("h2",r.title),
el("small",r.type)
);

const balance=acBalance(r.id);

const amount=el("div",money(balance),"metric");

amount.style.color=balance<0?"#f47e91":color;

row.append(info,amount);

card.append(
row,
el("p","Saldo inicial: "+money(r.opening),"muted"),
el("small","Desde "+dateBR(r.openingDate))
);

if(r.notes){

card.append(el("p",r.notes,"muted"));

}

if(r.type==="Benefício"){

card.append(el("p",
"Recurso de utilização restrita.",
"muted"));

}

const details=el("details");

details.append(el("summary","Histórico da conta"));

const history=[];

for(const x of list("finance").filter(
x=>x.accountId===r.id
)){

history.push({
date:x.date,
title:x.title,
value:x.value,
sign:x.category==="Receita"?1:-1,
status:x.paid===false?"Pendente":"Realizado"
});

}

for(const x of acTransfers().filter(
x=>x.from===r.id||x.to===r.id
)){

const incoming=x.to===r.id;

const other=acAccounts().find(
a=>a.id===(incoming?x.from:x.to)
);

history.push({
date:x.date,
title:incoming
?"Transferência recebida de "+(other?.title||"Outra conta")
:"Transferência para "+(other?.title||"Outra conta"),
value:x.value,
sign:incoming?1:-1,
status:"Realizado"
});

}

if(!history.length){

details.append(el("p",
"Nenhuma movimentação vinculada.",
"muted"));

}

for(const x of history.sort(
(a,b)=>b.date.localeCompare(a.date)
)){

const entry=el("div",undefined,"entry");

const line=el("div",undefined,"row");

const value=el("strong",
(x.sign===1?"+ ":"− ")+money(x.value)
);

value.style.color=x.sign===1
?"#55d6a0":"#f47e91";

line.append(el("strong",x.title),value);

entry.append(
line,
el("small",dateBR(x.date)+" • "+x.status)
);

details.append(entry);

}

card.append(details);

const actions=el("div",undefined,"actions");

actions.append(btn("Editar",()=>{

if(busy)return;

accountEditing=r.id;

acRender();

window.scrollTo(0,0);

},"secondary"));

actions.append(btn("Excluir",async()=>{

if(busy)return;

const linked=list("finance").some(
x=>x.accountId===r.id
)||acTransfers().some(
x=>x.from===r.id||x.to===r.id
);

if(linked){

return alert(
"Esta conta possui movimentações vinculadas e não pode ser excluída."
);

}

if(!confirm("Excluir esta conta?"))return;

if(await save(
"finance_accounts",
acAccounts().filter(x=>x.id!==r.id)
)){

accountEditing=null;
acRender();

}

},"danger"));

card.append(actions);

accounts.append(card);

}

c.append(accounts);

acTransferPage(c);

const info=fCard("Sobre os saldos");

info.append(
el("p","Os saldos são calculados pelos registros realizados e pelo saldo inicial informado."),
el("p","Benefícios e investimentos não fazem parte do dinheiro de livre utilização."),
el("p","A reserva financeira antiga permanece separada para evitar dupla contagem."),
el("small","Não existe integração automática com os bancos.")
);

c.append(info);

}

function acTransferPage(c){

const box=fCard("Transferir entre contas");

if(acAccounts().length<2){

box.append(el("p",
"Cadastre pelo menos duas contas para realizar transferências.",
"muted"));

c.append(box);
return;

}

const a=fForm(box,"Registrar transferência",async()=>{

if(!from.value||!to.value){

return alert("Selecione as duas contas.");

}

if(from.value===to.value){

return alert("Escolha contas diferentes.");

}

const origin=acAccounts().find(r=>r.id===from.value);

const destination=acAccounts().find(r=>r.id===to.value);

if(!origin||!destination)return;

if(origin.type==="Benefício"||
destination.type==="Benefício"){

return alert(
"Benefícios possuem utilização restrita. Registre seus créditos e despesas diretamente na conta correspondente."
);

}

if(!date.value||
date.value>dateKey()||
date.value<origin.openingDate||
date.value<destination.openingDate){

return alert("Data de transferência inválida.");

}

const amount=fNumber(value.value);

if(!Number.isFinite(amount)||amount<=0){

return alert("Informe um valor válido.");

}

if(amount>acBalance(origin.id)){

return alert("Saldo estimado insuficiente na conta de origem.");

}

if(!confirm(
"Transferir "+money(amount)+
" de "+origin.title+
" para "+destination.title+"?"
))return;

const r={
id:crypto.randomUUID(),
from:origin.id,
to:destination.id,
value:amount,
date:date.value,
notes:notes.value.trim()
};

if(await save(
"finance_transfers",
[...acTransfers(),r]
)){

acRender();

}

});

const f=a.form;

const eligible=acAccounts().filter(
r=>r.type!=="Benefício"
);

const from=acSelect(
f,"Conta de origem","",eligible
);

const to=acSelect(
f,"Conta de destino","",eligible
);

from.required=true;
to.required=true;

const value=fAmount(f,"Valor da transferência");

const date=fField(f,"Data","date",dateKey());

date.required=true;
date.max=dateKey();

const notes=el("textarea");

notes.placeholder="Observações";

f.append(notes);

a.finish();

c.append(box);

const history=fCard("Histórico de transferências");

if(!acTransfers().length){

history.append(el("p",
"Nenhuma transferência registrada.",
"muted"));

}

for(const r of [...acTransfers()].sort(
(a,b)=>b.date.localeCompare(a.date)
)){

const origin=acAccounts().find(
x=>x.id===r.from
);

const destination=acAccounts().find(
x=>x.id===r.to
);

const entry=el("div",undefined,"entry");

entry.append(
el("strong",
(origin?.title||"Conta")+" → "+
(destination?.title||"Conta")
),
el("p",money(r.value)),
el("small",dateBR(r.date))
);

if(r.notes){

entry.append(el("p",r.notes));

}

entry.append(btn("Excluir",async()=>{

if(busy)return;

if(!confirm(
"Excluir esta transferência e recalcular os saldos?"
))return;

if(await save(
"finance_transfers",
acTransfers().filter(x=>x.id!==r.id)
))acRender();

},"danger"));

history.append(entry);

}

c.append(history);

}

// FIM DO FINANCE-ACCOUNTS 2.1
