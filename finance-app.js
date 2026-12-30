const financeNavigation=[
["Visão geral","Visão geral","layout-dashboard"],
["Lançamentos","Lançamentos","arrow-left-right"],
["Orçamento","Orçamento","wallet"],
["Cartões e faturas","Cartões","credit-card"],
["Parcelamentos","Parcelas","layers"],
["Reserva financeira","Reserva","piggy-bank"],
["Simulador de compras","Simulador","calculator"],
["Importar extratos","Importar","file-up"]
];

const financeIcons={
"layout-dashboard":"▦",
"arrow-left-right":"⇄",
"wallet":"▤",
"credit-card":"▰",
"layers":"▱",
"piggy-bank":"◎",
"calculator":"▧",
"file-up":"↑"
};

const financeOriginalPage=financePage;

function financeNavigate(tab){
if(busy||!ready)return;
page="finance";
financeTab=tab;
editing=null;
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

const icon=el("span",financeIcons[item[2]]||"•");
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
footer.textContent="LIFE OS Finance • 2.0";
s.append(footer);
}

function financeMobileMenu(){
const nav=$("nav");
nav.replaceChildren();

const items=[
["Visão geral","⌂","Início"],
["Lançamentos","⇄","Registros"],
["Orçamento","▤","Orçamento"],
["Cartões","▰","Cartões"]
];

for(const item of items){
const b=btn("",()=>financeNavigate(item[0]));
b.append(el("span",item[1]),el("div",item[2]));

if(financeTab===item[0]){
b.classList.add("active");
}

nav.append(b);
}

const more=btn("",()=>financeNavigate("Menu"));
more.append(el("span","☰"),el("div","Mais"));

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
el("div",financeIcons[item[2]]||"•","icon"),
el("div",item[0])
);

g.append(b);
}

c.append(g);
}

function financeNewPage(){
const c=$("content");

if(financeTab==="Menu"){
financeAllMenu(c);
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
btn("Recarregar",()=>location.reload(),"secondary")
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
labels[1].textContent="Versão 2.0";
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
padding:11px 10px;
margin-bottom:3px;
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

// FIM DO FINANCE-APP 2.0
