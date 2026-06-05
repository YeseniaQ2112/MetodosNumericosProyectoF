/* ══════════════════════════════════════════
   NAVEGACIÓN
══════════════════════════════════════════ */
function showSection(id) {
  document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('sec-'+id).classList.add('active');
  const map={a:0,b:1,c:2,d:3,e:4,f:5,g:6};
  const btns=document.querySelectorAll('.nav-btn');
  if(map[id]!==undefined) btns[map[id]].classList.add('active');
}
function toggleTech(id) {
  const el=document.getElementById(id), btn=el.previousElementSibling;
  el.classList.toggle('visible'); btn.classList.toggle('open');
}

/* ══════════════════════════════════════════
   CHART HELPERS (gráficos mejorados)
══════════════════════════════════════════ */
const charts={};
function getChart(id,cfg){
  if(charts[id]) charts[id].destroy();
  charts[id]=new Chart(document.getElementById(id),cfg);
  return charts[id];
}

// Paleta mejorada con gradientes por contexto
const COLORS={
  blue:'#4a9eff', green:'#3dd68c', gold:'#f0a500', red:'#ff4757',
  orange:'#e05c2a', purple:'#b47fff', yellow:'#ffc83c',
  blueA:'rgba(74,158,255,0.15)', greenA:'rgba(61,214,140,0.12)',
  goldA:'rgba(240,165,0,0.12)', redA:'rgba(255,71,87,0.12)'
};

function makeGradient(ctx, color, alpha1=0.25, alpha2=0.02) {
  const g=ctx.createLinearGradient(0,0,0,400);
  g.addColorStop(0, color.replace(')',`,${alpha1})`).replace('rgb','rgba'));
  g.addColorStop(1, color.replace(')',`,${alpha2})`).replace('rgb','rgba'));
  return g;
}

const BASE_OPTIONS = {
  responsive: true,
  animation: { duration: 800, easing: 'easeInOutQuart' },
  plugins: {
    legend: { labels: { color:'#8a93a8', font:{ family:'Space Mono', size:11 }, padding:16, boxWidth:12 } },
    tooltip: {
      backgroundColor:'rgba(10,12,16,0.95)', borderColor:'rgba(240,165,0,0.3)', borderWidth:1,
      titleColor:'#f0a500', bodyColor:'#e8eaf0', padding:12,
      titleFont:{ family:'Space Mono', size:11 }, bodyFont:{ family:'Space Mono', size:11 }
    }
  },
  scales: {
    x: {
      ticks:{ color:'#8a93a8', font:{ family:'Space Mono', size:10 } },
      grid:{ color:'rgba(30,39,54,0.6)', drawTicks:false },
      border:{ color:'rgba(30,39,54,0.8)' }
    },
    y: {
      ticks:{ color:'#8a93a8', font:{ family:'Space Mono', size:10 } },
      grid:{ color:'rgba(30,39,54,0.6)', drawTicks:false },
      border:{ color:'rgba(30,39,54,0.8)' }
    }
  }
};

function deepMerge(base, extra) {
  return JSON.parse(JSON.stringify({...base, ...extra,
    plugins:{...base.plugins,...(extra.plugins||{})},
    scales:{...base.scales,...(extra.scales||{})}
  }));
}

/* ══════════════════════════════════════════
   HELPER: CONCLUSIONS + QA ANSWERS
══════════════════════════════════════════ */
function makeConclusionsHTML(conclusions, limitations) {
  return `<div class="conclusion-box concl"><h5>✓ Conclusiones</h5><ul>${conclusions.map(c=>`<li>${c}</li>`).join('')}</ul></div>
          <div class="conclusion-box limit"><h5>⚠ Limitaciones</h5><ul>${limitations.map(l=>`<li>${l}</li>`).join('')}</ul></div>`;
}
function setQA(prefix, answers) {
  answers.forEach((ans,i)=>{
    const el=document.getElementById(`qa-${prefix}-${i+1}`);
    if(el){ el.textContent=ans; el.classList.add('visible'); }
  });
}

/* ══════════════════════════════════════════
   SECCIÓN A — SISTEMAS LINEALES
══════════════════════════════════════════ */
let methodD_selected='trapecio';

function buildFriendlyInputsA() {
  const n=parseInt(document.getElementById('a-size').value);
  const names=['Centro / Zona Sur','El Alto / Periurbana','Norte / Cotahuma','Este / Macrodistrito','Oeste / Periférica'];
  const defaultDemands=[100,150,80,120,90];
  const defaultConn=[[4,1,0],[2,5,1],[0,1,3],[1,0,2,4],[0,1,0,1,3]];
  let html=`<div style="margin-bottom:20px;"><p style="font-size:13px;color:var(--text2);margin-bottom:16px;">Para cada zona indica la demanda y las conexiones con las plantas distribuidoras.</p><div class="grid-2"><div>`;
  for(let i=0;i<n;i++){
    html+=`<div class="field-group"><span class="field-label">Demanda de "${names[i]||'Zona '+(i+1)}" (unidades)</span><span class="field-hint"><em>Ej: ${defaultDemands[i]}</em></span><input type="number" id="demand_${i}" value="${defaultDemands[i]}" min="0" onchange="syncAMatrixFromFriendly()"></div>`;
  }
  html+=`</div><div><p style="font-size:13px;color:var(--text2);margin-bottom:12px;">Coeficientes de conexión planta→zona:</p>`;
  for(let i=0;i<n;i++){
    html+=`<div class="field-group"><span class="field-label">Zona ${i+1}: conexiones</span><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">`;
    for(let j=0;j<n;j++){
      const val=(defaultConn[i]&&defaultConn[i][j]!==undefined)?defaultConn[i][j]:(i===j?4:1);
      html+=`<input type="number" id="friendly_a_${i}_${j}" value="${val}" style="width:60px;margin-bottom:0;" step="0.1" onchange="syncAMatrixFromFriendly()" title="Planta ${j+1}→Zona ${i+1}">`;
    }
    html+=`</div></div>`;
  }
  html+=`</div></div></div>`;
  document.getElementById('a-friendly-inputs').innerHTML=html;
  buildMatrixInputs(); syncAMatrixFromFriendly();
}

function syncAMatrixFromFriendly() {
  const n=parseInt(document.getElementById('a-size').value);
  for(let i=0;i<n;i++){
    const d=document.getElementById(`demand_${i}`), bEl=document.getElementById(`b_${i}`);
    if(d&&bEl) bEl.value=d.value;
    for(let j=0;j<n;j++){
      const f=document.getElementById(`friendly_a_${i}_${j}`), a=document.getElementById(`a_${i}_${j}`);
      if(f&&a) a.value=f.value;
    }
  }
}

function buildMatrixInputs(){
  const n=parseInt(document.getElementById('a-size').value);
  buildMatrix('matrix-A',n,n); buildVector('vector-b',n);
}

function buildMatrix(divId,rows,cols){
  const div=document.getElementById(divId); if(!div)return; div.innerHTML='';
  for(let i=0;i<rows;i++){
    const row=document.createElement('div'); row.className='matrix-row';
    const lbl=document.createElement('span'); lbl.className='matrix-label'; lbl.textContent=`R${i+1}`; row.appendChild(lbl);
    for(let j=0;j<cols;j++){
      const inp=document.createElement('input'); inp.type='number'; inp.id=`a_${i}_${j}`; inp.value=i===j?'4':'1'; inp.step='0.1'; row.appendChild(inp);
    }
    div.appendChild(row);
  }
}

function buildVector(divId,n){
  const div=document.getElementById(divId); if(!div)return; div.innerHTML='';
  const defaults=[100,150,80,120,90];
  for(let i=0;i<n;i++){
    const row=document.createElement('div'); row.className='matrix-row';
    const lbl=document.createElement('span'); lbl.className='matrix-label'; lbl.textContent=`b${i+1}`; row.appendChild(lbl);
    const inp=document.createElement('input'); inp.type='number'; inp.id=`b_${i}`; inp.value=defaults[i]||(50+i*20); inp.step='1'; row.appendChild(inp);
    div.appendChild(row);
  }
}

buildFriendlyInputsA();

function readMatrix(n){
  const A=[];
  for(let i=0;i<n;i++){A.push([]);for(let j=0;j<n;j++)A[i].push(parseFloat(document.getElementById(`a_${i}_${j}`).value)||0);}
  return A;
}
function readVector(n){
  const b=[];for(let i=0;i<n;i++)b.push(parseFloat(document.getElementById(`b_${i}`).value)||0);return b;
}

function loadExampleA(){
  document.getElementById('a-size').value='3'; buildFriendlyInputsA();
  const A=[[4,1,0],[2,5,1],[0,1,3]], demands=[100,150,80];
  for(let i=0;i<3;i++){
    const d=document.getElementById(`demand_${i}`); if(d)d.value=demands[i];
    for(let j=0;j<3;j++){const f=document.getElementById(`friendly_a_${i}_${j}`);if(f)f.value=A[i][j];}
  }
  syncAMatrixFromFriendly();
}

function solveLinear(){
  syncAMatrixFromFriendly();
  const n=parseInt(document.getElementById('a-size').value);
  const method=document.getElementById('a-method').value;
  const A=readMatrix(n), b=readVector(n);
  const tol=parseFloat(document.getElementById('a-tol').value)||0.0001;
  const maxIter=parseInt(document.getElementById('a-maxiter').value)||100;
  const omega=parseFloat(document.getElementById('a-omega').value)||1.25;
  let result;
  if(method==='lu') result=solveLU(A,b,n);
  else if(method==='jacobi') result=solveJacobi(A,b,n,tol,maxIter);
  else if(method==='gauss_seidel') result=solveGaussSeidel(A,b,n,tol,maxIter);
  else if(method==='sor') result=solveSOR(A,b,n,tol,maxIter,omega);
  else if(method==='cg') result=solveCG(A,b,n,tol,maxIter);
  displayLinearResults(result,n,method,b);
}

function solveLU(A,b,n){
  const L=Array.from({length:n},(_,i)=>Array(n).fill(0)), U=A.map(r=>[...r]);
  for(let i=0;i<n;i++)L[i][i]=1;
  for(let k=0;k<n;k++)for(let i=k+1;i<n;i++){L[i][k]=U[i][k]/U[k][k];for(let j=k;j<n;j++)U[i][j]-=L[i][k]*U[k][j];}
  const y=Array(n).fill(0);
  for(let i=0;i<n;i++){y[i]=b[i];for(let j=0;j<i;j++)y[i]-=L[i][j]*y[j];}
  const x=Array(n).fill(0);
  for(let i=n-1;i>=0;i--){x[i]=y[i];for(let j=i+1;j<n;j++)x[i]-=U[i][j]*x[j];x[i]/=U[i][i];}
  return{x,iters:[{iter:'Directo',x:x.map(v=>v.toFixed(4)),error:'0'}],converged:true,iterations:1};
}
function solveJacobi(A,b,n,tol,maxIter){
  let x=Array(n).fill(0); const iters=[];
  for(let k=0;k<maxIter;k++){
    const xnew=Array(n).fill(0);
    for(let i=0;i<n;i++){let s=b[i];for(let j=0;j<n;j++)if(j!==i)s-=A[i][j]*x[j];xnew[i]=s/A[i][i];}
    const err=Math.max(...xnew.map((v,i)=>Math.abs(v-x[i])));
    iters.push({iter:k+1,x:xnew.map(v=>v.toFixed(4)),error:err.toExponential(3)}); x=xnew;
    if(err<tol)return{x,iters,converged:true,iterations:k+1};
  }
  return{x,iters,converged:false,iterations:maxIter};
}
function solveGaussSeidel(A,b,n,tol,maxIter){
  let x=Array(n).fill(0); const iters=[];
  for(let k=0;k<maxIter;k++){
    const xold=[...x];
    for(let i=0;i<n;i++){let s=b[i];for(let j=0;j<n;j++)if(j!==i)s-=A[i][j]*x[j];x[i]=s/A[i][i];}
    const err=Math.max(...x.map((v,i)=>Math.abs(v-xold[i])));
    iters.push({iter:k+1,x:x.map(v=>v.toFixed(4)),error:err.toExponential(3)});
    if(err<tol)return{x,iters,converged:true,iterations:k+1};
  }
  return{x,iters,converged:false,iterations:maxIter};
}
function solveSOR(A,b,n,tol,maxIter,omega){
  let x=Array(n).fill(0); const iters=[];
  for(let k=0;k<maxIter;k++){
    const xold=[...x];
    for(let i=0;i<n;i++){let s=b[i];for(let j=0;j<n;j++)if(j!==i)s-=A[i][j]*x[j];const xGS=s/A[i][i];x[i]=(1-omega)*x[i]+omega*xGS;}
    const err=Math.max(...x.map((v,i)=>Math.abs(v-xold[i])));
    iters.push({iter:k+1,x:x.map(v=>v.toFixed(4)),error:err.toExponential(3)});
    if(err<tol)return{x,iters,converged:true,iterations:k+1};
  }
  return{x,iters,converged:false,iterations:maxIter};
}
function solveCG(A,b,n,tol,maxIter){
  let x=Array(n).fill(0);
  let r=b.map((bi,i)=>bi-A[i].reduce((s,a,j)=>s+a*x[j],0)), p=[...r]; const iters=[];
  for(let k=0;k<maxIter;k++){
    const Ap=A.map(row=>row.reduce((s,a,j)=>s+a*p[j],0));
    const rr=r.reduce((s,v)=>s+v*v,0), pAp=p.reduce((s,v,j)=>s+v*Ap[j],0), alpha=rr/pAp;
    x=x.map((v,i)=>v+alpha*p[i]); r=r.map((v,i)=>v-alpha*Ap[i]);
    const rr2=r.reduce((s,v)=>s+v*v,0), err=Math.sqrt(rr2);
    iters.push({iter:k+1,x:x.map(v=>v.toFixed(4)),error:err.toExponential(3)});
    if(err<tol)return{x,iters,converged:true,iterations:k+1};
    const beta=rr2/rr; p=r.map((v,i)=>v+beta*p[i]);
  }
  return{x,iters,converged:false,iterations:maxIter};
}

