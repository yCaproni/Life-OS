const originalRenderAgenda = render;

render = function(){

if(!ready)return;

if(page!=="agenda"){
return originalRenderAgenda();
}

$("content").replaceChildren();

sidebar();

document.querySelectorAll("nav button").forEach(b=>{
b.classList.toggle("active",b.dataset.page===page);
});

try{

agendaPage();

}catch(error){

console.error(error);

const diagnostic=el("div",undefined,"card");

diagnostic.append(
el("h2","Diagnóstico da agenda"),
el("p",error.message),
btn("Voltar ao início",()=>go("home"),"secondary")
);

$("content").replaceChildren(diagnostic);

}

};

const versionLabel=document.querySelector("header div small:last-child");

if(versionLabel){
versionLabel.textContent="Versão 1.3";
}

// FIM DA INTEGRAÇÃO AGENDA 1.3
