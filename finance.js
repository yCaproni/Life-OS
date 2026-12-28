let financeMonth = dateKey().slice(0,7);
let financeFilter = "Todos";

const expenseGroups = [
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

const incomeGroups = [
"Salário",
"Renda extra",
"Benefícios",
"Reembolso",
"Outros"
];

function financeDate(d){
return String(d||"").split("-").reverse().join("/");
}

function financeNumber(n){
return Math.round(Number(n||0)*100)/100;
}

function financeField(form,label,type,value){
const wrapper=el("label",label);
const input=el("input");
input.type=type;
input.value=value??"";
wrapper.append(input);
form.append(wrapper);
return input;
}

function financeSelect(form,label,options,value){
const wrapper=el("label",label);
const select=el("select");

for(const text of options){
const option=el("option",text);
option.value=text;
select.append(option);
}

if(options.includes(value))select.value=value;
wrapper.append(select);
form.append(wrapper);
return select;
}

function financeTotals(items){
let income=0;
let expense=0;
let pending=0;

for(const r of items){
const value=Number(r.value||0);

if(r.category==="Receita"){
income+=value;
}else if(r.category==="Despesa"){
expense+=value;
if(r.paid===false)pending+=value;
}
}

return {
income,
expense,
pending,
balance:income-expense
};
}

function financeChart(items){
const card=el("div",undefined,"card");
card.append(el("h2","Despesas por categoria"));

const groups=new Map();

for(const r of items){
if(r.category!=="Despesa")continue;
const name=r.group||"Outros";
groups.set(name,(groups.get(name)||0)+Number(r.value||0));
}

const values=[...groups.entries()].sort((a,b)=>b[1]-a[1]);
const total=values.reduce((s,r)=>s+r[1],0);

const colors=[
"#b59afa",
"#55d6a0",
"#f4ce70",
"#69a8f5",
"#f47e91",
"#f49a65",
"#55cfcf"
];

if(!total){
card.append(el("p","Nenhuma despesa no período.","muted"));
return card;
}

values.forEach(([name,value],i)=>{
const pct=value/total*100;
const row=el("div",undefined,"row");

row.append(
el("strong",name),
el("small",money(value)+" • "+pct.toFixed(1)+"%")
);

const bar=el("div",undefined,"progress");
const fill=el("div");
fill.style.width=pct+"%";
fill.style.background=colors[i%colors.length];

bar.append(fill);
card.append(row,bar);
});

return card;
}

function financePage(){
const c=$("content");

c.append(
el("h1","Minhas finanças"),
el("p","Organize seu dinheiro e acompanhe sua evolução.","muted")
);

const period=el("div",undefined,"card");
const month=el("input");
month.type="month";
month.value=financeMonth;

month.onchange=()=>{
if(!month.value)return;
financeMonth=month.value;
editing=null;
render();
};

period.append(el("label","Período"),month);
c.append(period);

const items=list("finance").filter(
r=>r.date?.slice(0,7)===financeMonth
);

const totals=financeTotals(items);
const grid=el("div",undefined,"grid");

grid.append(
metric("Receitas",money(totals.income),"#55d6a0"),
metric("Despesas",money(totals.expense),"#f47e91"),
metric("Saldo previsto",money(totals.balance),"#f4ce70"),
metric("Despesas a pagar",money(totals.pending),"#69a8f5")
);

c.append(grid,financeChart(items));

const formCard=el("div",undefined,"card");
const old=list("finance").find(r=>r.id===editing);

formCard.append(el("h2",old?"Editar lançamento":"Novo lançamento"));

const form=el("form");

const title=financeField(
form,"Descrição","text",old?.title
);

title.required=true;

const type=financeSelect(
form,"Tipo",["Receita","Despesa"],
old?.category||"Despesa"
);

const group=financeSelect(
form,"Categoria",
type.value==="Receita"?incomeGroups:expenseGroups,
old?.group
);

type.onchange=()=>{
group.replaceChildren();

const options=type.value==="Receita"
?incomeGroups:expenseGroups;

for(const name of options){
const option=el("option",name);
option.value=name;
group.append(option);
}
};

const value=financeField(
form,"Valor em R$","number",old?.value
);

value.required=true;
value.min="0.01";
value.step="0.01";

const date=financeField(
form,"Data","date",old?.date||dateKey()
);

date.required=true;

const payment=financeSelect(
form,"Forma de pagamento",
["Pix","Débito","Crédito","Dinheiro","Boleto","Transferência","Outros"],
old?.payment||"Pix"
);

const situation=financeSelect(
form,"Situação",
["Realizado","Pendente"],
old?.paid===false?"Pendente":"Realizado"
);

const frequency=financeSelect(
form,"Classificação",
["Variável","Fixa"],
old?.frequency||"Variável"
);

const notes=el("textarea");
notes.placeholder="Observações";
notes.value=old?.notes||"";
form.append(notes);

const submit=el("button",old?"Salvar alterações":"Adicionar lançamento");
submit.type="submit";
form.append(submit);

if(old){
form.append(btn("Cancelar",()=>{
editing=null;
render();
},"secondary"));
}

form.onsubmit=async e=>{
e.preventDefault();

if(busy||!title.value.trim())return;

const record={
...old,
id:old?.id||crypto.randomUUID(),
title:title.value.trim(),
category:type.value,
group:group.value,
date:date.value,
value:financeNumber(value.value),
payment:payment.value,
frequency:frequency.value,
paid:situation.value==="Realizado",
notes:notes.value,
done:situation.value==="Realizado"
};

const next=old
?list("finance").map(r=>r.id===old.id?record:r)
:[...list("finance"),record];

submit.disabled=true;

if(await save("finance",next)){
financeMonth=record.date.slice(0,7);
editing=null;
render();
}else{
submit.disabled=false;
}
};

formCard.append(form);
c.append(formCard);

c.append(financeImportCard());

const history=el("div",undefined,"card");
history.append(el("h2","Lançamentos do mês"));

const filter=el("select");

for(const name of ["Todos","Receita","Despesa","Pendentes"]){
const option=el("option",name);
option.value=name;
filter.append(option);
}

filter.value=financeFilter;
filter.onchange=()=>{
financeFilter=filter.value;
render();
};

history.append(filter);

const filtered=items.filter(r=>{
if(financeFilter==="Todos")return true;
if(financeFilter==="Pendentes")return r.paid===false;
return r.category===financeFilter;
});

filtered.sort((a,b)=>b.date.localeCompare(a.date));

if(!filtered.length){
history.append(el("p","Nenhum lançamento encontrado.","muted"));
}

for(const r of filtered){
const entry=el("div",undefined,"entry");
const row=el("div",undefined,"row");

const amount=el("strong",
(r.category==="Receita"?"+ ":"− ")+money(r.value)
);

amount.style.color=r.category==="Receita"
?"#55d6a0":"#f47e91";

row.append(el("strong",r.title),amount);

entry.append(
row,
el("p",financeDate(r.date)+" • "+(r.group||"Outros"),"muted"),
el("small",(r.payment||"Não informado")+" • "+(r.paid===false?"Pendente":"Realizado"))
);

if(r.notes)entry.append(el("p",r.notes));

const actions=el("div",undefined,"actions");

actions.append(
btn(r.paid===false?"Marcar realizado":"Marcar pendente",async()=>{
const paid=r.paid===false;
const next=list("finance").map(x=>
x.id===r.id?{...x,paid,done:paid}:x
);
if(await save("finance",next))render();
},"secondary"),

btn("Editar",()=>{
if(busy)return;
editing=r.id;
render();
window.scrollTo(0,0);
},"secondary"),

btn("Excluir",async()=>{
if(confirm("Excluir este lançamento?")){
if(await save("finance",list("finance").filter(x=>x.id!==r.id)))render();
}
},"danger")
);

entry.append(actions);
history.append(entry);
}

c.append(history);
}

function parseFinanceValue(raw){
let s=String(raw||"").trim()
.replace(/R\$/g,"")
.replace(/\s/g,"");

if(s.includes(",")&&s.includes(".")){
if(s.lastIndexOf(",")>s.lastIndexOf(".")){
s=s.replace(/\./g,"").replace(",",".");
}else{
s=s.replace(/,/g,"");
}
}else if(s.includes(",")){
s=s.replace(",",".");
}

return Number(s);
}

function parseFinanceDate(raw){
const s=String(raw||"").trim();

let result="";

if(/^\d{4}-\d{2}-\d{2}$/.test(s)){
result=s;
}else if(/^\d{2}\/\d{2}\/\d{4}$/.test(s)){
const [d,m,y]=s.split("/");
result=y+"-"+m+"-"+d;
}else if(/^\d{8}/.test(s)){
result=s.slice(0,4)+"-"+s.slice(4,6)+"-"+s.slice(6,8);
}

if(!result)return "";

const date=new Date(result+"T12:00:00");

if(Number.isNaN(date.getTime()))return "";
if(dateKey(date)!==result)return "";

return result;
}

function normalizeFinanceText(s){
return String(s||"")
.normalize("NFD")
.replace(/[\u0300-\u036f]/g,"")
.toLowerCase()
.trim();
}

function parseCSVRows(text,separator){
const rows=[];
let row=[];
let field="";
let quoted=false;

for(let i=0;i<text.length;i++){
const ch=text[i];

if(ch==='"'){
if(quoted&&text[i+1]==='"'){
field+='"';
i++;
}else{
quoted=!quoted;
}
}else if(ch===separator&&!quoted){
row.push(field);
field="";
}else if((ch==="\n"||ch==="\r")&&!quoted){
if(ch==="\r"&&text[i+1]==="\n")i++;
row.push(field);
if(row.some(v=>v.trim()))rows.push(row);
row=[];
field="";
}else{
field+=ch;
}
}

row.push(field);
if(row.some(v=>v.trim()))rows.push(row);

return rows;
}

function parseFinanceCSV(text){
text=text.replace(/^\uFEFF/,"");

const first=text.split(/\r?\n/)[0];

const separator=first.includes(";")?";":
first.includes("\t")?"\t":",";

const rows=parseCSVRows(text,separator);

if(rows.length<2){
throw new Error("O CSV não contém lançamentos.");
}

const headers=rows.shift().map(normalizeFinanceText);

const find=names=>headers.findIndex(h=>names.includes(h));

const dateIndex=find([
"data","date","data lancamento",
"data de lancamento","transaction date"
]);

const titleIndex=find([
"descricao","description","historico",
"titulo","title","memo","lancamento"
]);

const valueIndex=find([
"valor","amount","value","valor (r$)"
]);

const typeIndex=find([
"tipo","type","natureza"
]);

const idIndex=find([
"id","identificador","fitid"
]);

if(dateIndex<0||titleIndex<0||valueIndex<0){
throw new Error(
"CSV incompatível. São necessárias as colunas Data, Descrição e Valor."
);
}

const output=[];
let ignored=0;

for(const row of rows){
const date=parseFinanceDate(row[dateIndex]);
const title=String(row[titleIndex]||"").trim();
const raw=String(row[valueIndex]||"").trim();
const value=parseFinanceValue(raw);

if(!date||!title||!raw||!Number.isFinite(value)||value===0){
ignored++;
continue;
}

const type=normalizeFinanceText(row[typeIndex]);

const expense=[
"despesa","debito","saida","debit"
].includes(type);

const income=[
"receita","credito","entrada","credit"
].includes(type);

output.push({
title,
date,
value:Math.abs(financeNumber(value)),
category:expense?"Despesa":income?"Receita":value<0?"Despesa":"Receita",
externalId:idIndex>=0?String(row[idIndex]||""):""
});
}

return {items:output,ignored};
}

function parseFinanceOFX(text){
const blocks=text.match(
/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi
)||[];

const output=[];
let ignored=0;

for(const block of blocks){
const get=tag=>{
const regex=new RegExp("<"+tag+">([^<\\r\\n]*)","i");
return block.match(regex)?.[1]?.trim()||"";
};

const date=parseFinanceDate(get("DTPOSTED"));
const raw=get("TRNAMT");
const value=parseFinanceValue(raw);
const title=get("NAME")||get("MEMO")||"Movimentação bancária";

if(!date||!raw||!Number.isFinite(value)||value===0){
ignored++;
continue;
}

output.push({
title,
date,
value:Math.abs(financeNumber(value)),
category:value<0?"Despesa":"Receita",
externalId:get("FITID")
});
}

return {items:output,ignored};
}

function financeFingerprint(r){
return [
r.date,
normalizeFinanceText(r.title),
Number(r.value).toFixed(2),
r.category
].join("|");
}

function financeImportCard(){
const card=el("div",undefined,"card");

card.append(
el("h2","Importar extrato bancário"),
el("p","Selecione um extrato CSV ou OFX. Revise os lançamentos antes de importar.","muted")
);

const file=el("input");
file.type="file";
file.accept=".csv,.ofx";

const preview=el("div");
const source=el("input");
source.placeholder="Banco ou conta (ex.: Nubank)";
source.maxLength=80;

card.append(
el("label","Identificação da conta"),
source,
file,
preview
);

file.onchange=async()=>{
preview.replaceChildren();

const selected=file.files?.[0];
if(!selected)return;

if(selected.size>5000000){
preview.append(el("p","Arquivo muito grande. Limite de 5 MB."));
return;
}

try{
const buffer=await selected.arrayBuffer();

let text=new TextDecoder("utf-8").decode(buffer);

if(text.includes("\uFFFD")){
text=new TextDecoder("windows-1252").decode(buffer);
}

const isOFX=selected.name.toLowerCase().endsWith(".ofx");

const parsed=isOFX
?parseFinanceOFX(text)
:parseFinanceCSV(text);

if(!parsed.items.length){
throw new Error("Nenhum lançamento válido encontrado.");
}

if(parsed.items.length>2000){
throw new Error("Importe extratos com até 2.000 lançamentos por vez.");
}

const items=parsed.items;

preview.append(
el("h2","Revisão da importação"),
el("p",items.length+" lançamentos encontrados."),
el("small",parsed.ignored+" linhas ignoradas.")
);

const selections=[];

for(const item of items){
const line=el("div",undefined,"entry");

const check=el("input");
check.type="checkbox";
check.checked=true;
check.style.width="22px";

const type=el("select");

for(const name of ["Receita","Despesa"]){
const option=el("option",name);
option.value=name;
type.append(option);
}

type.value=item.category;

line.append(
check,
el("strong",item.title),
el("p",financeDate(item.date)+" • "+money(item.value)),
type
);

preview.append(line);
selections.push({item,check,type});
}

const importButton=btn("Confirmar importação",async()=>{
if(busy)return;

const account=source.value.trim();

if(!account){
alert("Informe o banco ou a conta.");
return;
}

const existing=list("finance");

const fingerprints=new Set(
existing.filter(r=>r.source===account)
.map(financeFingerprint)
);

const ids=new Set(
existing.filter(r=>r.source===account&&r.externalId)
.map(r=>r.externalId)
);

const additions=[];
let duplicates=0;

for(const entry of selections){
if(!entry.check.checked)continue;

const r={
...entry.item,
category:entry.type.value,
source:account
};

const fingerprint=financeFingerprint(r);

if(r.externalId?ids.has(r.externalId):fingerprints.has(fingerprint)){
duplicates++;
continue;
}

if(r.externalId)ids.add(r.externalId);
fingerprints.add(fingerprint);

additions.push({
...r,
id:crypto.randomUUID(),
group:"Outros",
payment:"Outros",
frequency:"Variável",
paid:true,
done:true,
notes:"Importado de extrato bancário"
});
}

if(!additions.length){
alert("Nenhum lançamento novo. Duplicados: "+duplicates);
return;
}

if(!confirm("Importar "+additions.length+" lançamentos? Duplicados ignorados: "+duplicates))return;

importButton.disabled=true;

if(await save("finance",[...existing,...additions])){
financeMonth=additions[0].date.slice(0,7);
alert(additions.length+" lançamentos importados.");
render();
}else{
importButton.disabled=false;
}
});

preview.append(importButton);

}catch(error){
preview.append(el("p",error.message));
}
};

return card;
}
