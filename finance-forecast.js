function fcSettings(){
return list("finance_forecast_settings")[0]||{};
}

function fcShift(date,n){
const d=new Date(date+"T12:00:00");
d.setDate(d.getDate()+n);
return dateKey(d);
}

function fcDays(start,end){
return Math.round(
(Date.parse(end+"T00:00:00Z")-
Date.parse(start+"T00:00:00Z"))/86400000
);
}

function fcRestricted(r){
const account=acAccounts().find(
a=>a.id===r.accountId
);

return account?.type==="Benefício"||
account?.type==="Investimento";
}

function fcDue(r){
return r.debtDueDate||r.date;
}

function fcPending(){
return list("finance").filter(r=>
r.category==="Despesa"&&
ivOutstanding(r)>0
);
}

function fcCalculate(){

const settings=fcSettings();
const today=dateKey();
const nextSalary=settings.nextSalary||"";

const totals=acTotals();

const valid=Boolean(
nextSalary&&nextSalary>today
);

const days=valid
?fcDays(today,nextSalary):0;

const margin=Math.max(
0,Number(settings.margin||0)
);

const dailyEssential=Math.max(
0,Number(settings.dailyEssential||0)
);

const pending=fcPending().filter(r=>
!fcRestricted(r)&&
valid&&
fcDue(r)<=nextSalary
);

const commitments=fNumber(
pending.reduce(
(s,r)=>s+ivOutstanding(r),0
)
);

const essential=fNumber(
dailyEssential*days
);

const available=fNumber(
totals.available-
commitments-
margin-
essential
);

return {
today,
nextSalary,
valid,
days,
margin,
dailyEssential,
essential,
commitments,
available,
pending,
cash:totals.available,
benefits:totals.benefits,
daily:days>0
?Math.max(0,available)/days:0
};

}

function fcMonthly(month){

const items=list("finance").filter(
r=>fcDue(r)?.slice(0,7)===month&&
!fcRestricted(r)
);

const budget=fBudget(month);

const income=fSum(
items.filter(r=>r.category==="Receita")
);

const expenses=fSum(
items.filter(r=>r.category==="Despesa")
);

const fixed=fSum(
items.filter(r=>
r.category==="Despesa"&&
r.frequency==="Fixa"
)
);

const fixedExtra=Math.max(
0,Number(budget.fixed||0)-fixed
);

const expected=Math.max(
income,Number(budget.income||0)
);

const saving=Number(budget.saving||0);

const pending=fNumber(
items.reduce(
(s,r)=>s+ivOutstanding(r),0
)
);

return {
month,
configured:Boolean(budget.month),
income:expected,
expenses,
fixedExtra,
saving,
pending,
result:fNumber(
expected-expenses-fixedExtra-saving
)
};

}

function fcPage(c){

const p=fcCalculate();

const settings=fcSettings();

const main=fCard(
"Quanto posso gastar até o próximo salário?"
);

main.style.borderTop="4px solid "+
(!p.valid?"#f4ce70":
p.available<0?"#f47e91":"#55d6a0");

if(!acAccounts().length){

main.append(
el("p","Cadastre suas contas antes de utilizar esta previsão."),
btn("Cadastrar contas",()=>{
financeNavigate("Contas");
})
);

}else if(!p.valid){

main.append(
el("p","Informe a próxima data de recebimento para calcular seu limite.")
);

}else{

const amount=el(
"div",
money(Math.max(0,p.available)),
"metric"
);

amount.style.fontSize="36px";
amount.style.color=
p.available<0?"#f47e91":"#55d6a0";

main.append(
amount,
el("p","Disponível estimado após compromissos cadastrados e margem de segurança.","muted"),
el("p","Dias até o próximo salário: "+p.days),
el("strong","Limite diário adicional: "+money(p.daily))
);

if(p.available<0){

const warning=el(
"p",
"Faltam "+money(Math.abs(p.available))+
" para cobrir os compromissos e valores reservados."
);

warning.style.color="#f47e91";

main.append(warning);

}

}

main.append(el("small",
"Estimativa conservadora. Não considera receitas futuras antes de serem recebidas."
));

c.append(main);

const g=el("div",undefined,"grid");

g.append(
metric("Dinheiro disponível hoje",money(p.cash),"#55d6a0"),
metric("Benefícios separados",money(p.benefits),"#f4ce70"),
metric("Compromissos até o salário",p.valid?money(p.commitments):"—","#f47e91"),
metric("Margem de segurança",money(p.margin),"#b59afa"),
metric("Gastos essenciais reservados",p.valid?money(p.essential):"—","#69a8f5"),
metric("Limite diário adicional",p.valid?money(p.daily):"—","#55cfcf")
);

c.append(g);

fcSettingsForm(c);

fcCommitments(c,p);

fcProjection(c);

fcIncomeDistribution(c);

fcScenario(c);

const info=fCard("Como funciona");

info.append(
el("p","O limite até o próximo salário utiliza os saldos atuais das contas."),
el("p","Benefícios e investimentos são mantidos separados do dinheiro livre."),
el("p","Pagamentos parciais de cartões reduzem os compromissos restantes."),
el("p","Parcelas antecipadas preservam o vencimento original na projeção mensal."),
el("small","Cadastre todos os compromissos e gastos essenciais para melhorar a estimativa. O sistema não consulta seu banco.")
);

c.append(info);

}

