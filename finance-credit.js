function fCreditDate(date){
return String(date||"").split("-").reverse().join("/");
}

function fCreditMonth(month){
const [y,m]=month.split("-").map(Number);
return new Date(y,m-1,1).toLocaleDateString("pt-BR",{
month:"long",year:"numeric"
});
}

function fCardSelect(c,v){
const label=el("label","Cartão vinculado");
const select=el("select");

const none=el("option","Sem cartão");
none.value="";
select.append(none);

for(const r of list("finance_cards")){
const option=el("option",r.title);
option.value=r.id;
select.append(option);
}

select.value=v||"";
label.append(select);
c.append(label);

return select;
}

function fCardDueDate(card,purchaseDate){

const [y,m,d]=purchaseDate.split("-").map(Number);

const lastDay=new Date(y,m,0).getDate();

const closing=Math.min(
Number(card.closing),lastDay
);

let offset=d>=closing?1:0;

if(Number(card.due)<=Number(card.closing)){
offset++;
}

const month=fMonth(
purchaseDate.slice(0,7),offset
);

const [year,num]=month.split("-").map(Number);

const due=Math.min(
Number(card.due),
new Date(year,num,0).getDate()
);

return month+"-"+String(due).padStart(2,"0");
}

function fCards(c){

const cards=list("finance_cards");

const totalLimit=cards.reduce(
(s,r)=>s+Number(r.limit||0),0
);

const totalUsed=fSum(
list("finance").filter(r=>
r.category==="Despesa"&&
r.paid===false&&
cards.some(x=>x.id===r.cardId)
)
);

const grid=el("div",undefined,"grid");

grid.append(
metric("Limite total",money(totalLimit),"#b59afa"),
metric("Comprometido",money(totalUsed),"#f47e91"),
metric("Disponível estimado",money(totalLimit-totalUsed),"#55d6a0"),
metric("Meus cartões",String(cards.length),"#69a8f5")
);

c.append(grid);

const old=cards.find(r=>r.id===editing);

const box=fCard(old?"Editar cartão":"Cadastrar cartão");

box.hidden=!old;

const addButton=btn("+ Novo cartão",()=>{

if(busy)return;

box.hidden=!box.hidden;

addButton.textContent=box.hidden
?"+ Novo cartão":"Fechar formulário";

});

addButton.style.width="100%";
addButton.style.marginBottom="15px";

c.append(addButton);

const a=fForm(box,"Salvar cartão",async()=>{

if(!title.value.trim()){
return alert("Informe o nome do cartão.");
}

const r={
...old,
id:old?.id||crypto.randomUUID(),
title:title.value.trim(),
limit:fNumber(limit.value),
closing:Number(close.value),
due:Number(due.value),
color:color.value
};

await fStore("finance_cards",r);

});

const f=a.form;

const title=fField(f,"Nome do cartão","text",old?.title);
title.required=true;

const limit=fAmount(f,"Limite total em R$",old?.limit);

const close=fField(f,"Dia de fechamento","number",old?.closing||1);

const due=fField(f,"Dia de vencimento","number",old?.due||10);

for(const i of [close,due]){
i.min="1";
i.max="31";
i.step="1";
i.required=true;
}

const color=fSelect(
f,"Cor do cartão",
["Roxo","Azul","Verde","Preto","Laranja","Rosa"],
old?.color||"Roxo"
);

a.finish();

f.append(btn("Cancelar",()=>{
editing=null;
render();
},"secondary"));

c.append(box);

const colors={
Roxo:"#b59afa",
Azul:"#69a8f5",
Verde:"#55d6a0",
Preto:"#adb9cd",
Laranja:"#f49a65",
Rosa:"#f47e91"
};

if(!cards.length){
c.append(el("p","Nenhum cartão cadastrado.","muted"));
}

for(const r of cards){

const card=fCard(r.title);

const accent=colors[r.color]||"#b59afa";

card.style.borderTop="4px solid "+accent;

const items=list("finance").filter(x=>
x.cardId===r.id&&x.category==="Despesa"
);

const used=fSum(items.filter(x=>x.paid===false));

const monthly=items.filter(x=>
x.date?.slice(0,7)===financeMonth
);

const invoice=fSum(monthly);

const pending=fSum(
monthly.filter(x=>x.paid===false)
);

const paid=fSum(
monthly.filter(x=>x.paid!==false)
);

const available=fNumber(Number(r.limit)-used);

const pct=r.limit?used/r.limit*100:0;

const value=el("div",money(available),"metric");

value.style.color=available>=0
?"#55d6a0":"#f47e91";

card.append(
el("small","Limite disponível estimado"),
value,
el("p","Limite total: "+money(r.limit)),
el("p","Comprometido: "+money(used))
);

const bar=progress(pct);

bar.firstChild.style.background=
pct>=100?"#f47e91":
pct>=80?"#f4ce70":accent;

card.append(
bar,
el("small",pct.toFixed(1)+"% do limite utilizado")
);

if(pct>=80){

const warning=el("p",
pct>=100
?"Atenção: limite atingido ou ultrapassado."
:"Atenção: mais de 80% do limite utilizado."
);

warning.style.color="#f4ce70";

card.append(warning);
}

card.append(
el("p","Fecha dia "+r.closing+" • Vence dia "+r.due)
);

const invoiceBox=el("div",undefined,"card");

invoiceBox.append(
el("h2","Fatura • "+fCreditMonth(financeMonth)),
el("div",money(invoice),"metric"),
el("p","Pago: "+money(paid)),
el("p","A pagar: "+money(pending))
);

const details=el("details");

details.append(el("summary","Visualizar compras da fatura"));

if(!monthly.length){
details.append(el("p","Nenhuma compra neste mês.","muted"));
}

for(const item of [...monthly].sort(
(a,b)=>a.date.localeCompare(b.date)
)){

const row=el("div",undefined,"entry");

row.append(
el("strong",item.title),
el("p",money(item.value)),
el("small",fCreditDate(item.date)+" • "+
(item.paid===false?"Pendente":"Pago"))
);

row.append(btn(
item.paid===false?"Marcar pago":"Reabrir",
async()=>{

if(busy)return;

const paid=item.paid===false;

await fStore("finance",{
...item,paid,done:paid
});

},"secondary"));

details.append(row);
}

invoiceBox.append(details);

if(pending>0){

invoiceBox.append(btn("Marcar fatura como paga",async()=>{

if(busy)return;

if(!confirm(
"Marcar "+money(pending)+
" em compras desta fatura como pagas?"
))return;

const next=list("finance").map(x=>
x.cardId===r.id&&
x.category==="Despesa"&&
x.date?.slice(0,7)===financeMonth
?{...x,paid:true,done:true}:x
);

if(await save("finance",next))render();

}));
}

card.append(invoiceBox);

const actions=el("div",undefined,"actions");

actions.append(btn("Editar cartão",()=>{

if(busy)return;

editing=r.id;
render();
window.scrollTo(0,0);

},"secondary"));

if(!items.length){

actions.append(fDelete("finance_cards",r));

}

card.append(actions);

c.append(card);
}

c.append(el("p",
"Os limites e faturas são estimados a partir dos lançamentos cadastrados. Não há integração direta com o banco.",
"muted"));
}

