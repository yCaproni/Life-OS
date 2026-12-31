function v3Card(title){
return fCard(title);
}

function v3MonthName(month){
return new Date(month+"-01T12:00:00")
.toLocaleDateString("pt-BR",{
month:"long",year:"numeric"
});
}

function v3Period(c){
const box=v3Card("Período de referência");
const input=fField(box,"Mês","month",financeMonth);
input.onchange=()=>{
if(busy||!input.value)return;
financeMonth=input.value;
render();
};
c.append(box);
}

function v3Due(r){
return r.debtDueDate||r.date;
}

function v3Calendar(c){

c.append(
el("h1","Calendário financeiro"),
el("p","Acompanhe pagamentos e recebimentos.","muted")
);

v3Period(c);

const items=list("finance").filter(r=>
v3Due(r)?.slice(0,7)===financeMonth
);

const box=v3Card(v3MonthName(financeMonth));

const grid=el("div");
grid.style.display="grid";
grid.style.gridTemplateColumns="repeat(7,minmax(0,1fr))";
grid.style.gap="5px";

for(const name of ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"]){
const label=el("small",name);
label.style.textAlign="center";
grid.append(label);
}

const [year,month]=financeMonth.split("-").map(Number);
const first=new Date(year,month-1,1).getDay();
const days=new Date(year,month,0).getDate();

for(let i=0;i<first;i++){
grid.append(el("div"));
}

const selected=el("div",undefined,"card");

function show(date){

selected.replaceChildren(
el("h2","Movimentações de "+dateBR(date))
);

const rows=items.filter(r=>v3Due(r)===date);

if(!rows.length){
selected.append(el("p","Nenhuma movimentação.","muted"));
}

for(const r of rows){

const entry=el("div",undefined,"entry");

const value=el("strong",money(r.value));

value.style.color=r.category==="Receita"
?"#55d6a0":"#f47e91";

const row=el("div",undefined,"row");

row.append(el("strong",r.title),value);

entry.append(
row,
el("small",r.category+" • "+
(r.category==="Despesa"
?ivOutstanding(r)>0?"Pendente":"Realizado"
:r.paid===false?"Pendente":"Recebido"))
);

selected.append(entry);

}

}

for(let d=1;d<=days;d++){

const date=financeMonth+"-"+String(d).padStart(2,"0");

const rows=items.filter(r=>v3Due(r)===date);

const b=btn("",()=>show(date),"secondary");

b.style.minHeight="75px";
b.style.padding="6px";
b.style.background="#151a23";

if(date===dateKey()){
b.style.border="2px solid #b59afa";
}

b.append(el("strong",String(d)));

if(rows.length){

const income=fSum(rows.filter(r=>r.category==="Receita"));
const expense=fSum(rows.filter(r=>r.category==="Despesa"));

if(income){
const t=el("div","+"+money(income),"muted");
t.style.color="#55d6a0";
t.style.overflowWrap="anywhere";
b.append(t);
}

if(expense){
const t=el("div","−"+money(expense),"muted");
t.style.color="#f47e91";
t.style.overflowWrap="anywhere";
b.append(t);
}

}

grid.append(b);

}

box.append(grid);
c.append(box,selected);

show(
dateKey().slice(0,7)===financeMonth
?dateKey():financeMonth+"-01"
);

const upcoming=v3Card("Compromissos pendentes");

const pending=items.filter(r=>
r.category==="Despesa"&&ivOutstanding(r)>0
).sort((a,b)=>v3Due(a).localeCompare(v3Due(b)));

for(const r of pending){

const entry=el("div",undefined,"entry");

entry.append(
el("strong",r.title),
el("p",money(ivOutstanding(r))),
el("small",dateBR(v3Due(r)))
);

upcoming.append(entry);

}

if(!pending.length){
upcoming.append(el("p","Nenhum compromisso pendente.","muted"));
}

c.append(upcoming);

}

function v3Monthly(month){

const items=list("finance").filter(r=>
v3Due(r)?.slice(0,7)===month
);

const income=fSum(items.filter(r=>
r.category==="Receita"&&!fcRestricted(r)
));

const expense=fSum(items.filter(r=>
r.category==="Despesa"&&!fcRestricted(r)
));

const benefitExpense=fSum(items.filter(r=>
r.category==="Despesa"&&fcRestricted(r)
));

const pending=fNumber(items.reduce(
(s,r)=>s+ivOutstanding(r),0
));

return {
income,
expense,
benefitExpense,
pending,
result:fNumber(income-expense),
items
};

}

