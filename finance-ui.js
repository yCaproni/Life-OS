const v3Navigation=[

["PRINCIPAL",[
["Visão geral","Visão geral","⌂"],
["Planejamento financeiro","Planejamento","◈"],
["Calendário financeiro","Calendário","▦"]
]],

["MOVIMENTAÇÕES",[
["Contas e benefícios","Contas","▣"],
["Lançamentos","Lançamentos","⇄"],
["Cartões e faturas","Cartões","▰"],
["Parcelamentos","Parcelas","▱"],
["Dívidas e financiamentos","Dívidas","▥"]
]],

["PLANEJAMENTO",[
["Orçamento","Orçamento","▤"],
["Reserva financeira","Reserva","◎"],
["Metas financeiras","Metas financeiras","◇"],
["Simulador de compras","Simulador","▧"]
]],

["ANÁLISES E GESTÃO",[
["Relatórios","Relatórios","▥"],
["Fechamento mensal","Fechamento","✓"],
["Importar extratos","Importar","↑"],
["Configurações","Configurações","⚙"]
]]

];

financeNavigation.splice(
0,
financeNavigation.length,
...v3Navigation.flatMap(group=>group[1])
);

financeMenu=function(){

const sidebar=$("sidebar");

sidebar.replaceChildren();

for(const [name,items] of v3Navigation){

const heading=el("div",name,"v3-menu-heading");

sidebar.append(heading);

for(const item of items){

const b=btn("",()=>financeNavigate(item[1]));

b.className="v3-menu-button";

b.append(
el("span",item[2],"v3-menu-icon"),
el("span",item[0])
);

if(financeTab===item[1]){
b.classList.add("active");
}

sidebar.append(b);

}

}

const footer=el(
"div",
"LIFE OS Finance • 3.0",
"v3-menu-footer"
);

sidebar.append(footer);

};

financeMobileMenu=function(){

const nav=$("nav");

nav.replaceChildren();

const items=[

["Visão geral","⌂","Início"],
["Contas","▣","Contas"],
["Lançamentos","⇄","Registros"],
["Planejamento","◈","Planejar"],
["Menu","☰","Mais"]

];

for(const item of items){

const b=btn("",()=>financeNavigate(item[0]));

b.append(
el("span",item[1]),
el("div",item[2])
);

if(financeTab===item[0]){
b.classList.add("active");
}

nav.append(b);

}

};

financeAllMenu=function(c){

c.append(
el("h1","Minha central financeira"),
el("p","Todos os recursos do LIFE OS.","muted")
);

for(const [name,items] of v3Navigation){

c.append(el("h2",name,"v3-section-title"));

const grid=el("div",undefined,"modules");

for(const item of items){

const b=btn("",()=>financeNavigate(item[1]),"tile");

b.append(
el("div",item[2],"icon"),
el("div",item[0])
);

grid.append(b);

}

c.append(grid);

}

};

const v3PreviousPage=financeNewPage;

financeNewPage=function(){

const c=$("content");

const pages={

"Calendário":v3Calendar,
"Relatórios":v3Reports,
"Metas financeiras":v3Goals,
"Fechamento":v3Closing,
"Configurações":v3Settings

};

if(Object.prototype.hasOwnProperty.call(
pages,financeTab
)){

pages[financeTab](c);

}else{

v3PreviousPage();

}

if(financeTab==="Visão geral"){

v3DashboardExtras(c);

}

v3FormatPage(c);

};

function v3DashboardExtras(c){

const box=fCard("Próximos compromissos");

const pending=list("finance")
.filter(r=>
r.category==="Despesa"&&
ivOutstanding(r)>0
)
.sort((a,b)=>
v3Due(a).localeCompare(v3Due(b))
)
.slice(0,6);

if(!pending.length){

box.append(el("p",
"Nenhum compromisso pendente.",
"muted"));

}

for(const r of pending){

const entry=el("div",undefined,"entry");

const row=el("div",undefined,"row");

const info=el("div");

info.append(
el("strong",r.title),
el("p",dateBR(v3Due(r)),"muted")
);

const amount=el(
"strong",
money(ivOutstanding(r))
);

amount.style.color="#f47e91";

row.append(info,amount);

entry.append(row);

if(v3Due(r)<dateKey()){

const warning=el("small","Vencido");

warning.style.color="#f47e91";

entry.append(warning);

}

box.append(entry);

}

box.append(btn(
"Abrir calendário financeiro",
()=>financeNavigate("Calendário"),
"secondary"
));

const goals=fCard("Minhas metas");

const items=list("finance_goals");

if(!items.length){

goals.append(
el("p","Nenhuma meta cadastrada.","muted"),
btn("Criar meta",()=>
financeNavigate("Metas financeiras")
)
);

}

for(const r of items.slice(0,4)){

const pct=r.target>0
?r.saved/r.target*100:0;

const row=el("div",undefined,"row");

row.append(
el("strong",r.title),
el("small",pct.toFixed(1)+"%")
);

goals.append(
row,
progress(pct),
el("p",
money(r.saved)+" de "+money(r.target),
"muted")
);

}

if(items.length){

goals.append(btn(
"Ver todas as metas",
()=>financeNavigate("Metas financeiras"),
"secondary"
));

}

const grid=el("div",undefined,"v3-dashboard-grid");

grid.append(box,goals);

c.append(grid);

}

