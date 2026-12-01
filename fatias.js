// Animação do topo da página inicial: a pizza é cortada em quatro e cada fatia vira uma casa.
// Tudo é comandado pela rolagem, vai e volta. Sem esta parte a capa fica parada e completa.
(function(){
  var rede=document.getElementById('rede');
  if(!rede||!window.matchMedia||!window.IntersectionObserver) return;
  var palco=rede.querySelector('.palco');
  var topoSite=document.querySelector('header');
  var pizza=rede.querySelector('.pizza');
  var fatias=[].slice.call(rede.querySelectorAll('.fatia'));
  var falas=[].slice.call(rede.querySelectorAll('.fala'));
  var N=falas.length;            // um ato por fala
  var cache=new Map();           // só escreve na página quando o valor muda
  var alvo=0, atual=0, raf=null, antes=0, visivel=true, ligado=false;

  // Vê a capa parada quem pediu menos movimento, usa o celular deitado ou tem uma tela muito pequena.
  // Em pé no celular a altura não entra na conta: ela muda quando a barra do navegador some.
  var portoes=['(prefers-reduced-motion: reduce)','(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
    '(pointer: fine) and (max-height: 480px)','(max-width: 340px)'].map(function(q){return matchMedia(q)});

  function lim(v){return v<0?0:v>1?1:v}
  function passo(x,a,b){var t=lim((x-a)/(b-a));return t*t*(3-2*t)}
  function escreve(el,nome,valor,folga){
    var m=cache.get(el);
    if(!m){m={};cache.set(el,m)}
    if(m[nome]!==undefined&&valor!==0&&valor!==1&&Math.abs(m[nome]-valor)<folga) return;
    if(m[nome]===valor) return;
    m[nome]=valor;
    el.style.setProperty(nome,valor.toFixed(4));
  }

  function desenha(p){
    var x=p*N, i;

    // ato 1: a pizza gira enquanto a página desce
    var g=lim(x/1.1);
    escreve(pizza,'--giro',-110*(1-g)*(1-g),.02);

    // ato 2: o cortador desce, depois cruza, e a pizza abre
    var v=lim((x-1.08)/.34), h=lim((x-1.5)/.34);
    var gx=passo(x,1.36,1.54), gy=passo(x,1.78,1.96);
    var deitado=x>1.46;
    escreve(pizza,'--rv',lim((v*124-12)/100),.002);
    escreve(pizza,'--rh',lim((h*124-12)/100),.002);
    escreve(pizza,'--gx',gx,.002);
    escreve(pizza,'--gy',gy,.002);
    escreve(pizza,'--inteira',x<1.36?1:0,0);
    escreve(rede,'--cx',deitado?-62+h*124:0,.05);
    escreve(rede,'--cy',deitado?0:-62+v*124,.05);
    escreve(rede,'--ca',deitado?-90:0,0);
    escreve(rede,'--co',deitado?passo(h,0,.1)*(1-passo(h,.9,1)):passo(v,0,.1)*(1-passo(v,.9,1)),.004);

    // atos 3 a 6: cada fatia vira e se destaca
    var salto=fatias.map(function(_,k){
      return passo(x,2+k,2.35+k)*(1-passo(x,2.88+k,3.16+k));
    });
    var maior=Math.max.apply(null,salto);
    for(i=0;i<fatias.length;i++){
      var f=passo(x,1.96+i,2.4+i);
      escreve(fatias[i],'--f',f,.002);
      escreve(fatias[i],'--e',salto[i],.002);
      escreve(fatias[i],'--s',lim(maior-salto[i])*.6,.004);
      escreve(fatias[i],'--n',passo(f,.75,1),.004);
      fatias[i].classList.toggle('aberta',f>.9);
      fatias[i].classList.toggle('ativa',salto[i]>.01||(f>0&&f<1));
    }

    // ato 7: o letreiro junta as quatro casas
    escreve(rede,'--selo',passo(x,6.02,6.4),.004);

    // textos: cada fala tem um trecho longo e parado para dar tempo de ler
    for(i=0;i<N;i++){
      var op=(i===0?1:passo(x,i-.04,i+.1))*(i===N-1?1:1-passo(x,i+.9,i+.98));
      escreve(falas[i],'--op',op,.004);
      escreve(falas[i],'--k',i===0?1:lim((x-i+.04)/.18),.008);
      var some=op<.02;
      if(falas[i].hidden2!==some){falas[i].hidden2=some;falas[i].style.visibility=some?'hidden':'visible'}
    }
  }

  function progresso(){
    var curso=rede.offsetHeight-palco.offsetHeight;
    return curso>0?lim((topoSite.offsetHeight-rede.getBoundingClientRect().top)/curso):0;
  }
  function quadro(agora){
    var dt=Math.min(100,agora-(antes||agora-16.667));
    antes=agora;
    atual+=(alvo-atual)*(1-Math.pow(1-.16,dt/16.667));
    if(Math.abs(alvo-atual)<.0003){atual=alvo;raf=null;antes=0}
    else raf=requestAnimationFrame(quadro);
    desenha(atual);
  }
  function rolou(){
    alvo=progresso();
    if(raf===null&&visivel) raf=requestAnimationFrame(quadro);
  }
  function mediu(){
    rede.style.setProperty('--topo',topoSite.offsetHeight+'px');
    if(ligado) rolou();
  }

  function liga(){
    if(ligado) return;
    ligado=true;
    rede.classList.add('viva');
    mediu();
    atual=alvo=progresso();
    desenha(atual);
    addEventListener('scroll',rolou,{passive:true});
  }
  function desliga(){
    if(!ligado) return;
    ligado=false;
    removeEventListener('scroll',rolou);
    if(raf!==null){cancelAnimationFrame(raf);raf=null;antes=0}
    rede.classList.remove('viva');
    cache.forEach(function(m,el){Object.keys(m).forEach(function(n){el.style.removeProperty(n)})});
    cache.clear();
    falas.forEach(function(f){f.style.visibility='';f.hidden2=undefined});
  }
  function decide(){
    // com o teclado do celular aberto a tela parece deitada: espera ele fechar
    var foco=document.activeElement;
    if(foco&&foco.tagName==='INPUT'&&ligado&&!portoes[0].matches) return;
    if(portoes.some(function(m){return m.matches})) desliga(); else liga();
  }

  portoes.forEach(function(m){m.addEventListener('change',decide)});
  addEventListener('resize',mediu);
  if(window.ResizeObserver) new ResizeObserver(mediu).observe(topoSite);
  new IntersectionObserver(function(e){
    visivel=e[0].isIntersecting;
    rede.classList.toggle('parada',!visivel);
    if(visivel&&ligado) rolou();
  }).observe(rede);
  decide();
})();
