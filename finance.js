let financeMonth=dateKey().slice(0,7);
let financeTab="Visão geral";
let financeFilter="Todos";

const expenseGroups=["Moradia","Alimentação","Transporte","Combustível","Faculdade","Saúde","Academia","Lazer","Assinaturas","Compras","Impostos","Outros"];
const incomeGroups=["Salário","Renda extra","Benefícios","Reembolso","Outros"];

function fCard(t){
const c=el("div",undefined,"card");
c.append(el("h2",t));
return c;
}

function fField(form,label,type,value){
const w=el("label",label);
const i=el("input");
i.type=type;
i.value=value??"";
if(type==="number")i.step="0.01";
w.append(i);
form.append(w);
return i;
}

function fSelect(form,label,options,value){
const w=el("label",label);
const s=el("select");
for(const name of options){
const o=el("option",name);
o.value=name;
s.append(o);
}
if(options.includes(value))s.value=value;
w.append(s);
form.append(w);
return s;
}

function fSubmit(form,text,fn){
const b=el("button",text);
b.type="submit";
form.append(b);
form.onsubmit=async e=>{
e.preventDefault();
if(busy)return;
b.disabled=true;
try{await fn()}catch(err){alert(err.message)}
finally{b.disabled=false}
};
}

function fAmount(form,label,value){
const i=fField(form,label,"number",value);
i.min="0.01";
i.required=true;
return i;
}

function fNumber(n){
return Math.round(Number(n||0)*100)/100;
}

function fSum(items){
return items.reduce((s,r)=>s+Math.round(Number(r.value||0)*100),0)/100;
}

function fItems(month=financeMonth){
return list("finance").filter(r=>r.date?.slice(0,7)===month);
}

function fDate(d){
return String(d||"").split("-").reverse().join("/");
}

function fAddMonth(month,n){
const [y,m]=month.split("-").map(Number);
return dateKey(new Date(y,m-1+n,1)).slice(0,7);
}

function fParcelDate(date,n){
const month=fAddMonth(date.slice(0,7),n);
const [y,m]=month.split("-").map(Number);
return month+"-"+String(Math.min(Number(date.slice(8,10)),new Date(y,m,0).getDate())).padStart(2,"0");
}

function fBudget(month=financeMonth){
return list("finance_budget").find(r=>r.month===month)||{};
}

function fReserveBalance(){
return list("finance_reserve").reduce((s,r)=>s+(r.type==="Resgate"?-1:1)*Number(r.value||0),0);
}

function fPlan(month=financeMonth){
const items=fItems(month);
const b=fBudget(month);
const income=fSum(items.filter(r=>r.category==="Receita"));
const expense=fSum(items.filter(r=>r.category==="Despesa"));
const received=fSum(items.filter(r=>r.category==="Receita"&&r.paid!==false));
const pending=fSum(items.filter(r=>r.category==="Despesa"&&r.paid===false));
const fixed=fSum(items.filter(r=>r.category==="Despesa"&&r.frequency==="Fixa"));
const fixedExtra=Math.max(0,Number(b.fixed||0)-fixed);
const plannedIncome=Math.max(income,Number(b.income||0));
const opening=Number(b.opening||0);
const saving=Number(b.saving||0);
return {
income,expense,received,pending,fixedExtra,plannedIncome,opening,saving,
available:fNumber(opening+plannedIncome-expense-fixedExtra-saving),
cash:fNumber(opening+received-expense+pending),
safe:fNumber(opening+received-expense-fixedExtra-saving)
};
}

function fGo(tab){
if(busy)return;
financeTab=tab;
editing=null;
render();
window.scrollTo(0,0);
}

function financePage(){
const c=$("content");
c.append(el("h1","Minhas finanças"));
c.append(el("p","Planeje antes de gastar. • v1.2.2","muted"));
const tabs=el("div",undefined,"actions");
tabs.style.marginBottom="15px";

for(const name of ["Visão geral","Orçamento","Lançamentos","Cartões","Parcelas","Reserva","Importar","Simulador"]){
tabs.append(btn(name,()=>fGo(name),financeTab===name?"":"secondary"));
}

c.append(tabs);

const period=fCard("Período");
const month=fField(period,"Mês de referência","month",financeMonth);
month.onchange=()=>{
if(!month.value||busy)return;
financeMonth=month.value;
editing=null;
render();
};
c.append(period);

if(financeTab==="Visão geral")fOverview(c);
else if(financeTab==="Orçamento")fBudgetPage(c);
else if(financeTab==="Lançamentos")fTransactions(c);
else if(financeTab==="Cartões")fCards(c);
else if(financeTab==="Parcelas")fInstallments(c);
else if(financeTab==="Reserva")fReserve(c);
else if(financeTab==="Importar")fImport(c);
else if(financeTab==="Simulador")fSimulator(c);
}

