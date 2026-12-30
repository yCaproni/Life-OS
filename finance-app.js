const financeNavigation=[
["Visão geral","Visão geral","▦"],
["Contas e benefícios","Contas","▣"],
["Lançamentos","Lançamentos","⇄"],
["Orçamento","Orçamento","▤"],
["Cartões e faturas","Cartões","▰"],
["Parcelamentos","Parcelas","▱"],
["Reserva financeira","Reserva","◎"],
["Simulador de compras","Simulador","▧"],
["Importar extratos","Importar","↑"]
];

const financeOriginalPage=financePage;

function financeNavigate(tab){

if(busy||!ready)return;

page="finance";
financeTab=tab;
editing=null;

if(typeof accountEditing!=="undefined"){
accountEditing=null;
}

render();
window.scrollTo(0,0);

}

function financeMenu(){

const s=$("sidebar");

s.replaceChildren();

const heading=el("small","GESTÃO FINANCEIRA");

heading.style.padding="12px";

s.append(heading);

for(const item of financeNavigation){

const b=btn("",()=>financeNavigate(item[1]));

const icon=el("span",item[2]);

icon.style.fontSize="19px";
icon.style.width="24px";

b.append(icon,el("span",item[0]));

if(financeTab===item[1]){
b.classList.add("active");
}

s.append(b);

}

const footer=el("div",undefined,"muted");

footer.style.padding="20px 12px";
footer.textContent="LIFE OS Finance • 2.1";

s.append(footer);

}

function financeMobileMenu(){

const nav=$("nav");

nav.replaceChildren();

const items=[
["Visão geral","⌂","Início"],
["Contas","▣","Contas"],
["Lançamentos","⇄","Registros"],
["Cartões","▰","Cartões"]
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

const more=btn("",()=>financeNavigate("Menu"));

more.append(
el("span","☰"),
el("div","Mais")
);

if(financeTab==="Menu"){
more.classList.add("active");
}

nav.append(more);

}

function financeAllMenu(c){

c.append(el("h1","Minha vida financeira"));

const g=el("div",undefined,"modules");

for(const item of financeNavigation){

const b=btn("",()=>financeNavigate(item[1]),"tile");

b.append(
el("div",item[2],"icon"),
el("div",item[0])
);

g.append(b);

}

c.append(g);

}

function financeAccountSummary(c){

const box=fCard("Meus recursos hoje");

if(typeof acTotals!=="function"){

box.append(el("p",
"O módulo de contas ainda não foi carregado.",
"muted"));

c.append(box);
return;

}

if(!acAccounts().length){

box.append(
el("p",
"Cadastre suas contas para acompanhar o dinheiro disponível e seus benefícios."
),
btn("Cadastrar minhas contas",()=>{
financeNavigate("Contas");
})
);

c.append(box);
return;

}

const totals=acTotals();

const g=el("div",undefined,"grid");

g.append(

metric(
"Dinheiro disponível",
money(totals.available),
totals.available<0?"#f47e91":"#55d6a0"
),

metric(
"Benefícios",
money(totals.benefits),
"#f4ce70"
),

metric(
"Investimentos",
money(totals.investments),
"#55cfcf"
),

metric(
"Total em contas",
money(totals.total),
"#b59afa"
)

);

box.append(g);

box.append(
el("small",
"Saldos estimados pelas movimentações vinculadas. Benefícios e investimentos não compõem o dinheiro de livre utilização."
)
);

const actions=el("div",undefined,"actions");

actions.style.marginTop="12px";

actions.append(

btn("Minhas contas",()=>{
financeNavigate("Contas");
}),

btn("Novo lançamento",()=>{
financeNavigate("Lançamentos");
},"secondary")

);

box.append(actions);

c.append(box);

}

function financeNewPage(){

const c=$("content");

if(financeTab==="Menu"){

financeAllMenu(c);
return;

}

if(financeTab==="Contas"){

c.append(
el("h1","Minhas contas"),
el("p",
"Gerencie seus saldos, benefícios e transferências.",
"muted")
);

if(typeof acPage!=="function"){

throw Error(
"O arquivo finance-accounts.js ainda não foi carregado."
);

}

acPage(c);

return;

}

financeOriginalPage();

const title=c.querySelector("h1");

if(title){

const item=financeNavigation.find(
x=>x[1]===financeTab
);

title.textContent=financeTab==="Visão geral"
?"Minha vida financeira"
:item?.[0]||"Minhas finanças";

}

const subtitle=c.querySelector("h1 + p");

if(subtitle){

subtitle.textContent=
"Controle seu dinheiro. Planeje seu futuro.";

}

const tabs=c.querySelector(":scope > .actions");

if(tabs){
tabs.hidden=true;
}

if(financeTab==="Visão geral"){

const wrapper=el("div");

financeAccountSummary(wrapper);

const firstCard=c.querySelector(":scope > .card");

if(firstCard){

c.insertBefore(wrapper,firstCard);

}else{

c.append(wrapper);

}

if(typeof acLinkedSummary==="function"){

acLinkedSummary(c);

}

const note=fCard("Saldo e orçamento");

note.append(
el("p",
"O saldo das contas representa os recursos registrados até hoje. O orçamento mensal representa uma previsão de receitas e despesas."
),
el("small",
"Os dois indicadores ainda são independentes. Não some seus valores."
)
);

c.append(note);

}

}

render=function(){

if(!ready)return;

page="finance";

$("content").replaceChildren();

financeMenu();
financeMobileMenu();

try{

financeNewPage();

}catch(error){

console.error(error);

const box=fCard("Diagnóstico financeiro");

box.append(
el("p","Não foi possível carregar esta página."),
el("p",error.message),
btn("Voltar ao início",()=>{
financeNavigate("Visão geral");
},"secondary"),
btn("Recarregar",()=>{
location.reload();
},"secondary")
);

$("content").replaceChildren(box);

}

};

go=function(p){

if(busy||!ready)return;

if(p==="home"||p==="finance"){

financeNavigate("Visão geral");

}else{

financeNavigate("Menu");

}

};

function financeApplyBrand(){

const brand=document.querySelector(".brand");

if(brand){

brand.textContent="LIFE OS FINANCE";

}

const header=document.querySelector("header");

if(header){

const labels=header.querySelectorAll("small");

if(labels[0]){

labels[0].textContent=
"Seu dinheiro, sob controle.";

}

if(labels[1]){

labels[1].textContent="Versão 2.1";

}

}

document.title="LIFE OS Finance";

const authTitle=$("auth")?.querySelector("h1");

if(authTitle){

authTitle.textContent="Minha central financeira";

}

}

financeApplyBrand();

const financeStyle=el("style");

financeStyle.textContent=`
header{
padding:10px 20px;
}

.brand{
font-size:20px;
letter-spacing:1.5px;
}

.card{
border-radius:12px;
}

#sidebar button{
font-size:13px;
}

#sidebar button.active{
border-left:3px solid #b59afa;
}

@media(min-width:900px){

body.logged #sidebar{
width:230px;
padding:85px 10px 20px;
}

body.logged main{
margin-left:230px;
padding:20px 25px 40px;
}

#sidebar button{
padding:10px;
margin-bottom:2px;
}

#content input[type=month]{
max-width:300px;
}

}

@media(max-width:899px){

.brand{
font-size:18px;
}

}

`;

document.head.append(financeStyle);

if(ready){

financeTab="Visão geral";
render();

}

// FIM DO FINANCE-APP 2.1
