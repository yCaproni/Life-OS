function fBudgetPage(c){
const b=fBudget();
const box=fCard("Orçamento mensal");
const fields={};

const form=fForm(box,"Salvar orçamento",async()=>{
const limits={};

for(const n of expenseGroups){
if(fields[n].value!==""){
limits[n]=fNumber(fields[n].value);
}
}

const r={
month:financeMonth,
opening:fNumber(opening.value),
income:fNumber(income.value),
fixed:fNumber(fixed.value),
saving:fNumber(saving.value),
limits
};

const next=[
...list("finance_budget").filter(x=>x.month!==financeMonth),
r
];

if(await save("finance_budget",next)){
render();
}
});

const f=form.form;

const opening=fField(
f,"Saldo inicial do mês","number",b.opening??0
);

const income=fField(
f,"Receita total esperada","number",b.income??0
);

const fixed=fField(
f,"Total previsto de contas fixas","number",b.fixed??0
);

const saving=fField(
f,"Meta de economia mensal","number",b.saving??0
);

for(const i of [income,fixed,saving]){
i.min="0";
}

f.append(el("p",
"Informe os valores previstos para o mês. As contas fixas cadastradas serão consideradas no cálculo.",
"muted"));

const details=el("details");
details.append(el("summary","Configurar limites por categoria"));
details.style.margin="15px 0";

for(const n of expenseGroups){
fields[n]=fField(
details,n,"number",b.limits?.[n]??""
);
fields[n].min="0";
}

f.append(details);
form.finish();
c.append(box);

const p=fPlan();

const summary=fCard("Resumo do orçamento");

summary.append(
metric("Disponível previsto",money(p.available),
p.available>=0?"#55d6a0":"#f47e91"),

metric("Disponível com receitas recebidas",
money(p.safe),
p.safe>=0?"#55d6a0":"#f47e91")
);

if(p.safe<0){
const warning=el("p",
"Atenção: as receitas recebidas ainda não cobrem todos os compromissos previstos."
);
warning.style.color="#f4ce70";
summary.append(warning);
}

c.append(summary);

const limits=fCard("Limites de gastos");

if(!Object.keys(b.limits||{}).length){
limits.append(el("p","Nenhum limite configurado.","muted"));
}

for(const [name,max] of Object.entries(b.limits||{})){

const used=fSum(fItems().filter(r=>
r.category==="Despesa"&&
(r.group||"Outros")===name
));

const pct=max>0?used/max*100:used>0?100:0;

const row=el("div",undefined,"row");

row.append(
el("strong",name),
el("small",money(used)+" / "+money(max))
);

const bar=progress(pct);

bar.firstChild.style.background=
used>max?"#f47e91":
pct>=80?"#f4ce70":"#55d6a0";

const remaining=el("p",
used>max
?"Limite excedido em "+money(used-max)
:"Restam "+money(max-used)
);

remaining.style.color=
used>max?"#f47e91":"#9ca8b9";

limits.append(row,bar,remaining);
}

c.append(limits);

const copy=fCard("Copiar orçamento");

copy.append(el("p",
"Reutilize as configurações de outro mês sem preencher tudo novamente.",
"muted"));

const source=fField(
copy,"Copiar do mês","month",
fMonth(financeMonth,-1)
);

copy.append(btn("Copiar para o mês selecionado",async()=>{

if(busy)return;

if(!source.value||source.value===financeMonth){
return alert("Selecione outro mês.");
}

const previous=fBudget(source.value);

if(!previous.month){
return alert("O mês escolhido não possui orçamento.");
}

if(!confirm(
"Copiar o orçamento para "+financeMonth+
"? As configurações atuais serão substituídas."
))return;

const r={
...previous,
month:financeMonth,
opening:0,
limits:{...(previous.limits||{})}
};

const next=[
...list("finance_budget").filter(x=>x.month!==financeMonth),
r
];

if(await save("finance_budget",next)){
render();
}

}));

copy.append(el("small",
"O saldo inicial não é copiado. Informe o saldo correto do novo mês."
));

c.append(copy);

const recurring=fCard("Contas fixas futuras");

recurring.append(el("p",
"Gere os próximos vencimentos das despesas fixas cadastradas neste mês.",
"muted"));

const months=fField(
recurring,"Quantidade de meses","number",3
);

months.min="1";
months.max="12";
months.step="1";

recurring.append(btn("Gerar contas futuras",async()=>{

if(busy)return;

const n=Number(months.value);

if(!Number.isInteger(n)||n<1||n>12){
return alert("Informe de 1 a 12 meses.");
}

const all=list("finance");
const add=[];

const base=fItems().filter(r=>
r.category==="Despesa"&&
r.frequency==="Fixa"&&
!r.batch
);

for(const r of base){

const origin=r.recurringOrigin||r.id;

for(let i=1;i<=n;i++){

const d=fDate(r.date,i);

const duplicate=[...all,...add].some(x=>
x.category==="Despesa"&&
x.date?.slice(0,7)===d.slice(0,7)&&
(
(x.recurringOrigin||x.id)===origin||
(
x.title===r.title&&
Number(x.value)===Number(r.value)
)
)
);

if(duplicate)continue;

add.push({
...r,
id:crypto.randomUUID(),
date:d,
recurringOrigin:origin,
paid:false,
done:false,
source:"",
externalId:""
});

}
}

if(!add.length){
return alert("Nenhuma nova conta fixa encontrada.");
}

if(!confirm(
"Gerar "+add.length+
" contas futuras no total de "+
money(fSum(add))+"?"
))return;

if(await save("finance",[...all,...add])){
alert("Contas futuras cadastradas.");
render();
}

}));

c.append(recurring);
}

// FIM DO FINANCE-BUDGET 1.2.3