function fOverview(c){
const p=fPlan();
const b=fBudget();
const main=fCard("Quanto ainda posso gastar?");
main.style.borderTop="3px solid #55d6a0";
const v=el("div",money(p.available),"metric");
v.style.color=p.available>=0?"#55d6a0":"#f47e91";
v.style.fontSize="34px";
main.append(v,el("p","Disponível previsto após despesas e meta de economia.","muted"));

if(!b.month){
main.append(el("p","Configure seu orçamento para melhorar a previsão."));
}

const [y,m]=financeMonth.split("-").map(Number);
const days=new Date(y,m,0).getDate();
const current=dateKey().slice(0,7);
const remaining=financeMonth===current?days-new Date().getDate()+1:financeMonth>current?days:0;

if(remaining>0){
main.append(el("strong","Limite diário previsto: "+money(Math.max(0,p.available)/remaining)));
}

main.append(el("p","Disponível com receitas recebidas: "+money(p.safe)));
main.append(btn("Configurar orçamento",()=>fGo("Orçamento")));
c.append(main);

const g=el("div",undefined,"grid");
g.append(
metric("Receitas previstas",money(p.plannedIncome),"#55d6a0"),
metric("Despesas",money(p.expense),"#f47e91"),
metric("Caixa estimado",money(p.cash),"#55cfcf"),
metric("Contas a pagar",money(p.pending),"#69a8f5"),
metric("Meta de economia",money(p.saving),"#f4ce70"),
metric("Reserva",money(fReserveBalance()),"#b59afa")
);
c.append(g);

const chart=fCard("Despesas por categoria");
const groups=new Map();
for(const r of fItems()){
if(r.category!=="Despesa")continue;
const name=r.group||"Outros";
groups.set(name,(groups.get(name)||0)+Number(r.value||0));
}

const colors=["#b59afa","#55d6a0","#f4ce70","#69a8f5","#f47e91","#f49a65"];

if(!groups.size)chart.append(el("p","Nenhuma despesa cadastrada.","muted"));

[...groups.entries()].sort((a,b)=>b[1]-a[1]).forEach(([name,value],i)=>{
const row=el("div",undefined,"row");
row.append(el("strong",name),el("small",money(value)));
const bar=progress(p.expense?value/p.expense*100:0);
bar.firstChild.style.background=colors[i%colors.length];
chart.append(row,bar);
});
c.append(chart);

const future=fCard("Próximos 6 meses");
for(let i=1;i<=6;i++){
const month=fAddMonth(financeMonth,i);
const t=fPlan(month);
const row=el("div",undefined,"row");
row.append(el("strong",month.split("-").reverse().join("/")),el("small",money(t.expense+t.fixedExtra)));
future.append(row,progress((t.expense+t.fixedExtra)/Math.max(p.plannedIncome,t.expense+t.fixedExtra,1)*100));
}
future.append(el("small","Considera despesas e orçamentos cadastrados."));
c.append(future);
}

