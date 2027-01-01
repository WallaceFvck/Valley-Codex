const rail=document.createElement('aside');
rail.id='codex';
const toggle=document.createElement('button');
toggle.id='codex-toggle';
toggle.onclick=()=>{document.body.classList.toggle('compact');update()};
function update(){
 const small=document.body.classList.contains('compact');
 toggle.textContent=small?'☰':'‹  {{7}}';
 toggle.title=small?'{{7}}':'{{7}}';
}
if(innerWidth<930)document.body.classList.add('compact');
update();
function add(label,url){
 const node=document.createElement(url?'a':'strong');
 node.textContent=label;
 if(url)node.href=url;
 rail.append(node);
}
add('{{0}}');
for(const name of ['{{18}}','{{14}}','{{12}}','{{20}}','{{15}}','{{17}}','{{16}}','{{19}}'])add(name,'{{origin}}'+encodeURIComponent(name.replaceAll(' ','_')));
const sections=[...document.querySelectorAll('#mw-content-text h2')];
if(sections.length)add('{{8}}');
for(const h of sections){
 const id=h.id||h.querySelector('[id]')?.id;
 if(id)add(h.innerText.replace('[editar]','').trim(),'#'+encodeURIComponent(id));
}
document.body.append(rail,toggle);
const form=document.querySelector('#searchform');
if(form)form.addEventListener('submit',()=>{
 const input=form.querySelector('[name=search]');
 if(input && "{{lang}}"==="pt-BR")input.value=input.value.replace(/lendario/gi,'lendário');
});
for(const snippet of document.querySelectorAll('.searchresult')){
 snippet.textContent=snippet.textContent.replace(/\[\[([^\]|]*\|)?([^\]]+)\]\]/g,'$2').replace(/\[\[|\]\]/g,'');
}