function v3Reports(c){

c.append(
el("h1","Relatórios financeiros"),
el("p","Entenda para onde vai seu dinheiro.","muted")
);

v3Period(c);

const p=v3Monthly(financeMonth);

const g=el("div",undefined,"grid");

g.append(
metric("Receitas registradas",money(p.income),"#55d6a0"),
metric("Despesas registradas",money(p.expense),"#f47e91"),
metric("Resultado do mês",money(p.result),p.result<0?"#f47e91":"#55d6a0"),
metric("Compromissos pendentes",money(p.pending),"#f4ce70")
);

c.append(g);

const categories=v3Card("Despesas por categoria");

const groups=new Map();

for(const r of p.items){

if(r.category!=="Despesa"||fcRestricted(r))continue;

const name=r.group||"Outros";

groups.set(name,(groups.get(name)||0)+Number(r.value||0));

}

for(const [name,value] of [...groups].sort((a,b)=>b[1]-a[1])){

const pct=p.expense?value/p.expense*100:0;

const row=el("div",undefined,"row");

row.append(
el("strong",name),
el("small",money(value)+" • "+pct.toFixed(1)+"%")
);

categories.append(row,progress(pct));

}

if(!groups.size){
categories.append(el("p","Nenhuma despesa registrada.","muted"));
}

c.append(categories);

const annual=v3Card("Evolução dos últimos 12 meses");

const months=Array.from({length:12},(_,i)=>{
const month=fMonth(financeMonth,i-11);
return {month,...v3Monthly(month)};
});

const max=Math.max(1,...months.map(r=>Math.max(r.income,r.expense)));

for(const r of months){

const entry=el("div",undefined,"entry");

entry.append(el("strong",v3MonthName(r.month)));

const incomeBar=progress(r.income/max*100);
incomeBar.firstChild.style.background="#55d6a0";

const expenseBar=progress(r.expense/max*100);
expenseBar.firstChild.style.background="#f47e91";

entry.append(
el("small","Receitas: "+money(r.income)),
incomeBar,
el("small","Despesas: "+money(r.expense)),
expenseBar,
el("p","Resultado: "+money(r.result))
);

annual.append(entry);

}

annual.append(el("small",
"Valores registrados por competência, incluindo compromissos pendentes. Não representam o extrato bancário."
));

c.append(annual);

const assets=v3Card("Recursos e compromissos");

const totals=acTotals();

const cardDebt=fNumber(
list("finance_cards").reduce(
(s,r)=>s+ivUsed(r.id),0
)
);

const debt=fSum(
list("finance").filter(r=>r.debtId&&r.paid===false)
);

assets.append(
el("p","Dinheiro disponível: "+money(totals.available)),
el("p","Investimentos cadastrados: "+money(totals.investments)),
el("p","Benefícios restritos: "+money(totals.benefits)),
el("p","Reserva registrada separadamente: "+money(fReserveBalance())),
el("p","Compromissos com cartões: "+money(cardDebt)),
el("p","Parcelas de dívidas a pagar: "+money(debt)),
el("small","Indicadores separados para evitar dupla contagem. Não constituem cálculo completo do patrimônio líquido.")
);

c.append(assets);

}