function fBudgetPage(c){
const old=fBudget();
const card=fCard("Meu orçamento mensal");
const form=el("form");

const opening=fField(form,"Saldo no início do mês","number",old.opening??0);
const income=fField(form,"Receita total esperada","number",old.income??0);
const fixed=fField(form,"Total previsto de contas fixas","number",old.fixed??0);
const saving=fField(form,"Meta de economia mensal","number",old.saving??0);

for(const i of [income,fixed,saving])i.min="0";

form.append(el("p","Informe os totais previstos. As contas fixas já cadastradas não serão somadas novamente.","muted"));
form.append(el("h2","Limites por categoria"));

const fields={};
for(const name of expenseGroups){
fields[name]=fField(form,name,"number",old.limits?.[name]??"");
fields[name].min="0";
}

fSubmit(form,"Salvar orçamento",async()=>{
const limits={};
for(const name of expenseGroups){
if(fields[name].value!=="")limits[name]=fNumber(fields[name].value);
}
const r={
month:financeMonth,
opening:fNumber(opening.value),
income:fNumber(income.value),
fixed:fNumber(fixed.value),
saving:fNumber(saving.value),
limits
};
if(await save("finance_budget",[...list("finance_budget").filter(x=>x.month!==financeMonth),r]))render();
});

card.append(form);
c.append(card);

const limits=fCard("Acompanhamento dos limites");
for(const [name,max] of Object.entries(old.limits||{})){
const used=fSum(fItems().filter(r=>r.category==="Despesa"&&r.group===name));
const row=el("div",undefined,"row");
row.append(el("strong",name),el("small",money(used)+" / "+money(max)));
const bar=progress(max?used/max*100:used?100:0);
bar.firstChild.style.background=used>max?"#f47e91":max&&used/max>=0.8?"#f4ce70":"#55d6a0";
limits.append(row,bar,el("p",used>max?"Limite excedido em "+money(used-max):"Restam "+money(max-used),"muted"));
}
if(!Object.keys(old.limits||{}).length)limits.append(el("p","Nenhum limite definido.","muted"));
c.append(limits);

const recurring=fCard("Contas fixas futuras");
const months=fField(recurring,"Quantidade de meses","number",3);
months.min="1";
months.max="12";
months.step="1";

recurring.append(btn("Gerar contas futuras",async()=>{
if(busy)return;
const n=Number(months.value);
if(!Number.isInteger(n)||n<1||n>12)return alert("Informe de 1 a 12 meses.");
const existing=list("finance");
const additions=[];

for(const r of fItems().filter(x=>x.category==="Despesa"&&x.frequency==="Fixa"&&!x.batch)){
const origin=r.recurringOrigin||r.id;
for(let i=1;i<=n;i++){
const date=fParcelDate(r.date,i);
const duplicate=[...existing,...additions].some(x=>x.category==="Despesa"&&x.date?.slice(0,7)===date.slice(0,7)&&((x.recurringOrigin||x.id)===origin||(fNormalize(x.title)===fNormalize(r.title)&&Number(x.value)===Number(r.value))));
if(duplicate)continue;
additions.push({...r,id:crypto.randomUUID(),recurringOrigin:origin,date,paid:false,done:false,externalId:"",source:""});
}
}
if(!additions.length)return alert("Nenhuma nova conta encontrada.");
if(confirm("Gerar "+additions.length+" contas futuras?")){
if(await save("finance",[...existing,...additions]))render();
}
}));
c.append(recurring);
}

function fCardSelect(value){
const s=el("select");
const none=el("option","Sem cartão");
none.value="";
s.append(none);
for(const r of list("finance_cards")){
const o=el("option",r.title);
o.value=r.id;
s.append(o);
}
s.value=value||"";
return s;
}

function fTransactions(c){
const old=list("finance").find(r=>r.id===editing);
const card=fCard(old?"Editar lançamento":"Novo lançamento");
const form=el("form");
const title=fField(form,"Descrição","text",old?.title);
title.required=true;
const type=fSelect(form,"Tipo",["Receita","Despesa"],old?.category||"Despesa");
const group=fSelect(form,"Categoria",type.value==="Receita"?incomeGroups:expenseGroups,old?.group||"Outros");

type.onchange=()=>{
group.replaceChildren();
for(const name of type.value==="Receita"?incomeGroups:expenseGroups){
const o=el("option",name);
o.value=name;
group.append(o);
}
group.value="Outros";
};

const value=fAmount(form,"Valor em R$",old?.value);
const date=fField(form,"Data ou vencimento","date",old?.date||dateKey());
date.required=true;

const payment=fSelect(form,"Pagamento",["Pix","Débito","Crédito","Dinheiro","Boleto","Transferência","Outros"],old?.payment||"Pix");
const label=el("label","Cartão vinculado");
const cardSelect=fCardSelect(old?.cardId);
label.append(cardSelect);
form.append(label);

const toggle=()=>{
label.hidden=payment.value!=="Crédito"||type.value!=="Despesa";
};

payment.onchange=toggle;
type.addEventListener("change",toggle);
toggle();

const situation=fSelect(form,"Situação",["Realizado","Pendente"],old?.paid===false?"Pendente":"Realizado");
const frequency=fSelect(form,"Classificação",["Variável","Fixa"],old?.frequency||"Variável");
const notes=el("textarea");
notes.placeholder="Observações";
notes.value=old?.notes||"";
form.append(notes);

fSubmit(form,old?"Salvar alterações":"Adicionar lançamento",async()=>{
if(!title.value.trim())return;
const r={
...old,
id:old?.id||crypto.randomUUID(),
title:title.value.trim(),
category:type.value,
group:group.value,
value:fNumber(value.value),
date:date.value,
payment:payment.value,
cardId:label.hidden?"":cardSelect.value,
paid:situation.value==="Realizado",
done:situation.value==="Realizado",
frequency:frequency.value,
notes:notes.value
};
const next=old?list("finance").map(x=>x.id===old.id?r:x):[...list("finance"),r];
if(await save("finance",next)){
financeMonth=r.date.slice(0,7);
editing=null;
render();
}
});

if(old)form.append(btn("Cancelar",()=>{editing=null;render()},"secondary"));
card.append(form);
c.append(card);

const history=fCard("Lançamentos do mês");
const filter=fSelect(history,"Filtrar",["Todos","Receita","Despesa","Pendentes"],financeFilter);
filter.onchange=()=>{financeFilter=filter.value;render()};

const items=fItems().filter(r=>financeFilter==="Todos"||(financeFilter==="Pendentes"?r.paid===false:r.category===financeFilter));

if(!items.length)history.append(el("p","Nenhum lançamento.","muted"));

for(const r of [...items].sort((a,b)=>b.date.localeCompare(a.date))){
const entry=el("div",undefined,"entry");
const row=el("div",undefined,"row");
const amount=el("strong",(r.category==="Receita"?"+ ":"− ")+money(r.value));
amount.style.color=r.category==="Receita"?"#55d6a0":"#f47e91";
row.append(el("strong",r.title),amount);
entry.append(row,el("p",fDate(r.date)+" • "+(r.group||"Outros"),"muted"),el("small",(r.payment||"Não informado")+" • "+(r.paid===false?"Pendente":"Realizado")));
if(r.notes)entry.append(el("p",r.notes));

const actions=el("div",undefined,"actions");
actions.append(
btn(r.paid===false?"Marcar realizado":"Marcar pendente",async()=>{
const paid=r.paid===false;
if(await save("finance",list("finance").map(x=>x.id===r.id?{...x,paid,done:paid}:x)))render();
},"secondary"),
btn("Editar",()=>{editing=r.id;render();window.scrollTo(0,0)},"secondary"),
btn("Excluir",async()=>{
if(confirm("Excluir lançamento?")){
if(await save("finance",list("finance").filter(x=>x.id!==r.id)))render();
}
},"danger")
);
entry.append(actions);
history.append(entry);
}
c.append(history);
}