function displayLinearResults(result,n,method,b){
  document.getElementById('a-results').style.display='block';
  const total=result.x.reduce((s,v)=>s+v,0);
  const zoneNames=['Centro/Sur','El Alto','Norte/Cotahuma','Este','Oeste'];
  document.getElementById('a-stats').innerHTML=
    result.x.map((v,i)=>`<div class="stat-card"><span class="stat-value">${parseFloat(v).toFixed(1)}</span><span class="stat-label">${zoneNames[i]||'Zona '+(i+1)}</span></div>`).join('')+
    `<div class="stat-card"><span class="stat-value">${result.iterations}</span><span class="stat-label">Iteraciones</span></div>`+
    `<div class="stat-card"><span class="stat-value" style="color:${result.converged?'var(--accent3)':'var(--danger)'}">${result.converged?'✓ OK':'✗ No'}</span><span class="stat-label">Convergencia</span></div>`;
  document.getElementById('a-output').textContent=
    `MÉTODO: ${method.toUpperCase()}\n\nCUÁNTO ENVIAR A CADA ZONA:\n`+
    result.x.map((v,i)=>`  ${zoneNames[i]||'Zona '+(i+1)}: ${parseFloat(v).toFixed(2)} unidades`).join('\n')+
    `\n\nTOTAL: ${total.toFixed(2)} unidades | ITERACIONES: ${result.iterations} | ${result.converged?'CONVERGE':'NO CONVERGE'}`;
  document.getElementById('a-iter-table').innerHTML=
    `<tr><th>Iter.</th>${result.x.map((_,i)=>`<th>Zona ${i+1}</th>`).join('')}<th>Error</th></tr>`+
    result.iters.slice(0,15).map(r=>`<tr><td>${r.iter}</td>${r.x.map(v=>`<td>${v}</td>`).join('')}<td>${r.error}</td></tr>`).join('');

  const ctx=document.getElementById('a-chart').getContext('2d');
  getChart('a-chart',{
    type:'bar',
    data:{
      labels:result.x.map((_,i)=>zoneNames[i]||`Zona ${i+1}`),
      datasets:[
        {label:'Unidades a enviar',data:result.x.map(v=>parseFloat(v).toFixed(2)),
          backgroundColor:['rgba(74,158,255,0.75)','rgba(61,214,140,0.75)','rgba(240,165,0,0.75)','rgba(255,71,87,0.75)','rgba(180,127,255,0.75)'],
          borderColor:['#4a9eff','#3dd68c','#f0a500','#ff4757','#b47fff'],
          borderWidth:2, borderRadius:4},
        {label:'Demanda requerida',data:b,type:'line',
          borderColor:'rgba(255,255,255,0.5)',backgroundColor:'transparent',
          borderWidth:2,borderDash:[6,3],pointRadius:5,pointBackgroundColor:'#fff',pointBorderColor:'rgba(255,255,255,0.5)'}
      ]
    },
    options:{...BASE_OPTIONS,plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:`Distribución óptima por zona — Método: ${method}`,color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}}}
  });

  const mn={jacobi:'Jacobi',gauss_seidel:'Gauss-Seidel',sor:'SOR',lu:'LU',cg:'Gradiente Conjugado'};
  document.getElementById('a-interp').innerHTML=`<h4>Interpretación de resultados</h4>
    <p>La solución obtenida representa la cantidad de recursos que debe enviarse a cada zona para satisfacer simultáneamente todas las demandas del sistema. Se distribuyen <strong>${total.toFixed(1)} unidades</strong> y el método requiere <strong>${result.iterations} iteraciones</strong> para alcanzar una solución.</p>
    <p>${result.converged?'La convergencia indica que existe un equilibrio logístico consistente entre oferta, demanda y capacidad de distribución. Esto significa que la red puede operar de forma coordinada sin generar déficits matemáticos en ninguna zona.':'La falta de convergencia sugiere que la red presenta inconsistencias estructurales o dependencias excesivas entre zonas, por lo que los resultados deben interpretarse con cautela.'}</p>
    <p>Desde una perspectiva operativa, las zonas que reciben mayores cantidades constituyen puntos críticos del sistema. Una interrupción en estas áreas tendría efectos más severos sobre el abastecimiento general. Por ello, el resultado no solo indica cuánto distribuir, sino también dónde concentrar esfuerzos de supervisión, transporte y contingencia.</p>`;
  document.getElementById('a-conclusions').innerHTML=makeConclusionsHTML(
    [`Total de ${total.toFixed(1)} unidades distribuidas en ${result.iterations} iteración(es).`,
     `Zona con mayor demanda: ${zoneNames[b.indexOf(Math.max(...b))]} (${Math.max(...b)} unidades).`,
     result.converged?'Sistema bien condicionado — estable ante pequeñas variaciones.':'Sistema requiere revisión de conectividad.',
     `El método ${mn[method]} es ${method==='lu'?'exacto':'iterativo'} — ${method==='lu'?'sin acumulación de error':'error controlado por tolerancia'}.`],
    ['La demanda se asume exactamente conocida — en crisis reales varía hora a hora.',
     'No considera capacidad máxima de transporte ni rutas bloqueadas.',
     'La matriz simplifica la red real — una ciudad tiene cientos de variables.',
     'No incorpora prioridad entre zonas (hospitales vs. residencial).']
  );

  const maxD=Math.max(...b), maxZ=zoneNames[b.indexOf(maxD)];
  const d20=b.map((v,i)=>({z:zoneNames[i],v:v*0.8})).sort((a,b)=>b.v-a.v)[0];
  setQA('a',[
    result.x.map((v,i)=>`${zoneNames[i]}: ${parseFloat(v).toFixed(2)} unidades`).join(' | ')+` | TOTAL: ${total.toFixed(2)}`,
    `Si la ruta de ${maxZ} se bloquea, sus ${maxD} unidades deben redistribuirse. El sistema dejaría de tener solución sin rutas alternativas — se necesita un nuevo vector b.`,
    `${maxZ} tiene la mayor demanda (${maxD} unidades) y sería la más afectada ante una reducción del 20% de capacidad (solo recibiría ~${(maxD*0.8).toFixed(0)} unidades).`,
    result.converged?`Sistema bien condicionado — convergió en ${result.iterations} iteraciones, indicando estabilidad ante pequeños cambios.`:`Sistema NO convergió — sensible a perturbaciones. Revisar la estructura de conexiones.`,
    `Un aumento del 30% en la demanda de ${maxZ} (de ${maxD} a ${(maxD*1.3).toFixed(0)}) requeriría resolver el sistema nuevamente. El método ${mn[method]} lo haría en ~${Math.ceil(result.iterations*1.2)} iteraciones.`
  ]);
}

/* ══════════════════════════════════════════
   SECCIÓN B — EDO
══════════════════════════════════════════ */
let bShowEuler=true, bShowHeun=true, bShowRK4=true;

function selectMethodB(el,method){
  if(method==='euler'){ bShowEuler=!bShowEuler; el.classList.toggle('active',bShowEuler); }
  else if(method==='heun'){ bShowHeun=!bShowHeun; el.classList.toggle('active',bShowHeun); }
  else if(method==='rk4'){ bShowRK4=!bShowRK4; el.classList.toggle('active',bShowRK4); }
  else if(method==='solo_rk4'){ bShowEuler=false;bShowHeun=false;bShowRK4=true; document.getElementById('b-tab-euler').classList.remove('active'); document.getElementById('b-tab-heun').classList.remove('active'); document.getElementById('b-tab-rk4').classList.add('active'); el.classList.add('active'); }
  else if(method==='solo_euler'){ bShowEuler=true;bShowHeun=false;bShowRK4=false; document.getElementById('b-tab-euler').classList.add('active'); document.getElementById('b-tab-heun').classList.remove('active'); document.getElementById('b-tab-rk4').classList.remove('active'); el.classList.add('active'); }
}

function loadExampleB(){
  document.getElementById('b-r0').value=800; document.getElementById('b-entrada').value=150;
  document.getElementById('b-consumo').value=350; document.getElementById('b-panico').value=1.5;
  document.getElementById('b-reduccion').value=30; document.getElementById('b-dias').value=15;
  const h=document.getElementById('b-h'); if(h)h.value=0.25;
}

