function fcUnregisteredFixed(start,end){

const result=[];

let month=start.slice(0,7);

const last=end.slice(0,7);

while(month<=last){

const plan=fcMonthly(month);

if(plan.fixedExtra>0){

result.push({
month,
value:plan.fixedExtra
});

}

month=fMonth(month,1);

}

return result;

}

const fcOriginalCalculate=fcCalculate;

fcCalculate=function(){

const p=fcOriginalCalculate();

if(!p.valid)return p;

const fixed=fcUnregisteredFixed(
p.today,p.nextSalary
);

const extra=fSum(fixed);

const available=fNumber(
p.available-extra
);

return {
...p,
unregisteredFixed:extra,
fixedDetails:fixed,
available,
daily:p.days>0
?Math.max(0,available)/p.days:0
};

};

const fcOriginalPage=fcPage;

fcPage=function(c){

fcOriginalPage(c);

const p=fcCalculate();

const box=fCard("Conferência do planejamento");

if(!p.valid){

box.append(el("p",
"Configure a próxima data de recebimento.",
"muted"));

c.append(box);
return;

}

const rows=[
["Dinheiro disponível",p.cash],
["Compromissos cadastrados",-p.commitments],
["Contas fixas ainda previstas",-p.unregisteredFixed],
["Margem de segurança",-p.margin],
["Gastos essenciais reservados",-p.essential]
];

for(const [title,value] of rows){

const row=el("div",undefined,"row");

row.style.padding="10px 0";

const amount=el("strong",money(value));

amount.style.color=
value<0?"#f47e91":"#55d6a0";

row.append(
el("span",title),
amount
);

box.append(row);

}

const total=el("div",
money(p.available),"metric");

total.style.color=
p.available<0?"#f47e91":"#55d6a0";

box.append(
el("hr"),
el("strong","Resultado após compromissos"),
total
);

if(p.unregisteredFixed>0){

box.append(el("p",
"As contas fixas sem vencimento cadastrado foram reservadas integralmente nos meses abrangidos pela previsão.",
"muted"));

}

box.append(el("small",
"Confira se todos os compromissos foram registrados e se os saldos das contas estão atualizados."
));

c.append(box);

};

function fcDataQuality(c){

const box=fCard("Qualidade dos registros");

const items=list("finance");

const accounts=acAccounts();

const missing=items.filter(r=>
r.paid!==false&&
!r.accountId&&
!ivIsCredit(r)&&
!r.historicalPayment
);

const invalid=items.filter(r=>
r.accountId&&
!accounts.some(a=>a.id===r.accountId)
);

const negative=accounts.filter(r=>
acBalance(r.id)<0
);

const creditWithoutCard=items.filter(r=>
ivIsCredit(r)&&!r.cardId
);

const checks=[
[
"Lançamentos realizados sem conta vinculada",
missing.length
],
[
"Lançamentos com conta não encontrada",
invalid.length
],
[
"Contas com saldo negativo",
negative.length
],
[
"Compras no crédito sem cartão vinculado",
creditWithoutCard.length
]
];

for(const [title,count] of checks){

const row=el("div",undefined,"row");

row.style.padding="10px 0";

const value=el("strong",String(count));

value.style.color=
count>0?"#f4ce70":"#55d6a0";

row.append(
el("span",title),
value
);

box.append(row);

}

if(checks.some(x=>x[1]>0)){

box.append(el("p",
"Existem registros que merecem revisão. Alguns podem afetar a precisão dos saldos e das previsões.",
"muted"));

}else{

box.append(el("p",
"Nenhuma inconsistência encontrada nestas verificações.",
"muted"));

}

const actions=el("div",undefined,"actions");

actions.append(
btn("Revisar lançamentos",()=>{
financeNavigate("Lançamentos");
},"secondary"),

btn("Revisar contas",()=>{
financeNavigate("Contas");
},"secondary"),

btn("Revisar cartões",()=>{
financeNavigate("Cartões");
},"secondary")
);

box.append(actions);

c.append(box);

}

const fcQualityPage=fcPage;

fcPage=function(c){

fcQualityPage(c);

fcDataQuality(c);

};

// FIM DO FINANCE-FORECAST-RULES 2.3