function fInstallments(c){

const all=list("finance").filter(r=>
r.batch&&r.category==="Despesa"
);

const pending=all.filter(r=>r.paid===false);

const grid=el("div",undefined,"grid");

grid.append(
metric("Total parcelado",money(fSum(all)),"#b59afa"),
metric("Restante a pagar",money(fSum(pending)),"#f47e91"),
metric("Parcelas pendentes",String(pending.length),"#f4ce70"),
metric("Parcelas pagas",String(all.length-pending.length),"#55d6a0")
);

c.append(grid);

const box=fCard("Nova compra parcelada");

box.hidden=true;

const addButton=btn("+ Nova compra parcelada",()=>{

if(busy)return;

box.hidden=!box.hidden;

addButton.textContent=box.hidden
?"+ Nova compra parcelada":"Fechar formulário";

});

addButton.style.width="100%";
addButton.style.marginBottom="15px";

c.append(addButton);

const a=fForm(box,"Gerar parcelas",async()=>{

const n=Number(count.value);
const cents=Math.round(Number(total.value)*100);

if(
!title.value.trim()||
!Number.isInteger(n)||
n<2||n>60||
cents<n||
!date.value
){
return alert("Preencha os dados corretamente.");
}

const linked=list("finance_cards").find(
r=>r.id===card.value
);

if(linked){

const used=fSum(list("finance").filter(r=>
r.cardId===linked.id&&
r.category==="Despesa"&&
r.paid===false
));

if(used+cents/100>Number(linked.limit)){

if(!confirm(
"A compra supera o limite estimado do cartão. Deseja continuar?"
))return;

}
}

const batch=crypto.randomUUID();

const additions=Array.from({length:n},(_,i)=>({

id:crypto.randomUUID(),
batch,

title:title.value.trim()+" ("+(i+1)+"/"+n+")",

category:"Despesa",
group:group.value,

date:fDate(date.value,i),

value:(Math.floor(cents/n)+(i<cents%n?1:0))/100,

cardId:card.value,
payment:card.value?"Crédito":"Outros",

paid:false,
done:false,

frequency:"Variável",

installment:i+1,
installments:n,

notes:"Compra parcelada"

}));

if(!confirm(
"Gerar "+n+" parcelas no total de "+money(cents/100)+"?"
))return;

if(await save("finance",[
...list("finance"),...additions
]))render();

});

const f=a.form;

const title=fField(f,"Descrição","text","");
title.required=true;

const total=fAmount(f,"Valor total da compra","");

const count=fField(f,"Quantidade de parcelas","number",2);

count.min="2";
count.max="60";
count.step="1";
count.required=true;

const purchase=fField(f,"Data da compra","date",dateKey());

const date=fField(f,"Primeiro vencimento","date",dateKey());

date.required=true;

const group=fSelect(f,"Categoria",expenseGroups,"Compras");

const card=fCardSelect(f);

const suggestion=el("p","","muted");

f.append(suggestion);

function suggest(){

const linked=list("finance_cards").find(
r=>r.id===card.value
);

if(!linked||!purchase.value){

suggestion.textContent="";
return;

}

const estimated=fCardDueDate(linked,purchase.value);

date.value=estimated;

suggestion.textContent=
"Vencimento sugerido: "+fCreditDate(estimated)+
". Confira com a fatura do banco.";

preview();

}

const simulation=el("div");

f.append(simulation);

function preview(){

simulation.replaceChildren();

const n=Number(count.value);

const cents=Math.round(Number(total.value)*100);

if(
!Number.isInteger(n)||
n<2||n>60||
cents<n||
!date.value
)return;

const details=el("details");

details.open=true;

details.append(el("summary","Prévia das parcelas"));

for(let i=0;i<n;i++){

const value=(Math.floor(cents/n)+(i<cents%n?1:0))/100;

const row=el("div",undefined,"row");

row.style.padding="8px 0";

row.append(
el("small",(i+1)+"/"+n+" • "+fCreditDate(fDate(date.value,i))),
el("strong",money(value))
);

details.append(row);
}

simulation.append(details);

}

total.oninput=preview;
count.oninput=preview;
date.onchange=preview;
purchase.onchange=suggest;
card.onchange=suggest;

a.finish();

c.append(box);

const history=fCard("Compras parceladas");

const groups=[...new Set(all.map(r=>r.batch))];

if(!groups.length){

history.append(el("p",
"Nenhuma compra parcelada.",
"muted"));

}

for(const batch of groups){

const items=all.filter(r=>r.batch===batch)
.sort((a,b)=>a.date.localeCompare(b.date));

const paid=items.filter(r=>r.paid!==false);

const remaining=items.filter(r=>r.paid===false);

const totalValue=fSum(items);

const entry=el("div",undefined,"entry");

entry.append(
el("h2",items[0].title.replace(/ \(\d+\/\d+\)$/,"")),
el("p","Valor total: "+money(totalValue)),
el("p","Restante: "+money(fSum(remaining))),
el("small",paid.length+" de "+items.length+" parcelas pagas"),
progress(paid.length/items.length*100)
);

const linked=list("finance_cards").find(
r=>r.id===items[0].cardId
);

if(linked){

entry.append(el("p","Cartão: "+linked.title,"muted"));

}

if(remaining.length){

entry.append(el("p",
"Próximo vencimento: "+
fCreditDate(remaining[0].date)+
" • "+money(remaining[0].value)
));

}

const details=el("details");

details.append(el("summary","Visualizar todas as parcelas"));

for(const r of items){

const row=el("div",undefined,"entry");

const status=el("small",
r.paid!==false?"Pago":
r.date<dateKey()?"Vencido":"Pendente"
);

status.style.color=
r.paid!==false?"#55d6a0":
r.date<dateKey()?"#f47e91":"#f4ce70";

row.append(
el("strong",r.title),
el("p",fCreditDate(r.date)+" • "+money(r.value)),
status
);

const actions=el("div",undefined,"actions");

actions.append(btn(
r.paid===false?"Marcar pago":"Reabrir",
async()=>{

if(busy)return;

const paid=r.paid===false;

await fStore("finance",{
...r,paid,done:paid
});

},"secondary"));

row.append(actions);

details.append(row);
}

entry.append(details);

if(remaining.length){

entry.append(btn("Excluir parcelas pendentes",async()=>{

if(busy)return;

if(!confirm(
"Excluir apenas as parcelas pendentes desta compra?"
))return;

const next=list("finance").filter(r=>
r.batch!==batch||r.paid!==false
);

if(await save("finance",next))render();

},"danger"));

}

history.append(entry);
}

c.append(history);
}

// FIM DO FINANCE-CREDIT 1.2.3
