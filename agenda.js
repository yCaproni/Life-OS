let agendaMonth=dateKey().slice(0,7);
let agendaDay=dateKey();
let agendaView="Calendário";
let agendaFilter="Todas";

const agendaColors={
"Trabalho":"#69a8f5",
"Faculdade":"#b59afa",
"Treino":"#f49a65",
"Corrida":"#55cfcf",
"Saúde":"#f47e91",
"Pessoal":"#55d6a0",
"Financeiro":"#f4ce70",
"Lazer":"#e7a1cf",
"Outros":"#adb9cd"
};

function aShift(date,n){
const d=new Date(date+"T12:00:00");
d.setDate(d.getDate()+n);
return dateKey(d);
}

function aMonth(m,n){
const [y,k]=m.split("-").map(Number);
return dateKey(new Date(y,k-1+n,1)).slice(0,7);
}

function aMonthName(m){
return new Date(m+"-01T12:00:00")
.toLocaleDateString("pt-BR",{
month:"long",year:"numeric"
});
}

function aCard(title){
const c=el("div",undefined,"card");
c.append(el("h2",title));
return c;
}

function aItems(){
return list("agenda");
}

function aArea(r){
return r.area||"Outros";
}

function aColor(r){
return agendaColors[aArea(r)]||agendaColors.Outros;
}

function aFiltered(){
return aItems().filter(r=>
agendaFilter==="Todas"||
aArea(r)===agendaFilter
);
}

function aConflict(r,items){
if(!r.start||!r.end||r.done)return false;

return items.some(x=>
x.id!==r.id&&
x.date===r.date&&
!x.done&&
x.start&&x.end&&
r.start<x.end&&
r.end>x.start
);
}

async function aSave(items){
if(await save("agenda",items)){
editing=null;
render();
return true;
}
return false;
}

function aSelectDay(d){
if(busy)return;
agendaDay=d;
agendaMonth=d.slice(0,7);
render();
}

function agendaPage(){
const c=$("content");

c.append(
el("h1","Minha agenda"),
el("p","Organize seu tempo e suas prioridades. • v1.3","muted")
);

const all=aItems();
const today=dateKey();

const grid=el("div",undefined,"grid");

grid.append(
metric("Hoje",String(all.filter(r=>r.date===today).length),"#69a8f5"),
metric("Pendentes",String(all.filter(r=>!r.done).length),"#f4ce70"),
metric("Concluídas",String(all.filter(r=>r.done).length),"#55d6a0"),
metric("Atrasadas",String(all.filter(r=>!r.done&&r.date<today).length),"#f47e91")
);

c.append(grid);

const controls=el("div",undefined,"actions");

for(const name of ["Calendário","Semana","Hoje","Tarefas"]){
controls.append(btn(name,()=>{
if(busy)return;
agendaView=name;
editing=null;
if(name==="Hoje"){
agendaDay=dateKey();
agendaMonth=agendaDay.slice(0,7);
}
render();
},agendaView===name?"":"secondary"));
}

controls.style.marginBottom="15px";
c.append(controls);

const filter=fSelect(
c,"Categoria",
["Todas",...Object.keys(agendaColors)],
agendaFilter
);

filter.onchange=()=>{
if(busy)return;
agendaFilter=filter.value;
render();
};

const old=all.find(r=>r.id===editing);
const formBox=aCard(old?"Editar atividade":"Nova atividade");
formBox.hidden=!old;

const add=btn(old?"Fechar formulário":"+ Nova atividade",()=>{
if(busy)return;
formBox.hidden=!formBox.hidden;
add.textContent=formBox.hidden
?"+ Nova atividade":"Fechar formulário";
});

add.style.marginBottom="15px";
c.append(add);

aForm(formBox,old);
c.append(formBox);

if(agendaView==="Calendário"){
aCalendar(c);
aDayList(c,agendaDay);
}else if(agendaView==="Semana"){
aWeek(c);
}else if(agendaView==="Hoje"){
aDayList(c,dateKey());
}else{
aTasks(c);
}
}

