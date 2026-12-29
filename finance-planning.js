function fReserve(c){

const balance=fReserveBalance();
const goal=Number(list("finance_reserve_goal")[0]?.value||0);
const pct=goal>0?balance/goal*100:0;

const grid=el("div",undefined,"grid");

grid.append(
metric("Reserva atual",money(balance),"#55d6a0"),
metric("Minha meta",money(goal),"#b59afa"),
metric("Meta atingida",pct.toFixed(1)+"%","#69a8f5"),
metric("Quanto falta",money(Math.max(0,goal-balance)),"#f4ce70")
);

c.append(grid);

const target=fCard("Evolução da reserva");

target.append(progress(pct));

target.append(el("p",
goal>0
?money(balance)+" de "+money(goal)
:"Configure sua meta financeira."
));

if(goal>0&&balance>=goal){

const success=el("p","Parabéns! Sua meta foi atingida.");
success.style.color="#55d6a0";
target.append(success);

}

const goalForm=fForm(target,"Salvar meta",async()=>{

if(await save("finance_reserve_goal",[
{value:fNumber(input.value)}
]))render();

});

const input=fAmount(
goalForm.form,"Meta da reserva em R$",goal||""
);

goalForm.finish();

c.append(target);

const box=fCard("Movimentar reserva");

box.hidden=true;

const addButton=btn("+ Nova movimentação",()=>{

if(busy)return;

box.hidden=!box.hidden;

addButton.textContent=box.hidden
?"+ Nova movimentação":"Fechar formulário";

});

addButton.style.width="100%";
addButton.style.marginBottom="15px";

c.append(addButton);

const a=fForm(box,"Registrar movimentação",async()=>{

if(!title.value.trim()){
return alert("Informe uma descrição.");
}

if(date.value>dateKey()){
return alert("Registre apenas movimentações já realizadas.");
}

if(type.value==="Resgate"&&
Number(value.value)>fReserveBalance()){
return alert("O resgate supera o saldo da reserva.");
}

const r={
id:crypto.randomUUID(),
title:title.value.trim(),
type:type.value,
value:fNumber(value.value),
date:date.value
};

await fStore("finance_reserve",r);

});

const f=a.form;

const title=fField(
f,"Descrição","text",""
);

title.required=true;

const type=fSelect(
f,"Tipo",["Aporte","Resgate"],"Aporte"
);

const value=fAmount(f,"Valor em R$");

const date=fField(
f,"Data","date",dateKey()
);

date.required=true;
date.max=dateKey();

a.finish();

c.append(box);

const history=fCard("Histórico da reserva");

const items=[...list("finance_reserve")]
.sort((a,b)=>b.date.localeCompare(a.date));

if(!items.length){

history.append(el("p",
"Nenhuma movimentação registrada.",
"muted"));

}

for(const r of items){

const entry=el("div",undefined,"entry");

const row=el("div",undefined,"row");

const amount=el("strong",
(r.type==="Resgate"?"− ":"+ ")+money(r.value)
);

amount.style.color=r.type==="Resgate"
?"#f47e91":"#55d6a0";

row.append(el("strong",r.title),amount);

entry.append(
row,
el("p",
r.type+" • "+fCreditDate(r.date),
"muted")
);

entry.append(btn("Excluir",async()=>{

if(busy)return;

const next=list("finance_reserve")
.filter(x=>x.id!==r.id);

const remaining=next.reduce(
(s,x)=>s+(x.type==="Resgate"?-1:1)*
Number(x.value||0),0
);

if(remaining< -0.001){
return alert("A exclusão deixaria a reserva negativa.");
}

if(!confirm("Excluir esta movimentação?"))return;

if(await save("finance_reserve",next)){
render();
}

},"danger"));

history.append(entry);

}

c.append(history);

const info=fCard("Como funciona a reserva");

info.append(el("p",
"A reserva é acompanhada separadamente do caixa mensal. Aportes e resgates não alteram automaticamente os lançamentos financeiros.",
"muted"));

c.append(info);

}

