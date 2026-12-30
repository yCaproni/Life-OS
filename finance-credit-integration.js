function ivMonthLabel(month){
return new Date(month+"-01T12:00:00")
.toLocaleDateString("pt-BR",{
month:"long",
year:"numeric"
});
}

function ivDueDate(card,month){
const [y,m]=month.split("-").map(Number);
const day=Math.min(
Number(card.due),
new Date(y,m,0).getDate()
);
return month+"-"+String(day).padStart(2,"0");
}

function ivClosingDate(card,month){
const closingMonth=
Number(card.closing)>=Number(card.due)
?fMonth(month,-1):month;

const [y,m]=closingMonth.split("-").map(Number);

const day=Math.min(
Number(card.closing),
new Date(y,m,0).getDate()
);

return closingMonth+"-"+String(day).padStart(2,"0");
}

function ivMetricGrid(cards){

const limit=cards.reduce(
(s,r)=>s+Number(r.limit||0),0
);

const used=cards.reduce(
(s,r)=>s+ivUsed(r.id),0
);

const pending=cards.reduce(
(s,r)=>s+ivSummary(r.id,financeMonth).pending,0
);

const g=el("div",undefined,"grid");

g.append(
metric("Limite total",money(limit),"#b59afa"),
metric("Limite comprometido",money(used),"#f47e91"),
metric("Limite disponível",money(limit-used),"#55d6a0"),
metric("Faturas a pagar no mês",money(pending),"#f4ce70")
);

return g;

}

function ivCardForm(c){

const old=list("finance_cards")
.find(r=>r.id===editing);

const box=fCard(
old?"Editar cartão":"Cadastrar cartão"
);

box.hidden=!old;

const add=btn(
old?"Fechar formulário":"+ Novo cartão",
()=>{

if(busy)return;

box.hidden=!box.hidden;

add.textContent=box.hidden
?"+ Novo cartão":"Fechar formulário";

});

add.style.marginBottom="15px";

c.append(add);

const a=fForm(box,"Salvar cartão",async()=>{

if(!title.value.trim()){
return alert("Informe o nome do cartão.");
}

const r={
...old,
id:old?.id||crypto.randomUUID(),
title:title.value.trim(),
limit:fNumber(limit.value),
closing:Number(closing.value),
due:Number(due.value),
color:color.value
};

if(old&&r.limit<ivUsed(old.id)){

if(!confirm(
"O limite informado é inferior ao valor comprometido. Continuar?"
))return;

}

await fStore("finance_cards",r);

});

const f=a.form;

const title=fField(
f,"Nome do cartão","text",old?.title
);

title.required=true;

const limit=fAmount(
f,"Limite total em R$",old?.limit
);

const closing=fField(
f,"Dia de fechamento","number",
old?.closing||5
);

const due=fField(
f,"Dia de vencimento","number",
old?.due||10
);

for(const i of [closing,due]){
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

if(busy)return;

editing=null;
render();

},"secondary"));

c.append(box);

}