function solveODE(){
  const R0=parseFloat(document.getElementById('b-r0').value);
  const entrada=parseFloat(document.getElementById('b-entrada').value);
  const consumo=parseFloat(document.getElementById('b-consumo').value);
  const panico=parseFloat(document.getElementById('b-panico').value);
  const reduccion=parseFloat(document.getElementById('b-reduccion').value)/100;
  const dias=parseFloat(document.getElementById('b-dias').value);
  const hEl=document.getElementById('b-h'); const h=hEl?parseFloat(hEl.value)||0.5:0.5;
  const f=(t,R)=>(entrada*(1-reduccion))-(consumo*panico);
  const runEuler=()=>{let t=0,R=R0;const res=[{t:0,R}];while(t<dias){R=R+h*f(t,R);t+=h;res.push({t:parseFloat(t.toFixed(4)),R:parseFloat(R.toFixed(4))});}return res;};
  const runHeun=()=>{let t=0,R=R0;const res=[{t:0,R}];while(t<dias){const k1=f(t,R),k2=f(t+h,R+h*k1);R=R+h/2*(k1+k2);t+=h;res.push({t:parseFloat(t.toFixed(4)),R:parseFloat(R.toFixed(4))});}return res;};
  const runRK4=()=>{let t=0,R=R0;const res=[{t:0,R}];while(t<dias){const k1=f(t,R),k2=f(t+h/2,R+h/2*k1),k3=f(t+h/2,R+h/2*k2),k4=f(t+h,R+h*k3);R=R+h/6*(k1+2*k2+2*k3+k4);t+=h;res.push({t:parseFloat(t.toFixed(4)),R:parseFloat(R.toFixed(4))});}return res;};
  const euler=runEuler(),heun=runHeun(),rk4=runRK4();
  const criticalLevel=R0*0.1;
  const findCritical=data=>{for(let i=0;i<data.length;i++)if(data[i].R<=criticalLevel)return data[i].t;return null;};
  const critRK4=findCritical(rk4), critEuler=findCritical(euler);
  const netRate=(entrada*(1-reduccion)-consumo*panico);
  const finalR=rk4[rk4.length-1].R, finalE=euler[euler.length-1].R, finalH=heun[heun.length-1].R;

  document.getElementById('b-results').style.display='block';
  document.getElementById('b-stats').innerHTML=`
    <div class="stat-card"><span class="stat-value">${R0.toFixed(0)}</span><span class="stat-label">Reserva inicial</span></div>
    <div class="stat-card"><span class="stat-value" style="color:${finalR>criticalLevel?'var(--accent3)':'var(--danger)'}">${finalR.toFixed(0)}</span><span class="stat-label">Reserva final RK4</span></div>
    <div class="stat-card"><span class="stat-value" style="color:${critRK4?'var(--danger)':'var(--accent3)'}">${critRK4?critRK4.toFixed(1)+' días':'No crítico'}</span><span class="stat-label">Nivel crítico (10%)</span></div>
    <div class="stat-card"><span class="stat-value" style="color:${netRate<0?'var(--danger)':'var(--accent3)'}">${netRate.toFixed(1)}</span><span class="stat-label">dR/dt neto/día</span></div>
    <div class="stat-card"><span class="stat-value" style="color:var(--accent)">${Math.abs(finalR-finalE).toExponential(2)}</span><span class="stat-label">|Error| Euler vs RK4</span></div>`;

  const labels=rk4.filter((_,i)=>i%Math.max(1,Math.floor(rk4.length/60))===0).map(d=>d.t.toFixed(1));
  const fD=arr=>arr.filter((_,i)=>i%Math.max(1,Math.floor(arr.length/60))===0).map(d=>d.R);
  const datasets=[];
  if(bShowEuler) datasets.push({label:'Euler (orden 1)',data:fD(euler),borderColor:COLORS.red,borderWidth:1.5,fill:false,pointRadius:0,tension:0.3});
  if(bShowHeun) datasets.push({label:'Heun (orden 2)',data:fD(heun),borderColor:COLORS.gold,borderWidth:1.5,fill:false,pointRadius:0,tension:0.3});
  if(bShowRK4) datasets.push({label:'RK4 (orden 4) ★',data:fD(rk4),borderColor:COLORS.green,borderWidth:2.5,fill:true,backgroundColor:COLORS.greenA,pointRadius:0,tension:0.3});
  datasets.push({label:`Nivel crítico (${criticalLevel.toFixed(0)})`,data:labels.map(()=>criticalLevel),borderColor:'rgba(255,71,87,0.4)',borderWidth:1,borderDash:[6,4],fill:false,pointRadius:0});
  getChart('b-chart',{type:'line',data:{labels,datasets},options:{...BASE_OPTIONS,plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:'Reservas de carburante — simulación día a día',color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}}}});

  const step=Math.max(1,Math.floor(rk4.length/20));
  document.getElementById('b-table').innerHTML=`<tr><th>Día</th><th>Euler</th><th>Heun</th><th>RK4 ★</th><th>|Euler−RK4|</th><th>|Heun−RK4|</th></tr>`+
    rk4.filter((_,i)=>i%step===0).map((r,idx)=>{
      const e=euler[Math.min(idx*step,euler.length-1)],hd=heun[Math.min(idx*step,heun.length-1)];
      return `<tr><td>${r.t.toFixed(2)}</td><td style="color:${e.R<criticalLevel?'var(--danger)':'inherit'}">${e.R.toFixed(2)}</td><td>${hd.R.toFixed(2)}</td><td style="color:${r.R<criticalLevel?'var(--danger)':'var(--accent3)'}">${r.R.toFixed(2)}</td><td>${Math.abs(e.R-r.R).toExponential(2)}</td><td>${Math.abs(hd.R-r.R).toExponential(2)}</td></tr>`;
    }).join('');

  document.getElementById('b-interp').innerHTML=`<h4>Interpretación de resultados</h4>
    <p>La tasa neta calculada es de <strong>${netRate.toFixed(1)} miles L/día</strong>. Este valor resume el balance entre abastecimiento, consumo y efectos del bloqueo. Cuando la tasa es negativa, las reservas se consumen más rápido de lo que se reponen; cuando es positiva, existe capacidad de recuperación.</p>
    ${critRK4?`<p>⚠️ Nivel crítico alcanzado en el <strong>día ${critRK4.toFixed(1)}</strong> según RK4 — quedan ${Math.floor(critRK4)} días para actuar.</p>`:'<p>✓ La reserva no alcanza nivel crítico en el período simulado.</p>'}
    <p>Error acumulado Euler vs RK4: <strong>${Math.abs(finalR-finalE).toFixed(2)}</strong> miles de litros al final del período — Heun: <strong>${Math.abs(finalR-finalH).toFixed(2)}</strong>.</p>`;

  document.getElementById('b-conclusions').innerHTML=makeConclusionsHTML(
    [critRK4?`Nivel crítico en día ${critRK4.toFixed(1)} — margen de ${Math.floor(critRK4)} días para actuar.`:'Con los parámetros actuales la reserva no entra en crisis.',
     `Aumentar entrada en ${Math.abs(netRate).toFixed(0)} miles L/día compensaría exactamente el déficit.`,
     `RK4 es ${(Math.abs(finalR-finalE)/Math.max(0.001,Math.abs(finalR-finalH))).toFixed(1)}× más preciso que Euler para este escenario.`,
     'Reducir el factor de pánico tiene mayor impacto que aumentar el abastecimiento.'],
    ['Tasa de entrada y consumo se asumen constantes — en realidad fluctúan.',
     'No considera reservas distribuidas en múltiples depósitos.',
     'El "factor de pánico" simplifica comportamiento real no lineal.',
     'No modela racionamiento gubernamental que cambiaría la dinámica.']
  );

  const doubleConsumoCrit=R0/(consumo*panico*2-entrada*(1-reduccion)>0?(consumo*panico*2-entrada*(1-reduccion)):1);
  const halveEntradaCrit=R0/(consumo*panico-entrada*(1-reduccion)*0.5>0?(consumo*panico-entrada*(1-reduccion)*0.5):1);
  setQA('b',[
    critRK4?`Según RK4, el nivel crítico (${criticalLevel.toFixed(0)} miles L) se alcanza en el día ${critRK4.toFixed(1)}. Euler: ${critEuler?critEuler.toFixed(1)+' días':'no detectado'}.`:'Con los parámetros actuales la reserva NO llega a nivel crítico durante la simulación.',
    `Si el consumo se duplica (factor pánico → ${(panico*2).toFixed(1)}), la tasa neta sería ${(entrada*(1-reduccion)-consumo*panico*2).toFixed(1)} L/día. El agotamiento se aceleraría ${Math.abs(netRate)>0?'pero no exactamente a la mitad':'significativamente'} porque la relación es lineal.`,
    `Con 50% de bloqueo, la entrada cae a ${(entrada*0.5).toFixed(0)} miles L/día. Nueva tasa neta: ${(entrada*0.5-consumo*panico).toFixed(1)} L/día. ${(entrada*0.5-consumo*panico)<0?'Esto agrava el déficit considerablemente.':'El sistema se mantiene marginal.'}`,
    `RK4 (orden 4) es el más preciso. Error Euler vs RK4: ${Math.abs(finalR-finalE).toFixed(2)} miles L. Error Heun vs RK4: ${Math.abs(finalR-finalH).toFixed(2)} miles L. Heun mejora ~${(Math.abs(finalR-finalE)/Math.max(0.001,Math.abs(finalR-finalH))).toFixed(1)}× sobre Euler.`,
    `Error acumulado Euler vs RK4 al día ${dias}: ${Math.abs(finalR-finalE).toFixed(2)} miles de litros (${(Math.abs(finalR-finalE)/R0*100).toFixed(2)}% de la reserva inicial). Heun: ${Math.abs(finalR-finalH).toFixed(2)} miles L.`
  ]);
}

