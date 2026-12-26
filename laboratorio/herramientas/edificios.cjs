'use strict'

const {direccion} = require('./sol.cjs')
const sharp = require('sharp')
const { sin, cos, PI, hypot, max, min, round } = Math
const mezclar = (a,b,t) => a.map((x,i) => x+(b[i]-x)*t)
const sumar = (a,b) => a.map((x,i) => x+b[i])
const limitar = x => max(0,min(255,round(x)))
const color = c => '#' + c.toString(16).padStart(6,'0')
const tono = (c,k) => limitar((c>>16)*k)*65536 + limitar((c>>8&255)*k)*256 + limitar((c&255)*k)
const sepia = 0x351e10
const luz = 0xffda96
const muestra = 4

// Semiancho, fondo, altura de pared, cumbrera y vuelo en unidades de mapa.
const dimensiones={aserradero:[40,77,46,74,7],cobertizo:[23,54,28,42,6]}

// Ángulo local de cada fachada en la vista de suelo cuadrado.
const girosMixtos={aserradero:36,cobertizo:24}

// X recorre la fachada, Y entra al galpón. La boca en (0,0,0) fija
// la pieza al suelo incluso si el voladizo o la rueda cambian de tamaño.
async function edificio(tipo, grados, giro=45) {
  if (!Object.hasOwn(dimensiones,tipo) || ![22,30].includes(grados) || !(giro===0 || giro===45 || (grados===30 && giro===girosMixtos[tipo])))
    throw new RangeError('Edificio o elevación sin proyección')
  if (sharp.versions.resvg !== '0.48.1')
    throw new Error('Se requiere resvg 0.48.1 para conservar los contornos. Ejecutar npm ci --prefix laboratorio y generar.cjs.')
  const molino = tipo === 'aserradero'
  const [ancho,alto,ax,ay] = molino ? [192,160,80,132] : [128,110,54,88]
  const ang = grados*PI/180, yaw = giro*PI/180
  // Rotar el sol del mapa al sistema del edificio. La fachada mira a -Y
  // y la rueda a +X. La escala incluye luz difusa bajo los aleros.
  const [solX,solFrente]=direccion(giro)
  const lateral=.82+.29*solX, frontal=.80+.22*solFrente
  const proyectar = ([x,y,z]) => [ax+x*cos(yaw)+y*sin(yaw), ay+(x*sin(yaw)-y*cos(yaw))*sin(ang)-z*cos(ang)]
  const [a,f,h,pico,vuelo] = dimensiones[tipo]
  let semilla = 7319
  const azar = () => ((semilla = Math.imul(semilla,1664525)+1013904223 >>> 0)/4294967296)
  const elegir = xs => xs[Math.floor(azar()*xs.length)]
  const trazo = []
  const defs = []
  const xy = p => proyectar(p).map(x => x.toFixed(2)).join(',')
  function pintar(puntos, c, borde=0, op=1) {
    const relleno = typeof c === 'number' ? color(c) : c
    trazo.push(`<path d="M${puntos.map(xy).join('L')}Z" fill="${relleno}" opacity="${op}"${borde ? ` stroke="#311d12" stroke-width="${borde}"` : ''}/>`)
  }
  function raya(p,q,c,w=.55,op=1) {
    trazo.push(`<path d="M${xy(p)}L${xy(q)}" stroke="${color(c)}" stroke-width="${w}" opacity="${op}"/>`)
  }
  function punto(p,r,c,op=1) {
    const [x,y] = proyectar(p)
    trazo.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${color(c)}" opacity="${op}"/>`)
  }
  function degradado(p,q,c,d) {
    const [x,y] = proyectar(p), [u,v] = proyectar(q)
    const id = 'g'+defs.length
    defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${u}" y2="${v}"><stop stop-color="${color(c)}"/><stop offset="1" stop-color="${color(d)}"/></linearGradient>`)
    return `url(#${id})`
  }
  // Las primeras dos esquinas indican la dirección de la fibra. Las
  // pinceladas son pequeñas cuñas para afinar los extremos de cada veta.
  function tabla(p,q,r,s,c,vetas=6,brillo=1.45) {
    if(p[0]===q[0] && p[0]===s[0]) c=tono(c,lateral)
    if(p[1]===q[1] && p[1]===s[1]) c=tono(c,frontal)
    const centro = (u,v) => mezclar(mezclar(p,q,u),mezclar(s,r,u),v)
    pintar([p,q,r,s],degradado(centro(.5,0),centro(.5,1),tono(c,1.22),tono(c,.68)),.48)
    for (let i=0; i<vetas; i++) {
      const u = azar()*.82, v = .09+azar()*.82
      const largo = (.12+azar()*.6)*(1-u)
      pintar([centro(u,v),centro(u+largo*.43,v-.065),centro(u+largo,v+(azar()-.5)*.15),
        centro(u+largo*.35,v+.045)], azar()<.58 ? sepia : luz,0,.22+azar()*.42)
    }
    raya(centro(.02,.1),centro(.98,.1),tono(c,brillo),.52,.88)
    raya(centro(.03,.92),centro(.96,.92),sepia,.38,.69)
  }
  function clavo(p,r=.79) {
    punto(p,r,0x261912)
    punto(sumar(p,[-.24,0,.32]),r*.54,0xcab592)
  }
  function poste(x,y,b,t,w,c) {
    const i = x-w*.5, d = x+w*.5, u = y-w*.5, v = y+w*.5
    tabla([d,u,b],[d,u,t],[d,v,t],[d,v,b],tono(c,.89),10)
    tabla([i,u,b],[i,u,t],[d,u,t],[d,u,b],c,12)
    pintar([[i,u,t],[d,u,t],[d,v,t],[i,v,t]],tono(c,1.1),.42)
    raya([i,u,b+.8],[i,u,t-.6],tono(c,1.16),.66)
    for (const z of [b+2,t-2]) clavo([x,u,z],.65)
  }
  function madero([x,y,z],[xx,yy,zz],w,c) {
    const k = w*.5/hypot(xx-x,zz-z)
    const dx = (z-zz)*k, dz = (xx-x)*k
    const p = [x+dx,y,z+dz], q = [xx+dx,yy,zz+dz]
    const r = [xx-dx,yy,zz-dz], s = [x-dx,y,z-dz]
    const off = [0,2.4,0]
    pintar([r,s,sumar(s,off),sumar(r,off)],tono(c,.45),.35)
    pintar([q,r,sumar(r,off),sumar(q,off)],tono(c,.58),.35)
    tabla(p,q,r,s,c,10)
  }
  function pasto(x,y,n) {
    for (let i=0;i<n;i++) {
      const p = [x+azar()*12-6,y+azar()*8-4,0]
      pintar([p,sumar(p,[1.8,.38,0]),sumar(p,[azar()*5-1,0,.8+2.1*azar()])],
        elegir([0x393414,0x535719,0x787213,0x847b19,0xc9b12d]),0,.89)
    }
  }
  function piedra(x,y,z,w,h,base) {
    const alto = h/4
    for (let j=0;j<4;j++) {
      const t = z+(j+1)*alto, b = t-alto
      const d = w*.5 + (j===3 ? .64 : azar()*.43)
      const i = x-d, u = y-d, r = x+d, v = y+d
      const q = j%2===0 ? .37:.63
      for (const [p,k,s] of [[[r,u,0],[r,v,0],.89*lateral],[[i,u,0],[r,u,0],frontal]]) {
        for (const [l,m] of [[0,q],[q,1]]) {
          const pt = (f,a) => sumar(mezclar(p,k,f),[0,0,a])
          const c = tono(base,s*(.74+azar()*.44))
          pintar([pt(l,b+.24),pt(l,t-.4),pt(l+.07,t),pt(m-.04,t),pt(m,t-.5),pt(m,b)],
            degradado(pt(l,t),pt(l,b),tono(c,1.19),tono(c,.78)),.42)
          raya(pt(l+.09,t-.4),pt(m-.05,t-.4),tono(c,1.48),.53)
          for (let n=0;n<4;n++) punto(pt(l+azar()*(m-l),b+.5+azar()*(alto-1)),.25+azar()*.33,azar()<.6?sepia:luz,.42)
        }
      }
      pintar([[i,u,t],[r,u,t],[r,v,t],[i,v,t]],tono(base,1.13),.28)
    }
  }
  function pila(x,y,z,ancho,largo,filas) {
    const paso=ancho/4
    for(let j=0;j<filas;j++) {
      const t=z+3.15*(j+1)
      for(let i=0;i<4;i++) {
        const izq=x+i*paso, der=izq+paso, u=y+azar()*2.6, fin=u+largo
        const c=elegir([0xc48441,0xddae65,0xce8b45,0xb8783b,0xc29457])
        tabla([der,u,t],[der,fin,t],[der,fin,t-3.15],[der,u,t-3.15],tono(c,.8),5)
        tabla([izq,u,t],[izq,fin,t],[der,fin,t],[der,u,t],tono(c,1.12),5)
        pintar([[izq,u,t],[der,u,t],[der,u,t-3.15],[izq,u,t-3.15]],tono(c,.96),.55)
        raya([izq+.45,u,t-.48],[der-.47,u,t-.48],luz,.58)
        raya([izq+.8,u,t-1.45],[izq+paso*.7,u,t-1.85],tono(c,.67),.45)
      }
    }
  }
  // Las secciones circulares de rollizos y ruedas conservan el escorzo
  // de su plano, incluidos los dos extremos del eje.
  function vuelta(fr,n=32) {
    return Array.from({length:n},(_,i)=>fr(i*2*PI/n))
  }
  function lena(x,y,z,r,l) {
    const pos = (u,t,r0=r) => [x+r0*cos(t),u,z+r0*sin(t)]
    pintar([...vuelta(t=>pos(y+l,t)),...vuelta(t=>pos(y,t))],0x604128)
    for(let j=-3;j<10;j++) {
      const t = j*PI/10, s=t+PI/10
      const c = tono(0x97602f,(.52+.52*max(0,sin(t)+solX*cos(t)))*(.87+.28*azar()))
      tabla(pos(y,s),pos(y+l,s),pos(y+l,t),pos(y,t),c,3,1.23)
    }
    for(const [k,c] of [[1,0x54331b],[.86,0xf3bc65],[.68,0xca8938],[.55,0xe9ac54],[.28,0xb87b34],[.2,0xffca68]])
      pintar(vuelta(t=>pos(y,t,k*r)),c)
    raya(pos(y,2.3,.22*r),pos(y,2.21,.82*r),0x865021,.62)
  }
  function chimenea() {
    const anterior = semilla
    semilla = 7319
    const [cx,cy] = [-31,36]
    const base = pico+(h-3-pico)*Math.abs(cx)/(a+vuelo)
    const tramo = (76-base)/2
    for(let j=0;j<2;j++) piedra(cx,cy,base+j*tramo,11.5,tramo,0xd8b994)
    piedra(cx,cy,76,13.6,6.2,0xc4a882)
    pintar([[cx-4,cy-4,82.3],[cx+4,cy-4,82.3],[cx+4,cy+4,82.3],[cx-4,cy+4,82.3]],0x3b291b)
    semilla = anterior
  }
  function taller() {
    pintar([[-a,0,0],[a,0,0],[a,f,0],[-a,f,0]],0x312516,.2)
    for(let i=-a;i<a;i+=6)
      tabla([i,35,2],[i,35,h],[i+6,35,h],[i+6,35,2],tono(0x443326,.72+azar()*.42))
    for(let j=0;j<8;j++) {
      const b = 5.65*j,t=b+5.65
      tabla([-a,0,t],[-a,35,t],[-a,35,b],[-a,0,b],tono(0x4f321f,.79+azar()*.28),8)
      tabla([a,0,t],[a,f,t],[a,f,b],[a,0,b],tono(0x604128,.72+azar()*.37),11)
    }
    for (const y of [f-3,36,4]) poste(a,y,0,h+1,5,0x91633b)
    pintar([[a+3,0,h],[a+3,f,h],[a+3,f,h-10],[a+3,0,h-10]],0x271912,0,.45)
    pintar([[-a,0,0],[a,0,0],[a,0,h],[-a,0,h]],degradado([0,0,1],[0,0,h],0x523f2e,0x171312),0,.63)
    pila(-23,-26,.4,29,40,1)
    for (const x of [-11,13]) poste(x,0,0,11,4.7,0x955924)
    madero([-15,-3,10.5],[18,-3,10.5],4.4,0xbd8544)
    tabla([-12,-4,13],[-12,35,13],[14,35,13],[14,-4,13],0xa2743c,9)
    lena(1,-8,19.4,6.9,46)
    for (const lado of [-1,1]) {
      const x=lado*a
      piedra(x,-.6,0,12,16.5,0xba9f82)
      poste(x,0,16,h,7,0x966634)
      madero([lado*30,-3,h-16],[lado*14,-3,h-1],4.4,0xc58c4b)
      poste(lado*30,-1.3,0,h,6.1,0xb78552)
      clavo([lado*30,-5,h-11])
      const x0 = lado*30
      for (const z of [5,h-12]) {
        pintar([[x0-3.4,-4.5,z],[x0+3.4,-4.5,z],[x0+3.4,-4.5,z+1.9],[x0-3.4,-4.5,z+1.9]],0x513f2b,.43)
        raya([x0-3.1,-4.5,z+1.9],[x0+2.8,-4.5,z+1.9],0xbda779,.55)
        clavo([x0,-4.5,z+.94],.71)
      }
      pasto(x,-2,46)
    }
    // Fachada superior cerrada con tablones de ancho irregular.
    for(let i=0;i<11;i++) {
      const u=(i/11*2-1)*a, v=((i+1)/11*2-1)*a
      const altura = x=>pico-Math.abs(x)*(pico-h+3)/(a+vuelo)
      tabla([u,-1,h],[u,-1,altura(u)],[v,-1,altura(v)],[v,-1,h],tono(0xb07c48,.76+.45*azar()))
    }
    for (const lado of [-1,1])
      madero([0,-3,h],[lado*17,-3,h+14],3.4,0x73482d)
    poste(0,-2.7,h,pico-2,4.5,0xb87c45)
  }
  function deposito() {
    pintar([[-a,0,0],[a,0,0],[a,f,0],[-a,f,0]],0x38271a,0,.8)
    for (const lado of [-1,1]) {
      poste(a*lado,f,0,h,4.5,0x865931)
      madero([lado*a,f-2,h-10],[lado*10,f-2,h],3,0x774628)
      pasto(a*lado,f,12)
    }
    madero([-a,f-2,h],[a,f-2,h],3.4,0x634024)
    poste(0,f,h,pico,3.4,0x80522f)
    pila(-11,38,.4,34,13,4)
    pila(-17,2,.4,33,36,5)
    // Solera de entrada. El centro de la pieza también queda dentro de
    // la máscara al seleccionar el cobertizo justo en el umbral.
    pintar([[-20,-3.5,0],[20,-3.5,0],[20,-3.5,1.6],[-20,-3.5,1.6]],0x674026,.39)
    pintar([[-20,-3.5,1.6],[20,-3.5,1.6],[20,1.6,1.6],[-20,1.6,1.6]],0x986336,.4)
    raya([-20,-3.5,1.6],[20,-3.5,1.6],0xcd9857,.62)
    for(const x of [-a,a]) {
      madero([x,0,h-11],[x*.45,0,h],3.2,0xa16534)
      poste(x,0,0,h,4.8,0xba7e46)
      pasto(x,-1,18)
    }
    poste(0,0,h,pico,3.8,0xac733b)
    tabla([a,.1,h],[a,f,h],[a,f,h-3.6],[a,.1,h-3.6],0x795332,8)
  }
  function tejado(plano,filas,columnas,incidencia) {
    const barro = [0x983f22,0xb2502c,0x99452b,0xc66a3d,0xb95d2e,0xcb6f3e,0xb36734,0x954a2a,0x9c512b]
    pintar([plano(0,0),plano(1,0),plano(1,1),plano(0,1)],0x5f301a,.7)
    for(let j=filas-1;j>=0;j--) {
      for(let i=columnas-1;i>=-(j%2);i--) {
        const u=max(0,(i+(j%2)*.5)/columnas), v=min(1,(i+1+(j%2)*.5)/columnas)
        const b=j/filas, t=min(1.013,(j+1+azar()*.075)/filas)
        const p=(s,r)=>plano(u+(v-u)*s,b+(t-b)*r)
        const c=tono(elegir(barro),incidencia)
        pintar([p(0,0),p(1,0),p(1,.9),p(.9,1),p(.06,.99),p(0,.9)],
          degradado(p(.5,0),p(.5,1),tono(c,.66),tono(c,1.31)),.33)
        raya(p(.1,.12),p(.1,.82),tono(c,1.37),.47)
        raya(p(.16,.91),p(.88,.91),tono(c,1.69),.64)
        if(azar()>.12) raya(p(.18,.83),p(.52,.85),0xffce75,.51,.96)
        for(let k=0;k<4;k++) {
          const s=.1+azar()*.66, r=.23+azar()*.56
          raya(p(s,r),p(s+.12,r-.05),elegir([luz,0xe5953a,sepia,0x754321]),.42+azar()*.39,.49)
        }
        if(azar()<.127) {
          const r=.4+azar()*.31
          raya(p(.22,r),p(.84,r-.05),0x69611d,1.52,.86)
          raya(p(.18,r),p(.55,r+.08),0xb5a12a,.64,.9)
        }
      }
    }
  }
  function techo() {
    const ala=a+vuelo, borde=h-3, largo=f+2*vuelo
    const plano=(lado,u,v)=>[lado*ala*v,-vuelo+u*largo,pico-(pico-borde)*v]
    const alero = (lado,v) => plano(lado,v,1)
    const frente=(x,z)=>[x,-vuelo,z]
    madero([-a,-4,h],[a,-4,h],molino?5:3.6,0xb27d43)
    for(const x of [-a,0,a]) clavo([x,-4,h])
    if (molino) {
      const toldo=(u,v)=>[(u-.5)*64,-4-v*11,h-3-v*5.7]
      madero(toldo(0,1),toldo(1,1),2.5,0x764220)
      tejado(toldo,2,8,.94+.19*solFrente)
    }
    for (const lado of [-1,1]) {
      const p=alero(lado,0),q=alero(lado,1),delta=[0,0,-3.2]
      if (lado===1) {
        semilla = 8195
        tabla(p,q,sumar(q,delta),sumar(p,delta),0x855128,15)
        for(let y=0;y<=f;y+=10)
          madero([a,y,h-3],[ala,y,borde-3],2.9,0x966334)
      }
      if (lado===-1 && Math.tan(ang)<sin(yaw)*(pico-borde)/ala) continue
      semilla = lado===1 ? 6173 : 5164
      const pendiente=(pico-borde)/ala
      const solTejado=max(0,1+lado*solX*pendiente)/hypot(1,pendiente)
      const incidencia=.75+.20*solTejado
      if (molino) tejado((u,v)=>plano(lado,u,v),8,12,incidencia)
      else for(let i=10;i>=0;i--) {
        const p=(u,v)=>plano(lado,(i+u)/11,v)
        tabla(p(0,0),p(0,1),p(1,1),p(1,0),tono(elegir([0xcd9861,0xc39660,0xcb9b6a,0xce9c69,0xd8ad7d]),incidencia),8,1.74)
        if(i%2===0) clavo(p(.48,.89),.59)
      }
    }
    for(const lado of [-1,1]) {
      madero(frente(0,pico-.9),frente(lado*ala,borde-.9),molino?4.6:3.7,0xa26937)
      raya(frente(lado*1,pico+.9),frente(lado*ala,borde+.9),0xf5bf6d,.81)
      clavo(frente(lado*(ala-1.8),borde))
    }
    const piezas = molino?11:1
    for(let i=piezas-1;i>=0;i--) {
      const pos=(u,t)=>[2.9*cos(t),-vuelo+largo*(i+u)/piezas,pico+2.4*sin(t)]
      for (let j=0;j<4;j++) {
        const s=j*PI/4,t=(j+1)*PI/4
        pintar([pos(0,s),pos(1,s),pos(1,t),pos(0,t)],tono(molino?0xd87d3b:0xb9884e,[.71,1.19,1.47,.68][j]),.19)
      }
      pintar([pos(0,0),pos(0,PI/4),pos(0,PI/2),pos(0,PI*.75),pos(0,PI)],0xcf8441,.49)
    }
  }
  function rueda() {
    const atras = 49, cara = 62, radio=25, paso=2*PI/16
    const pos = (x,r,t) => [x,39+r*cos(t),27.6+r*sin(t)]
    const centro = (x,r,c) => pintar(vuelta(t=>pos(x,r,t)),c,.38)
    function aro(x,factor) {
      for(let j=0;j<16;j++) {
        const t=j*paso, s=t+paso, k=factor*(.82+azar()*.33)
        const p=(r,a)=>pos(x,r,a)
        tabla(p(radio,t),p(radio,s),p(radio-4.1,s),p(radio-4.1,t),tono(0xb67d46,k),3,1.66)
        raya(p(radio-3.8,t),p(radio-3.8,s),tono(0x6b411e,k),.79)
        if (x===cara) clavo(p(radio-1.9,t),.7)
      }
    }
    function radios(x,factor) {
      for(let j=0;j<8;j++) {
        const t=2*j*paso
        const p=(r,d)=>sumar(pos(x,r,t),[0,-sin(t)*d,cos(t)*d])
        pintar([p(3,-2.1),p(24,-1.85),sumar(p(24,-1.85),[-3,0,0]),sumar(p(3,-2.1),[-3,0,0])],
          tono(0x52331d,factor),.4)
        tabla(p(3,2.1),p(24,1.85),p(24,-1.85),p(3,-2.1),tono(0xa66d39,factor),7,1.6)
      }
    }
    function eje(x,u,r,c) {
      for(let j=-2;j<5;j++) {
        const t=j*PI/5, s=t+PI/5
        pintar([pos(x,r,t),pos(u,r,t),pos(u,r,s),pos(x,r,s)],tono(c,.57+max(0,sin(t))*.69),.22)
      }
      centro(u,r,c)
    }

    // De canto, las caras de los aros proyectan un segmento. Dibujar el
    // espesor de las llantas y la base de las paletas siguiendo su curva.
    function canto(){
      for(let j=0;j<16;j++){
        const t=j*paso, u=t+paso
        if(cos((t+u)/2+ang)>0)continue
        const k=.47+.70*max(0,sin((t+u)/2))
        const borde=(l,d,r,c)=>{
          const p=(x,t)=>pos(x,r,t)
          tabla(p(l,u),p(d,u),p(d,t),p(l,t),tono(c,k),5,1.3)
        }
        borde(atras,cara,20.6,0x915126)
        for(const x of [atras,cara-2.4]){
          borde(x,x+2.4,25.2,0x8c5a32)
          raya(pos(x+.6,25.3,t),pos(x+.6,25.3,u),tono(0xe9b474,k),.72)
        }
      }
    }
    function pala(t) {
      const k=giro===0 ? .37+.76*max(0,sin(t)+.22)+.12*azar() : .72+.45*max(0,sin(t))+.16*azar()
      const p=(x,r,a=0)=>pos(x,r,t+a)
      const l=giro===0 ? atras-1.7 : atras, d=giro===0 ? cara+1.7 : cara
      tabla(p(atras,21),p(cara,21),p(d,27.4),p(l,27.4),tono(0x633718,k),6)
      tabla(p(l,27.4,.104),p(d,27.4,.104),p(d,27.4),p(l,27.4),tono(0xf2b967,k),3,1.51)
      if(giro===0){
        const brillo=.37+.75*max(0,sin(t))
        const c=tono(0xc08648,brillo)
        const q=(x,a)=>pos(x,26.1,t+a)
        tabla(q(l,-.13),q(d,-.13),q(d,.105),q(l,.105),c,12,1.37)
        for(const x of [l+1.6,d-1.6]){
          raya(q(x,-.13),q(x,.105),tono(0x413632,k),1.8)
          clavo(q(x,0),.73)
        }
        raya(q(l,.105),q(d,.105),tono(0xe8b264,brillo),.71)
      } else raya(p(l,27.4,.104),p(d,27.4,.104),tono(0xffd684,k),.73)
    }
    const palas = Array.from({length:16},(_,j) => j*paso).sort((s,t)=>cos(t)-cos(s))
    pintar([[40,4,0],[52,13,0],[62,28,0],[61,52,0],[40,68,0]],0x524622,0,.89)
    for(let i=0;i<6;i++) pasto(51,18+i*7,24)
    eje(38,atras,6.5,0x58402a)
    radios(atras,.49)
    aro(atras,.75)
    const frontal=t=>giro===0 ? cos(t+ang)<=0 : cos(t)<=.28
    for (const t of palas) if(!frontal(t)) pala(t)
    eje(atras,cara,5.6,0x88502b)
    if (giro===0) canto()
    for(const t of palas) if(frontal(t)) pala(t)
    radios(cara,1)
    aro(cara,1)
    eje(cara-1,cara+3,6,0xb78142)
    eje(cara+2,cara+5,4,0x544438)
    centro(cara+5.3,2.55,0x291f1a)
    punto(pos(cara+5.6,1.7,2.31),1.08,0xdcc193)
    for(let j=0;j<4;j++) clavo(pos(cara+3,4.85,j*PI/2),.54)
  }

  // La chimenea atraviesa la vertiente izquierda. En diagonal queda
  // detrás de la cumbrera y de frente se ve sobre las tejas.
  if (molino) taller()
  else deposito()
  if (molino && giro!==0) chimenea()
  techo()
  if (molino && giro===0) chimenea()
  if (molino) rueda()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho*muestra}" height="${alto*muestra}" viewBox="0 0 ${ancho} ${alto}" stroke-linecap="round" stroke-linejoin="round"><defs>${defs.join('')}</defs>${trazo.join('')}</svg>`
  const rgba = await sharp(Buffer.from(svg)).resize(ancho,alto).raw().toBuffer()
  const base = Buffer.from(rgba)
  const vecinos = [4,-4,ancho*4,-ancho*4]
  for(let i=0;i<rgba.length;i+=4) {
    const l=rgba[i]*.25+rgba[i+1]*.65+rgba[i+2]*.1
    const grano = (azar()+azar()-1)*min(10,l*.12)
    rgba[i+3]=limitar((base[i+3]-36)*1.29)
    if (!rgba[i+3]) continue
    let detalle = 0
    for(const d of vecinos) {
      const luz = base[i+d]*.25+base[i+d+1]*.65+base[i+d+2]*.1
      detalle += (l-luz)*base[i+d+3]/255
    }
    const brillo=max(-19,min(24,detalle*.060))
    for(let k=0;k<3;k++) rgba[i+k]=limitar((base[i+k]-75)*1.075+75+grano+brillo)
  }
  const png=await sharp(rgba,{raw:{width:ancho,height:alto,channels:4}})
    .withMetadata({density:96}).png().toBuffer()
  return [png,ax,ay]
}

module.exports = {edificio,dimensiones,girosMixtos}
