function v3FinancialKeys(){

return Object.keys(records).filter(key=>
key==="finance"||key.startsWith("finance_")
);

}

function v3Download(filename,content,type){

const blob=new Blob([content],{type});

const url=URL.createObjectURL(blob);

const a=document.createElement("a");

a.href=url;
a.download=filename;

document.body.append(a);

a.click();
a.remove();

setTimeout(()=>{
URL.revokeObjectURL(url);
},1000);

}

function v3Backup(){

if(!user||!ready||busy)return;

const data={};

for(const key of v3FinancialKeys()){

data[key]=list(key);

}

const backup={
application:"LIFE OS Finance",
version:"3.0",
exportedAt:new Date().toISOString(),
data
};

v3Download(
"life-os-backup-"+dateKey()+".json",
JSON.stringify(backup,null,2),
"application/json"
);

}

function v3CSVCell(value){

let text=String(value??"");

if(/^[\s]*[=+\-@]/.test(text)){
text="'"+text;
}

return '"'+text.replace(/"/g,'""')+'"';

}

function v3ExportCSV(month){

const rows=[[
"Descrição",
"Tipo",
"Categoria",
"Vencimento",
"Data do pagamento",
"Valor",
"Forma de pagamento",
"Conta",
"Cartão",
"Situação",
"Classificação",
"Observações"
]];

const items=list("finance").filter(r=>
!month||v3Due(r)?.slice(0,7)===month
);

for(const r of items){

const account=acAccounts().find(
a=>a.id===r.accountId
);

const card=list("finance_cards").find(
a=>a.id===r.cardId
);

const status=r.category==="Receita"
?(r.paid===false?"Pendente":"Recebido")
:(ivOutstanding(r)>0?"Pendente":"Realizado");

rows.push([

r.title,

r.category,

r.group||"Outros",

v3Due(r),

r.debtPaymentDate||
(!ivIsCredit(r)&&r.paid!==false?r.date:""),

Number(r.value||0)
.toFixed(2).replace(".",","),

r.payment||"",

account?.title||"",

card?.title||"",

status,

r.frequency||"",

r.notes||""

]);

}

const csv="\uFEFF"+rows.map(row=>
row.map(v3CSVCell).join(";")
).join("\r\n");

v3Download(
"life-os-lancamentos-"+(month||"completo")+".csv",
csv,
"text/csv;charset=utf-8"
);

}

function v3DuplicateKey(r){

return [

r.category,

String(r.title||"")
.normalize("NFD")
.replace(/[\u0300-\u036f]/g,"")
.toLowerCase()
.trim()
.replace(/\s+/g," "),

r.date,

Math.round(Number(r.value||0)*100),

r.accountId||"",

r.cardId||""

].join("|");

}

function v3FindDuplicates(){

const groups=new Map();

for(const r of list("finance")){

const key=v3DuplicateKey(r);

if(!groups.has(key)){
groups.set(key,[]);
}

groups.get(key).push(r);

}

return [...groups.values()]
.filter(group=>group.length>1);

}

function v3DuplicatePage(c){

const box=fCard("Possíveis duplicidades");

const groups=v3FindDuplicates();

if(!groups.length){

box.append(el("p",
"Nenhum lançamento idêntico encontrado.",
"muted"));

c.append(box);
return;

}

box.append(el("p",
groups.length+
" grupo(s) de possíveis lançamentos duplicados."
));

for(const group of groups){

const entry=el("div",undefined,"entry");

entry.append(

el("strong",group[0].title),

el("p",
money(group[0].value)+" • "+
dateBR(group[0].date)
),

el("small",
group.length+" registros semelhantes"
)

);

entry.append(btn("Revisar lançamentos",()=>{

financeMonth=group[0].date.slice(0,7);

financeNavigate("Lançamentos");

},"secondary"));

box.append(entry);

}

box.append(el("small",
"Registros semelhantes podem ser legítimos. Nenhum lançamento será excluído automaticamente."
));

c.append(box);

}

function v3Audit(){

const items=list("finance");

const accounts=acAccounts();

const cards=list("finance_cards");

const missingAccounts=items.filter(r=>
r.accountId&&
!accounts.some(a=>a.id===r.accountId)
);

const missingCards=items.filter(r=>
r.cardId&&
!cards.some(a=>a.id===r.cardId)
);

const unlinked=items.filter(r=>
r.paid!==false&&
!r.accountId&&
!ivIsCredit(r)&&
!r.historicalPayment
);

const overdue=items.filter(r=>
r.category==="Despesa"&&
ivOutstanding(r)>0&&
v3Due(r)<dateKey()
);

const invalidValues=items.filter(r=>
!Number.isFinite(Number(r.value))||
Number(r.value)<=0
);

const orphanPayments=ivPayments().filter(p=>

!accounts.some(a=>a.id===p.accountId)||

!cards.some(a=>a.id===p.cardId)||

(p.allocations||[]).some(a=>
!items.some(r=>r.id===a.id)
)

);

const orphanTransfers=acTransfers().filter(r=>

!accounts.some(a=>a.id===r.from)||

!accounts.some(a=>a.id===r.to)

);

const overpaid=items.filter(r=>
ivPaidForItem(r.id)>
Number(r.value||0)+0.001
);

const negativeAccounts=accounts.filter(r=>
acBalance(r.id)<0
);

return [

["Contas vinculadas não encontradas",
missingAccounts.length],

["Cartões vinculados não encontrados",
missingCards.length],

["Lançamentos realizados sem conta",
unlinked.length],

["Compromissos vencidos",
overdue.length],

["Valores inválidos",
invalidValues.length],

["Pagamentos com vínculos ausentes",
orphanPayments.length],

["Transferências com vínculos ausentes",
orphanTransfers.length],

["Compras com pagamento superior ao valor",
overpaid.length],

["Contas com saldo negativo",
negativeAccounts.length],

["Grupos de possíveis duplicidades",
v3FindDuplicates().length]

];

}

function v3AuditPage(c){

const box=fCard("Diagnóstico dos registros");

const checks=v3Audit();

for(const [name,count] of checks){

const row=el("div",undefined,"row");

row.style.padding="12px 0";

const value=el("strong",String(count));

value.style.color=count>0
?"#f4ce70":"#55d6a0";

row.append(

el("span",name),

value

);

box.append(row);

}

const alerts=checks.filter(r=>r[1]>0).length;

box.append(el("p",

alerts>0

?alerts+" verificações possuem pontos de atenção."

:"Nenhum problema encontrado nestas verificações.",

"muted"

));

box.append(el("small",
"Este diagnóstico verifica os registros disponíveis na aplicação. Não substitui uma auditoria de segurança do banco de dados."
));

c.append(box);

}

function v3Settings(c){

c.append(

el("h1","Configurações"),

el("p",
"Gerencie seus dados e acompanhe a integridade dos registros.",
"muted")

);

const stats=el("div",undefined,"grid");

stats.append(

metric(
"Lançamentos",
String(list("finance").length),
"#b59afa"
),

metric(
"Contas cadastradas",
String(acAccounts().length),
"#55d6a0"
),

metric(
"Cartões cadastrados",
String(list("finance_cards").length),
"#69a8f5"
),

metric(
"Conjuntos de dados financeiros",
String(v3FinancialKeys().length),
"#f4ce70"
)

);

c.append(stats);

const profile=fCard("Minha conta");

profile.append(

el("small","E-mail cadastrado"),

el("p",user?.email||"Não informado"),

el("small","Aplicativo"),

el("p","LIFE OS Finance 3.0"),

el("small","Armazenamento"),

el("p","Supabase")

);

c.append(profile);

const backup=fCard("Backup dos dados");

backup.append(

el("p",
"Exporte uma cópia dos registros financeiros armazenados nesta conta."
),

btn("Baixar backup completo",()=>{

if(!confirm(
"O arquivo contém informações financeiras pessoais. Deseja continuar?"
))return;

v3Backup();

}),

el("p",
"Guarde o arquivo em um local seguro. O backup não possui criptografia própria.",
"muted"),

el("small",
"A restauração automática ainda não está disponível. O arquivo preserva os dados para uma futura recuperação."
)

);

c.append(backup);

const exportBox=fCard("Exportar para Excel");

exportBox.append(el("p",
"Baixe seus lançamentos em formato CSV."
));

const month=fField(
exportBox,
"Mês de referência",
"month",
financeMonth
);

const actions=el("div",undefined,"actions");

actions.append(

btn("Exportar mês",()=>{

if(!month.value)return;

v3ExportCSV(month.value);

}),

btn("Exportar todos",()=>{

v3ExportCSV("");

},"secondary")

);

exportBox.append(actions);

exportBox.append(el("small",
"Pagamentos de faturas e transferências internas são preservados no backup JSON, mas não aparecem como novas despesas neste CSV."
));

c.append(exportBox);

v3AuditPage(c);

v3DuplicatePage(c);

const security=fCard("Segurança e privacidade");

security.append(

el("p",
"Os registros são associados à conta autenticada no Supabase."
),

el("p",
"Não armazene senhas bancárias, números completos de cartões ou códigos de segurança."
),

el("p",
"Evite utilizar o aplicativo simultaneamente em vários dispositivos para editar os mesmos registros."
),

el("p",
"Realize backups periódicos e mantenha os arquivos protegidos."
),

el("small",
"Controle financeiro manual. O aplicativo não movimenta dinheiro nem acessa diretamente suas contas bancárias."
)

);

c.append(security);

}

// FIM DO FINANCE-SETTINGS 3.0