/* ══════════════════════════════════════════
   SECCIÓN C — INTERPOLACIÓN
══════════════════════════════════════════ */
function loadExampleC(){
  document.getElementById('c-data').value='1, 8\n5, 10\n10, 13\n15, 16\n20, 19\n30, 22';
  document.getElementById('c-eval').value='7'; document.getElementById('c-producto').value='Papa'; document.getElementById('c-base').value='8';
}
function parsePoints(txt){return txt.trim().split('\n').map(l=>{const p=l.split(',');return{x:parseFloat(p[0]),y:parseFloat(p[1])};}).filter(p=>!isNaN(p.x)&&!isNaN(p.y));}
function lagrange(pts,x){let r=0;for(let i=0;i<pts.length;i++){let t=pts[i].y;for(let j=0;j<pts.length;j++)if(j!==i)t*=(x-pts[j].x)/(pts[i].x-pts[j].x);r+=t;}return r;}
function newtonDivDiff(pts,x){
  const n=pts.length,d=pts.map(p=>p.y),table=[d.slice()];
  for(let k=1;k<n;k++){const row=[];for(let i=0;i<n-k;i++)row.push((table[k-1][i+1]-table[k-1][i])/(pts[i+k].x-pts[i].x));table.push(row);}
  let r=table[0][0],prod=1;for(let k=1;k<n;k++){prod*=(x-pts[k-1].x);r+=table[k][0]*prod;}
  return{result:r,table};
}
function cubicSpline(pts,x){
  const n=pts.length; if(n<3)return lagrange(pts,x);
  const h=pts.slice(0,n-1).map((p,i)=>pts[i+1].x-p.x), alpha=Array(n).fill(0);
  for(let i=1;i<n-1;i++)alpha[i]=(3/h[i])*(pts[i+1].y-pts[i].y)-(3/h[i-1])*(pts[i].y-pts[i-1].y);
  const c=Array(n).fill(0),l=Array(n).fill(1),mu=Array(n).fill(0),z=Array(n).fill(0);
  for(let i=1;i<n-1;i++){l[i]=2*(pts[i+1].x-pts[i-1].x)-h[i-1]*mu[i-1];mu[i]=h[i]/l[i];z[i]=(alpha[i]-h[i-1]*z[i-1])/l[i];}
  const b=Array(n).fill(0),dA=Array(n).fill(0);
  for(let j=n-2;j>=0;j--){c[j]=z[j]-mu[j]*c[j+1];b[j]=(pts[j+1].y-pts[j].y)/h[j]-h[j]*(c[j+1]+2*c[j])/3;dA[j]=(c[j+1]-c[j])/(3*h[j]);}
  let idx=0;for(let i=0;i<n-1;i++)if(x>=pts[i].x)idx=i;
  const dx=x-pts[idx].x;return pts[idx].y+b[idx]*dx+c[idx]*dx*dx+dA[idx]*dx*dx*dx;
}
function solveInterp(){
  const pts=parsePoints(document.getElementById('c-data').value);
  if(pts.length<2){alert('Necesitas al menos 2 datos.');return;}
  const method=document.getElementById('c-method').value;
  const evalX=parseFloat(document.getElementById('c-eval').value);
  const base=parseFloat(document.getElementById('c-base').value);
  const producto=document.getElementById('c-producto').value;
  const xs=pts.map(p=>p.x), xMin=Math.min(...xs), xMax=Math.max(...xs);
  const dense=[];
  for(let x=xMin;x<=xMax;x+=0.5){
    let y;
    if(method==='lagrange')y=lagrange(pts,x);
    else if(method==='newton')y=newtonDivDiff(pts,x).result;
    else y=cubicSpline(pts,x);
    dense.push({x:parseFloat(x.toFixed(2)),y:parseFloat(y.toFixed(4))});
  }
  let evalY;
  if(method==='lagrange')evalY=lagrange(pts,evalX);
  else if(method==='newton')evalY=newtonDivDiff(pts,evalX).result;
  else evalY=cubicSpline(pts,evalX);
  const maxPrice=Math.max(...pts.map(p=>p.y));
  const increment=((maxPrice-base)/base*100).toFixed(1);
  const evalIncrement=((evalY-base)/base*100).toFixed(1);

  document.getElementById('c-results').style.display='block';
  document.getElementById('c-stats').innerHTML=`
    <div class="stat-card"><span class="stat-value">${base} Bs</span><span class="stat-label">Precio base</span></div>
    <div class="stat-card"><span class="stat-value" style="color:var(--accent)">${evalY.toFixed(2)} Bs</span><span class="stat-label">Precio día ${evalX}</span></div>
    <div class="stat-card"><span class="stat-value" style="color:var(--danger)">+${evalIncrement}%</span><span class="stat-label">Incremento día ${evalX}</span></div>
    <div class="stat-card"><span class="stat-value" style="color:var(--danger)">${maxPrice.toFixed(2)} Bs</span><span class="stat-label">Precio máximo</span></div>
    <div class="stat-card"><span class="stat-value" style="color:var(--danger)">+${increment}%</span><span class="stat-label">Incremento total</span></div>`;

  // Compare all 3 methods for chart
  const lagY=dense.map(d=>lagrange(pts,d.x));
  const newY=dense.map(d=>newtonDivDiff(pts,d.x).result);
  const splY=dense.map(d=>cubicSpline(pts,d.x));

  getChart('c-chart',{
    type:'line',
    data:{labels:dense.map(d=>d.x),datasets:[
      {label:'Lagrange',data:lagY,borderColor:COLORS.red,borderWidth:1.5,fill:false,pointRadius:0,tension:0.2,borderDash:[4,3]},
      {label:'Newton',data:newY,borderColor:COLORS.gold,borderWidth:1.5,fill:false,pointRadius:0,tension:0.2,borderDash:[2,2]},
      {label:'Splines Cúbicos ★',data:splY,borderColor:COLORS.green,borderWidth:2.5,fill:true,backgroundColor:'rgba(61,214,140,0.08)',pointRadius:0,tension:0.4},
      {label:'Datos observados',data:dense.map(d=>{const p=pts.find(pt=>Math.abs(pt.x-d.x)<0.26);return p?p.y:null;}),borderColor:COLORS.blue,backgroundColor:COLORS.blue,pointRadius:7,pointHoverRadius:9,showLine:false,spanGaps:false},
      {label:`Estimación día ${evalX}`,data:dense.map(d=>Math.abs(d.x-evalX)<0.3?evalY:null),borderColor:COLORS.red,backgroundColor:COLORS.red,pointRadius:9,showLine:false,spanGaps:false},
      {label:'Precio base (sin crisis)',data:dense.map(()=>base),borderColor:'rgba(255,255,255,0.25)',borderWidth:1,borderDash:[5,5],fill:false,pointRadius:0}
    ]},
    options:{...BASE_OPTIONS,plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:`Evolución de precios: ${producto} — comparativa 3 métodos`,color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}}}
  });

  document.getElementById('c-table').innerHTML=`<tr><th>Día</th><th>Precio (Bs)</th><th>Lagrange</th><th>Newton</th><th>Spline</th><th>Incremento</th><th>Nivel</th></tr>`+
    pts.map(p=>{
      const lagV=lagrange(pts,p.x).toFixed(2), newV=newtonDivDiff(pts,p.x).result.toFixed(2), splV=cubicSpline(pts,p.x).toFixed(2);
      const inc=((p.y-base)/base*100).toFixed(1);
      const alarm=p.y>base*1.5?'🔴 Crisis':p.y>base*1.2?'🟡 Alerta':'🟢 Normal';
      return `<tr><td>Día ${p.x}</td><td><strong>${p.y}</strong></td><td>${lagV}</td><td>${newV}</td><td>${splV}</td><td style="color:${p.y>base?'var(--danger)':'var(--accent3)'}">${p.y>base?'+':''}${inc}%</td><td>${alarm}</td></tr>`;
    }).join('');

  const lagEval=lagrange(pts,evalX), newEval=newtonDivDiff(pts,evalX).result, splEval=cubicSpline(pts,evalX);
  document.getElementById('c-interp').innerHTML=`<h4>Interpretación económica y social</h4>
    <p>Los métodos de interpolación permiten estimar el precio en el día ${evalX} incluso cuando no existen datos observados. La diferencia entre métodos es de apenas ${Math.max(Math.abs(lagEval-splEval),Math.abs(newEval-splEval)).toFixed(4)} Bs, lo que aporta confianza a la estimación obtenida.</p>
    <p>Precio máximo: <strong>${maxPrice.toFixed(2)} Bs</strong> (+${increment}% vs. precio base). Para una familia que consume 2 kg/día, esto implica ~<strong>${((maxPrice-base)*2*30/2).toFixed(0)} Bs extra</strong> al mes.</p>`;

  document.getElementById('c-conclusions').innerHTML=makeConclusionsHTML(
    [`Precio estimado día ${evalX}: ${evalY.toFixed(2)} Bs/kg (+${evalIncrement}% vs base).`,
     `Incremento total documentado: +${increment}% (de ${base} a ${maxPrice.toFixed(2)} Bs).`,
     `Los tres métodos coinciden en ${Math.max(Math.abs(lagEval-splEval),Math.abs(newEval-splEval))<0.1?'alta':'moderada'} medida para este conjunto de datos.`,
     `Splines es el más suave — Lagrange puede oscilar en los extremos (efecto Runge).`],
    ['Válido solo dentro del rango de datos observados — no predice más allá.',
     'No captura picos súbitos de precio por especulación.',
     'Errores en los datos observados se amplifican en el polinomio.',
     `Con solo ${pts.length} puntos, la confianza estadística es limitada.`]
  );

  const methodDesc={lagrange:'Lagrange',newton:'Newton',spline:'Splines Cúbicos'};
  setQA('c',[
    `Día ${evalX}: Lagrange=${lagEval.toFixed(2)} Bs | Newton=${newEval.toFixed(2)} Bs | Splines=${splEval.toFixed(2)} Bs. Los tres métodos coinciden razonablemente.`,
    `La curva es ${method==='spline'?'suave y continua por tramos cúbicos':'polinomial global y puede oscilar'}. No hay quiebres abruptos en los datos ingresados.`,
    `El producto ${producto} subió +${increment}% (de ${base} a ${maxPrice.toFixed(2)} Bs). Esto representa un incremento de ${(maxPrice-base).toFixed(2)} Bs por kg.`,
    `Con ${pts.length} puntos, la confianza es ${pts.length>=5?'aceptable':'limitada — se recomienda más observaciones'}. ${method==='lagrange'&&pts.length>5?'⚠ Con Lagrange y muchos puntos puede haber efecto Runge.':''}`,
    `Con Lagrange y datos dispersos puede haber oscilaciones artificiales entre puntos. Splines evita este problema garantizando suavidad entre tramos. ${Math.abs(lagEval-splEval)>0.5?`Diferencia Lagrange vs Splines en día ${evalX}: ${Math.abs(lagEval-splEval).toFixed(3)} Bs — notable.`:'Diferencia mínima en este conjunto de datos.'}`
  ]);
}

/* ══════════════════════════════════════════
   SECCIÓN D — INTEGRACIÓN
══════════════════════════════════════════ */
function selectMethodD(el,method){
  document.querySelectorAll('#sec-d .method-tab').forEach(t=>t.classList.remove('active'));
  el.classList.add('active'); methodD_selected=method;
}
function trapecio(f,a,b,n){const h=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=2*f(a+i*h);return(h/2)*s;}
function simpson13(f,a,b,n){if(n%2!==0)n++;const h=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=(i%2===0?2:4)*f(a+i*h);return(h/3)*s;}
function simpson38(f,a,b,n){while(n%3!==0)n++;const h=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=(i%3===0?2:3)*f(a+i*h);return(3*h/8)*s;}

function solveInteg(){
  const ingreso=parseFloat(document.getElementById('d-ingreso').value);
  const cantidad=parseFloat(document.getElementById('d-cantidad').value);
  const precioBase=parseFloat(document.getElementById('d-precio-base').value);
  const funcStr=document.getElementById('d-funcion').value;
  const aEl=document.getElementById('d-a'),bEl=document.getElementById('d-b'),nEl=document.getElementById('d-n');
  const a=aEl?parseFloat(aEl.value):0,b=bEl?parseFloat(bEl.value):30;
  let n=nEl?parseInt(nEl.value):30;
  let f;
  try{f=new Function('t',`return ${funcStr}`);f(0);}catch(e){alert('Error en la función: '+e.message);return;}
  const fC=t=>f(t)*cantidad, fB=t=>precioBase*cantidad;
  const trap=trapecio(fC,a,b,n), s13=simpson13(fC,a,b,n), s38=simpson38(fC,a,b,n);
  const sinCrisis=trapecio(fB,a,b,n);
  const perdida=s13-sinCrisis, pct=(s13/ingreso*100).toFixed(1);
  document.getElementById('d-results').style.display='block';
  document.getElementById('d-stats').innerHTML=`
    <div class="stat-card"><span class="stat-value">${sinCrisis.toFixed(2)} Bs</span><span class="stat-label">Gasto sin crisis</span></div>
    <div class="stat-card"><span class="stat-value" style="color:var(--danger)">${s13.toFixed(2)} Bs</span><span class="stat-label">Gasto real (S1/3)</span></div>
    <div class="stat-card"><span class="stat-value" style="color:var(--danger)">+${perdida.toFixed(2)} Bs</span><span class="stat-label">Pérdida mensual</span></div>
    <div class="stat-card"><span class="stat-value" style="color:${s13>ingreso?'var(--danger)':'var(--accent3)'}">${pct}%</span><span class="stat-label">% del ingreso</span></div>
    <div class="stat-card"><span class="stat-value">${ingreso} Bs</span><span class="stat-label">Ingreso familiar</span></div>`;

  const labels=[],dC=[],dB=[],dAcum=[];let acum=0;
  const st=(b-a)/60;
  for(let t=a;t<=b;t+=st){labels.push(t.toFixed(1));dC.push(fC(t));dB.push(fB(t));acum+=fC(t)*st;dAcum.push(acum);}

  getChart('d-chart',{
    type:'line',
    data:{labels,datasets:[
      {label:'Gasto diario con crisis',data:dC,borderColor:COLORS.gold,borderWidth:2,fill:true,backgroundColor:'rgba(240,165,0,0.1)',yAxisID:'y',pointRadius:0,tension:0.3},
      {label:'Gasto diario sin crisis',data:dB,borderColor:COLORS.green,borderWidth:1.5,borderDash:[5,3],fill:false,yAxisID:'y',pointRadius:0},
      {label:'Gasto acumulado (crisis)',data:dAcum,borderColor:COLORS.red,borderWidth:2,fill:false,yAxisID:'y2',pointRadius:0,tension:0.3}
    ]},
    options:{...BASE_OPTIONS,scales:{...BASE_OPTIONS.scales,y2:{type:'linear',position:'right',ticks:{color:COLORS.red,font:{family:'Space Mono',size:10}},grid:{drawOnChartArea:false},border:{color:'rgba(30,39,54,0.8)'}}},plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:'Gasto familiar diario y acumulado durante la crisis',color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}}}
  });

  document.getElementById('d-table').innerHTML=`<tr><th>Método</th><th>Gasto mensual</th><th>Extra vs sin crisis</th><th>% ingreso</th><th>Estado</th></tr>
    <tr><td>Trapecio</td><td>${trap.toFixed(2)} Bs</td><td style="color:var(--danger)">+${(trap-sinCrisis).toFixed(2)}</td><td>${(trap/ingreso*100).toFixed(1)}%</td><td>${trap>ingreso?'❌ Déficit':'✓ OK'}</td></tr>
    <tr><td>Simpson 1/3 ★</td><td>${s13.toFixed(2)} Bs</td><td style="color:var(--danger)">+${(s13-sinCrisis).toFixed(2)}</td><td>${(s13/ingreso*100).toFixed(1)}%</td><td>${s13>ingreso?'❌ Déficit':'✓ OK'}</td></tr>
    <tr><td>Simpson 3/8</td><td>${s38.toFixed(2)} Bs</td><td style="color:var(--danger)">+${(s38-sinCrisis).toFixed(2)}</td><td>${(s38/ingreso*100).toFixed(1)}%</td><td>${s38>ingreso?'❌ Déficit':'✓ OK'}</td></tr>
    <tr><td style="color:var(--accent3)">Sin crisis (ref.)</td><td>${sinCrisis.toFixed(2)} Bs</td><td>—</td><td>${(sinCrisis/ingreso*100).toFixed(1)}%</td><td>✓ Base</td></tr>`;

  document.getElementById('d-interp').innerHTML=`<h4>Interpretación económica</h4>
    <p>Gasto con crisis: <strong>${s13.toFixed(2)} Bs</strong> vs. <strong>${sinCrisis.toFixed(2)} Bs</strong> sin crisis. Pérdida: <strong style="color:var(--danger)">${perdida.toFixed(2)} Bs</strong> (${((perdida/ingreso)*100).toFixed(1)}% del ingreso).</p>
    ${s13>ingreso?'<p>⚠️ <strong style="color:var(--danger)">El gasto SUPERA el ingreso mensual</strong> — la familia entraría en déficit.</p>':''}
    <p>Diferencia entre métodos: Trapecio vs S1/3 = ${Math.abs(trap-s13).toFixed(4)} Bs (${(Math.abs(trap-s13)/s13*100).toFixed(3)}%).</p>`;

  document.getElementById('d-conclusions').innerHTML=makeConclusionsHTML(
    [`Pérdida mensual: ${perdida.toFixed(2)} Bs = ${((perdida/ingreso)*100).toFixed(1)}% del ingreso familiar.`,
     s13>ingreso?'⚠️ La familia entra en déficit — requiere subsidios o sustitución de alimentos.':'El gasto se mantiene dentro del ingreso pero reduce significativamente el ahorro.',
     `Simpson 1/3 es ${Math.abs(trap-s13).toFixed(4)<0.01?'prácticamente idéntico':'ligeramente más preciso'} al Trapecio para esta función.`,
     'El gasto acumulado se acelera en la segunda mitad del mes si el precio sube linealmente.'],
    ['Asume que la familia compra la misma cantidad cada día — en crisis hay racionamiento.',
     'No considera la canasta completa — varios productos suben simultáneamente.',
     'Precio continuo — en realidad hay saltos discretos por especulación.',
     'No incorpora sustitución: cuando la papa sube, la familia cambia a otro alimento.']
  );

  setQA('d',[
    `El gasto mensual con crisis fue de ${s13.toFixed(2)} Bs (Simpson 1/3, el más preciso).`,
    `Sin crisis habría gastado ${sinCrisis.toFixed(2)} Bs. La diferencia es ${perdida.toFixed(2)} Bs adicionales por la crisis.`,
    `Pérdida del poder adquisitivo: ${perdida.toFixed(2)} Bs = ${((perdida/ingreso)*100).toFixed(1)}% del ingreso mensual de ${ingreso} Bs.`,
    `Diferencia entre Trapecio (${trap.toFixed(2)}) y Simpson 1/3 (${s13.toFixed(2)}): ${Math.abs(trap-s13).toFixed(4)} Bs. Simpson es más preciso (O(h⁴) vs O(h²)).`,
    s13>ingreso?`La familia ya está en déficit (${s13.toFixed(2)} > ${ingreso} Bs/mes) desde el inicio del mes con esta función de precios.`:`La familia no entra en déficit total, pero destina el ${pct}% del ingreso solo a este producto.`
  ]);
}