function ivCardPanel(c,card){

const colors={
Roxo:"#b59afa",
Azul:"#69a8f5",
Verde:"#55d6a0",
Preto:"#adb9cd",
Laranja:"#f49a65",
Rosa:"#f47e91"
};

const accent=colors[card.color]||"#b59afa";

const box=fCard(card.title);

box.style.borderTop="4px solid "+accent;

const used=ivUsed(card.id);

const available=fNumber(
Number(card.limit)-used
);

const pct=card.limit
?used/card.limit*100:0;

const value=el(
"div",money(available),"metric"
);

value.style.color=available<0
?"#f47e91":"#55d6a0";

value.style.fontSize="30px";

box.append(
el("small","Limite disponível estimado"),
value,
el("p","Limite total: "+money(card.limit)),
el("p","Comprometido: "+money(used))
);

const bar=progress(pct);

bar.firstChild.style.background=
pct>=100?"#f47e91":
pct>=80?"#f4ce70":accent;

box.append(
bar,
el("small",pct.toFixed(1)+"% utilizado")
);

if(pct>=80){

const warning=el("p",
pct>=100
?"Limite atingido ou ultrapassado."
:"Atenção: utilização elevada do limite."
);

warning.style.color="#f4ce70";

box.append(warning);

}

const invoice=ivSummary(
card.id,financeMonth
);

const invoiceBox=fCard(
"Fatura de "+ivMonthLabel(financeMonth)
);

const invoiceGrid=el(
"div",undefined,"grid"
);

invoiceGrid.append(
metric("Total da fatura",money(invoice.total),"#b59afa"),
metric("Valor pago",money(invoice.paid),"#55d6a0"),
metric("Restante a pagar",money(invoice.pending),"#f47e91")
);

invoiceBox.append(invoiceGrid);

invoiceBox.append(
el("p","Fechamento estimado: "+
dateBR(ivClosingDate(card,financeMonth))),
el("p","Vencimento estimado: "+
dateBR(ivDueDate(card,financeMonth)))
);

let status="Sem movimentações";

if(invoice.total>0){

if(invoice.pending<=0){
status="Paga";
}else if(ivDueDate(card,financeMonth)<dateKey()){
status="Vencida";
}else if(invoice.paid>0){
status="Parcialmente paga";
}else{
status="Pendente";
}

}

const state=el("strong",status);

state.style.color=
status==="Paga"?"#55d6a0":
status==="Vencida"?"#f47e91":"#f4ce70";

invoiceBox.append(state);

if(invoice.total>0){

invoiceBox.append(
progress(invoice.paid/invoice.total*100)
);

}

const details=el("details");

details.append(
el("summary","Visualizar compras da fatura")
);

if(!invoice.items.length){

details.append(el("p",
"Nenhuma compra neste mês.","muted"));

}

for(const r of [...invoice.items].sort(
(a,b)=>a.date.localeCompare(b.date)
)){

const entry=el("div",undefined,"entry");

const remaining=ivRemaining(r);

const paid=fNumber(
Number(r.value)-remaining
);

const row=el("div",undefined,"row");

row.append(
el("strong",r.title),
el("strong",money(r.value))
);

entry.append(
row,
el("small",dateBR(r.date)+" • "+
(r.group||"Outros")),
el("p","Pago: "+money(paid)),
el("p","Restante: "+money(remaining))
);

details.append(entry);

}

invoiceBox.append(details);

if(invoice.pending>0){

const payment=el("details");

payment.append(
el("summary","Registrar pagamento da fatura")
);

ivPaymentForm(
payment,card,financeMonth
);

invoiceBox.append(payment);

}

const history=el("details");

history.append(
el("summary","Histórico de pagamentos")
);

ivHistory(history,card.id,financeMonth);

invoiceBox.append(history);

box.append(invoiceBox);

const future=fCard("Próximas faturas");

for(let i=1;i<=6;i++){

const month=fMonth(financeMonth,i);

const next=ivSummary(card.id,month);

const row=el("div",undefined,"row");

row.style.padding="9px 0";

row.append(
el("strong",ivMonthLabel(month)),
el("small",money(next.pending))
);

future.append(row);

}

future.append(el("small",
"Valores pendentes de compras já cadastradas."
));

box.append(future);

const actions=el("div",undefined,"actions");

actions.append(btn("Editar cartão",()=>{

if(busy)return;

editing=card.id;
render();
window.scrollTo(0,0);

},"secondary"));

const linked=list("finance").some(
r=>r.cardId===card.id
);

const payments=ivPayments().some(
r=>r.cardId===card.id
);

if(!linked&&!payments){

actions.append(
fDelete("finance_cards",card)
);

}

box.append(actions);

c.append(box);

}

fCards=function(c){

const cards=list("finance_cards");

c.append(ivMetricGrid(cards));

ivCardForm(c);

if(!cards.length){

c.append(el("p",
"Nenhum cartão cadastrado.","muted"));

}

for(const card of cards){

ivCardPanel(c,card);

}

const info=fCard("Como funciona");

info.append(
el("p",
"As compras comprometem o limite do cartão."
),
el("p",
"Os pagamentos registrados reduzem o saldo da conta utilizada e liberam o limite estimado."
),
el("p",
"O pagamento da fatura não é cadastrado como uma nova despesa."
),
el("small",
"Controle manual. Não realiza pagamentos bancários nem consulta faturas reais."
)
);

c.append(info);

};

// FIM DO FINANCE-CREDIT-INTEGRATION 2.2
