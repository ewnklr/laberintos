'use strict'

const {PI,cos,sin,abs,hypot,floor,max,min}=Math
const vuelta=2*PI
const fr=x=>x-floor(x)
const grano=(x,y)=>fr(sin(floor(x)*73+floor(y)*991)*6834.173)
const color=(c,k=1,b=0)=>[(c>>16)*k,(c>>8&255)*k,(c&255)*k,b]
const liso=(c,b)=>()=>color(c,1,b)
const madera=c=>(u,v)=>color(c,.86+.18*grano(u/4,v*2)+.13*grano(u/10,v*3)+.06*sin(4*v+u*.3))
const miel=madera(0xd99345), roble=madera(0x955124), nogal=madera(0x60301c)
const hierro=liso(0x342324,30), laton=liso(0xffb435,108), sombra=liso(0x24141a)
const piedra=(u,v)=>{
  const y=v/2.75,x=u/5.4+.47*(floor(y)%2)
  const k=.82+.31*grano(x,y)+.16*grano(u*1.6,v*1.6)
  return color(0xd9bc91,k*(fr(x)<.07||fr(y)<.13 ? .53:fr(x)>.88||fr(y)>.76?1.18:1))
}
const teja=(u,v)=>{
  const x=u/3.3,y=v/2.55
  const k=(.79+.34*grano(x,y)+.22*sin(fr(x)*PI))*(fr(x)<.11||fr(y)<.16 ? .43:fr(y)<.41?1.37:1)
  return color(0xc35224,k,21)
}

