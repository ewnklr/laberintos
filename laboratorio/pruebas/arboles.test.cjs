'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {create}=require('../herramientas/arboles/botanica.cjs')
const tipos=require('../herramientas/arboles/tipos.json')

// El mapa y la sombra proyectan el mismo modelo desde direcciones distintas.
// Medir el volumen previo al recorte evita esconder errores bajo un sprite viejo.
function perfil(nube,grados){
  const angulo=grados*Math.PI/180
  const fondo=Math.sin(angulo), vertical=Math.cos(angulo)
  let arriba=-Infinity, abajo=Infinity, apoyo=false
  for(const {p:[x,y,z],rad,k} of nube){
    const v=z*vertical+y*fondo
    arriba=Math.max(arriba,v+rad)
    abajo=Math.min(abajo,v-rad)
    if(!k&&z<6&&Math.hypot(x,v)<=rad)apoyo=true
  }
  return {alto:arriba-abajo,apoyo}
}

test('Los veinte árboles mantienen el pie y su porte en ambas cámaras',()=>{
  const alturas={pino:[87,112],roble:[64,87],abedul:[53,77]}
  assert.deepEqual(Object.keys(tipos).sort(),'a1 a2 a3 a4 j1 j2 j3 j4 j5 j6 p1 p2 p3 p4 p5 r1 r2 r3 r4 r5'.split(' '))
  for(const [clave,tipo] of Object.entries(tipos)){
    const nube=create(...tipo)
    const [min,max]=clave.startsWith('j')?[35,53]:alturas[tipo[0]]
    for(const grados of [22,30]){
      const {alto,apoyo}=perfil(nube,grados)
      assert(apoyo,clave+' sin contacto en '+grados+'°')
      assert(alto>=min&&alto<=max,clave+' a '+grados+'° mide '+alto.toFixed(1))
    }
  }
})

test('Los pisos inferiores de las coníferas sobresalen por ambos lados de la guía',()=>{
  for(const [clave,tipo] of Object.entries(tipos)){
    if(tipo[0]!=='pino')continue
    const nube=create(...tipo)
    const alto=nube.reduce((h,{p,rad})=>Math.max(h,p[2]+rad),0)
    for(const lado of [-1,1]){
      let pie=0,punta=0
      for(const {p:[x,,z],k,rad} of nube){
        if(!k)continue
        if(z<alto*.38)pie=Math.max(pie,lado*x+rad)
        if(z>alto*.68)punta=Math.max(punta,lado*x+rad)
      }
      assert(punta>0&&pie>1.5*punta,clave+' pierde el perfil cónico en el lado '+lado)
    }
  }
})

test('Sembrar otra especie entre dos ejemplares no altera su geometría',()=>{
  const primero=create(...tipos.j2)
  const vecino=create(...tipos.j1)
  assert.notEqual(primero,vecino)
  const repetido=create(...tipos.j2)
  assert.equal(repetido.length,primero.length)
  for(let i=0;i<primero.length;i++)assert.deepEqual(repetido[i],primero[i])
})