function aForm(box,old){

const form=el("form");

const title=fField(
form,"Título","text",old?.title
);
title.required=true;

const type=fSelect(
form,"Tipo",
["Tarefa","Compromisso"],
old?.category||"Compromisso"
);

const area=fSelect(
form,"Categoria",
Object.keys(agendaColors),
old?.area||"Pessoal"
);

const date=fField(
form,"Data","date",
old?.date||agendaDay
);
date.required=true;

const start=fField(
form,"Horário inicial","time",
old?.start||""
);

const end=fField(
form,"Horário final","time",
old?.end||""
);

const priority=fSelect(
form,"Prioridade",
["Baixa","Normal","Alta"],
old?.priority||"Normal"
);

const location=fField(
form,"Local ou link","text",
old?.location||""
);

const notes=el("textarea");
notes.placeholder="Observações";
notes.rows=3;
notes.value=old?.notes||"";
form.append(notes);

const recurrence=fSelect(
form,"Repetição",
["Não repetir","Diariamente","Dias úteis","Semanalmente","Mensalmente"],
"Não repetir"
);

const until=fField(
form,"Repetir até","date",
aShift(dateKey(),30)
);

const toggle=()=>{
until.parentElement.hidden=
recurrence.value==="Não repetir";
};

recurrence.onchange=toggle;
toggle();

if(old){
recurrence.parentElement.hidden=true;
until.parentElement.hidden=true;
}

const submit=el("button","Salvar atividade");
submit.type="submit";
form.append(submit);

form.append(btn("Cancelar",()=>{
if(busy)return;
editing=null;
render();
},"secondary"));

form.onsubmit=async e=>{
e.preventDefault();

if(busy||!title.value.trim())return;

if(end.value&&!start.value){
return alert("Informe o horário inicial.");
}

if(start.value&&end.value&&end.value<=start.value){
return alert("O horário final deve ser posterior ao inicial.");
}

const record={
...old,
id:old?.id||crypto.randomUUID(),
title:title.value.trim(),
category:type.value,
area:area.value,
date:date.value,
start:start.value,
end:end.value,
priority:priority.value,
location:location.value.trim(),
notes:notes.value,
done:old?.done||false
};

let additions=[record];

if(!old&&recurrence.value!=="Não repetir"){

if(!until.value||until.value<date.value){
return alert("Informe uma data final válida.");
}

const days=Math.round(
(new Date(until.value+"T12:00:00")-
new Date(date.value+"T12:00:00"))/86400000
);

if(days>366){
return alert("Limite de repetição: um ano.");
}

const series=crypto.randomUUID();

record.series=series;

for(let i=1;i<=366;i++){

let d;

if(recurrence.value==="Mensalmente"){
const m=aMonth(date.value.slice(0,7),i);
const [y,k]=m.split("-").map(Number);
const day=Math.min(
Number(date.value.slice(8)),
new Date(y,k,0).getDate()
);
d=m+"-"+String(day).padStart(2,"0");
}else{
d=aShift(
date.value,
recurrence.value==="Semanalmente"?i*7:i
);
}

if(d>until.value)break;

if(recurrence.value==="Dias úteis"){
const weekday=new Date(d+"T12:00:00").getDay();
if(weekday===0||weekday===6)continue;
}

additions.push({
...record,
id:crypto.randomUUID(),
date:d,
done:false,
series
});

}

if(recurrence.value==="Dias úteis"){
additions=additions.filter(r=>{
const w=new Date(r.date+"T12:00:00").getDay();
return w!==0&&w!==6;
});
}

if(!additions.length){
return alert("Nenhuma data válida no período.");
}

}

const conflicts=additions.filter(r=>
aConflict(r,aItems())
);

if(conflicts.length&&!confirm(
conflicts.length+
" atividade(s) possuem conflito de horário. Salvar mesmo assim?"
))return;

if(additions.length>1&&!confirm(
"Criar "+additions.length+" atividades?"
))return;

const next=old
?aItems().map(r=>r.id===old.id?record:r)
:[...aItems(),...additions];

submit.disabled=true;

try{
if(await save("agenda",next)){
agendaDay=record.date;
agendaMonth=record.date.slice(0,7);
editing=null;
render();
}
}finally{
submit.disabled=false;
}

};

box.append(form);
}