function v3FormatPage(c){

c.classList.add("v3-content");

for(const label of c.querySelectorAll("label")){

label.classList.add("v3-field-label");

}

for(const input of c.querySelectorAll(
"input,select,textarea"
)){

input.classList.add("v3-field");

}

for(const details of c.querySelectorAll("details")){

details.classList.add("v3-details");

}

for(const small of c.querySelectorAll(".card > small")){

small.classList.add("v3-card-caption");

}

for(const input of c.querySelectorAll(
'input[type="month"]'
)){

const card=input.closest(".card");

if(card){

card.classList.add("v3-period");

}

}

}

function v3Brand(){

document.title="LIFE OS Finance 3.0";

const brand=document.querySelector(".brand");

if(brand){

brand.textContent="LIFE OS FINANCE";

}

const labels=document.querySelectorAll("header small");

if(labels[0]){

labels[0].textContent=
"Seu dinheiro, sob controle.";

}

if(labels[1]){

labels[1].textContent="Versão 3.0";

}

}

const v3Style=el("style");

v3Style.textContent=`

:root{

color-scheme:dark;

--bg:#0e1117;
--card:#181e29;
--border:#2a3342;
--accent:#b59afa;
--muted:#98a4b6;

}

body{

background:var(--bg);
font-family:Inter,system-ui,Arial,sans-serif;

}

header{

background:#151923;
padding:12px 20px;
border-bottom:1px solid var(--border);

}

header .brand{

font-size:21px;
letter-spacing:1.5px;
font-weight:800;

}

header small{

font-size:11px;
line-height:1.5;

}

#sidebar{

background:#141923;
scrollbar-width:thin;
border-right:1px solid var(--border);

}

.v3-menu-heading{

font-size:10px;
font-weight:750;
letter-spacing:1.2px;
color:#7f8ba0;
padding:18px 12px 7px;

}

#sidebar .v3-menu-button{

display:flex;
align-items:center;
justify-content:flex-start;
gap:10px;
width:100%;
padding:10px 12px;
margin:2px 0;
border-radius:8px;
font-size:13px;
font-weight:600;
text-align:left;
background:transparent;
color:#aab5c6;
border:1px solid transparent;

}

#sidebar .v3-menu-button:hover{

background:#202735;
color:white;

}

#sidebar .v3-menu-button.active{

background:#302740;
color:#c5afff;
border-left:3px solid #b59afa;

}

.v3-menu-icon{

font-size:17px;
width:22px;
flex-shrink:0;
text-align:center;

}

.v3-menu-footer{

padding:20px 12px;
font-size:11px;
color:#7f8ba0;

}

.v3-content h1{

font-size:28px;
font-weight:750;
margin:0 0 6px;

}

.v3-content h2{

font-size:16px;
font-weight:700;
margin:0 0 14px;

}

.v3-content p{

font-size:14px;
line-height:1.55;

}

.v3-content .card{

background:var(--card);
border:1px solid var(--border);
border-radius:13px;
padding:17px;
margin-bottom:14px;
min-width:0;

}

.v3-content .grid{

gap:12px;

}

.v3-content .grid>.card{

margin-bottom:0;

}

.v3-content .grid{

margin-bottom:14px;

}

.v3-content .metric{

font-size:clamp(20px,2vw,29px);
font-weight:750;
overflow-wrap:anywhere;
font-variant-numeric:tabular-nums;

}

.v3-field-label{

display:block;
font-size:12px;
color:#aab5c6;

}

.v3-field{

border:1px solid #303949;
background:#10151e;
border-radius:8px;
padding:10px 12px;
min-width:0;

}

.v3-field:focus{

outline:2px solid #b59afa;
outline-offset:1px;

}

.v3-content button{

transition:background .15s;
font-size:13px;

}

.v3-content button:hover{

filter:brightness(1.08);

}

.v3-content .actions{

gap:8px;

}

.v3-content .entry{

padding:12px 0;
border-bottom:1px solid #2a3342;

}

.v3-content .entry:last-child{

border-bottom:0;

}

.v3-details{

border:1px solid #303949;
border-radius:9px;
padding:12px;
margin:10px 0;

}

.v3-details summary{

cursor:pointer;
font-size:13px;
font-weight:650;
color:#b59afa;

}

.v3-card-caption{

display:block;
margin:6px 0;
line-height:1.5;

}

.v3-period{

padding:12px 16px!important;

}

.v3-period input[type=month]{

max-width:280px;
margin-bottom:0;

}

.v3-dashboard-grid{

display:grid;
grid-template-columns:repeat(2,minmax(0,1fr));
gap:14px;

}

.v3-section-title{

margin-top:24px!important;
color:#9ca8b9;
font-size:12px!important;
letter-spacing:1px;

}

.v3-content .tile{

min-height:100px;
border:1px solid #303949;
background:#1b2230;

}

.v3-content .tile:hover{

border-color:#b59afa;

}

@media(min-width:900px){

body.logged #sidebar{

width:250px;

}

body.logged main{

margin-left:250px;
padding-left:25px;
padding-right:25px;
max-width:none;

}

.v3-content{

max-width:1600px;
margin:auto;

}

.v3-content form{

max-width:850px;

}

}

@media(max-width:899px){

.v3-content h1{

font-size:23px;

}

.v3-content .card{

padding:14px;

}

.v3-dashboard-grid{

grid-template-columns:1fr;

}

header .brand{

font-size:17px;

}

.v3-content .metric{

font-size:23px;

}

.v3-content .row{

flex-wrap:wrap;

}

.v3-content .modules{

grid-template-columns:repeat(2,minmax(0,1fr));

}

.v3-content .tile{

font-size:12px;

}

}

`;

document.head.append(v3Style);

v3Brand();

if(ready){

render();

}

// FIM DO FINANCE-UI 3.0