/* ══════════════════════════════════════════
   SECCIÓN E — RAÍCES
══════════════════════════════════════════ */
function loadExampleE(tipo){
  const td=document.getElementById('e-tech');
  if(td&&!td.classList.contains('visible')){td.classList.add('visible');td.previousElementSibling.classList.add('open');}
  if(tipo==='ingreso'){
    document.getElementById('e-func').value='0.5*x*x + 2*x - 150';
    document.getElementById('e-deriv').value='x + 2';
    document.getElementById('e-a').value='10'; document.getElementById('e-b').value='15';
    document.getElementById('e-method').value='newton';
  }else{
    document.getElementById('e-func').value='x*x - 5*x + 2';
    document.getElementById('e-deriv').value='2*x - 5';
    document.getElementById('e-a').value='0.5'; document.getElementById('e-b').value='1';
    document.getElementById('e-method').value='biseccion';
  }
}

function solveRoots(){
  const funcStr=document.getElementById('e-func').value;
  const derivStr=document.getElementById('e-deriv').value;
  const method=document.getElementById('e-method').value;
  const tol=parseFloat(document.getElementById('e-tol').value);
  const maxIter=parseInt(document.getElementById('e-maxiter').value)||50;
  let a=parseFloat(document.getElementById('e-a').value);
  let b=parseFloat(document.getElementById('e-b').value);
  let f,df;
  try{f=new Function('x',`return ${funcStr}`);df=new Function('x',`return ${derivStr}`);f(0);df(0);}
  catch(e){alert('Error: '+e.message);return;}
  let iters=[],root=null,converged=false;
  if(method==='biseccion'){
    if(f(a)*f(b)>0){alert('f(a) y f(b) deben tener signos distintos.');return;}
    for(let k=0;k<maxIter;k++){
      const c=(a+b)/2,fc=f(c),err=Math.abs(b-a)/2;
      iters.push({iter:k+1,a:a.toFixed(6),b:b.toFixed(6),c:c.toFixed(6),fc:fc.toExponential(4),error:err.toExponential(4)});
      if(err<tol||Math.abs(fc)<tol){root=c;converged=true;break;}
      if(f(a)*fc<0)b=c;else a=c;
    }
    if(!root)root=(a+b)/2;
  }else if(method==='newton'){
    let x=a;
    for(let k=0;k<maxIter;k++){
      const fx=f(x),dfx=df(x);
      if(Math.abs(dfx)<1e-12){alert('Derivada cero.');return;}
      const xnew=x-fx/dfx,err=Math.abs(xnew-x);
      iters.push({iter:k+1,x:x.toFixed(8),fx:fx.toExponential(4),dfx:dfx.toExponential(4),xnew:xnew.toFixed(8),error:err.toExponential(4)});
      x=xnew; if(err<tol){root=x;converged=true;break;}
    }
    if(!root)root=x;
  }else{
    let x0=a,x1=b;
    for(let k=0;k<maxIter;k++){
      const f0=f(x0),f1=f(x1);
      if(Math.abs(f1-f0)<1e-12)break;
      const x2=x1-f1*(x1-x0)/(f1-f0),err=Math.abs(x2-x1);
      iters.push({iter:k+1,x0:x0.toFixed(6),x1:x1.toFixed(6),x2:x2.toFixed(6),error:err.toExponential(4)});
      x0=x1;x1=x2; if(err<tol){root=x2;converged=true;break;}
    }
    if(!root)root=b;
  }
  document.getElementById('e-results').style.display='block';
  document.getElementById('e-stats').innerHTML=`
    <div class="stat-card"><span class="stat-value" style="color:var(--accent)">${root.toFixed(6)}</span><span class="stat-label">Umbral crítico</span></div>
    <div class="stat-card"><span class="stat-value">${f(root).toExponential(4)}</span><span class="stat-label">f(raíz) ≈ 0</span></div>
    <div class="stat-card"><span class="stat-value">${iters.length}</span><span class="stat-label">Iteraciones</span></div>
    <div class="stat-card"><span class="stat-value" style="color:${converged?'var(--accent3)':'var(--danger)'}">${converged?'✓ Converge':'✗ No'}</span><span class="stat-label">Estado</span></div>`;

  const xLo=parseFloat(document.getElementById('e-a').value)-1, xHi=parseFloat(document.getElementById('e-b').value)+1;
  const xR=[],yR=[];
  for(let x=xLo;x<=xHi;x+=(xHi-xLo)/200){xR.push(x.toFixed(3));try{yR.push(f(x));}catch{yR.push(null);}}

  getChart('e-chart',{
    type:'line',
    data:{labels:xR,datasets:[
      {label:'f(x)',data:yR,borderColor:COLORS.gold,borderWidth:2.5,fill:false,pointRadius:0,tension:0.3,
        segment:{borderColor:ctx=>yR[ctx.p0DataIndex]<0&&yR[ctx.p1DataIndex]>0?COLORS.green:yR[ctx.p0DataIndex]>0?COLORS.red:COLORS.green}},
      {label:'y = 0',data:xR.map(()=>0),borderColor:'rgba(255,255,255,0.2)',borderWidth:1,borderDash:[4,4],fill:false,pointRadius:0},
      {label:`Raíz ≈ ${root.toFixed(4)}`,data:xR.map(x=>Math.abs(parseFloat(x)-root)<(xHi-xLo)/100?0:null),
        borderColor:COLORS.green,backgroundColor:COLORS.green,pointRadius:10,pointHoverRadius:12,showLine:false,spanGaps:false}
    ]},
    options:{...BASE_OPTIONS,plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:`Función f(x) — umbral crítico en x = ${root.toFixed(4)}`,color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}}}
  });

  const keys=method==='biseccion'?['iter','a','b','c','fc','error']:method==='newton'?['iter','x','fx','dfx','xnew','error']:['iter','x0','x1','x2','error'];
  document.getElementById('e-table').innerHTML=`<tr>${keys.map(k=>`<th>${k}</th>`).join('')}</tr>`+iters.map(r=>`<tr>${keys.map(k=>`<td>${r[k]}</td>`).join('')}</tr>`).join('');

  const mD={biseccion:'Bisección (lineal)',newton:'Newton-Raphson (cuadrática)',secante:'Secante (superlineal)'};
  document.getElementById('e-interp').innerHTML=`<h4>Interpretación del umbral crítico</h4>
    <p><strong>${mD[method]}</strong> encontró la raíz en <strong>x = ${root.toFixed(6)}</strong> en <strong>${iters.length} iteraciones</strong>. f(raíz) = ${f(root).toExponential(4)} ≈ 0.</p>
    <p>${method==='biseccion'?'Bisección garantiza convergencia pero requiere más pasos (convergencia lineal).':method==='newton'?'Newton-Raphson converge cuadráticamente — dobla los dígitos correctos en cada paso.':'Secante converge superlinealmente sin necesitar derivada analítica.'}</p>`;

  document.getElementById('e-conclusions').innerHTML=makeConclusionsHTML(
    [`Umbral crítico: x = ${root.toFixed(4)} — más allá el sistema colapsa.`,
     `${mD[method]} lo encontró en ${iters.length} iteraciones.`,
     converged?'Convergencia exitosa — el umbral está bien definido.':'Ajustar el intervalo o cambiar de método.',
     `f(raíz) = ${f(root).toExponential(4)} — precisión ${Math.abs(f(root))<tol?'dentro':'fuera'} de tolerancia.`],
    ['Función matemática fija — el comportamiento real puede ser discontinuo.',
     'Newton puede divergir si el punto inicial está lejos de la raíz.',
     'Puede haber múltiples umbrales (otras raíces) fuera del intervalo analizado.',
     'Modelo estático — no captura la dinámica temporal del cruce.']
  );

  setQA('e',[
    `La raíz (umbral crítico) está en x = ${root.toFixed(6)}, donde f(x) = ${f(root).toExponential(4)} ≈ 0.`,
    `El método ${mD[method].split(' ')[0]} necesitó ${iters.length} iteraciones para converger con tolerancia ${tol}.`,
    `f(raíz) = ${f(root).toExponential(6)} — prácticamente cero. La precisión es ${Math.abs(f(root))<1e-6?'alta':'aceptable'} para la tolerancia configurada.`,
    method==='newton'?`Newton-Raphson converge cuadráticamente — duplica los dígitos correctos por iteración. Mucho más rápido que Bisección para la misma tolerancia.`:method==='biseccion'?'Bisección converge linealmente — seguro pero más lento. Newton-Raphson sería ~2× más rápido para este problema.':'Secante converge superlinealmente — es un buen balance entre velocidad y sin necesitar derivada.',
    `x = ${root.toFixed(4)} representa el nivel de precio/tasa donde el sistema cambia de sostenible a insostenible. Por encima de este valor, el gasto supera el ingreso disponible.`
  ]);
}

/* ══════════════════════════════════════════
   SECCIÓN F — MÉTODO SELECTOR + CÁLCULOS
══════════════════════════════════════════ */
let fCurrentMethod='linear';

