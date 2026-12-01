(function(){
  // Aberto ou fechado, no horário de Santa Catarina. Dias: 0 = domingo, 1 = segunda.
  var NOMES=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  var p={};
  new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
    .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
  var dia=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday);
  var agora=+p.hour*60+ +p.minute;
  function hora(m){
    if(m%1440===0) return 'meia-noite';
    return Math.floor(m/60)+'h'+(m%60?('0'+m%60).slice(-2):'');
  }
  document.querySelectorAll('[data-horario]').forEach(function(el){
    var semana=JSON.parse(el.getAttribute('data-horario'));
    var texto='', aberto=false;
    (semana[dia]||[]).forEach(function(t){
      if(!aberto&&agora>=t[0]&&agora<t[1]){aberto=true;texto='Aberto agora, até '+hora(t[1]);}
    });
    for(var i=0;!aberto&&!texto&&i<8;i++){
      var d=(dia+i)%7;
      var prox=(semana[d]||[]).filter(function(t){return i>0||agora<t[0]})[0];
      if(prox) texto='Fechado agora, abre '+(i===0?'hoje':i===1?'amanhã':NOMES[d])+' às '+hora(prox[0]);
    }
    el.querySelector('span').textContent=texto;
    el.classList.toggle('aberto',aberto);
  });

  // Entradas suaves: cada bloco aparece quando chega na tela, um depois do outro
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    var olho=new IntersectionObserver(function(lista){
      lista.forEach(function(e){
        if(!e.isIntersecting) return;
        olho.unobserve(e.target);
        e.target.classList.add('in');
        // terminada a entrada, as classes saem para não atrasar os efeitos do mouse
        setTimeout(function(){e.target.classList.remove('surge','in')},2000);
      });
    },{rootMargin:'0px 0px -8% 0px'});
    document.querySelectorAll('.cidade,.unidade,.bloco h2,.bloco .sub,.vitrine figure,.turno,.lado img,.lista li,form,.mapa,.dados>div,.outras li').forEach(function(el){
      var irmaos=[].filter.call(el.parentNode.children,function(x){return x.tagName===el.tagName});
      el.style.setProperty('--i',Math.min(irmaos.indexOf(el),4));
      el.classList.add('surge');
      olho.observe(el);
    });
    document.documentElement.classList.add('anima');
  }
  document.addEventListener('visibilitychange',function(){
    document.body.classList.toggle('parada',document.hidden);
  });

  // Mensagem pronta para o WhatsApp da unidade escolhida
  var f=document.getElementById('pedido');
  if(!f) return;
  var campo=document.getElementById('dia');
  var h=new Date();
  campo.min=h.getFullYear()+'-'+('0'+(h.getMonth()+1)).slice(-2)+'-'+('0'+h.getDate()).slice(-2);
  function conferir(){
    var segunda=campo.value&&new Date(campo.value+'T12:00').getDay()===1;
    var aviso='';
    if(segunda&&f.unidade.value==='picarras') aviso='Em Piçarras a casa não abre na segunda. Escolha outro dia.';
    else if(segunda&&f.turno.value==='jantar') aviso='Em Navegantes não há jantar na segunda. Escolha o almoço ou outro dia.';
    campo.setCustomValidity(aviso);
    return aviso;
  }
  f.addEventListener('change',function(){if(conferir()) campo.reportValidity()});
  f.addEventListener('submit',function(e){
    e.preventDefault();
    if(conferir()){campo.reportValidity();return}
    var numero={picarras:'554733470054',navegantes:'554733425114'}[f.unidade.value];
    var msg='Oi! Vim pelo site. Quero combinar '+f.ocasiao.value+' no '+f.turno.value;
    if(campo.value) msg+=' do dia '+campo.value.split('-').reverse().join('/');
    var n=document.getElementById('pessoas').value;
    if(n) msg+=', para '+n+' pessoas';
    window.open('https://wa.me/'+numero+'?text='+encodeURIComponent(msg+'.'),'_blank','noopener');
  });
})();