function aCalendar(c){

const box=aCard("Calendário mensal");
const row=el("div",undefined,"row");

row.append(
btn("‹",()=>{
if(busy)return;
agendaMonth=aMonth(agendaMonth,-1);
agendaDay=agendaMonth+"-01";
render();
},"secondary"),

el("strong",aMonthName(agendaMonth)),

btn("›",()=>{
if(busy)return;
agendaMonth=aMonth(agendaMonth,1);
agendaDay=agendaMonth+"-01";
render();
},"secondary"),

btn("Hoje",()=>{
aSelectDay(dateKey());
},"secondary")
);

box.append(row);

const grid=el("div");

grid.style.display="grid";
grid.style.gridTemplateColumns="repeat(7,minmax(0,1fr))";
grid.style.gap="5px";
grid.style.marginTop="15px";

for(const d of ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"]){
const label=el("small",d);
label.style.textAlign="center";
grid.append(label);
}

const first=agendaMonth+"-01";
const weekday=new Date(first+"T12:00:00").getDay();
const items=aFiltered();

for(let i=0;i<42;i++){

const d=aShift(first,i-weekday);

const dayItems=items.filter(r=>r.date===d);

const b=btn("",()=>aSelectDay(d),"secondary");

b.style.minHeight="64px";
b.style.padding="5px 2px";
b.style.minWidth="0";

b.style.background=d===agendaDay
?"#40345b":"#151a23";

b.style.border=d===dateKey()
?"1px solid #b59afa":"1px solid #303847";

if(d.slice(0,7)!==agendaMonth){
b.style.opacity=".4";
}

b.append(el("strong",String(Number(d.slice(8)))));

const dots=el("div");

dots.style.display="flex";
dots.style.justifyContent="center";
dots.style.flexWrap="wrap";
dots.style.gap="3px";
dots.style.marginTop="5px";

for(const r of dayItems.slice(0,5)){

const dot=el("span");

dot.style.width="7px";
dot.style.height="7px";
dot.style.borderRadius="50%";
dot.style.background=aColor(r);

if(r.done)dot.style.opacity=".4";

dots.append(dot);

}

b.append(dots);

if(dayItems.length){
b.append(el("small",String(dayItems.length)));
}

b.title=dayItems.map(r=>r.title).join("\n");

grid.append(b);

}

box.append(grid);
c.append(box);

const legend=el("div",undefined,"actions");

for(const [name,color] of Object.entries(agendaColors)){
const item=el("small","● "+name);
item.style.color=color;
legend.append(item);
}

legend.style.marginBottom="15px";
c.append(legend);

}

function aWeek(c){

const day=new Date(agendaDay+"T12:00:00");
const monday=aShift(
agendaDay,-((day.getDay()+6)%7)
);

const box=aCard("Minha semana");

const row=el("div",undefined,"row");

row.append(
btn("‹ Semana",()=>{
aSelectDay(aShift(agendaDay,-7));
},"secondary"),

el("strong",dateBR(monday)+" – "+dateBR(aShift(monday,6))),

btn("Semana ›",()=>{
aSelectDay(aShift(agendaDay,7));
},"secondary")
);

box.append(row);
c.append(box);

for(let i=0;i<7;i++){
aDayList(c,aShift(monday,i));
}

}