function selectFMethod(method){
  fCurrentMethod=method;
  document.querySelectorAll('.method-card[id^="f-mc-"]').forEach(c=>c.classList.remove('active'));
  document.getElementById(`f-mc-${method}`).classList.add('active');
  const titles={linear:'Configura la red — Sistemas Lineales',condicion:'Configura la red — Número de Condición',perturbacion:'Configura la red — Perturbación de Datos (Rumores)'};
  document.getElementById('f-card-title').textContent=titles[method];
  document.getElementById('f-rumor-panel').style.display=method==='perturbacion'?'block':'none';
}

// Init F
selectFMethod('linear');

function buildMatrixF(){
  const n=parseInt(document.getElementById('f-size').value);
  const wrap=document.getElementById('f-matrix-wrap'), bwrap=document.getElementById('f-b-wrap');
  wrap.innerHTML='<label>Matriz de conexiones A</label>';
  const mDiv=document.createElement('div'); mDiv.className='matrix-input'; mDiv.id='f-matrix'; wrap.appendChild(mDiv);
  for(let i=0;i<n;i++){
    const row=document.createElement('div'); row.className='matrix-row';
    const lbl=document.createElement('span'); lbl.className='matrix-label'; lbl.textContent=`Z${i+1}`; row.appendChild(lbl);
    for(let j=0;j<n;j++){const inp=document.createElement('input');inp.type='number';inp.id=`fa_${i}_${j}`;inp.value=(i===j?4:(Math.abs(i-j)===1?1:0));inp.step='0.1';row.appendChild(inp);}
    mDiv.appendChild(row);
  }
  bwrap.innerHTML=`<div class="field-group"><span class="field-label">Demanda normal por zona</span><span class="field-hint"><em>Ej: 100, 120, 80...</em></span></div>`;
  const vDiv=document.createElement('div'); vDiv.className='matrix-input'; bwrap.appendChild(vDiv);
  for(let i=0;i<n;i++){
    const row=document.createElement('div'); row.className='matrix-row';
    const lbl=document.createElement('span'); lbl.className='matrix-label'; lbl.textContent=`b${i+1}`; row.appendChild(lbl);
    const inp=document.createElement('input'); inp.type='number'; inp.id=`fb_${i}`; inp.value=100+i*20; row.appendChild(inp);
    vDiv.appendChild(row);
  }
}
buildMatrixF();

function selectRumorScenario(el,scenario){
  document.querySelectorAll('#f-scenario-pills .scenario-pill').forEach(p=>p.classList.remove('active'));
  el.classList.add('active');
  const sc={bajo:{rumor:5,tipo:'uniforme'},medio:{rumor:15,tipo:'uniforme'},alto:{rumor:30,tipo:'uniforme'},panico:{rumor:50,tipo:'panico'}};
  const s=sc[scenario]; if(!s)return;
  document.getElementById('f-rumor').value=s.rumor; document.getElementById('f-rumor-val').textContent=s.rumor+'%';
  document.getElementById('f-tipo-rumor').value=s.tipo;
}

function loadExampleF(){
  document.getElementById('f-size').value='3'; buildMatrixF();
  const H=[[1,1/2,1/3],[1/2,1/3,1/4],[1/3,1/4,1/5]];
  for(let i=0;i<3;i++){for(let j=0;j<3;j++)document.getElementById(`fa_${i}_${j}`).value=H[i][j].toFixed(6);document.getElementById(`fb_${i}`).value=(1+0.5*i).toFixed(4);}
  document.getElementById('f-rumor').value='10'; document.getElementById('f-rumor-val').textContent='10%';
}

function matNorm(A,n){let max=0;for(let i=0;i<n;i++){let s=0;for(let j=0;j<n;j++)s+=Math.abs(A[i][j]);max=Math.max(max,s);}return max;}
function invertMatrix(A,n){
  const aug=A.map((row,i)=>[...row,...Array(n).fill(0).map((_,j)=>i===j?1:0)]);
  for(let col=0;col<n;col++){
    let mr=col;for(let row=col+1;row<n;row++)if(Math.abs(aug[row][col])>Math.abs(aug[mr][col]))mr=row;
    [aug[col],aug[mr]]=[aug[mr],aug[col]];
    const piv=aug[col][col]; if(Math.abs(piv)<1e-12)return null;
    for(let j=0;j<2*n;j++)aug[col][j]/=piv;
    for(let row=0;row<n;row++){if(row!==col){const f=aug[row][col];for(let j=0;j<2*n;j++)aug[row][j]-=f*aug[col][j];}}
  }
  return aug.map(row=>row.slice(n));
}
function solveSystem(A,b,n){
  const aug=A.map((row,i)=>[...row,b[i]]);
  for(let col=0;col<n;col++){
    let mr=col;for(let row=col+1;row<n;row++)if(Math.abs(aug[row][col])>Math.abs(aug[mr][col]))mr=row;
    [aug[col],aug[mr]]=[aug[mr],aug[col]];
    const piv=aug[col][col]; if(Math.abs(piv)<1e-10)continue;
    for(let j=col;j<=n;j++)aug[col][j]/=piv;
    for(let row=0;row<n;row++){if(row!==col){const f=aug[row][col];for(let j=col;j<=n;j++)aug[row][j]-=f*aug[col][j];}}
  }
  return aug.map(row=>row[n]);
}

