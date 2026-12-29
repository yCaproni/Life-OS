function fNorm(s){
return String(s||"")
.normalize("NFD")
.replace(/[\u0300-\u036f]/g,"")
.toLowerCase()
.trim();
}

function fValue(raw){
let s=String(raw??"").trim()
.replace(/R\$/g,"")
.replace(/\s/g,"");

if(/^\(.*\)$/.test(s)){
s="-"+s.slice(1,-1);
}

if(s.includes(",")){
if(s.includes(".")&&s.lastIndexOf(".")>s.lastIndexOf(",")){
s=s.replace(/,/g,"");
}else{
s=s.replace(/\./g,"").replace(",",".");
}
}

if(!/^[+-]?\d+(\.\d+)?$/.test(s)){
return NaN;
}

return Number(s);
}

function fValidDate(raw){
let s=String(raw||"").trim();

if(/^\d{2}\/\d{2}\/\d{4}$/.test(s)){
s=s.split("/").reverse().join("-");
}else if(/^\d{8}/.test(s)){
s=s.slice(0,4)+"-"+s.slice(4,6)+"-"+s.slice(6,8);
}

if(!/^\d{4}-\d{2}-\d{2}$/.test(s)){
return "";
}

const d=new Date(s+"T12:00:00");

return !isNaN(d.getTime())&&dateKey(d)===s?s:"";
}

function fRows(text,sep){
const rows=[];
let row=[],field="",quoted=false;

for(let i=0;i<text.length;i++){

const ch=text[i];

if(ch==='"'){

if(quoted&&text[i+1]==='"'){
field+='"';
i++;
}else{
quoted=!quoted;
}

}else if(ch===sep&&!quoted){

row.push(field);
field="";

}else if((ch==="\n"||ch==="\r")&&!quoted){

if(ch==="\r"&&text[i+1]==="\n")i++;

row.push(field);

if(row.some(x=>x.trim())){
rows.push(row);
}

row=[];
field="";

}else{
field+=ch;
}
}

if(quoted){
throw Error("CSV com aspas incompletas.");
}

row.push(field);

if(row.some(x=>x.trim())){
rows.push(row);
}

return rows;
}

function fParse(text,ofx){

const out=[];
let ignored=0;

function add(d,t,v,type,id){

const date=fValidDate(d);
const value=fValue(v);
const title=String(t||"").trim();

if(!date||!title||!Number.isFinite(value)||Math.abs(fNumber(value))===0){
ignored++;
return;
}

const kind=fNorm(type);

const category=
["despesa","debito","saida","debit"].includes(kind)
?"Despesa":
["receita","credito","entrada","credit"].includes(kind)
?"Receita":
value<0?"Despesa":"Receita";

out.push({
date,
title,
value:Math.abs(fNumber(value)),
category,
externalId:String(id||"").trim()
});

}

if(ofx){

const blocks=text.match(
/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi
)||[];

for(const block of blocks){

const get=t=>block.match(
new RegExp("<"+t+">([^<\\r\\n]*)","i")
)?.[1]?.trim()||"";

add(
get("DTPOSTED"),
get("NAME")||get("MEMO")||"Movimentação",
get("TRNAMT"),
"",
get("FITID")
);

}

}else{

text=text.replace(/^\uFEFF/,"").trim();

const first=text.split(/\r?\n/)[0];

const separator=first.includes(";")?";":
first.includes("\t")?"\t":",";

const rows=fRows(text,separator);

const headers=(rows.shift()||[]).map(fNorm);

const find=names=>headers.findIndex(
x=>names.includes(x)
);

const d=find([
"data","date","data lancamento",
"data de lancamento","transaction date"
]);

const t=find([
"descricao","description","historico",
"titulo","title","memo","lancamento"
]);

const v=find([
"valor","amount","value","valor (r$)"
]);

const ty=find([
"tipo","type","natureza"
]);

const id=find([
"id","identificador","fitid"
]);

if(Math.min(d,t,v)<0){
throw Error("O CSV precisa conter Data, Descrição e Valor.");
}

for(const r of rows){

add(
r[d],
r[t],
r[v],
r[ty],
r[id]
);

}

}

return {out,ignored};

}

function fFingerprint(r){

return [
r.date,
fNorm(r.title),
Number(r.value).toFixed(2)
].join("|");

}