function aDayList(c,date){

const title=new Date(date+"T12:00:00")
.toLocaleDateString("pt-BR",{
weekday:"long",day:"numeric",month:"long"
});

const box=aCard(title);

const items=aFiltered()
.filter(r=>r.date===date)
.sort((a,b)=>
(a.start||"99:99").localeCompare(b.start||"99:99")
);

if(!items.length){
box.append(el("p","Nenhuma atividade neste dia.","muted"));
}

for(const r of items){
box.append(aEntry(r));
}

c.append(box);

}

function aTasks(c){

const box=aCard("Minhas tarefas");

const filter=fSelect(
box,"Situação",
["Pendentes","Concluídas","Atrasadas","Todas"],
"Pendentes"
);

const search=fField(
box,"Pesquisar","search",""
);

const result=el("div");
box.append(result);

function show(){

result.replaceChildren();

const items=aFiltered().filter(r=>{

if(r.category!=="Tarefa")return false;

if(!r.title.toLowerCase().includes(
search.value.toLowerCase().trim()
))return false;

if(filter.value==="Pendentes")return !r.done;
if(filter.value==="Concluídas")return r.done;
if(filter.value==="Atrasadas")return !r.done&&r.date<dateKey();

return true;

}).sort((a,b)=>a.date.localeCompare(b.date));

if(!items.length){
result.append(el("p","Nenhuma tarefa encontrada.","muted"));
}

for(const r of items){
result.append(aEntry(r));
}

}

filter.onchange=show;
search.oninput=show;

show();
c.append(box);

}

function aEntry(r){

const entry=el("div",undefined,"entry");

entry.style.borderLeft="3px solid "+aColor(r);
entry.style.paddingLeft="12px";
entry.style.marginBottom="8px";

const row=el("div",undefined,"row");

const title=el("strong",r.title);

if(r.done){
title.style.textDecoration="line-through";
title.style.opacity=".6";
}

row.append(title);

const priority=el("small",r.priority||"Normal");

priority.style.color=
r.priority==="Alta"?"#f47e91":
r.priority==="Baixa"?"#55d6a0":"#f4ce70";

row.append(priority);
entry.append(row);

const time=r.start
?r.start+(r.end?" – "+r.end:"")
:"Sem horário";

entry.append(
el("p",dateBR(r.date)+" • "+time,"muted")
);

const area=el("small",aArea(r)+" • "+r.category);
area.style.color=aColor(r);

entry.append(area);

if(r.location){
entry.append(el("p","Local: "+r.location,"muted"));
}

if(r.notes){
entry.append(el("p",r.notes));
}

if(!r.done&&r.date<dateKey()){
const warning=el("p","Atividade atrasada");
warning.style.color="#f47e91";
entry.append(warning);
}

if(aConflict(r,aItems())){
const warning=el("p","Conflito de horário");
warning.style.color="#f4ce70";
entry.append(warning);
}

const actions=el("div",undefined,"actions");

actions.append(

btn(r.done?"Reabrir":"Concluir",async()=>{
if(busy)return;
await aSave(aItems().map(x=>
x.id===r.id?{...x,done:!x.done}:x
));
},"secondary"),

btn("Editar",()=>{
if(busy)return;
editing=r.id;
agendaDay=r.date;
agendaMonth=r.date.slice(0,7);
render();
window.scrollTo(0,0);
},"secondary"),

btn("Excluir",async()=>{
if(busy)return;

if(r.series){

const choice=prompt(
"Digite 1 para excluir apenas esta atividade.\n"+
"Digite 2 para excluir esta e as futuras da mesma série."
);

if(choice==="1"){
await aSave(aItems().filter(x=>x.id!==r.id));
}else if(choice==="2"){
await aSave(aItems().filter(x=>
x.series!==r.series||x.date<r.date
));
}

}else if(confirm("Excluir esta atividade?")){

await aSave(aItems().filter(x=>x.id!==r.id));

}

},"danger")

);

entry.append(actions);

return entry;

}

// FIM DO AGENDA.JS 1.3