function fCards(c){
const old=list("finance_cards").find(r=>r.id===editing);
const card=fCard(old?"Editar cartão":"Cadastrar cartão");
const form=el("form");
const title=fField(form,"Nome do cartão","text",old?.title);
title.required=true;
const limit=fAmount(form,"Limite total",old?.limit);
const closing=fField(form,"Dia de fechamento","number",old?.closing||1);
const due=fField(form,"Dia de vencimento","number",old?.due||10);
for(const i of [closing,due]){
i.min="1";i.max="31";i.step="1";i.required=true;
}

fSubmit(form,"Salvar cartão",async()=>{
if(!title.value.trim())return;
const r={id:old?.id||crypto.randomUUID(),title:title.value.trim(),limit:fNumber(limit.value),closing:Number(closing.value),due:Number(due.value)};
const next=old?list("finance_cards").map(x=>x.id===old.id?r:x):[...list("finance_cards"),r];
if(await save("finance_cards",next)){editing=null;render()}
});

if(old)form.append(btn("Cancelar",()=>{editing=null;render()},"secondary"));
card.append(form);
c.append(card);

for(const r of list("finance_cards")){
const box=fCard(r.title);
const items=list("finance").filter(x=>x.cardId===r.id&&x.category==="Despesa");
const used=fSum(items.filter(x=>x.paid===false));
const monthly=fSum(items.filter(x=>x.date?.slice(0,7)===financeMonth));
box.append(
el("small","Limite total"),
el("div",money(r.limit),"metric"),
el("p","Comprometido: "+money(used)),
progress(used/r.limit*100),
el("p","Disponível estimado: "+money(r.limit-used)),
el("p","Lançamentos do mês: "+money(monthly)),
el("small","Fecha dia "+r.closing+" • Vence dia "+r.due)
);
const actions=el("div",undefined,"actions");
actions.append(
btn("Editar",()=>{editing=r.id;render();window.scrollTo(0,0)},"secondary"),
btn("Excluir",async()=>{
if(items.length)return alert("Remova os vínculos antes de excluir.");
if(confirm("Excluir cartão?")){
if(await save("finance_cards",list("finance_cards").filter(x=>x.id!==r.id)))render();
}
},"danger")
);
box.append(actions);
c.append(box);
}
c.append(el("p","Limites estimados. Registre as compras não pagas como pendentes e utilize a data de vencimento.","muted"));
}

