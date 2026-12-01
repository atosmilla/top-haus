// Animação do topo da página inicial: a câmera visita as quatro janelas da casa.
// Tudo é comandado pela rolagem, vai e volta. Sem esta parte a capa fica parada e completa.
(function(){
  var rede=document.getElementById('rede');
  if(!rede||!window.matchMedia||!window.IntersectionObserver) return;
  var palco=rede.querySelector('.palco');
  var topoSite=document.querySelector('header');
  var janelas=[].slice.call(rede.querySelectorAll('.janela'));
  var falas=[].slice.call(rede.querySelectorAll('.fala'));
  var N=falas.length;            // um ato por fala: a casa, quatro janelas e a casa de novo
  var cache=new Map();           // só escreve na página quando o valor muda
  var alvo=0, atual=0, raf=null, antes=0, visivel=true, ligado=false, longe=.4;

  // Onde a câmera para em cada ato: x e y do centro (0 a 1 dentro do desenho)
  var PARADAS=[[.5,.5],[.3,.412],[.7,.412],[.7,.742],[.3,.742],[.5,.5]];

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
    el.style.setProperty(nome,valor.toFixed(5));
  }
  // tamanho da cena parada no ato j, com uma aproximação lenta enquanto a pessoa lê
  function tamanho(j,x){
    return (j===0||j===N-1?longe:.95)*(1+(j===N-1?0:.05)*lim((x-j-.14)/.66));
  }

  function desenha(p){
    var x=p*N, i, j=0;

    // câmera: viaja entre as paradas; de uma janela para outra ela se afasta um pouco no caminho
    while(j<N-1&&x>j+.8) j++;
    var t=j?passo(x,j-.2,j+.16):1, a=PARADAS[j?j-1:0], b=PARADAS[j];
    var s=j?Math.exp(Math.log(tamanho(j-1,x))*(1-t)+Math.log(tamanho(j,x))*t):tamanho(0,x);
    if(j>1&&j<N-1) s*=1-.3*Math.sin(Math.PI*t);
    escreve(rede,'--fx',a[0]+(b[0]-a[0])*t,.00004);
    escreve(rede,'--fy',a[1]+(b[1]-a[1])*t,.00004);
    escreve(rede,'--s',s,.00008);
    escreve(rede,'--placa',Math.pow(Math.min(1,longe/s),.65),.0005); // de perto a placa cresce menos que a casa

    // cada janela abre quando a câmera chega nela, e continua aberta
    for(i=0;i<janelas.length;i++){
      var abre=passo(x,i+1.02,i+1.46);
      escreve(janelas[i],'--a',abre,.002);
      janelas[i].classList.toggle('aberta',abre>.9);
    }

    // textos: cada fala tem um trecho longo e parado para dar tempo de ler
    for(i=0;i<N;i++){
      var op=(i===0?1:passo(x,i-.04,i+.1))*(i===N-1?1:1-passo(x,i+.9,i+.98));
      escreve(falas[i],'--op',op,.004);
      escreve(falas[i],'--k',i===0?1:lim((x-i+.04)/.18),.008);
      var some=op<.02;
      if(falas[i].escondida!==some){falas[i].escondida=some;falas[i].style.visibility=some?'hidden':'visible'}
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
    if(Math.abs(alvo-atual)<.0002){atual=alvo;raf=null;antes=0}
    else raf=requestAnimationFrame(quadro);
    desenha(atual);
  }
  function rolou(){
    alvo=progresso();
    if(raf===null&&visivel) raf=requestAnimationFrame(quadro);
  }
  function mediu(){
    rede.style.setProperty('--topo',topoSite.offsetHeight+'px');
    if(!ligado) return;
    longe=1/parseFloat(getComputedStyle(rede).getPropertyValue('--zoom'));
    desenha(atual);
    rolou();
  }

  function liga(){
    if(ligado) return;
    ligado=true;
    rede.classList.add('viva');
    atual=alvo=progresso();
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
    falas.forEach(function(f){f.style.visibility='';f.escondida=undefined});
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