function modelo(){
  const caras=[]
  let semilla=9207
  const azar=()=>((semilla=(Math.imul(semilla,1664525)+1013904223)>>>0)/4294967296)
  const uv=([x,y,z],u=0,v=0)=>[x,y,max(0,z),u,v]
  const suma=([x,y,z],[a,b,c],f=1)=>[x+a*f,y+b*f,z+c*f]
  const cruz=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
  const unidad=([x,y,z],d=hypot(x,y,z))=>[x/d,y/d,z/d]
  const arriba=[0,0,1]
  const triangulo=(a,b,c,material)=>caras.push({vertices:[a,b,c],material})
  function cara(a,b,c,d,m){
    triangulo(a,b,c,m)
    triangulo(a,c,d,m)
  }
  // Sección rectangular normal al tramo. La veta recorre la viga entera.
  function viga(a,b,w,m=roble,h=w){
    const delta=suma(b,a,-1), l=hypot(...delta), eje=unidad(delta)
    const i=unidad(cruz(eje,abs(eje[2])>.999?[0,1,0]:arriba)), j=cruz(eje,i)
    const lado=(p,u,v)=>suma(suma(p,i,u*w/2),j,v*h/2)
    const perfil=[[-1,-1],[1,-1],[1,1],[-1,1]]
    for(const p of [a,b])cara(...perfil.map(([u,v])=>uv(lado(p,u,v),u*w,v*h)),m)
    for(let n=0;n<4;n++){
      const u=perfil[n],v=perfil[(n+1)%4],s=n%2?h:w
      cara(uv(lado(a,...u)),uv(lado(b,...u),l),uv(lado(b,...v),l,s),uv(lado(a,...v),0,s),m)
    }
  }
  // Torneado de un perfil (altura, radio) en torno al eje del objeto.
  function torno(o,perfil,m,n=32,eje=arriba){
    const i=unidad(cruz(eje,[1,0,0])), j=cruz(i,eje)
    for(let f=1;f<perfil.length;f++){
      const [z,r]=perfil[f-1],[Z,R]=perfil[f]
      const p=(k,h,d)=>{
        const a=vuelta*k/n
        return uv(suma(suma(suma(o,eje,h),i,d*cos(a)),j,d*sin(a)),a*max(r,R),h)
      }
      for(let k=0;k<n;k++){
        if(r)triangulo(p(k,z,r),p(k+1,z,r),p(k+1,Z,R),m)
        if(R)triangulo(p(k,z,r),p(k+1,Z,R),p(k,Z,R),m)
      }
    }
  }
  // El eje de la puerta cruza el origen en la escalera. La planta se
  // mantiene fija en el plano del mapa para las dos elevaciones.
  const centro=[8,-28,0]
  const radial=(a,r,z,t=0)=>[centro[0]+r*sin(a)+t*cos(a),centro[1]+r*cos(a)-t*sin(a),z]
  const radio=z=>21-z*.12
  function vano(a,z,r,h,puerta=false){
    const p=(x,y,d=0)=>uv(radial(a,radio(z+y)+.22+d,z+y,x),x,y)
    const tabla=(u,v)=>{
      if(!puerta)return sombra()
      if(abs(u)<.43||fr(u/1.7)<.12)return color(0x321a17)
      return color(0x9a5225,.72+.28*grano(u/1.7,1)+.18*grano(u*2,v/4))
    }
    const arco=(i,R,d)=>p(R*cos(i*PI/12),h+R*sin(i*PI/12),d)
    const w=puerta?2.2:1.14
    cara(p(-r,0),p(r,0),p(r,h),p(-r,h),tabla)
    for(let i=0;i<12;i++){
      const b=i+1, R=r+w+(puerta&&(i===5||i===6) ? .66:0)
      triangulo(p(0,h),arco(i,r,0),arco(b,r,0),tabla)
      cara(arco(i,r,0),arco(b,r,0),arco(b,r,1.6),arco(i,r,1.6),nogal)
      cara(arco(i,r,1.6),arco(b,r,1.6),arco(b,R,1.6),arco(i,R,1.6),
        puerta?liso([0xb48b5b,0xe5bf87,0xffd78c,0xd29a57][i%4]):roble)
      cara(arco(i,R,-1.8),arco(b,R,-1.8),arco(b,R,1.6),arco(i,R,1.6),piedra)
    }
    for(const s of [-1,1]){
      const x=s*(r+w/2)
      viga(p(x,0,.66),p(x,h,.66),w,puerta?piedra:roble)
      if(puerta){
        for(const v of [3,9])viga(p(s*.85,v,.48),p(s*r,v,.48),.86,hierro)
        viga(p(s*.97,5,.52),p(s*.97,6,.52),.97,laton)
      }
    }
    if(!puerta){
      viga(p(0,0,.48),p(0,h+r,.48),.72,miel)
      viga(p(-r,h-1,.48),p(r,h-1,.48),.76,miel)
    }
    viga(p(-r-w,-.35,1.1),p(r+w,-.35,1.1),2.45,puerta?piedra:miel,1.25)
  }
  function torre(){
    torno(centro,[[0,21],[62,radio(62)]],piedra,56)
    torno(centro,[[0,22],[4.3,21.6],[5.4,20]],piedra,56)
    const entrada=Math.atan2(-centro[0],-centro[1])
    vano(entrada,2.9,4.95,10.1,true)
    for(let n=0;n<4;n++){
      const z=n*.7+.44,d=31.5-n*3
      viga(radial(entrada,d,z/2,-7.25),radial(entrada,d,z/2,7.25),3.1,piedra,z)
      viga(radial(entrada,d+1.38,z,-7.25),radial(entrada,d+1.38,z,7.25),.64,liso(0xf8d49f))
    }
    for(const a of [-1.11,.77])vano(a,11,2.12,4)
    for(const a of [-.76,.2,1.14])vano(a,27,2.12,5)
    torno(centro,[[20,18.6],[20,19.6],[21.3,19.5],[21.3,18]],roble,48)
    torno(centro,[[21.3,19.3],[21.9,19.3],[21.9,18]],miel,48)
    // Pasarela circular sostenida por tornapuntas de roble.
    torno(centro,[[40,16],[40,22.3],[41.8,22.3],[41.8,15]],roble,48)
    torno(centro,[[41.65,22.53],[42.4,22.53],[42.4,15]],miel,48)
    for(let k=0;k<18;k++){
      const a=k*vuelta/18,b=(k+1)*vuelta/18
      viga(radial(a,16,34),radial(a,21.4,40),1.65,roble)
      viga(radial(a,21.5,42),radial(a,21.5,48.7),1.24,roble)
      for(const z of [44.6,48.2])viga(radial(a,21.5,z),radial(b,21.5,z),1.15,z<45?roble:miel)
    }
    for(const a of [-1,0,1])vano(a,47,2.1,5.4)
    torno(centro,[[58,14],[59,16.8],[62,16.8],[62,14]],nogal,48)
    for(let i=0;i<24;i++){
      const a=i*vuelta/24
      viga(radial(a,14.7,57.5),radial(a,18,62),1.64,miel)
    }
    torno(centro,[[61.6,14],[61.6,20.5],[63,20.5]],roble,48)
    torno(centro,[[63,20.5],[64,20.5]],miel,48)
    torno(centro,[[64,21],[67,17],[72,13.9],[84,4.27],[88,1]],teja,64)
    torno(centro,[[86,2.18],[88,.82],[89.5,1.64],[91,1],[92,0]],laton,16)
  }
  function aspas(){
    // Eje inclinado hacia el cielo. Cada paño se curva entre los dos
    // largueros y gira con sus costillas en el mismo plano del rotor.
    const t=13*PI/180, giro=.135
    const eje=[sin(giro)*cos(t),cos(giro)*cos(t),sin(t)]
    const buje=suma(suma(centro,arriba,72.55),eje,25.3)
    const horizontal=[cos(giro),-sin(giro),0], vertical=cruz(horizontal,eje)
    const lino=(u,v)=>{
      const borde=min(v,1-v), costura=fr(u/5)
      const k=.87+.12*grano(u*2,v*21)+.11*sin(v*PI*4)
      if(abs(v-.61)<.058)return color(0xa96129,k)
      if(borde<.04||costura<.055)return color(0xda9548,k)
      return color(0xf5dfad,k,5)
    }
    torno(buje,[[-27,3.7],[-3,3.2],[0,3.2]],nogal,24,eje)
    for(let i=0;i<4;i++){
      const a=(37+90*i)*PI/180
      const p=(u,v,d=0)=>{
        const h=u*sin(a)+v*cos(a)
        return suma(suma(suma(buje,horizontal,u*cos(a)-v*sin(a)),vertical,h),eje,d)
      }
      const ancho=u=>6.8+.12*u
      const vela=(u,v)=>uv(p(u,ancho(u)*v-1.85,.6+1.45*sin(v*PI)+.23*sin((u-14)*PI/5)),u,v)
      viga(p(0,0),p(50,0),2.82,roble)
      viga(p(6,0,1.3),p(50,0,1.3),1.14,miel)
      for(let j=0;j<14;j++)for(let k=0;k<6;k++){
        const u=14+j*2.5,v=k/6
        cara(vela(u,v),vela(u+2.5,v),vela(u+2.5,v+1/6),vela(u,v+1/6),lino)
      }
      for(const v of [0,1]){
        viga(p(13.2,ancho(13.2)*v-1.85,1),p(49.8,ancho(49.8)*v-1.85,1),1.32,roble)
      }
      for(let u=14;u<=49;u+=5){
        const pilar=v=>suma(vela(u,v),eje,.38)
        for(let j=0;j<4;j++)viga(pilar(j/4),pilar((j+1)/4),u===14||u===49?1.48:.86,roble)
      }
      for(const u of [7,10])viga(p(u,-1.4,1.85),p(u,1.4,1.85),1,hierro)
    }
    torno(buje,[[-2,5.7],[2.5,5.7],[2.5,0]],roble,28,eje)
    torno(buje,[[2.3,5.9],[3.8,5.6],[3.8,4.3],[4.7,4.2],[4.7,0]],hierro,28,eje)
    torno(buje,[[3.9,4.38],[4.6,4.3],[4.6,3.1]],miel,28,eje)
    torno(buje,[[4.5,2.5],[5.8,2.1],[6.4,1.2],[6.4,0]],laton,12,eje)
  }
  function trigal(){
    const angulo=.45
    const parcela=(u,v,h)=>[-51+u*cos(angulo)-v*sin(angulo),15-u*sin(angulo)-v*cos(angulo),h]
    const w=41,h=33
    const cerca=(p,l,n)=>{
      for(let j=0;j<n;j++){
        const a=l*j/n,b=l*(j+1)/n,z=9.7+azar()
        viga(p(a,0),p(a,z),2.43,roble)
        viga(p(a,z-.43),p(a,z+.09),2.28,miel)
        for(const r of [2.2,6.1])viga(p(a,r),p(b,r+.3),1.73,miel)
        if(j%3===1)viga(p(a,2),p(b,6.1),1.4,roble)
      }
    }
    cerca((u,z)=>parcela(u,0,z),w,4)
    cerca((v,z)=>parcela(w,v,z),h,3)
    cerca((u,z)=>parcela(w-u,h,z),w,4)
    cerca((v,z)=>parcela(0,h-v,z),h,3)
    const tierra=liso(0x784019)
    cara(uv(parcela(0,0,0)),uv(parcela(0,h,0)),uv(parcela(w,h,0)),uv(parcela(w,0,0)),tierra)
    // Hileras de espigas. El viento dobla las puntas hacia el este.
    for(let i=0;i<19;i++)for(let j=0;j<28;j++){
      const u=2+i*2+azar(),v=1.5+j*1.1+azar()*.7
      const onda=cos(i*PI/2+v*.069)+.34*sin(u*.61+v*.31)
      const z=10.2+onda*.9+azar()*1.45
      const x=.6+azar()*.85, p=(a,k,d=0)=>uv(parcela(u+a+x*k*k,v+d,z*k),a,k)
      const tallo=liso([0xa86316,0xb4741c,0xd28c1b][floor(azar()*3)])
      const tono=.95+.103*onda+azar()*.143
      const espiga=()=>color(0xdf9f24,tono)
      cara(p(-1.19,0),p(1.19,0),p(.94,.79),p(-.94,.79),tallo)
      cara(p(0,0,-.79),p(0,0,.79),p(0,.85,.81),p(0,.85,-.81),tallo)
      for(let k=0;k<4;k++){
        const a=k*PI/2,b=(k+1)*PI/2
        const punta=t=>p(cos(t)*.95,.82,.96*sin(t))
        triangulo(p(0,.54),punta(a),punta(b),espiga)
        triangulo(punta(a),punta(b),p(.43,1),espiga)
      }
    }
  }
  function cobertizo(){
    // El faldón lateral protege los sacos y descarga en tres pies
    // derechos. La cumbrera se embute en la base de la torre.
    const a=.32
    const p=(u,v,z)=>[22+u*cos(a)+v*sin(a),-2+u*sin(a)-v*cos(a),z]
    const tablones=(u,v)=>color(0x764126,fr(u/2.67)<.13 ? .45:.78+.29*grano(u/2.67,v/7))
    const tejuela=(u,v)=>{
      const x=u/3.63+(floor(v/3.5)%2)*.42,y=v/3.5
      return color(0x99572b,(.71+.48*grano(x,y))*
        (fr(x)<.09||fr(y)<.17 ? .47:fr(x)>.91||fr(y)>.75?1.37:1))
    }
    for(const v of [0,17]){
      const q=(u,z)=>uv(p(u,v,z),u,z)
      if(v)cara(q(-1,0),q(28,0),q(28,14),q(-1,23),tablones)
      viga(p(-2,v,21),p(29,v,12),2.2,roble)
      viga(p(0,v,11),p(28,v,11),1.7,roble)
      for(const u of [0,14,27]){
        const z=21-u*.29
        viga(p(u,v,0),p(u,v,z),1.79,roble)
        viga(p(u,v,0),p(u,v,2.7),2.55,piedra)
        if(u>0)viga(p(u,v,7),p(u-4,v,11.5),1.46,miel)
      }
    }
    for(const z of [4,10])viga(p(27,0,z),p(27,18,z),1.75,roble)
    viga(p(27,9,0),p(27,9,13),1.8,roble)
    const agua=(u,v)=>uv(p(u,v,23-u*.305),v,u)
    cara(agua(-3,-2),agua(31,-2),agua(31,20),agua(-3,20),tejuela)
    for(const v of [-2,20])viga(agua(-3,v),agua(31,v),1.45,miel)
    viga(agua(31,-2),agua(31,20),1.9,roble)
    for(const u of [1,8,15,22,29])viga(p(u,-2,21.7-u*.305),p(u,18,21.7-u*.305),1.73,nogal)
    // Sacos fruncidos y atados al cuello.
    for(const [u,v] of [[5,6],[11,6],[5,-1],[10,-3],[22,6],[22,12],[17,-2]]){
      const pos=p(u,v,0), tela=liso(azar()<.5?0xc59b58:0xe7bd74)
      torno(pos,[[0,2.45],[1.7,3.39],[5,3.11],[8,1.05],[9.34,1.85],[9.34,0]],tela,11)
      torno(pos,[[7.24,1.77],[8.16,1.56]],nogal,11)
    }
    for(const i of [0,1]){
      const pos=p(28-i*5,-4.5-i*1.4,0)
      torno(pos,[[0,2.6],[3.8,3.1],[7.4,2.6],[7.4,0]],miel,12)
      for(const z of [1.2,5.55])torno(pos,[[z,3.07],[z+.94,3.07]],hierro,12)
      torno(pos,[[7.35,2.75],[7.83,2.75],[7.83,2.24]],nogal,12)
    }
  }
  function mata(x,y,d){
    const hojas=[0x456017,0x697b19,0x97a324,0x7d920f,0xb6ab19,0x365317]
    for(let j=0;j<26;j++){
      const a=azar()*vuelta,r=azar(), k=.61+azar()*.83
      const h=d*(.39+.6*(1-r))+.42
      const base=[x+d*r*cos(a),y+d*r*sin(a),0]
      torno(base,[[0,.37],[h*.64,k],[h,.57*k],[h+.5,0]],liso(hojas[floor(azar()*hojas.length)]),5)
    }
  }
  function pie(){
    for(const [x,y,r] of [[-11,-2,3],[-39,14,2.84],[-47,16,2.82],[-64,-8,2.53],
      [-54,-30,4],[14,-4,3.4],[55,2,3.7],[60,-10,4.1],[58,-15,3.2],[50,12,2.8]])mata(x,y,r)
    viga([-7,-9,0],[-7,-9,13.5],1.34,nogal)
    viga([-7,-9,13.5],[-4,-9,13.5],1.21,miel)
    torno([-4.8,-9,0],[[9.1,1.05],[12.1,1.5]],liso(0xffbf41,90),6)
    torno([-4.8,-9,0],[[8.8,1.3],[9.7,1.35],[9.7,0],[12,0],[12,1.8],[13.65,.41]],hierro,6)
  }
  torre()
  aspas()
  trigal()
  cobertizo()
  pie()
  return caras
}
module.exports={modelo}