function fcSettingsForm(c){

const old=fcSettings();

const box=fCard("Configurar planejamento");

const a=fForm(
box,
"Salvar planejamento",
async()=>{

if(!salary.value||salary.value<=dateKey()){

return alert(
"Informe uma data futura para o próximo salário."
);

}

const r={
id:old.id||crypto.randomUUID(),
nextSalary:salary.value,
margin:fNumber(margin.value),
dailyEssential:fNumber(essential.value)
};

if(await save(
"finance_forecast_settings",[r]
)){

render();

}

});

const f=a.form;

const salary=fField(
f,
"Data do próximo salário",
"date",
old.nextSalary||fcShift(dateKey(),7)
);

salary.required=true;
salary.min=fcShift(dateKey(),1);

const margin=fField(
f,
"Margem de segurança em R$",
"number",
old.margin??0
);

margin.min="0";
margin.required=true;

const essential=fField(
f,
"Gastos essenciais diários ainda não cadastrados",
"number",
old.dailyEssential??0
);

essential.min="0";
essential.required=true;

f.append(el("p",
"Informe apenas gastos essenciais que ainda não estejam registrados como compromissos, para evitar descontá-los duas vezes.",
"muted"));

a.finish();

c.append(box);

}

function fcCommitments(c,p){

const box=fCard(
"Compromissos até o próximo salário"
);

if(!p.valid){

box.append(el("p",
"Configure a próxima data de recebimento.",
"muted"));

c.append(box);
return;

}

if(!p.pending.length){

box.append(el("p",
"Nenhum compromisso pendente cadastrado.",
"muted"));

}

const items=[...p.pending].sort(
(a,b)=>fcDue(a).localeCompare(fcDue(b))
);

for(const r of items){

const entry=el("div",undefined,"entry");

const row=el("div",undefined,"row");

row.append(
el("strong",r.title),
el("strong",money(ivOutstanding(r)))
);

entry.append(
row,
el("small",
dateBR(fcDue(r))+
(fcDue(r)<dateKey()
?" • Vencido":" • Pendente")
)
);

box.append(entry);

}

c.append(box);

}

function fcProjection(c){

const box=fCard(
"Projeção dos próximos 12 meses"
);

const months=Array.from(
{length:12},
(_,i)=>fcMonthly(
fMonth(financeMonth,i)
)
);

const max=Math.max(
1,
...months.map(
r=>Math.abs(r.result)
)
);

for(const r of months){

const entry=el("div",undefined,"entry");

const row=el("div",undefined,"row");

const label=new Date(
r.month+"-01T12:00:00"
).toLocaleDateString("pt-BR",{
month:"long",
year:"numeric"
});

const amount=el(
"strong",
r.configured?money(r.result):"Sem orçamento"
);

amount.style.color=
!r.configured?"#9ca8b9":
r.result<0?"#f47e91":"#55d6a0";

row.append(
el("strong",label),
amount
);

entry.append(row);

if(r.configured){

const bar=progress(
Math.abs(r.result)/max*100
);

bar.firstChild.style.background=
r.result<0?"#f47e91":"#55d6a0";

entry.append(bar);

}

entry.append(
el("small",
"Receitas previstas: "+money(r.income)
),
el("p",
"Despesas e contas previstas: "+
money(r.expenses+r.fixedExtra),
"muted"
),
el("small",
"Compromissos ainda pendentes: "+
money(r.pending)
)
);

if(!r.configured){

entry.append(el("p",
"Configure o orçamento deste mês para obter uma previsão completa.",
"muted"));

}

entry.append(btn(
"Ver orçamento",
()=>{

financeMonth=r.month;

financeNavigate("Orçamento");

},
"secondary"
));

box.append(entry);

}

box.append(el("small",
"Os resultados representam previsões individuais de cada mês, não saldos bancários acumulados."
));

c.append(box);

}

function fcIncomeDistribution(c){

const p=fcMonthly(financeMonth);

const box=fCard(
"Comprometimento da renda"
);

if(!p.configured||p.income<=0){

box.append(el("p",
"Configure a receita prevista do mês.",
"muted"));

c.append(box);
return;

}

const groups=[

["Despesas e compromissos",
p.expenses+p.fixedExtra,
"#f47e91"],

["Economia planejada",
p.saving,
"#b59afa"],

["Valor livre previsto",
Math.max(0,p.result),
"#55d6a0"]

];

for(const [title,value,color] of groups){

const pct=value/p.income*100;

const row=el("div",undefined,"row");

row.append(
el("strong",title),
el("small",
money(value)+" • "+pct.toFixed(1)+"%"
)
);

const bar=progress(pct);

bar.firstChild.style.background=color;

box.append(row,bar);

}

if(p.result<0){

const warning=el(
"p",
"Orçamento excedido em "+
money(Math.abs(p.result))
);

warning.style.color="#f47e91";

box.append(warning);

}

c.append(box);

}

function fcScenario(c){

const box=fCard(
"Simular cenário financeiro"
);

const income=fField(
box,
"Alteração na renda mensal",
"number",0
);

const expense=fField(
box,
"Nova despesa mensal",
"number",0
);

expense.min="0";

const result=el("div");

box.append(result);

function calculate(){

const p=fcMonthly(financeMonth);

result.replaceChildren();

if(!p.configured){

result.append(el("p",
"Configure o orçamento antes de simular.",
"muted"));

return;

}

const change=Number(income.value||0);

const extra=Number(expense.value||0);

if(!Number.isFinite(change)||
!Number.isFinite(extra)||extra<0){

return;

}

const after=fNumber(
p.result+change-extra
);

const g=el("div",undefined,"grid");

g.append(
metric("Resultado atual",money(p.result),"#b59afa"),
metric("Resultado simulado",money(after),after<0?"#f47e91":"#55d6a0")
);

result.append(g);

result.append(el("p",
after<0
?"O cenário ultrapassa o orçamento."
:"O cenário cabe na previsão cadastrada."
));

}

income.oninput=calculate;
expense.oninput=calculate;

calculate();

box.append(el("small",
"A simulação não altera seus registros."
));

c.append(box);

}

// FIM DO FINANCE-FORECAST 2.3
