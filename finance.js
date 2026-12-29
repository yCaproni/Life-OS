let financeMonth=dateKey().slice(0,7);
let financeTab="Visão geral";
let financeFilter="Todos";

const expenseGroups=[
"Moradia",
"Alimentação",
"Transporte",
"Combustível",
"Faculdade",
"Saúde",
"Academia",
"Lazer",
"Assinaturas",
"Compras",
"Cartão de crédito",
"Impostos",
"Outros"
];

const incomeGroups=[
"Salário",
"Renda extra",
"Benefícios",
"Reembolso",
"Outros"
];

function fCard(t){
const c=el("div",undefined,"card");
c.append(el("h2",t));
return c;
}

function fField(c,t,type,v=""){
const l=el("label",t);
const i=el("input");
i.type=type;
i.value=v??"";

if(type==="number"){
i.step="0.01";
}

l.style.display="block";
l.append(i);
c.append(l);
return i;
}

function fSelect(c,t,opts,v){
const l=el("label",t);
const s=el("select");

for(const n of opts){
const o=el("option",n);
o.value=n;
s.append(o);
}

if(opts.includes(v)){
s.value=v;
}

l.style.display="block";
l.append(s);
c.append(l);

return s;
}

function fAmount(c,t,v){
const i=fField(c,t,"number",v);
i.min="0.01";
i.required=true;
return i;
}

function fForm(c,t,fn){
const f=el("form");
c.append(f);

return {
form:f,

finish(){

const b=el("button",t);
b.type="submit";
f.append(b);

f.onsubmit=async e=>{
e.preventDefault();

if(busy)return;

b.disabled=true;

try{
await fn();
}catch(e){
alert(e.message);
}finally{
b.disabled=false;
}
};

}
};
}

function fNumber(v){
return Math.round(Number(v||0)*100)/100;
}

function fSum(a){
return a.reduce(
(s,r)=>s+Math.round(Number(r.value||0)*100),0
)/100;
}

function fItems(m=financeMonth){
return list("finance").filter(
r=>r.date?.slice(0,7)===m
);
}

function fBudget(m=financeMonth){
return list("finance_budget").find(
r=>r.month===m
)||{};
}

function fMonth(m,n){
const [y,k]=m.split("-").map(Number);

return dateKey(
new Date(y,k-1+n,1)
).slice(0,7);
}

function fDate(d,n){
const m=fMonth(d.slice(0,7),n);

const [y,k]=m.split("-").map(Number);

const day=Math.min(
Number(d.slice(8,10)),
new Date(y,k,0).getDate()
);

return m+"-"+String(day).padStart(2,"0");
}

function fReserveBalance(){
return fNumber(
list("finance_reserve").reduce(
(s,r)=>s+(r.type==="Resgate"?-1:1)*
Number(r.value||0),0
)
);
}