function v3Goals(c){

c.append(
el("h1","Metas financeiras"),
el("p","Planeje suas conquistas.","muted")
);

const goals=list("finance_goals");

const g=el("div",undefined,"grid");

g.append(
metric("Total das metas",money(goals.reduce((s,r)=>s+Number(r.target),0)),"#b59afa"),
metric("Valor acumulado",money(goals.reduce((s,r)=>s+Number(r.saved),0)),"#55d6a0"),
metric("Metas concluídas",String(goals.filter(r=>r.saved>=r.target).length),"#69a8f5")
);

c.append(g);

const box=v3Card("Nova meta");

const a=fForm(box,"Criar meta",async()=>{

if(!title.value.trim())return alert("Informe um nome.");

const targetValue=Number(target.value);
const savedValue=Number(saved.value);

if(!Number.isFinite(targetValue)||targetValue<=0||
!Number.isFinite(savedValue)||savedValue<0){
return alert("Confira os valores.");
}

const record={
id:crypto.randomUUID(),
title:title.value.trim(),
target:fNumber(targetValue),
saved:fNumber(savedValue),
date:date.value
};

if(await save("finance_goals",[...goals,record])){
render();
}

});

const f=a.form;

const title=fField(f,"Nome da meta","text","");
title.required=true;

const target=fAmount(f,"Valor desejado");

const saved=fField(f,"Valor já reservado","number",0);
saved.min="0";
saved.required=true;

const date=fField(f,"Prazo desejado","date","");

a.finish();

c.append(box);

for(const r of goals){

const card=v3Card(r.title);

const pct=r.target>0?r.saved/r.target*100:0;

card.append(
el("div",money(r.saved)+" / "+money(r.target),"metric"),
progress(pct),
el("p",pct.toFixed(1)+"% alcançado"),
el("p","Faltam "+money(Math.max(0,r.target-r.saved)))
);

if(r.date){

const days=Math.max(0,fcDays(dateKey(),r.date));

card.append(el("small","Prazo: "+dateBR(r.date)));

if(days>0&&r.saved<r.target){
card.append(el("p",
"Economia mensal aproximada: "+
money((r.target-r.saved)/Math.max(1,days/30.44))
));
}

}

const value=fField(card,"Atualizar valor acumulado","number",r.saved);

value.min="0";

card.append(btn("Atualizar meta",async()=>{

const n=Number(value.value);

if(!Number.isFinite(n)||n<0)return;

if(await save("finance_goals",goals.map(x=>
x.id===r.id?{...x,saved:fNumber(n)}:x
)))render();

}));

card.append(btn("Excluir meta",async()=>{

if(!confirm("Excluir esta meta?"))return;

if(await save("finance_goals",goals.filter(x=>x.id!==r.id))){
render();
}

},"danger"));

c.append(card);

}

c.append(el("p",
"As metas são controles de progresso. Atualizá-las não movimenta dinheiro nas contas bancárias.",
"muted"));

}

function v3Closing(c){

c.append(
el("h1","Fechamento mensal"),
el("p","Compare o orçamento com seus registros.","muted")
);

v3Period(c);

const plan=fPlan(financeMonth);
const actual=v3Monthly(financeMonth);
const budget=fBudget(financeMonth);

const box=v3Card("Resumo do mês");

const rows=[
["Receita prevista",plan.plannedIncome],
["Receita registrada",actual.income],
["Despesas registradas",actual.expense],
["Contas fixas adicionais previstas",plan.fixedExtra],
["Economia planejada",plan.saving],
["Compromissos pendentes",actual.pending],
["Resultado registrado",actual.result]
];

for(const [name,value] of rows){

const row=el("div",undefined,"row");

row.style.padding="10px 0";

row.append(
el("span",name),
el("strong",money(value))
);

box.append(row);

}

c.append(box);

const limits=v3Card("Orçamento por categoria");

for(const [name,max] of Object.entries(budget.limits||{})){

const used=fSum(actual.items.filter(r=>
r.category==="Despesa"&&r.group===name&&!fcRestricted(r)
));

const row=el("div",undefined,"row");

row.append(
el("strong",name),
el("small",money(used)+" / "+money(max))
);

const bar=progress(max>0?used/max*100:used>0?100:0);

bar.firstChild.style.background=used>max
?"#f47e91":"#55d6a0";

limits.append(row,bar);

}

if(!Object.keys(budget.limits||{}).length){
limits.append(el("p","Nenhum limite por categoria configurado.","muted"));
}

c.append(limits);

const close=v3Card("Registrar fechamento");

close.append(el("p",
"Salve um retrato dos indicadores deste mês para comparação futura. Os lançamentos continuarão editáveis."
));

close.append(btn("Salvar fechamento",async()=>{

if(!confirm("Salvar resumo de "+v3MonthName(financeMonth)+"?"))return;

const record={
month:financeMonth,
savedAt:new Date().toISOString(),
income:actual.income,
expense:actual.expense,
result:actual.result,
pending:actual.pending,
plannedIncome:plan.plannedIncome,
saving:plan.saving
};

const next=[
...list("finance_closings").filter(r=>r.month!==financeMonth),
record
];

if(await save("finance_closings",next))render();

}));

c.append(close);

const history=v3Card("Fechamentos anteriores");

for(const r of [...list("finance_closings")].sort((a,b)=>b.month.localeCompare(a.month))){

const entry=el("div",undefined,"entry");

entry.append(
el("strong",v3MonthName(r.month)),
el("p","Receitas: "+money(r.income)),
el("p","Despesas: "+money(r.expense)),
el("p","Resultado: "+money(r.result)),
el("small","Pendências: "+money(r.pending))
);

history.append(entry);

}

if(!list("finance_closings").length){
history.append(el("p","Nenhum fechamento salvo.","muted"));
}

c.append(history);

}

// FIM DO FINANCE-COMPLETE 3.0