function solveRumores(){
  const n=parseInt(document.getElementById('f-size').value);
  const A=[]; for(let i=0;i<n;i++){A.push([]);for(let j=0;j<n;j++)A[i].push(parseFloat(document.getElementById(`fa_${i}_${j}`).value)||0);}
  const b=[]; for(let i=0;i<n;i++)b.push(parseFloat(document.getElementById(`fb_${i}`).value)||0);
  const delta=parseFloat(document.getElementById('f-rumor').value)/100;
  const tipo=document.getElementById('f-tipo-rumor').value;
  const Ainv=invertMatrix(A,n);
  const condNum=Ainv?matNorm(A,n)*matNorm(Ainv,n):null;
  const x0=solveSystem(A.map(r=>[...r]),[...b],n);
  const db=b.map((v,i)=>tipo==='uniforme'?v*delta:tipo==='zona1'?i===0?v*delta*3:0:tipo==='zona2'?i===n-1?v*delta*3:0:tipo==='panico'?v:v*delta);
  const bPert=b.map((v,i)=>v+db[i]);
  const x1=solveSystem(A.map(r=>[...r]),[...bPert],n);
  const relErrB=Math.sqrt(db.reduce((s,v)=>s+v*v,0))/Math.sqrt(b.reduce((s,v)=>s+v*v,0));
  const relErrX=Math.sqrt(x1.map((v,i)=>(v-x0[i])**2).reduce((s,v)=>s+v,0))/Math.sqrt(x0.reduce((s,v)=>s+v*v,0));
  const amplification=relErrX/relErrB;

  document.getElementById('f-results').style.display='block';
  const cColor=condNum>1000?'var(--danger)':condNum>100?'var(--accent)':'var(--accent3)';
  const zoneNames=['Zona 1 (Centro)','Zona 2 (El Alto)','Zona 3 (Norte)','Zona 4 (Este)'];

  // Título y stats según método
  const rTitles={linear:'Solución del Sistema Lineal Ax = b',condicion:'Análisis del Número de Condición κ(A)',perturbacion:'Impacto del Rumor — Perturbación de Datos'};
  document.getElementById('f-results-title').textContent=rTitles[fCurrentMethod];

  if(fCurrentMethod==='linear'){
    document.getElementById('f-stats').innerHTML=
      x0.map((v,i)=>`<div class="stat-card"><span class="stat-value">${parseFloat(v).toFixed(1)}</span><span class="stat-label">${zoneNames[i]||'Zona '+(i+1)}</span></div>`).join('')+
      `<div class="stat-card"><span class="stat-value">${x0.reduce((s,v)=>s+v,0).toFixed(1)}</span><span class="stat-label">Total distribuido</span></div>`;
    getChart('f-chart',{
      type:'bar',
      data:{labels:x0.map((_,i)=>zoneNames[i]||`Z${i+1}`),datasets:[
        {label:'Distribución óptima x (unidades)',data:x0.map(v=>parseFloat(v.toFixed(3))),
          backgroundColor:['rgba(74,158,255,0.75)','rgba(61,214,140,0.75)','rgba(240,165,0,0.75)','rgba(255,71,87,0.75)'],
          borderColor:[COLORS.blue,COLORS.green,COLORS.gold,COLORS.red],borderWidth:2,borderRadius:4},
        {label:'Demanda b',data:b,type:'line',borderColor:'rgba(255,255,255,0.5)',borderDash:[5,3],borderWidth:2,pointRadius:5,pointBackgroundColor:'#fff',fill:false}
      ]},
      options:{...BASE_OPTIONS,plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:'Solución del sistema Ax = b — distribución por zona',color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}}}
    });
    document.getElementById('f-chart2-wrap').style.display='none';
    document.getElementById('f-table').innerHTML=`<tr><th>Zona</th><th>Demanda (b)</th><th>Distribución (x)</th><th>Diferencia |Ax-b|</th><th>Estado</th></tr>`+
      x0.map((v,i)=>{
        const ax=A[i].reduce((s,a,j)=>s+a*x0[j],0), diff=Math.abs(ax-b[i]);
        return `<tr><td>${zoneNames[i]||'Z'+(i+1)}</td><td>${b[i]}</td><td>${parseFloat(v).toFixed(4)}</td><td style="color:${diff<0.01?'var(--accent3)':'var(--danger)'}">${diff.toFixed(6)}</td><td>${diff<0.01?'✓ Satisfecha':'⚠ Revisar'}</td></tr>`;
      }).join('');
    document.getElementById('f-interp').innerHTML=`<h4>Interpretación — Sistema Lineal</h4>
      <p>La solución x satisface Ax = b: la distribución ${x0.map((v,i)=>`Zona ${i+1}: ${parseFloat(v).toFixed(2)}`).join(' | ')} cubre exactamente la demanda de cada zona.</p>`;

  }else if(fCurrentMethod==='condicion'){
    document.getElementById('f-stats').innerHTML=`
      <div class="stat-card"><span class="stat-value" style="color:${cColor}">${condNum?condNum.toFixed(1):'∞'}</span><span class="stat-label">κ(A) = ‖A‖·‖A⁻¹‖</span></div>
      <div class="stat-card"><span class="stat-value" style="color:${cColor}">${condNum>1000?'MUY FRÁGIL':condNum>100?'FRÁGIL':'ROBUSTO'}</span><span class="stat-label">Diagnóstico</span></div>
      <div class="stat-card"><span class="stat-value">${matNorm(A,n).toFixed(3)}</span><span class="stat-label">‖A‖ (norma infinito)</span></div>
      <div class="stat-card"><span class="stat-value">${Ainv?matNorm(Ainv,n).toFixed(3):'N/A'}</span><span class="stat-label">‖A⁻¹‖</span></div>`;

    // Gráfico de amplificación esperada vs perturbación
    const pcts=[1,2,5,10,15,20,30,40,50];
    const ampData=pcts.map(p=>condNum?(p/100)*condNum*100:0);
    getChart('f-chart',{
      type:'line',
      data:{labels:pcts.map(p=>p+'%'),datasets:[
        {label:'Cambio máximo esperado en distribución (%)',data:ampData.map(v=>Math.min(v,500)),borderColor:COLORS.red,borderWidth:2.5,fill:true,backgroundColor:'rgba(255,71,87,0.1)',tension:0.3,pointRadius:5,pointBackgroundColor:COLORS.red},
        {label:'Cambio = perturbación (sistema ideal κ=1)',data:pcts,borderColor:'rgba(255,255,255,0.3)',borderWidth:1.5,borderDash:[4,4],fill:false,pointRadius:0}
      ]},
      options:{...BASE_OPTIONS,plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:`Amplificación de errores — κ(A) = ${condNum?condNum.toFixed(1):'∞'}`,color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}},scales:{...BASE_OPTIONS.scales,y:{...BASE_OPTIONS.scales.y,title:{display:true,text:'% cambio en distribución',color:'#8a93a8'}}}}
    });
    document.getElementById('f-chart2-wrap').style.display='none';
    document.getElementById('f-table').innerHTML=`<tr><th>Componente</th><th>Valor</th><th>Interpretación</th></tr>
      <tr><td>‖A‖ (norma ∞)</td><td>${matNorm(A,n).toFixed(4)}</td><td>Magnitud máxima de fila de A</td></tr>
      <tr><td>‖A⁻¹‖ (norma ∞)</td><td>${Ainv?matNorm(Ainv,n).toFixed(4):'No invertible'}</td><td>Magnitud máxima de fila de A⁻¹</td></tr>
      <tr><td>κ(A) = ‖A‖·‖A⁻¹‖</td><td style="color:${cColor}">${condNum?condNum.toFixed(4):'∞'}</td><td>${condNum>1000?'ALTAMENTE frágil (κ>1000)':condNum>100?'Frágil (κ>100)':'Robusto (κ≈1–100)'}</td></tr>
      <tr><td>Diagnóstico real</td><td>Un rumor del 5% causa...</td><td style="color:${amplification>5?'var(--danger)':'var(--accent3)'}">...cambio de ~${(5*condNum/100).toFixed(1)}% en distribución</td></tr>`;
    document.getElementById('f-interp').innerHTML=`<h4>Interpretación — Número de Condición</h4>
      <p>κ(A) = <strong style="color:${cColor}">${condNum?condNum.toFixed(1):'∞'}</strong>. ${condNum>1000?'⚠️ Sistema ALTAMENTE mal condicionado — como un castillo de naipes. Un rumor mínimo colapsa la distribución.':condNum>100?'⚠️ Sistema frágil — vulnerable a rumores moderados.':'✓ Sistema robusto — los rumores tienen impacto limitado.'}</p>
      <p>Interpretación práctica: un error en la demanda del 1% puede amplificarse hasta un ${condNum?condNum.toFixed(0):'∞'}% de error en la distribución.</p>`;

  }else{
    // PERTURBACIÓN
    document.getElementById('f-stats').innerHTML=`
      <div class="stat-card"><span class="stat-value" style="color:${cColor}">${condNum?condNum.toFixed(1):'∞'}</span><span class="stat-label">κ(A)</span></div>
      <div class="stat-card"><span class="stat-value">${(relErrB*100).toFixed(2)}%</span><span class="stat-label">Perturbación en b</span></div>
      <div class="stat-card"><span class="stat-value" style="color:${amplification>10?'var(--danger)':'var(--accent3)'}">${(relErrX*100).toFixed(2)}%</span><span class="stat-label">Cambio en x</span></div>
      <div class="stat-card"><span class="stat-value" style="color:${amplification>5?'var(--danger)':'inherit'}">${amplification.toFixed(2)}×</span><span class="stat-label">Amplificación</span></div>`;
    getChart('f-chart',{
      type:'bar',
      data:{labels:x0.map((_,i)=>zoneNames[i]||`Z${i+1}`),datasets:[
        {label:'Sin rumor',data:x0.map(v=>parseFloat(v.toFixed(3))),backgroundColor:'rgba(74,158,255,0.7)',borderColor:COLORS.blue,borderWidth:2,borderRadius:4},
        {label:`Con rumor (${(delta*100).toFixed(1)}%)`,data:x1.map(v=>parseFloat(v.toFixed(3))),backgroundColor:'rgba(255,71,87,0.7)',borderColor:COLORS.red,borderWidth:2,borderRadius:4}
      ]},
      options:{...BASE_OPTIONS,plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:`Impacto del rumor (${(delta*100).toFixed(1)}% de perturbación) en la distribución`,color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}}}
    });
    // Segunda gráfica: diferencia porcentual por zona
    document.getElementById('f-chart2-wrap').style.display='block';
    const diffPct=x0.map((v,i)=>Math.abs((x1[i]-v)/Math.abs(v||1)*100));
    getChart('f-chart2',{
      type:'bar',
      data:{labels:x0.map((_,i)=>zoneNames[i]||`Z${i+1}`),datasets:[
        {label:'% cambio en distribución por zona',data:diffPct.map(v=>v.toFixed(2)),
          backgroundColor:diffPct.map(v=>v>20?'rgba(255,71,87,0.75)':v>10?'rgba(240,165,0,0.75)':'rgba(61,214,140,0.75)'),
          borderWidth:0,borderRadius:4}
      ]},
      options:{...BASE_OPTIONS,plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:'% de cambio en distribución por zona',color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}},scales:{...BASE_OPTIONS.scales,y:{...BASE_OPTIONS.scales.y,title:{display:true,text:'% cambio',color:'#8a93a8'}}}}
    });
    document.getElementById('f-table').innerHTML=`<tr><th>Zona</th><th>Sin rumor</th><th>Con rumor</th><th>Δx</th><th>% cambio</th><th>Alerta</th></tr>`+
      x0.map((v,i)=>{
        const diff=x1[i]-v, pct=Math.abs(diff/Math.abs(v||1)*100);
        return `<tr><td>${zoneNames[i]||'Z'+(i+1)}</td><td>${v.toFixed(4)}</td><td>${x1[i].toFixed(4)}</td><td style="color:${Math.abs(diff)>1?'var(--danger)':'inherit'}">${diff>=0?'+':''}${diff.toFixed(4)}</td><td style="color:${pct>10?'var(--danger)':'var(--accent3)'}">${pct.toFixed(2)}%</td><td>${pct>20?'🔴 Crítico':pct>10?'🟡 Alerta':'🟢 Normal'}</td></tr>`;
      }).join('');
    document.getElementById('f-interp').innerHTML=`<h4>Interpretación — Perturbación de Datos</h4>
      <p>Un rumor que cambia la demanda en <strong>${(relErrB*100).toFixed(2)}%</strong> genera un cambio real en la distribución de <strong style="color:var(--danger)">${(relErrX*100).toFixed(2)}%</strong> — amplificación de <strong>${amplification.toFixed(2)}×</strong>.</p>
      <p>κ(A) = ${condNum?condNum.toFixed(1):'∞'} ${condNum>1000?'— sistema PELIGROSAMENTE inestable':condNum>100?'— fragilidad moderada':'— sistema robusto'}.</p>`;
  }

  document.getElementById('f-conclusions').innerHTML=makeConclusionsHTML(
    [`κ(A) = ${condNum?condNum.toFixed(1):'∞'} → ${condNum>1000?'sistema MUY frágil':condNum>100?'fragilidad moderada':'sistema robusto'}.`,
     `Un rumor del ${(relErrB*100).toFixed(1)}% → cambio del ${(relErrX*100).toFixed(1)}% en distribución (${amplification.toFixed(1)}× amplificación).`,
     fCurrentMethod==='linear'?'La solución Ax = b satisface exactamente la demanda de cada zona.':'Monitorear κ(A) permite anticipar vulnerabilidades antes de la crisis.',
     'Diversificar la red (más proveedores) generalmente reduce el número de condición.'],
    ['Modelo lineal — las redes reales tienen no-linealidades.',
     'κ depende de la norma usada — puede variar con otras métricas.',
     'No modela la propagación temporal del rumor en redes sociales.',
     'La perturbación es uniforme — los rumores reales son asimétricos.']
  );

  const mostAffected=zoneNames[x0.map((v,i)=>Math.abs(x1[i]-v)).indexOf(Math.max(...x0.map((v,i)=>Math.abs(x1[i]-v))))];
  setQA('f',[
    `Con una perturbación del ${(relErrB*100).toFixed(2)}% (rumor bajo), el cambio en distribución es del ${(relErrX*100).toFixed(2)}%. ${amplification>1?`Se amplifica ${amplification.toFixed(2)}× — NO es proporcional.`:'Proporcional — sistema bien condicionado.'}`,
    `La distribución cambió en ${(relErrX*100).toFixed(2)}% ante una perturbación del ${(relErrB*100).toFixed(2)}%. Factor de amplificación: ${amplification.toFixed(2)}×. ${amplification>3?'La solución cambia desproporcionadamente.':'Cambio relativamente controlado.'}`,
    `κ(A) = ${condNum?condNum.toFixed(1):'∞'}. ${condNum>1000?'ALTAMENTE mal condicionado — peligroso en crisis.':condNum>100?'Fragilidad moderada — rumores fuertes generan disrupciones importantes.':'Sistema bien condicionado — κ < 100, relativamente estable.'}`,
    `La zona más afectada por el rumor es ${mostAffected}. Las variaciones absolutas por zona: ${x0.map((v,i)=>`Z${i+1}: ${Math.abs(x1[i]-v).toFixed(3)}`).join(' | ')}.`,
    `${mostAffected} es la zona más vulnerable. En términos relativos: ${x0.map((v,i)=>`Z${i+1}: ${(Math.abs(x1[i]-v)/Math.abs(v||1)*100).toFixed(1)}%`).join(' | ')}.`
  ]);
}

/* ══════════════════════════════════════════
   SECCIÓN G — DINÁMICA SOCIAL
══════════════════════════════════════════ */
function selectGMethod(method){
  document.querySelectorAll('.method-card[id^="g-mc-"]').forEach(c=>c.classList.remove('active'));
  document.getElementById(`g-mc-${method}`).classList.add('active');
  document.getElementById('g-method').value=method;
  const labels={heun:'Heun (RK2, orden 2)',rk4:'RK4 (orden 4)',ambos:'Heun y RK4 comparados'};
  document.getElementById('g-method-display').textContent=labels[method];
}

function loadScenarioG(el,scenario){
  document.querySelectorAll('#sec-g .method-tab').forEach(t=>t.classList.remove('active'));
  el.classList.add('active');
  const scenarios={
    normal:        {n0:85,m0:10,d0:5, a:0.003,b:0.01, c:0.005,k:0.02, r:0.05, dias:60},
    sin_mediadores:{n0:85,m0:15,d0:0, a:0.005,b:0.005,c:0.001,k:0.001,r:0.1,  dias:90},
    crisis:        {n0:70,m0:25,d0:5, a:0.008,b:0.002,c:0.003,k:0.01, r:0.08, dias:80},
    dialogo:       {n0:85,m0:10,d0:5, a:0.002,b:0.02, c:0.015,k:0.05, r:0.02, dias:60}
  };
  const s=scenarios[scenario]; Object.keys(s).forEach(k=>{const el2=document.getElementById(`g-${k}`);if(el2)el2.value=s[k];});
}