function fPlan(m=financeMonth){

const a=fItems(m);
const b=fBudget(m);

const income=fSum(
a.filter(r=>r.category==="Receita")
);

const expense=fSum(
a.filter(r=>r.category==="Despesa")
);

const received=fSum(
a.filter(r=>
r.category==="Receita"&&
r.paid!==false
)
);

const pending=fSum(
a.filter(r=>
r.category==="Despesa"&&
r.paid===false
)
);

const fixed=fSum(
a.filter(r=>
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

available:fNumber(
opening+plannedIncome-expense-extra-saving
),

cash:fNumber(
opening+received-expense+pending
),

safe:fNumber(
opening+received-expense-extra-saving
)
};

}

function fGo(t){
if(busy)return;

financeTab=t;
editing=null;

render();
window.scrollTo(0,0);
}

async function fStore(k,r){

if(busy)return false;

const a=list(k);

const next=a.some(x=>x.id===r.id)
?a.map(x=>x.id===r.id?r:x)
:[...a,r];

if(await save(k,next)){
editing=null;
render();
return true;
}

return false;
}

function fDelete(k,r){

return btn("Excluir",async()=>{

if(busy)return;

if(!confirm("Excluir este registro?"))return;

if(await save(
k,list(k).filter(x=>x.id!==r.id)
)){
render();
}

},"danger");

}

function financePage(){

const c=$("content");

c.append(
el("h1","Minhas finanças"),
el("p",
"Planeje antes de gastar. • v1.2.3",
"muted")
);

const pages={
"Visão geral":fOverview,
"Orçamento":typeof fBudgetPage==="function"?fBudgetPage:null,
"Lançamentos":typeof fTransactions==="function"?fTransactions:null,
"Cartões":typeof fCards==="function"?fCards:null,
"Parcelas":typeof fInstallments==="function"?fInstallments:null,
"Reserva":typeof fReserve==="function"?fReserve:null,
"Importar":typeof fImport==="function"?fImport:null,
"Simulador":typeof fSimulator==="function"?fSimulator:null
};

const tabs=el("div",undefined,"actions");

tabs.style.marginBottom="15px";

for(const t of Object.keys(pages)){

tabs.append(
btn(t,()=>fGo(t),
financeTab===t?"":"secondary")
);

}

c.append(tabs);

const period=fCard("Período");

const month=fField(
period,"Mês de referência",
"month",financeMonth
);

month.onchange=()=>{

if(!month.value||busy)return;

financeMonth=month.value;
editing=null;
render();

};

c.append(period);

try{

const selected=pages[financeTab];

if(typeof selected!=="function"){

throw Error(
"O arquivo responsável pela aba "+
financeTab+" ainda não foi carregado."
);

}

selected(c);

}catch(error){

console.error(error);

const diagnostic=fCard("Diagnóstico do módulo");

diagnostic.style.borderTop="3px solid #f47e91";

diagnostic.append(
el("p","Não foi possível carregar esta aba."),
el("p",error.message),
el("small","Versão financeira: 1.2.3"),
btn("Tentar novamente",()=>location.reload(),"secondary")
);

c.append(diagnostic);

}

}

function fOverview(c){

const p=fPlan();
const b=fBudget();

const main=fCard("Quanto ainda posso gastar?");

const color=p.available<0
?"#f47e91":
p.safe<0?"#f4ce70":"#55d6a0";

main.style.borderTop="4px solid "+color;

const value=el(
"div",money(p.available),"metric"
);

value.style.color=color;
value.style.fontSize="34px";

main.append(
value,
el("p",
"Disponível previsto após compromissos e meta de economia.",
"muted")
);

if(!b.month){

main.append(el("p",
"Configure o orçamento deste mês para obter uma previsão mais completa."
));

}

if(p.safe<0){

const warning=el("p",
"Atenção: as receitas recebidas ainda não cobrem todos os compromissos previstos."
);

warning.style.color="#f4ce70";

main.append(warning);

}

const [y,m]=financeMonth.split("-").map(Number);

const days=new Date(y,m,0).getDate();

const current=dateKey().slice(0,7);

const remaining=
financeMonth===current
?days-new Date().getDate()+1:
financeMonth>current?days:0;

if(remaining>0){

main.append(el("p",
"Limite diário previsto: "+
money(Math.max(0,p.available)/remaining)
));

}

main.append(
el("small","Disponível considerando receitas recebidas")
);

const safe=el("div",money(p.safe),"metric");

safe.style.color=p.safe<0
?"#f47e91":"#55d6a0";

main.append(safe);

if(remaining>0){

main.append(el("p",
"Limite diário com recursos recebidos: "+
money(Math.max(0,p.safe)/remaining)
));

}

main.append(
btn("Configurar orçamento",()=>fGo("Orçamento"))
);

c.append(main);

const g=el("div",undefined,"grid");

g.append(

metric(
"Receitas previstas",
money(p.plannedIncome),
"#55d6a0"
),

metric(
"Receitas recebidas",
money(p.received),
"#55cfcf"
),

metric(
"Despesas cadastradas",
money(p.expense),
"#f47e91"
),

metric(
"Caixa estimado",
money(p.cash),
p.cash<0?"#f47e91":"#55cfcf"
),

metric(
"Contas cadastradas a pagar",
money(p.pending),
"#69a8f5"
),

metric(
"Contas fixas ainda previstas",
money(p.fixedExtra),
"#f49a65"
),

metric(
"Meta de economia",
money(p.saving),
"#f4ce70"
),

metric(
"Reserva acumulada",
money(fReserveBalance()),
"#b59afa"
)

);

c.append(g);

const actions=fCard("Acesso rápido");

const buttons=el("div",undefined,"actions");

buttons.append(
btn("Lançamentos",()=>fGo("Lançamentos")),
btn("Cartões",()=>fGo("Cartões"),"secondary"),
btn("Simular compra",()=>fGo("Simulador"),"secondary"),
btn("Importar extrato",()=>fGo("Importar"),"secondary")
);

actions.append(buttons);

c.append(actions);

const chart=fCard("Despesas por categoria");

const groups=new Map();

for(const r of fItems()){

if(r.category!=="Despesa")continue;

const name=r.group||"Outros";

groups.set(
name,(groups.get(name)||0)+Number(r.value||0)
);

}

const colors=[
"#b59afa",
"#55d6a0",
"#f4ce70",
"#69a8f5",
"#f47e91",
"#f49a65"
];

if(!groups.size){

chart.append(el("p",
"Nenhuma despesa cadastrada.",
"muted"));

}

[...groups.entries()]
.sort((a,b)=>b[1]-a[1])
.forEach(([name,value],i)=>{

const pct=p.expense?value/p.expense*100:0;

const row=el("div",undefined,"row");

row.append(
el("strong",name),
el("small",money(value)+" • "+pct.toFixed(1)+"%")
);

const bar=progress(pct);

bar.firstChild.style.background=
colors[i%colors.length];

chart.append(row,bar);

});

c.append(chart);

const limits=fCard("Limites por categoria");

const configured=Object.entries(b.limits||{});

if(!configured.length){

limits.append(el("p",
"Nenhum limite definido.",
"muted"));

}

for(const [name,max] of configured){

const used=groups.get(name)||0;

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
?"Excedido em "+money(used-max)
:"Restam "+money(max-used)
);

remaining.style.color=
used>max?"#f47e91":"#9ca8b9";

limits.append(row,bar,remaining);

}

limits.append(
btn("Editar limites",()=>fGo("Orçamento"),"secondary")
);

c.append(limits);

const pending=fCard("Próximas contas a pagar");

const pendingItems=list("finance")
.filter(r=>
r.category==="Despesa"&&
r.paid===false
)
.sort((a,b)=>a.date.localeCompare(b.date))
.slice(0,5);

if(!pendingItems.length){

pending.append(el("p",
"Nenhuma conta pendente.",
"muted"));

}

for(const r of pendingItems){

const row=el("div",undefined,"entry");

const line=el("div",undefined,"row");

line.append(
el("strong",r.title),
el("strong",money(r.value))
);

const status=el("small",
String(r.date).split("-").reverse().join("/")+
(r.date<dateKey()?" • Vencido":" • Pendente")
);

status.style.color=
r.date<dateKey()?"#f47e91":"#f4ce70";

row.append(line,status);

pending.append(row);

}

c.append(pending);

const future=fCard("Compromissos dos próximos 6 meses");

for(let i=1;i<=6;i++){

const month=fMonth(financeMonth,i);

const t=fPlan(month);

const total=t.expense+t.fixedExtra;

const row=el("div",undefined,"row");

row.append(
el("strong",month.split("-").reverse().join("/")),
el("small",money(total))
);

future.append(
row,
progress(
total/Math.max(p.plannedIncome,total,1)*100
)
);

if(!fBudget(month).month){

future.append(el("small",
"Orçamento ainda não configurado."
));

}

}

future.append(el("p",
"Projeção baseada apenas nos compromissos e orçamentos cadastrados.",
"muted"));

c.append(future);

const info=fCard("Sobre os indicadores");

info.append(
el("p",
"Disponível previsto considera receitas esperadas, despesas, contas fixas previstas e meta de economia."
),
el("p",
"O caixa é estimado pelos registros realizados e pelo saldo inicial informado."
),
el("p",
"A reserva permanece separada do caixa mensal."
),
el("small",
"Os valores não representam uma consulta ao saldo real do banco."
)
);

c.append(info);

}

// FIM DO FINANCE.JS 1.2.3