function fSimulator(c){

const box=fCard("Posso realizar esta compra?");

box.append(el("p",
"Compare o pagamento à vista e parcelado antes de tomar uma decisão.",
"muted"));

const total=fAmount(
box,"Preço à vista em R$",300
);

const count=fField(
box,"Quantidade de parcelas","number",1
);

count.min="1";
count.max="60";
count.step="1";

const interest=fField(
box,"Juros mensais (%)","number",0
);

interest.min="0";
interest.max="100";
interest.step="0.01";

const first=fField(
box,"Primeiro vencimento","date",dateKey()
);

const group=fSelect(
box,"Categoria",expenseGroups,"Compras"
);

const card=fCardSelect(box);

const result=el("div");

box.append(result);

function calculate(){

result.replaceChildren();

const principal=Number(total.value);
const n=Number(count.value);
const rate=Number(interest.value)/100;

if(
!Number.isFinite(principal)||
principal<=0||
!Number.isInteger(n)||
n<1||n>60||
!Number.isFinite(rate)||
rate<0||rate>1||
!first.value
){

result.append(el("p",
"Preencha os valores corretamente."
));

return;

}

let payment=principal/n;

if(rate>0){

payment=principal*rate/
(1-Math.pow(1+rate,-n));

}

const cents=Math.round(payment*n*100);

const totalPaid=cents/100;

if(!Number.isSafeInteger(cents)||cents<n){

result.append(el("p","Valor inválido."));

return;

}

const extra=fNumber(totalPaid-principal);

const base=Math.floor(cents/n);

const remainder=cents%n;

const summary=el("div",undefined,"grid");

summary.append(
metric("Preço à vista",money(principal),"#55d6a0"),
metric("Parcela aproximada",money(payment),"#b59afa"),
metric("Total parcelado",money(totalPaid),"#69a8f5"),
metric("Juros totais",money(extra),"#f47e91")
);

result.append(summary);

let warning=false;
let unknown=false;

const current=dateKey().slice(0,7);

const linked=list("finance_cards")
.find(r=>r.id===card.value);

if(linked){

const used=fSum(list("finance").filter(r=>
r.cardId===linked.id&&
r.category==="Despesa"&&
r.paid===false
));

const available=Number(linked.limit)-used;

const credit=fCard("Limite do cartão");

credit.append(
el("p","Disponível estimado: "+money(available)),
el("p","Compra simulada: "+money(totalPaid)),
el("p","Limite após compra: "+
money(available-totalPaid))
);

if(totalPaid>available){

warning=true;

const text=el("p",
"A compra supera o limite estimado do cartão."
);

text.style.color="#f47e91";

credit.append(text);

}

result.append(credit);

}

const impact=fCard("Impacto no orçamento");

for(let i=0;i<n;i++){

const date=fDate(first.value,i);
const month=date.slice(0,7);

const part=(base+(i<remainder?1:0))/100;

const plan=fPlan(month);
const budget=fBudget(month);

const entry=el("div",undefined,"entry");

entry.append(
el("strong",
fCreditMonth(month)+" • "+(i+1)+"/"+n
),
el("p","Parcela: "+money(part))
);

if(!budget.month){

unknown=true;

const text=el("p",
"Orçamento deste mês ainda não configurado."
);

text.style.color="#f4ce70";

entry.append(text);

}else{

const left=fNumber(plan.available-part);

const value=el("strong",
"Disponível previsto após compra: "+money(left)
);

value.style.color=left>=0
?"#55d6a0":"#f47e91";

entry.append(value);

if(left<0){

warning=true;

entry.append(el("p",
"Esta parcela ultrapassa o orçamento."
));

}

if(month===current&&plan.safe<part){

warning=true;

const text=el("p",
"As receitas já recebidas não cobrem esta compra e os compromissos previstos."
);

text.style.color="#f4ce70";

entry.append(text);

}else if(month>current){

entry.append(el("small",
"Previsão futura: depende do recebimento das receitas."
));

}

const limit=budget.limits?.[group.value];

if(limit!==undefined){

const used=fSum(fItems(month).filter(r=>
r.category==="Despesa"&&
(r.group||"Outros")===group.value
));

if(used+part>limit){

warning=true;

const text=el("p",
"Limite da categoria excedido em "+
money(used+part-limit)
);

text.style.color="#f47e91";

entry.append(text);

}

}

}

impact.append(entry);

}

const status=fCard(
warning
?"Atenção: compra compromete o planejamento"
:unknown
?"Faltam informações para avaliar a compra"
:"Compra cabe na previsão cadastrada"
);

status.style.borderTop="4px solid "+
(warning?"#f47e91":unknown?"#f4ce70":"#55d6a0");

status.append(el("p",
warning
?"Revise os valores antes de assumir este compromisso."
:unknown
?"Configure os orçamentos dos meses envolvidos."
:"Os valores informados indicam que a compra cabe no orçamento previsto.",
"muted"));

result.prepend(status);

result.append(impact);

const comparison=fCard("À vista ou parcelado?");

const cashPlan=fPlan(current);
const cashBudget=fBudget(current);

comparison.append(
el("p","Pagamento à vista: "+money(principal)),
el("p","Pagamento parcelado: "+money(totalPaid)),
el("p","Custo adicional: "+money(extra))
);

if(cashBudget.month){

const cashLeft=fNumber(cashPlan.safe-principal);

const text=el("p",
"Disponível estimado após pagamento à vista: "+
money(cashLeft)
);

text.style.color=cashLeft>=0
?"#55d6a0":"#f47e91";

comparison.append(text);

}else{

comparison.append(el("small",
"Configure o orçamento atual para avaliar o pagamento à vista."
));

}

result.append(comparison);

result.append(el("p",
"Simulação com parcelas fixas e juros compostos. Não inclui tarifas, seguros ou outros encargos. Não consulta saldo bancário nem limite real.",
"muted"));

}

for(const field of [
total,count,interest,first,group,card
]){

field.addEventListener("input",calculate);
field.addEventListener("change",calculate);

}

c.append(box);

calculate();

}

// FIM DO FINANCE-PLANNING 1.2.3