function fInstallments(c){
const card=fCard("Nova compra parcelada");
const form=el("form");
const title=fField(form,"Descrição","text","");
title.required=true;
const total=fAmount(form,"Valor total","");
const count=fField(form,"Quantidade de parcelas","number",2);
count.min="2";count.max="60";count.step="1";count.required=true;
const date=fField(form,"Primeiro vencimento","date",dateKey());
date.required=true;
const group=fSelect(form,"Categoria",expenseGroups,"Compras");
const label=el("label","Cartão");
const select=fCardSelect();
label.append(select);
form.append(label);

const estimate=el("p","Informe o valor da compra.","muted");
form.append(estimate);
const update=()=>{estimate.textContent="Parcela aproximada: "+money(Number(total.value||0)/Math.max(Number(count.value||1),1))};
total.oninput=update;
count.oninput=update;

fSubmit(form,"Gerar parcelas",async()=>{
const n=Number(count.value);
const cents=Math.round(Number(total.value)*100);
if(!title.value.trim()||!Number.isInteger(n)||n<2||n>60||cents<n)return alert("Preencha valores válidos.");
const base=Math.floor(cents/n);
const remainder=cents%n;
const batch=crypto.randomUUID();

const additions=Array.from({length:n},(_,i)=>({
id:crypto.randomUUID(),batch,
title:title.value.trim()+" ("+(i+1)+"/"+n+")",
category:"Despesa",
group:group.value,
date:fParcelDate(date.value,i),
value:(base+(i<remainder?1:0))/100,
payment:select.value?"Crédito":"Outros",
cardId:select.value,
frequency:"Variável",
paid:false,done:false,
installment:i+1,installments:n,
notes:"Compra parcelada"
}));

if(confirm("Criar "+n+" parcelas no total de "+money(cents/100)+"?")){
if(await save("finance",[...list("finance"),...additions]))render();
}
});
card.append(form);
c.append(card);

const history=fCard("Compras parceladas");
const groups=new Map();
for(const r of list("finance").filter(x=>x.batch)){
if(!groups.has(r.batch))groups.set(r.batch,[]);
groups.get(r.batch).push(r);
}

if(!groups.size)history.append(el("p","Nenhuma compra parcelada.","muted"));

for(const [batch,items] of groups){
const entry=el("div",undefined,"entry");
const paid=items.filter(x=>x.paid!==false).length;
entry.append(
el("strong",items[0].title.replace(/ \(\d+\/\d+\)$/,"")),
el("p","Total: "+money(fSum(items))),
el("p","Parcelas realizadas: "+paid+"/"+items.length),
progress(paid/items.length*100),
el("p","Restante: "+money(fSum(items.filter(x=>x.paid===false))))
);
entry.append(
btn("Ver lançamentos",()=>{
financeMonth=(items.find(x=>x.paid===false)||items[0]).date.slice(0,7);
fGo("Lançamentos");
},"secondary"),
btn("Excluir parcelas pendentes",async()=>{
if(confirm("Excluir somente as parcelas pendentes?")){
if(await save("finance",list("finance").filter(x=>x.batch!==batch||x.paid!==false)))render();
}
},"danger")
);
history.append(entry);
}
c.append(history);
}

function fReserve(c){
const balance=fReserveBalance();
const goal=Number(list("finance_reserve_goal")[0]?.value||0);
const g=el("div",undefined,"grid");
g.append(metric("Reserva atual",money(balance),"#55d6a0"),metric("Meta",money(goal),"#b59afa"));
c.append(g);

const target=fCard("Minha meta financeira");
target.append(progress(goal?balance/goal*100:0));
const goalForm=el("form");
const input=fAmount(goalForm,"Meta em R$",goal||"");
fSubmit(goalForm,"Salvar meta",async()=>{
if(await save("finance_reserve_goal",[{value:fNumber(input.value)}]))render();
});
target.append(goalForm);
c.append(target);

const card=fCard("Movimentar reserva");
const form=el("form");
const type=fSelect(form,"Tipo",["Aporte","Resgate"],"Aporte");
const value=fAmount(form,"Valor","");
const date=fField(form,"Data","date",dateKey());
date.required=true;
const title=fField(form,"Descrição","text","");
title.required=true;

fSubmit(form,"Registrar",async()=>{
if(!title.value.trim())return;
if(type.value==="Resgate"&&Number(value.value)>fReserveBalance())return alert("Resgate superior à reserva.");
const r={id:crypto.randomUUID(),type:type.value,title:title.value.trim(),value:fNumber(value.value),date:date.value};
if(await save("finance_reserve",[...list("finance_reserve"),r]))render();
});
card.a