function fImport(c){

const box=fCard("Importar extrato bancário");

box.append(el("p",
"Importe arquivos CSV ou OFX, ou cole o conteúdo de um extrato. Revise os lançamentos antes de salvar.",
"muted"));

const source=fField(
box,"Banco ou conta","text",""
);

source.placeholder="Ex.: Nubank";

const method=fSelect(
box,"Método de importação",
["Selecionar arquivo","Colar conteúdo"],
"Selecionar arquivo"
);

const fileBox=el("div");

const file=fField(
fileBox,"Arquivo CSV ou OFX","file"
);

file.accept=".csv,.ofx";

const pasteBox=el("div");

pasteBox.hidden=true;

const paste=el("textarea");

paste.rows=7;

paste.placeholder=
"Data;Descrição;Valor\n"+
"05/01/2027;Salário;3000\n"+
"06/01/2027;Mercado;-150";

pasteBox.append(paste);

const preview=el("div");

let revision=0;

function clearPreview(){
revision++;
preview.replaceChildren();
}

method.onchange=()=>{

fileBox.hidden=
method.value!=="Selecionar arquivo";

pasteBox.hidden=
method.value!=="Colar conteúdo";

clearPreview();

};

source.oninput=clearPreview;

function showPreview(parsed){

preview.replaceChildren();

if(!parsed.out.length){
throw Error("Nenhum lançamento válido encontrado.");
}

if(parsed.out.length>2000){
throw Error("Limite de 2.000 lançamentos por importação.");
}

const account=source.value.trim();

if(!account){
throw Error("Informe primeiro o banco ou conta.");
}

const same=list("finance").filter(
r=>fNorm(r.source)===fNorm(account)
);

const ids=new Set(
same.filter(r=>r.externalId)
.map(r=>r.externalId)
);

const keys=new Set(
same.map(fFingerprint)
);

preview.append(
el("h2","Revisar lançamentos"),
el("p",parsed.out.length+
" encontrados • "+
parsed.ignored+" linhas ignoradas")
);

const selections=[];

const summary=el("div",undefined,"card");

preview.append(summary);

function updateSummary(){

let income=0;
let expense=0;
let count=0;

for(const x of selections){

if(!x.check.checked)continue;

if(x.type.value==="Ignorar")continue;

count++;

if(x.type.value==="Receita"){
income+=x.r.value;
}else{
expense+=x.r.value;
}

}

summary.replaceChildren(
el("strong",count+" selecionados"),
el("p","Receitas: "+money(income)),
el("p","Despesas: "+money(expense)),
el("p","Saldo das movimentações: "+
money(income-expense))
);

}

for(const r of parsed.out){

const entry=el("div",undefined,"entry");

const duplicate=r.externalId
?ids.has(r.externalId)||keys.has(fFingerprint(r))
:keys.has(fFingerprint(r));

const check=el("input");

check.type="checkbox";
check.checked=!duplicate;
check.style.width="22px";

entry.append(
check,
el("strong",r.title),
el("p",fCreditDate(r.date)+" • "+money(r.value))
);

if(duplicate){

const warning=el("p",
"Possível lançamento duplicado. Revise antes de selecionar."
);

warning.style.color="#f4ce70";

entry.append(warning);

}

const type=fSelect(
entry,"Tipo",
["Receita","Despesa","Ignorar"],
r.category
);

const group=fSelect(
entry,"Categoria",
r.category==="Receita"
?incomeGroups:expenseGroups,
"Outros"
);

type.onchange=()=>{

group.replaceChildren();

for(const n of type.value==="Receita"
?incomeGroups:expenseGroups){

const o=el("option",n);

o.value=n;
group.append(o);

}

group.value="Outros";

updateSummary();

};

check.onchange=updateSummary;

selections.push({
r,check,type,group,duplicate
});

preview.append(entry);

}

updateSummary();

const actions=el("div",undefined,"actions");

actions.append(

btn("Selecionar novos",()=>{

for(const x of selections){
x.check.checked=!x.duplicate;
}

updateSummary();

},"secondary"),

btn("Desmarcar todos",()=>{

for(const x of selections){
x.check.checked=false;
}

updateSummary();

},"secondary")

);

preview.append(actions);

const confirmButton=btn(
"Confirmar importação",async()=>{

if(busy)return;

const all=list("finance");

const existing=all.filter(
r=>fNorm(r.source)===fNorm(account)
);

const knownIds=new Set(
existing.filter(r=>r.externalId)
.map(r=>r.externalId)
);

const additions=[];

for(const x of selections){

if(!x.check.checked||
x.type.value==="Ignorar")continue;

const r={
...x.r,
category:x.type.value,
group:x.group.value
};

if(r.externalId&&knownIds.has(r.externalId)){
continue;
}

if(r.externalId){
knownIds.add(r.externalId);
}

additions.push({
...r,
id:crypto.randomUUID(),
source:account,
payment:"Outros",
frequency:"Variável",
paid:true,
done:true,
notes:"Importado de extrato"
});

}

if(!additions.length){
return alert("Nenhum lançamento novo selecionado.");
}

if(!confirm(
"Importar "+additions.length+
" lançamentos para "+account+"?"
))return;

confirmButton.disabled=true;

try{

if(await save("finance",[
...all,...additions
])){

financeMonth=additions[0].date.slice(0,7);

alert("Importação concluída.");

fGo("Lançamentos");

}

}finally{
confirmButton.disabled=false;
}

});

preview.append(confirmButton);

}

file.onchange=async()=>{

clearPreview();

const token=revision;

const selected=file.files?.[0];

if(!selected)return;

if(selected.size>5000000){
return alert("Limite de 5 MB por arquivo.");
}

try{

const buffer=await selected.arrayBuffer();

if(token!==revision)return;

let text=new TextDecoder("utf-8").decode(buffer);

if(text.includes("\uFFFD")){
text=new TextDecoder("windows-1252").decode(buffer);
}

const ofx=selected.name.toLowerCase()
.endsWith(".ofx");

showPreview(fParse(text,ofx));

}catch(e){

preview.append(el("p",e.message));

}

};

pasteBox.append(btn("Analisar conteúdo",()=>{

clearPreview();

try{

const text=paste.value.trim();

if(!text){
throw Error("Cole o conteúdo do extrato.");
}

if(text.length>5000000){
throw Error("Conteúdo muito grande.");
}

const ofx=/<OFX[\s>]/i.test(text);

showPreview(fParse(text,ofx));

}catch(e){

preview.append(el("p",e.message));

}

}));

box.append(
fileBox,
pasteBox,
preview
);

c.append(box);

const info=fCard("Cuidados na importação");

info.append(
el("p","Revise possíveis duplicidades antes de confirmar."),
el("p","Use a opção Ignorar para transferências entre suas próprias contas."),
el("p","Evite importar pagamentos de faturas se as compras do cartão já estiverem registradas."),
el("p","Confira se os valores positivos e negativos correspondem às receitas e despesas do seu banco."),
el("small","A leitura do arquivo acontece no navegador. Os lançamentos confirmados são enviados ao Supabase.")
);

c.append(info);

}

// FIM DO FINANCE-IMPORT 1.2.3
