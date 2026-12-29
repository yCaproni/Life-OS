function fTransactions(c){
const old=list("finance").find(r=>r.id===editing);

const items=fItems();
const income=fSum(items.filter(r=>r.category==="Receita"));
const expense=fSum(items.filter(r=>r.category==="Despesa"));
const pending=fSum(items.filter(r=>r.category==="Despesa"&&r.paid===false));

const grid=el("div",undefined,"grid");

grid.append(
metric("Receitas",money(income),"#55d6a0"),
metric("Despesas",money(expense),"#f47e91"),
metric("Saldo previsto",money(income-expense),"#f4ce70"),
metric("A pagar",money(pending),"#69a8f5")
);

c.append(grid);

const box=fCard(old?"Editar lançamento":"Novo lançamento");

box.hidden=!old;

const newButton=btn("+ Novo lançamento",()=>{
if(busy)return;
box.hidden=!box.hidden;
newButton.textContent=box.hidden
?"+ Novo lançamento":"Fechar formulário";
if(!box.hidden){
box.scrollIntoView({behavior:"smooth",block:"center"});
}
});

newButton.style.width="100%";
newButton.style.marginBottom="15px";

c.append(newButton);

const a=fForm(box,"Salvar lançamento",async()=>{

if(!title.value.trim()){
return alert("Informe uma descrição.");
}

const r={
...old,
id:old?.id||crypto.randomUUID(),
title:title.value.trim(),
category:type.value,
group:group.value,
value:fNumber(value.value),
date:date.value,
payment:payment.value,
cardId:payment.value==="Crédito"&&type.value==="Despesa"
?card.value:"",
paid:paid.value==="Realizado",
done:paid.value==="Realizado",
frequency:freq.value,
notes:notes.value
};

financeMonth=r.date.slice(0,7);

await fStore("finance",r);
});

const f=a.form;

const title=fField(
f,"Descrição","text",old?.title
);

title.required=true;

const type=fSelect(
f,"Tipo",["Receita","Despesa"],
old?.category||"Despesa"
);

const group=fSelect(
f,"Categoria",
type.value==="Receita"?incomeGroups:expenseGroups,
old?.group||"Outros"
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
toggleCard();
};

const value=fAmount(
f,"Valor em R$",old?.value
);

const date=fField(
f,"Data ou vencimento","date",
old?.date||dateKey()
);

date.required=true;

const payment=fSelect(
f,"Forma de pagamento",
["Pix","Débito","Crédito","Dinheiro","Boleto","Transferência","Outros"],
old?.payment||"Pix"
);

const cardContainer=el("div");
const card=fCardSelect(
cardContainer,old?.cardId
);

f.append(cardContainer);

const toggleCard=()=>{
cardContainer.hidden=
payment.value!=="Crédito"||
type.value!=="Despesa";
};

payment.onchange=toggleCard;
toggleCard();

const paid=fSelect(
f,"Situação",
["Realizado","Pendente"],
old?.paid===false?"Pendente":"Realizado"
);

const freq=fSelect(
f,"Classificação",
["Variável","Fixa"],
old?.frequency||"Variável"
);

const notes=el("textarea");
notes.placeholder="Observações";
notes.rows=3;
notes.value=old?.notes||"";

f.append(notes);

a.finish();

f.append(btn("Cancelar",()=>{
if(busy)return;
editing=null;
render();
},"secondary"));

c.append(box);

const h=fCard("Lançamentos do mês");

const search=fField(
h,"Pesquisar lançamento","search",""
);

search.placeholder="Buscar descrição ou categoria";

const filter=fSelect(
h,"Filtrar",
["Todos","Receita","Despesa","Pendentes","Vencidos","Realizados"],
financeFilter
);

const sort=fSelect(
h,"Ordenar",
["Mais recentes","Mais antigos","Maior valor","Menor valor"],
"Mais recentes"
);

const result=el("div");
h.append(result);

function show(){

result.replaceChildren();

const today=dateKey();
const query=search.value.toLowerCase().trim();

let filtered=items.filter(r=>{

const text=[
r.title,
r.group,
r.category,
r.notes
].join(" ").toLowerCase();

if(query&&!text.includes(query))return false;

if(filter.value==="Todos")return true;

if(filter.value==="Pendentes"){
return r.paid===false;
}

if(filter.value==="Vencidos"){
return r.category==="Despesa"&&
r.paid===false&&r.date<today;
}

if(filter.value==="Realizados"){
return r.paid!==false;
}

return r.category===filter.value;
});

filtered.sort((a,b)=>{

if(sort.value==="Mais antigos"){
return a.date.localeCompare(b.date);
}

if(sort.value==="Maior valor"){
return Number(b.value)-Number(a.value);
}

if(sort.value==="Menor valor"){
return Number(a.value)-Number(b.value);
}

return b.date.localeCompare(a.date);
});

result.append(el("small",
filtered.length+" lançamento(s) • "+
money(fSum(filtered))
));

if(!filtered.length){

result.append(el("p",
"Nenhum lançamento encontrado.",
"muted"));

return;
}

for(const r of filtered){

const e=el("div",undefined,"entry");

const row=el("div",undefined,"row");

const amount=el("strong",
(r.category==="Receita"?"+ ":"− ")+
money(r.value)
);

amount.style.color=r.category==="Receita"
?"#55d6a0":"#f47e91";

row.append(
el("strong",r.title),
amount
);

e.append(row);

const dateBR=String(r.date||"")
.split("-").reverse().join("/");

e.append(el("p",
dateBR+" • "+(r.group||"Outros"),
"muted"));

const overdue=r.category==="Despesa"&&
r.paid===false&&r.date<today;

const status=el("small",
overdue?"Vencido":
r.paid===false?"Pendente":"Realizado"
);

status.style.color=overdue
?"#f47e91":
r.paid===false?"#f4ce70":"#55d6a0";

e.append(status);

if(r.payment){
e.append(el("p",
"Pagamento: "+r.payment,
"muted"));
}

const linkedCard=list("finance_cards")
.find(x=>x.id===r.cardId);

if(linkedCard){

e.append(el("small",
"Cartão: "+linkedCard.title
));

}

if(r.notes){
e.append(el("p",r.notes));
}

const actions=el("div",undefined,"actions");

actions.append(

btn(
r.paid===false
?"Marcar realizado":"Marcar pendente",
async()=>{

if(busy)return;

const paid=r.paid===false;

await fStore("finance",{
...r,
paid,
done:paid
});

},"secondary"),

btn("Editar",()=>{

if(busy)return;

editing=r.id;
render();
window.scrollTo(0,0);

},"secondary"),

fDelete("finance",r)

);

e.append(actions);

result.append(e);
}

}

search.oninput=show;

filter.onchange=()=>{
financeFilter=filter.value;
show();
};

sort.onchange=show;

c.append(h);

show();
}

// FIM DO FINANCE-TRANSACTIONS 1.2.3
