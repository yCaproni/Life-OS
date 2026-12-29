JavaScript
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
function fField(c,t,type,v=""){
const l=el("label",t),i=el("input");
i.type=type;i.value=v??"";
if(type==="number")i.step="0.01";
l.append(i);c.append(l);return i;
}
function fSelect(c,t,opts,v){
const l=el("label",t),s=el("select");
for(const n of opts){
const o=el("option",n);o.value=n;s.append(o);
}
if(opts.includes(v))s.value=v;
l.append(s);c.append(l);return s;
}
function fAmount(c,t,v){
const i=fField(c,t,"number",v);
i.min="0.01";i.required=true;return i;
}
function fForm(c,t,fn){
const f=el("form");c.append(f);
return {form:f,finish(){
const b=el("button",t);b.type="submit";f.append(b);
f.onsubmit=async e=>{
e.preventDefault();if(busy)return;
b.disabled=true;
try{await fn()}catch(e){alert(e.message)}
finally{b.disabled=false}
};
}};
}
function fNumber(v){return Math.round(Number(v||0)*100)/100}
function fSum(a){return a.reduce((s,r)=>s+Math.round(Number(r.value||0)*100),0)/100}
function fItems(m=financeMonth){return list("finance").filter(r=>r.date?.slice(0,7)===m)}
function fBudget(m=financeMonth){return list("finance_budget").find(r=>r.month===m)||{}}
function fMonth(m,n){
const [y,k]=m.split("-").map(Number);
return dateKey(new Date(y,k-1+n,1)).slice(0,7);
}
function fDate(d,n){
const m=fMonth(d.slice(0,7),n);
const [y,k]=m.split("-").map(Number);
return m+"-"+String(Math.min(Number(d.slice(8)),new Date(y,k,0).getDate())).padStart(2,"0");
}
function fReserveBalance(){
return fNumber(list("finance_reserve").reduce((s,r)=>s+(r.type==="Resgate"?-1:1)*Number(r.value||0),0));
}
function fPlan(m=financeMonth){
const a=fItems(m),b=fBudget(m);
const income=fSum(a.filter(r=>r.category==="Receita"));
const expense=fSum(a.filter(r=>r.category==="Despesa"));
const received=fSum(a.filter(r=>r.category==="Receita"&&r.paid!==false));
const pending=fSum(a.filter(r=>r.category==="Despesa"&&r.paid===false));
const fixed=fSum(a.filter(r=>r.category==="Despesa"&&r.frequency==="Fixa"));
const extra=Math.max(0,Number(b.fixed||0)-fixed);
const plannedIncome=Math.max(income,Number(b.income||0));
const opening=Number(b.opening||0),saving=Number(b.saving||0);
return {income,expense,received,pending,plannedIncome,saving,fixedExtra:extra,
available:fNumber(opening+plannedIncome-expense-extra-saving),
cash:fNumber(opening+received-expense+pending),
safe:fNumber(opening+received-expense-extra-saving)};
}
function fGo(t){
if(busy)return;
financeTab=t;editing=null;render();window.scrollTo(0,0);
}
async function fStore(k,r){
const a=list(k);
const next=a.some(x=>x.id===r.id)?a.map(x=>x.id===r.id?r:x):[...a,r];
if(await save(k,next)){editing=null;render();return true}
return false;
}
function fDelete(k,r){
return btn("Excluir",async()=>{
if(confirm("Excluir este registro?")){
if(await save(k,list(k).filter(x=>x.id!==r.id)))render();
}
},"danger");
}
function financePage(){
const c=$("content");
c.append(el("h1","Minhas finanças"),el("p","Planeje antes de gastar. • v1.2.2b","muted"));
const tabs=el("div",undefined,"actions");
tabs.style.marginBottom="15px";
const pages={"Visão geral":fOverview,"Orçamento":fBudgetPage,"Lançamentos":fTransactions,"Cartões":fCards,"Parcelas":fInstallments,"Reserva":fReserve,"Importar":fImport,"Simulador":fSimulator};
for(const t of Object.keys(pages)){
tabs.append(btn(t,()=>fGo(t),financeTab===t?"":"secondary"));
}
c.append(tabs);
const p=fCard("Período");
const m=fField(p,"Mês","month",financeMonth);
m.onchange=()=>{
if(m.value&&!busy){financeMonth=m.value;editing=null;render()}
};
c.append(p);pages[financeTab](c);
}
function fOverview(c){
const p=fPlan(),b=fBudget();
const box=fCard("Quanto ainda posso gastar?");
const v=el("div",money(p.available),"metric");
v.style.color=p.available>=0?"#55d6a0":"#f47e91";
v.style.fontSize="34px";
box.append(v,el("p","Disponível previsto após compromissos e economia.","muted"));
if(!b.month)box.append(el("p","Orçamento ainda não configurado."));
const [y,m]=financeMonth.split("-").map(Number);
const days=new Date(y,m,0).getDate();
const current=dateKey().slice(0,7);
const left=financeMonth===current?days-new Date().getDate()+1:financeMonth>current?days:0;
if(left)box.append(el("p","Limite diário previsto: "+money(Math.max(0,p.available)/left)));
box.append(el("p","Disponível com receitas recebidas: "+money(p.safe)),btn("Configurar orçamento",()=>fGo("Orçamento")));
c.append(box);
const g=el("div",undefined,"grid");
g.append(metric("Receitas previstas",money(p.plannedIncome),"#55d6a0"),metric("Despesas",money(p.expense),"#f47e91"),metric("Caixa estimado",money(p.cash),"#55cfcf"),metric("A pagar",money(p.pending),"#69a8f5"),metric("Economia planejada",money(p.saving),"#f4ce70"),metric("Reserva",money(fReserveBalance()),"#b59afa"));
c.append(g);
const chart=fCard("Despesas por categoria");
for(const name of [...new Set(fItems().filter(r=>r.category==="Despesa").map(r=>r.group||"Outros"))]){
const used=fSum(fItems().filter(r=>r.category==="Despesa"&&(r.group||"Outros")===name));
chart.append(el("p",name+" • "+money(used)),progress(p.expense?used/p.expense*100:0));
}
c.append(chart);
const future=fCard("Próximos 6 meses");
for(let i=1;i<=6;i++){
const m=fMonth(financeMonth,i),t=fPlan(m);
future.append(el("p",m+" • "+money(t.expense+t.fixedExtra)));
}
future.append(el("small","Somente compromissos cadastrados."));
c.append(future);
}
function fBudgetPage(c){
const b=fBudget(),box=fCard("Orçamento mensal");
const fields={};
const form=fForm(box,"Salvar orçamento",async()=>{
const limits={};
for(const n of expenseGroups)if(fields[n].value!=="")limits[n]=fNumber(fields[n].value);
const r={month:financeMonth,opening:fNumber(opening.value),income:fNumber(income.value),fixed:fNumber(fixed.value),saving:fNumber(saving.value),limits};
if(await save("finance_budget",[...list("finance_budget").filter(x=>x.month!==financeMonth),r]))render();
});
const f=form.form;
const opening=fField(f,"Saldo inicial","number",b.opening||0);
const income=fField(f,"Receita total esperada","number",b.income||0);
const fixed=fField(f,"Total previsto de contas fixas","number",b.fixed||0);
const saving=fField(f,"Meta de economia","number",b.saving||0);
for(const i of [income,fixed,saving])i.min="0";
f.append(el("h2","Limites por categoria"));
for(const n of expenseGroups){
fields[n]=fField(f,n,"number",b.limits?.[n]??"");
fields[n].min="0";
}
form.finish();c.append(box);
const limits=fCard("Limites de gastos");
for(const [n,max] of Object.entries(b.limits||{})){
const used=fSum(fItems().filter(r=>r.category==="Despesa"&&(r.group||"Outros")===n));
const bar=progress(max?used/max*100:used?100:0);
bar.firstChild.style.background=used>max?"#f47e91":"#55d6a0";
limits.append(el("p",n+" • "+money(used)+" / "+money(max)),bar,el("small","Restante: "+money(max-used)));
}
c.append(limits);
const recurring=fCard("Contas fixas futuras");
const months=fField(recurring,"Quantidade de meses","number",3);
months.min="1";months.max="12";months.step="1";
recurring.append(btn("Gerar contas futuras",async()=>{
const n=Number(months.value);
if(!Number.isInteger(n)||n<1||n>12)return alert("Informe de 1 a 12 meses.");
const all=list("finance"),add=[];
for(const r of fItems().filter(x=>x.category==="Despesa"&&x.frequency==="Fixa"&&!x.batch)){
for(let i=1;i<=n;i++){
const d=fDate(r.date,i),origin=r.recurringOrigin||r.id;
if([...all,...add].some(x=>x.date?.slice(0,7)===d.slice(0,7)&&((x.recurringOrigin||x.id)===origin||(x.title===r.title&&x.value===r.value&&x.category==="Despesa"))))continue;
add.push({...r,id:crypto.randomUUID(),date:d,recurringOrigin:origin,paid:false,done:false,source:"",externalId:""});
}}
if(!add.length)return alert("Nenhuma nova conta.");
if(confirm("Gerar "+add.length+" contas?")&&await save("finance",[...all,...add]))render();
}));
c.append(recurring);
}
function fCardSelect(c,v){
const l=el("label","Cartão"),s=el("select");
const o=el("option","Sem cartão");o.value="";s.append(o);
for(const r of list("finance_cards")){
const a=el("option",r.title);a.value=r.id;s.append(a);
}
s.value=v||"";l.append(s);c.append(l);return s;
}
function fTransactions(c){
const old=list("finance").find(r=>r.id===editing);
const box=fCard(old?"Editar lançamento":"Novo lançamento");
const a=fForm(box,"Salvar lançamento",async()=>{
if(!title.value.trim())return;
const r={...old,id:old?.id||crypto.randomUUID(),title:title.value.trim(),category:type.value,group:group.value,value:fNumber(value.value),date:date.value,payment:payment.value,cardId:payment.value==="Crédito"&&type.value==="Despesa"?card.value:"",paid:paid.value==="Realizado",done:paid.value==="Realizado",frequency:freq.value,notes:notes.value};
financeMonth=r.date.slice(0,7);await fStore("finance",r);
});
const f=a.form;
const title=fField(f,"Descrição","text",old?.title);title.required=true;
const type=fSelect(f,"Tipo",["Receita","Despesa"],old?.category||"Despesa");
const group=fSelect(f,"Categoria",type.value==="Receita"?incomeGroups:expenseGroups,old?.group||"Outros");
type.onchange=()=>{
group.replaceChildren();
for(const n of type.value==="Receita"?incomeGroups:expenseGroups){
const o=el("option",n);o.value=n;group.append(o);
}
group.value="Outros";
};
const value=fAmount(f,"Valor em R$",old?.value);
const date=fField(f,"Data ou vencimento","date",old?.date||dateKey());date.required=true;
const payment=fSelect(f,"Pagamento",["Pix","Débito","Crédito","Dinheiro","Boleto","Transferência","Outros"],old?.payment||"Pix");
const card=fCardSelect(f,old?.cardId);
const paid=fSelect(f,"Situação",["Realizado","Pendente"],old?.paid===false?"Pendente":"Realizado");
const freq=fSelect(f,"Classificação",["Variável","Fixa"],old?.frequency||"Variável");
const notes=el("textarea");notes.placeholder="Observações";notes.value=old?.notes||"";f.append(notes);
a.finish();
if(old)f.append(btn("Cancelar",()=>{editing=null;render()},"secondary"));
c.append(box);
const h=fCard("Lançamentos do mês");
const filter=fSelect(h,"Filtro",["Todos","Receita","Despesa","Pendentes"],financeFilter);
filter.onchange=()=>{financeFilter=filter.value;render()};
for(const r of fItems().filter(x=>financeFilter==="Todos"||(financeFilter==="Pendentes"?x.paid===false:x.category===financeFilter)).sort((a,b)=>b.date.localeCompare(a.date))){
const e=el("div",undefined,"entry");
e.append(el("strong",r.title),el("p",r.category+" • "+money(r.value)),el("small",r.date+" • "+(r.group||"Outros")+" • "+(r.paid===false?"Pendente":"Realizado")));
if(r.notes)e.append(el("p",r.notes));
const actions=el("div",undefined,"actions");
actions.append(btn(r.paid===false?"Marcar realizado":"Marcar pendente",()=>fStore("finance",{...r,paid:r.paid===false,done:r.paid===false}),"secondary"),btn("Editar",()=>{editing=r.id;render();window.scrollTo(0,0)},"secondary"),fDelete("finance",r));
e.append(actions);h.append(e);
}
c.append(h);
}
function fCards(c){
const old=list("finance_cards").find(r=>r.id===editing);
const box=fCard("Meus cartões");
const a=fForm(box,"Salvar cartão",async()=>{
if(title.value.trim())await fStore("finance_cards",{id:old?.id||crypto.randomUUID(),title:title.value.trim(),limit:fNumber(limit.value),closing:Number(close.value),due:Number(due.value)});
});
const f=a.form;
const title=fField(f,"Nome","text",old?.title);title.required=true;
const limit=fAmount(f,"Limite",old?.limit);
const close=fField(f,"Fechamento","number",old?.closing||1);
const due=fField(f,"Vencimento","number",old?.due||10);
for(const i of [close,due]){i.min="1";i.max="31";i.step="1";i.required=true}
a.finish();c.append(box);
for(const r of list("finance_cards")){
const b=fCard(r.title),items=list("finance").filter(x=>x.cardId===r.id&&x.category==="Despesa");
const used=fSum(items.filter(x=>x.paid===false));
b.append(el("p","Limite: "+money(r.limit)),el("p","Comprometido: "+money(used)),progress(used/r.limit*100),el("p","Disponível estimado: "+money(r.limit-used)),el("p","Lançamentos do mês: "+money(fSum(items.filter(x=>x.date.slice(0,7)===financeMonth)))),el("small","Fecha dia "+r.closing+" • Vence dia "+r.due));
b.append(btn("Editar",()=>{editing=r.id;render();window.scrollTo(0,0)},"secondary"));
if(!items.length)b.append(fDelete("finance_cards",r));
c.append(b);
}
c.append(el("p","Controle estimado. Registre compras não pagas como pendentes, na data de vencimento.","muted"));
}
function fInstallments(c){
const b=fCard("Nova compra parcelada");
const a=fForm(b,"Gerar parcelas",async()=>{
const n=Number(count.value),v=Math.round(Number(total.value)*100);
if(!title.value.trim()||!Number.isInteger(n)||n<2||n>60||v<n)return alert("Valores inválidos.");
const batch=crypto.randomUUID();
const add=Array.from({length:n},(_,i)=>({id:crypto.randomUUID(),batch,title:title.value.trim()+" ("+(i+1)+"/"+n+")",category:"Despesa",group:group.value,date:fDate(date.value,i),value:(Math.floor(v/n)+(i<v%n?1:0))/100,cardId:card.value,payment:card.value?"Crédito":"Outros",paid:false,done:false,frequency:"Variável",installment:i+1,installments:n,notes:"Compra parcelada"}));
if(confirm("Gerar "+n+" parcelas?")&&await save("finance",[...list("finance"),...add]))render();
});
const f=a.form;
const title=fField(f,"Descrição","text");title.required=true;
const total=fAmount(f,"Valor total");
const count=fField(f,"Parcelas","number",2);count.min="2";count.max="60";count.step="1";count.required=true;
const date=fField(f,"Primeiro vencimento","date",dateKey());date.required=true;
const group=fSelect(f,"Categoria",expenseGroups,"Compras");
const card=fCardSelect(f);
a.finish();c.append(b);
const h=fCard("Compras parceladas");
for(const batch of [...new Set(list("finance").filter(r=>r.batch).map(r=>r.batch))]){
const items=list("finance").filter(r=>r.batch===batch);
const e=el("div",undefined,"entry");
e.append(el("strong",items[0].title.replace(/ \(\d+\/\d+\)$/,"")),el("p","Total: "+money(fSum(items))),el("p","Restante: "+money(fSum(items.filter(r=>r.paid===false)))),progress(items.filter(r=>r.paid!==false).length/items.length*100));
e.append(btn("Excluir parcelas pendentes",async()=>{
if(confirm("Excluir parcelas pendentes?")&&await save("finance",list("finance").filter(r=>r.batch!==batch||r.paid!==false)))render();
},"danger"));
h.append(e);
}
c.append(h);
}
function fReserve(c){
const b=fCard("Minha reserva");
const goal=Number(list("finance_reserve_goal")[0]?.value||0);
b.append(metric("Total acumulado",money(fReserveBalance()),"#55d6a0"),progress(goal?fReserveBalance()/goal*100:0));
const g=fForm(b,"Salvar meta",async()=>{
if(await save("finance_reserve_goal",[{value:fNumber(target.value)}]))render();
});
const target=fAmount(g.form,"Meta",goal||"");g.finish();c.append(b);
const box=fCard("Movimentar reserva");
const a=fForm(box,"Registrar",async()=>{
if(!title.value.trim())return;
if(type.value==="Resgate"&&Number(value.value)>fReserveBalance())return alert("Saldo insuficiente.");
await fStore("finance_reserve",{id:crypto.randomUUID(),title:title.value.trim(),type:type.value,value:fNumber(value.value),date:date.value});
});
const f=a.form;
const title=fField(f,"Descrição","text");title.required=true;
const type=fSelect(f,"Tipo",["Aporte","Resgate"],"Aporte");
const value=fAmount(f,"Valor");
const date=fField(f,"Data","date",dateKey());date.required=true;
a.finish();c.append(box);
const h=fCard("Histórico da reserva");
for(const r of list("finance_reserve")){
const e=el("div",undefined,"entry");
e.append(el("strong",r.title),el("p",r.type+" • "+money(r.value)+" • "+r.date));
e.append(btn("Excluir",async()=>{
const next=list("finance_reserve").filter(x=>x.id!==r.id);
if(next.reduce((s,x)=>s+(x.type==="Resgate"?-1:1)*Number(x.value),0)<-0.001)return alert("A reserva ficaria negativa.");
if(confirm("Excluir movimentação?")&&await save("finance_reserve",next))render();
},"danger"));
h.append(e);
}
c.append(h,el("p","Reserva separada do caixa mensal.","muted"));
}
function fSimulator(c){
const b=fCard("Posso realizar esta compra?");
const total=fAmount(b,"Valor total",300);
const count=fField(b,"Parcelas","number",1);count.min="1";count.max="60";count.step="1";
const date=fField(b,"Primeiro vencimento","date",dateKey());
const group=fSelect(b,"Categoria",expenseGroups,"Compras");
const result=el("div");
const calc=()=>{
result.replaceChildren();
const n=Number(count.value),v=Math.round(Number(total.value)*100);
if(!Number.isInteger(n)||n<1||n>60||v<n||!date.value)return;
let warning=false,unknown=false;
for(let i=0;i<n;i++){
const m=fDate(date.value,i).slice(0,7),p=fPlan(m),budget=fBudget(m);
const part=(Math.floor(v/n)+(i<v%n?1:0))/100;
const left=fNumber(p.available-part);
result.append(el("p",m+" • Parcela: "+money(part)));
if(!budget.month){unknown=true;result.append(el("small","Orçamento não configurado."));continue}
result.append(el("p","Restante previsto: "+money(left)));
if(left<0)warning=true;
if(m===dateKey().slice(0,7)&&p.safe<part)warning=true;
const limit=budget.limits?.[group.value];
if(limit!==undefined&&fSum(fItems(m).filter(r=>r.category==="Despesa"&&(r.group||"Outros")===group.value))+part>limit){
warning=true;result.append(el("p","Limite da categoria excedido."));
}}
result.prepend(el("h2",warning?"Atenção ao orçamento":unknown?"Faltam informações":"Cabe na previsão cadastrada"));
};
for(const i of [total,count,date,group])i.oninput=calc;
b.append(result,el("small","Simulação sem juros adicionais. Não consulta saldo bancário nem limite real."));
c.append(b);calc();
}
function fNorm(s){
return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
}
function fValue(s){
s=String(s||"").replace(/R\$/g,"").replace(/\s/g,"");
if(/^\(.*\)$/.test(s))s="-"+s.slice(1,-1);
if(s.includes(",")){
if(s.includes(".")&&s.lastIndexOf(".")>s.lastIndexOf(","))s=s.replace(/,/g,"");
else s=s.replace(/\./g,"").replace(",",".");
}
return s?Number(s):NaN;
}
function fValidDate(s){
s=String(s||"").trim();
if(/^\d{2}\/\d{2}\/\d{4}$/.test(s))s=s.split("/").reverse().join("-");
else if(/^\d{8}/.test(s))s=s.slice(0,4)+"-"+s.slice(4,6)+"-"+s.slice(6,8);
if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return "";
const d=new Date(s+"T12:00:00");
return !isNaN(d.getTime())&&dateKey(d)===s?s:"";
}
function fRows(text,sep){
const rows=[];let row=[],field="",q=false;
for(let i=0;i<text.length;i++){
const ch=text[i];
if(ch==='"'){
if(q&&text[i+1]==='"'){field+='"';i++}
else q=!q;
}else if(ch===sep&&!q){row.push(field);field=""}
else if((ch==="\n"||ch==="\r")&&!q){
if(ch==="\r"&&text[i+1]==="\n")i++;
row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field="";
}else field+=ch;
}
if(q)throw Error("CSV com aspas incompletas.");
row.push(field);if(row.some(x=>x.trim()))rows.push(row);return rows;
}
function fParse(text,ofx){
const out=[];let ignored=0;
function add(d,t,v,type,id){
const date=fValidDate(d),value=fValue(v),title=String(t||"").trim();
if(!date||!title||!Number.isFinite(value)||!value){ignored++;return}
out.push({date,title,value:Math.abs(fNumber(value)),category:["despesa","debito","saida","debit"].includes(fNorm(type))?"Despesa":["receita","credito","entrada","credit"].includes(fNorm(type))?"Receita":value<0?"Despesa":"Receita",externalId:id||""});
}
if(ofx){
for(const block of text.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi)||[]){
const get=t=>block.match(new RegExp("<"+t+">([^<\\r\\n]*)","i"))?.[1]?.trim()||"";
add(get("DTPOSTED"),get("NAME")||get("MEMO")||"Movimentação",get("TRNAMT"),"",get("FITID"));
}
}else{
text=text.replace(/^\uFEFF/,"");
const first=text.split(/\r?\n/)[0];
const rows=fRows(text,first.includes(";")?";":first.includes("\t")?"\t":",");
const h=(rows.shift()||[]).map(fNorm);
const find=a=>h.findIndex(x=>a.includes(x));
const d=find(["data","date","data lancamento","data de lancamento"]);
const t=find(["descricao","description","historico","titulo","title","memo"]);
const v=find(["valor","amount","value","valor (r$)"]);
const ty=find(["tipo","type","natureza"]),id=find(["id","identificador","fitid"]);
if(Math.min(d,t,v)<0)throw Error("CSV precisa de Data, Descrição e Valor.");
for(const r of rows)add(r[d],r[t],r[v],r[ty],r[id]);
}
return {out,ignored};
}
function fImport(c){
const b=fCard("Importar extrato");
b.append(el("p","CSV ou OFX. Revise transferências e pagamentos de faturas para evitar duplicidade.","muted"));
const source=fField(b,"Banco ou conta","text");
const file=fField(b,"Selecionar arquivo","file");file.accept=".csv,.ofx";
const preview=el("div");b.append(preview);c.append(b);
file.onchange=async()=>{
preview.replaceChildren();
const f=file.files?.[0];if(!f)return;
if(f.size>5000000)return alert("Limite de 5 MB.");
try{
const buffer=await f.arrayBuffer();
let text=new TextDecoder().decode(buffer);
if(text.includes("\uFFFD"))text=new TextDecoder("windows-1252").decode(buffer);
const parsed=fParse(text,f.name.toLowerCase().endsWith(".ofx"));
if(!parsed.out.length||parsed.out.length>2000)throw Error("Nenhum lançamento válido ou limite de 2.000 excedido.");
preview.append(el("p",parsed.out.length+" encontrados • "+parsed.ignored+" ignorados"));
const selections=[];
for(const r of parsed.out){
const e=el("div",undefined,"entry"),check=el("input");
check.type="checkbox";check.checked=true;check.style.width="22px";
e.append(check,el("strong",r.title),el("p",r.date+" • "+money(r.value)));
const type=fSelect(e,"Tipo",["Receita","Despesa"],r.category);
const group=fSelect(e,"Categoria",r.category==="Receita"?incomeGroups:expenseGroups,"Outros");
type.onchange=()=>{
group.replaceChildren();
for(const n of type.value==="Receita"?incomeGroups:expenseGroups){
const o=el("option",n);o.value=n;group.append(o);
}group.value="Outros";
};
preview.append(e);selections.push({r,check,type,group});
}
preview.append(btn("Confirmar importação",async()=>{
if(busy||!source.value.trim())return alert("Informe a conta.");
const all=list("finance"),add=[];
const same=all.filter(r=>fNorm(r.source)===fNorm(source.value));
const fingerprint=r=>[r.date,fNorm(r.title),Number(r.value).toFixed(2),r.category].join("|");
const ids=new Set(same.filter(r=>r.externalId).map(r=>r.externalId));
const keys=new Set(same.map(fingerprint));
let skipped=0;
for(const x of selections){
if(!x.check.checked)continue;
const r={...x.r,category:x.type.value,group:x.group.value};
if(r.externalId?ids.has(r.externalId):keys.has(fingerprint(r))){skipped++;continue}
if(r.externalId)ids.add(r.externalId);
add.push({...r,id:crypto.randomUUID(),source:source.value.trim(),payment:"Outros",frequency:"Variável",paid:true,done:true,notes:"Importado de extrato"});
}
if(!add.length)return alert("Nenhum lançamento novo.");
if(confirm("Importar "+add.length+" registros? Possíveis duplicados ignorados: "+skipped)&&await save("finance",[...all,...add])){
financeMonth=add[0].date.slice(0,7);fGo("Lançamentos");
}
}));
}catch(e){preview.append(el("p",e.message))}
};
}
// FIM DO FINANCEIRO 1.2.2b
