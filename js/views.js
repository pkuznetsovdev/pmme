(function(){
  var KEY='pm-tree-view', VIEWS=['graph','lanes','docs','quiz'];
  function show(hash){
    var i=(hash||'').indexOf('-'), v=i<0?hash||'':hash.slice(0,i), arg=i<0?'':hash.slice(i+1);
    if(VIEWS.indexOf(v)<0)v='graph';
    VIEWS.forEach(function(n){document.getElementById('v-'+n).hidden=n!==v;});
    document.body.dataset.view=v;
    document.querySelectorAll('.vsw [data-view]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.view===v);});
    if(v==='graph'){PM.showGraph();if(arg)PM.selectGraph(arg);}
    if(v==='docs')PM.showDoc(arg);
    if(v==='quiz')PM.showQuiz();
    try{localStorage.setItem(KEY,v);}catch(_){}
  }
  document.addEventListener('click',function(e){var b=e.target.closest('.vsw [data-view]');if(b)location.hash=b.dataset.view;});
  window.addEventListener('hashchange',function(){show(location.hash.slice(1));});
  var v=location.hash.slice(1);
  if(!v){try{v=localStorage.getItem(KEY);}catch(_){}}
  show(v);
})();