function solveSocial(){
  const N0=parseFloat(document.getElementById('g-n0').value);
  const M0=parseFloat(document.getElementById('g-m0').value);
  const D0=parseFloat(document.getElementById('g-d0').value);
  const a=parseFloat(document.getElementById('g-a').value);
  const b=parseFloat(document.getElementById('g-b').value);
  const c=parseFloat(document.getElementById('g-c').value);
  const k=parseFloat(document.getElementById('g-k').value);
  const r=parseFloat(document.getElementById('g-r').value);
  const dias=parseInt(document.getElementById('g-dias').value);
  const method=document.getElementById('g-method').value;
  const h=0.1;

  const dN=(N,M,D)=>-a*N*M+b*D;
  const dM=(N,M,D)=>a*N*M-c*M*D;
  const dD=(N,M,D)=>k*M-r*D;

  const runHeun=()=>{
    let N=N0,M=M0,D=D0,t=0; const res=[{t:0,N,M,D}];
    while(t<dias){
      const k1N=dN(N,M,D),k1M=dM(N,M,D),k1D=dD(N,M,D);
      const N2=N+h*k1N,M2=M+h*k1M,D2=D+h*k1D;
      const k2N=dN(N2,M2,D2),k2M=dM(N2,M2,D2),k2D=dD(N2,M2,D2);
      N+=h/2*(k1N+k2N);M+=h/2*(k1M+k2M);D+=h/2*(k1D+k2D);
      N=Math.max(0,N);M=Math.max(0,M);D=Math.max(0,D); t+=h;
      if(Math.round(t*10)%10===0)res.push({t:parseFloat(t.toFixed(1)),N:parseFloat(N.toFixed(3)),M:parseFloat(M.toFixed(3)),D:parseFloat(D.toFixed(3))});
    }
    return res;
  };
  const runRK4=()=>{
    let N=N0,M=M0,D=D0,t=0; const res=[{t:0,N,M,D}];
    while(t<dias){
      const k1N=dN(N,M,D),k1M=dM(N,M,D),k1D=dD(N,M,D);
      const k2N=dN(N+h/2*k1N,M+h/2*k1M,D+h/2*k1D);
      const k2M=dM(N+h/2*k1N,M+h/2*k1M,D+h/2*k1D);
      const k2D=dD(N+h/2*k1N,M+h/2*k1M,D+h/2*k1D);
      const k3N=dN(N+h/2*k2N,M+h/2*k2M,D+h/2*k2D);
      const k3M=dM(N+h/2*k2N,M+h/2*k2M,D+h/2*k2D);
      const k3D=dD(N+h/2*k2N,M+h/2*k2M,D+h/2*k2D);
      const k4N=dN(N+h*k3N,M+h*k3M,D+h*k3D);
      const k4M=dM(N+h*k3N,M+h*k3M,D+h*k3D);
      const k4D=dD(N+h*k3N,M+h*k3M,D+h*k3D);
      N+=h/6*(k1N+2*k2N+2*k3N+k4N);
      M+=h/6*(k1M+2*k2M+2*k3M+k4M);
      D+=h/6*(k1D+2*k2D+2*k3D+k4D);
      N=Math.max(0,N);M=Math.max(0,M);D=Math.max(0,D); t+=h;
      if(Math.round(t*10)%10===0)res.push({t:parseFloat(t.toFixed(1)),N:parseFloat(N.toFixed(3)),M:parseFloat(M.toFixed(3)),D:parseFloat(D.toFixed(3))});
    }
    return res;
  };

  const rk4Data=runRK4(), heunData=runHeun();
  const useData=method==='heun'?heunData:rk4Data;
  const last=useData[useData.length-1];
  const maxM=Math.max(...useData.map(d=>d.M));
  const dayMaxM=useData.find(d=>d.M===maxM);
  const stabilizes=last.M<M0*0.5;
  const errEndM=Math.abs(rk4Data[rk4Data.length-1].M-heunData[heunData.length-1].M);

  document.getElementById('g-results').style.display='block';
  document.getElementById('g-stats').innerHTML=`
    <div class="stat-card"><span class="stat-value" style="color:#4a9eff">${last.N.toFixed(1)}%</span><span class="stat-label">Neutrales día ${dias}</span></div>
    <div class="stat-card"><span class="stat-value" style="color:${last.M>M0*1.5?'var(--danger)':'var(--accent3)'}">${last.M.toFixed(1)}%</span><span class="stat-label">Manifestantes día ${dias}</span></div>
    <div class="stat-card"><span class="stat-value" style="color:#3dd68c">${last.D.toFixed(1)}%</span><span class="stat-label">Mediadores día ${dias}</span></div>
    <div class="stat-card"><span class="stat-value" style="color:var(--danger)">${maxM.toFixed(1)}%</span><span class="stat-label">Pico M(t) — día ${dayMaxM.t}</span></div>
    <div class="stat-card"><span class="stat-value" style="color:${stabilizes?'var(--accent3)':'var(--danger)'}">${stabilizes?'✓ Se estabiliza':'⚠️ Escala'}</span><span class="stat-label">Tendencia</span></div>`;

  const step=Math.max(1,Math.floor(useData.length/80));
  const labels=useData.filter((_,i)=>i%step===0).map(d=>d.t);
  const Ndata=useData.filter((_,i)=>i%step===0).map(d=>d.N);
  const Mdata=useData.filter((_,i)=>i%step===0).map(d=>d.M);
  const Ddata=useData.filter((_,i)=>i%step===0).map(d=>d.D);

  getChart('g-chart',{
    type:'line',
    data:{labels,datasets:[
      {label:'N(t) — Neutrales',data:Ndata,borderColor:COLORS.blue,borderWidth:2,fill:true,backgroundColor:'rgba(74,158,255,0.07)',pointRadius:0,tension:0.3},
      {label:'M(t) — Manifestantes',data:Mdata,borderColor:COLORS.red,borderWidth:2.5,fill:true,backgroundColor:'rgba(255,71,87,0.07)',pointRadius:0,tension:0.3},
      {label:'D(t) — Mediadores',data:Ddata,borderColor:COLORS.green,borderWidth:2,fill:true,backgroundColor:'rgba(61,214,140,0.07)',pointRadius:0,tension:0.3}
    ]},
    options:{...BASE_OPTIONS,plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:`Dinámica social N–M–D — ${method==='heun'?'Heun (RK2)':method==='rk4'?'RK4':'Promedio'}`,color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}}}
  });

  if(method==='ambos'){
    document.getElementById('g-chart2').style.display='block';
    const step2=Math.max(1,Math.floor(rk4Data.length/80));
    const labs2=rk4Data.filter((_,i)=>i%step2===0).map(d=>d.t);
    const rk4M=rk4Data.filter((_,i)=>i%step2===0).map(d=>d.M);
    const heunM=heunData.filter((_,i)=>i%step2===0).map(d=>d.M);
    const diffM=rk4Data.filter((_,i)=>i%step2===0).map((d,i)=>Math.abs(d.M-heunData[Math.min(i*step2,heunData.length-1)].M));
    getChart('g-chart2',{
      type:'line',
      data:{labels:labs2,datasets:[
        {label:'M(t) RK4 (orden 4)',data:rk4M,borderColor:COLORS.green,borderWidth:2.5,fill:false,pointRadius:0,tension:0.3},
        {label:'M(t) Heun (orden 2)',data:heunM,borderColor:COLORS.gold,borderWidth:1.5,borderDash:[4,3],fill:false,pointRadius:0,tension:0.3},
        {label:'|Diferencia| RK4−Heun',data:diffM,borderColor:COLORS.red,borderWidth:1,fill:true,backgroundColor:'rgba(255,71,87,0.08)',pointRadius:0,yAxisID:'y2'}
      ]},
      options:{...BASE_OPTIONS,scales:{...BASE_OPTIONS.scales,y2:{type:'linear',position:'right',ticks:{color:COLORS.red,font:{family:'Space Mono',size:10}},grid:{drawOnChartArea:false},border:{color:'rgba(30,39,54,0.8)'}}},plugins:{...BASE_OPTIONS.plugins,title:{display:true,text:'Comparativa Heun vs RK4 — M(t) y error acumulado',color:'#e8eaf0',font:{family:'Syne',size:13,weight:'700'}}}}
    });
  }else{
    document.getElementById('g-chart2').style.display='none';
  }

  const tableStep=Math.max(1,Math.floor(useData.length/15));
  document.getElementById('g-table').innerHTML=`<tr><th>Día</th><th>Neutrales N(t)</th><th>Manifestantes M(t)</th><th>Mediadores D(t)</th><th>Situación</th></tr>`+
    useData.filter((_,i)=>i%tableStep===0).map(d=>{
      const sit=d.M>40?'🔴 Crisis grave':d.M>20?'🟡 Conflicto activo':'🟢 Controlado';
      return `<tr><td>${d.t}</td><td style="color:#4a9eff">${d.N.toFixed(2)}%</td><td style="color:#ff4757">${d.M.toFixed(2)}%</td><td style="color:#3dd68c">${d.D.toFixed(2)}%</td><td>${sit}</td></tr>`;
    }).join('');

  document.getElementById('g-interp').innerHTML=`<h4>Interpretación del conflicto social — ${method==='heun'?'Heun':method==='rk4'?'RK4':'Heun + RK4'}</h4>
    <p>Pico de manifestantes: <strong style="color:var(--danger)">${maxM.toFixed(1)}%</strong> en el día ${dayMaxM.t}. Al final (día ${dias}): <strong>${last.M.toFixed(1)}%</strong>. Conflicto: <strong style="color:${stabilizes?'var(--accent3)':'var(--danger)'}">${stabilizes?'SE ESTABILIZA':'NO SE ESTABILIZA'}</strong>.</p>
    ${D0===0?'<p>⚠️ Sin mediadores activos, el conflicto escala sin límite natural.</p>':''}
    <p>Diferencia Heun vs RK4 al final del período: M(t) = ${errEndM.toFixed(4)}%. ${errEndM>1?'⚠️ Diferencia significativa — RK4 es más preciso para este sistema no lineal.':'✓ Diferencia mínima — ambos métodos convergen.'}</p>`;

  document.getElementById('g-conclusions').innerHTML=makeConclusionsHTML(
    [`Pico en día ${dayMaxM.t} con ${maxM.toFixed(1)}% de manifestantes — momento clave para intervenir.`,
     stabilizes?'El diálogo logra estabilizar el conflicto con los parámetros actuales.':'Se requiere aumentar c (diálogo) o k (respuesta institucional) para estabilizar.',
     `Diferencia Heun vs RK4 al final: ${errEndM.toFixed(4)}% — ${errEndM>1?'significativa, RK4 preferido':'mínima para este escenario'}.`,
     'La variable M(t) es la más sensible a la elección del método en sistemas no lineales.'],
    ['Modelo de mezcla homogénea — no captura diferencias geográficas.',
     'Los parámetros a, b, c, k, r son difíciles de estimar empíricamente.',
     'No modela eventos externos (elecciones, represión, acuerdos) que cambian la dinámica.',
     'El paso h=0.1 fijo puede acumular error en simulaciones muy largas (>180 días).']
  );

  // Simular sin mediadores para respuesta QA-4
  const noMedD0=0, noMedK=0;
  const noMedRK4=()=>{
    let N=N0,M=M0,D=noMedD0,t=0; let maxMnm=M0;
    while(t<dias){
      const k1N=-a*N*M+b*D,k1M=a*N*M-c*M*D,k1D=noMedK*M-r*D;
      const k2N=-a*(N+h/2*k1N)*(M+h/2*k1M)+b*(D+h/2*k1D);
      const k2M=a*(N+h/2*k1N)*(M+h/2*k1M)-c*(M+h/2*k1M)*(D+h/2*k1D);
      const k2D=noMedK*(M+h/2*k1M)-r*(D+h/2*k1D);
      N+=h/6*(k1N+k2N*2+k2N*2+k2N); M+=h/6*(k1M+k2M*2+k2M*2+k2M); D+=h/6*(k1D+k2D*2+k2D*2+k2D);
      N=Math.max(0,N);M=Math.max(0,M);D=Math.max(0,D);
      maxMnm=Math.max(maxMnm,M); t+=h;
    }
    return maxMnm;
  };
  const maxMnoMed=noMedRK4();

  setQA('g',[
    stabilizes?`Con los parámetros actuales, el conflicto SE ESTABILIZA. Los manifestantes caen del pico de ${maxM.toFixed(1)}% (día ${dayMaxM.t}) a ${last.M.toFixed(1)}% al día ${dias}.`:`Con los parámetros actuales, el conflicto NO SE ESTABILIZA. Al día ${dias} aún hay ${last.M.toFixed(1)}% de manifestantes — requiere aumentar c o k.`,
    `M(t) ${maxM>M0?`aumenta hasta un pico de ${maxM.toFixed(1)}% en el día ${dayMaxM.t}`:'no aumenta significativamente'}, ${stabilizes?`luego decrece hasta ${last.M.toFixed(1)}% al final.`:`y se mantiene elevada (${last.M.toFixed(1)}%) al final de la simulación.`}`,
    `Para estabilizar se necesita que c (efectividad diálogo) sea suficiente para que a·N·M < c·M·D. Con los parámetros actuales, aumentar c un 50% (a ${(c*1.5).toFixed(4)}) ${(a*N0*M0)<(c*1.5*M0*D0)?'sería suficiente':'no sería suficiente — también hay que aumentar k'}.`,
    `Sin mediadores (D₀=0, k=0), el único freno es b (retorno natural). Los manifestantes escalarían hasta ~${maxMnoMed.toFixed(1)}% antes de que la población neutral se agote. El conflicto escalaría ${((maxMnoMed-maxM)/Math.max(0.01,maxM)*100).toFixed(0)}% más que con mediadores.`,
    `Error M(t) final entre Heun y RK4: ${errEndM.toFixed(4)}%. ${errEndM>1?'⚠️ Diferencia significativa — para este sistema no lineal RK4 es claramente más preciso.':errEndM>0.1?'Diferencia moderada — RK4 acumula menos error en el largo plazo.':'Diferencia mínima para este conjunto de parámetros — ambos métodos son equivalentes aquí.'}`
  ]);
}

// Inicialización
loadExampleC();
