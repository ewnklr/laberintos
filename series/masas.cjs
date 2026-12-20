"use strict";
const sharp=require("sharp");
const path=require("node:path");
const assets=require("./bosque.json");
const points=require("./piezas.json");
const CELL=32,COLS=23,ROWS=15,W=COLS*CELL,H=ROWS*CELL;
// Cada pieza conserva 11 px transparentes a los cuatro lados.
const PADDING=11;
const catalog={...assets,...points};
const treeTypes=new Set(["flora.roble","flora.abedul","flora.pino"]);
const art=key=>path.join(__dirname,"../web/estudios",key+".png");
const surface={width:W,height:H,channels:4};
const empty={create:{...surface,background:"#0000"}};
const keys=family=>Object.keys(assets).filter(k=>assets[k].tipo==="bosque."+family).sort();
const crowns=keys("copa"),fronts=keys("frente"),bases=keys("sotobosque");

function cells(rows) {
  if (rows.length!==ROWS || rows.some(row=>row.length!==COLS || /[^.#]/.test(row))) throw Error("Huella fuera del plano");
  const has=(x,y)=>rows[y]?.[x]==="#";
  const result=[];
  for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++) {
    if (!has(x,y)) continue;
    const mask=Number(has(x,y-1))+2*has(x+1,y)+4*has(x,y+1)+8*has(x-1,y);
    result.push({x,y,mask});
  }
  return result;
}

// Reunir la siembra explícita y las zonas antes de elegir las siluetas.
// El apoyo aislado conserva el sprite solicitado, con su sombra individual.
function groupTrees(rows,objects) {
  const grid=rows.map(row=>[...row]);
  const planted=new Map();
  for (const obj of objects) {
    const [key,px,py]=obj;
    if (key!=="roble" && !treeTypes.has(points[key]?.tipo)) continue;
    const x=(px-16)/CELL, y=(py-16)/CELL;
    if (!Number.isInteger(x) || !Number.isInteger(y) || grid[y]?.[x]!==".")
      throw Error("Apoyo forestal fuera de centro u ocupado");
    grid[y][x]="#";
    planted.set(y*COLS+x,obj);
  }
  const merged=new Set();
  for (const {x,y,mask} of cells(grid.map(row=>row.join("")))) {
    const obj=planted.get(y*COLS+x);
    if (!obj) continue;
    if (mask) merged.add(obj);
    else grid[y][x]=".";
  }
  return {rows:grid.map(row=>row.join("")),objects:objects.filter(obj=>!merged.has(obj))};
}

function random(seed,x,y,layer) {
  let n=2166136261;
  for(const byte of Buffer.from(JSON.stringify(["bosque.1",String(seed),"apariencia",[x,y,layer].join("/")])))
    n=Math.imul(n^byte,16777619);
  n=Math.imul(n^(n>>>16),0x85ebca6b);
  n=Math.imul(n^(n>>>13),0xc2b2ae35);
  return ((n^(n>>>16))>>>0)/4294967296;
}

// La raíz queda dentro de la huella. En el perímetro se superponen piezas
// completas. Una mata baja sella el encuentro entre dos grupos de troncos.
function plan(rows,seed,passage) {
  const occupied=cells(rows);
  const layers=[];
  let lastFront;
  const has=(x,y)=>rows[y]?.[x]==="#";
  const lastKeys={};
  const [leftEdge,row,rightEdge]=passage || [];
  const frontsPlaced=[];
  for (const {x,y,mask} of occupied) {
    const roll=layer=>random(seed,x,y,layer);
    const px=x*CELL+16, py=y*CELL+16;
    const pick=(list,key)=>{
      let choices=list.filter(name=>lastKeys[key]!==name);
      if (key==="frente") {
        const nearby=frontsPlaced.filter(p=>py-p.y<=70 && Math.abs(px-p.x)<140);
        const distinct=choices.filter(name=>!nearby.some(p=>p.key===name));
        if (distinct.length) choices=distinct;
      }
      return lastKeys[key]=choices[Math.floor(roll(key)*choices.length)];
    };
    // Las copas de la orilla sur nacen por debajo del paso. Se dejan
    // tres columnas de margen para las piezas que sobresalen a los lados.
    const alongside=passage && x>=leftEdge-3 && x<=rightEdge+3;
    const add=(key,dx,dy,z)=>{
      let anchor=py+dy;
      const {apoyo:[,ay],tamano:[,height],tipo}=catalog[key];
      if (alongside && y>row) {
        const limit=(row+1)*CELL+ay-PADDING;
        if (anchor<limit && tipo!=="bosque.copa") return;
        anchor=Math.max(anchor,limit+Math.floor(roll("borde")*7));
      } else if (alongside && y<row) {
        anchor=Math.min(anchor,row*CELL-height+ay+PADDING);
      }
      layers.push({key,x:px+dx,y:anchor,z});
    };
    if (!mask) {add(pick(["pino","roble-ancho","abedul"],"aislado"),0,0,py);continue;}
    // Una conexión corta entre dos frentes conserva los perfiles vecinos.
    if (mask===5) {
      add(pick(fronts,"puente"),0,8,py+16);
      add(pick(crowns,"union"),0,10,py+17);
      continue;
    }
    const left=!!(mask&8),right=!!(mask&2),up=!!(mask&1),down=!!(mask&4);
    const inset=left===right ? 0 : (right ? 1:-1)*17;
    const dx=Math.floor(roll("x")*13)-6,dy=Math.floor(roll("y")*13)-6;
    const north=(!up || !has(x,y-2));
    if (!up && (x+y)%3===0) {
      add(pick(["pino","roble-ancho","abedul"],"alto"),0,0,py-80);
    }
    if ((down || north) && (!left || !right || !up || !down || (x+y)%2===0)) {
      add(pick(crowns,"interior"),inset+dx,(down?-20:-35)+dy,py-15);
    }
    if (!down) {
      if (!lastFront || lastFront.y!==y || px+inset-lastFront.x>90) {
        const key=pick(fronts,"frente");
        add(key,inset+dx,dy+2,py);
        lastFront={x:px+inset+dx,y};
        frontsPlaced.push({key,x:px+inset+dx,y:py});
      }
      if (roll("herbacea")>.15 || !left || !right)
        add(pick(bases,"base"),dx,dy+10,py+15);
    } else if (!left || !right) {
      add(pick(bases,"lateral"),dx-Math.round(inset/1.7),dy+4,py+2);
    }
  }
  return layers.sort((a,b)=>a.z-b.z||a.x-b.x);
}

async function cut(key,x,y) {
  const {apoyo:[ax,ay],tamano:[w,h]}=catalog[key];
  const left=x-ax,top=y-ay;
  if (left>=0 && top>=0 && left+w<=W && top+h<=H) return {input:art(key),left,top};
  const width=Math.min(W,left+w)-Math.max(0,left),height=Math.min(H,top+h)-Math.max(0,top);
  if (width<=0 || height<=0) return null;
  const input=await sharp(art(key)).extract({left:Math.max(0,-left),top:Math.max(0,-top),width,height}).png().toBuffer();
  return {input,left:Math.max(0,left),top:Math.max(0,top)};
}

async function forest(rows,{semilla,sombra,contacto},passage) {
  const occupied=cells(rows);
  const layers=plan(rows,semilla,passage);
  const parts=await Promise.all(layers.map(({key,x,y})=>cut(key,x,y)));
  const texture=await sharp(empty).composite(parts.filter(Boolean)).raw().toBuffer();
  const map=Buffer.alloc(W*H);
  for(const {x,y} of occupied) {
    for(let j=0;j<32;j++)map.fill(255,(y*32+j)*W+x*32,(y*32+j)*W+x*32+32);
  }
  const raw={width:W,height:H,channels:1};
  const blur=async sigma=>sharp(map,{raw}).blur(sigma).greyscale().raw().toBuffer();
  const soft=await blur(9);
  const edge=await blur(5);
  const color=Buffer.alloc(W*H*4);
  const seed=semilla|0;
  // El volumen puede sobresalir más por arriba que por la base. La sombra
  // de contacto, en cambio, nace de una máscara de suelo continua.
  const allowed=Buffer.alloc(W*H);
  for (const {x,y} of occupied) {
    const center=x*32+16, foot=y*32+16;
    for(let row=Math.max(0,foot-144);row<=Math.min(H-1,foot+13);row++){
      const reach=Math.round(row>foot?32:Math.min(77,37+(foot-row)*.7));
      allowed.fill(255,row*W+Math.max(0,center-reach),row*W+Math.min(W,center+reach));
    }
  }

  for(let i=0;i<W*H;i++) {
    const x=i%W,y=Math.floor(i/W),p=i*4;
    let n=Math.imul(x+seed,1851936439)^Math.imul(y,1334694977);
    n=Math.imul(n^(n>>>15),1597334677);
    const noise=(n>>>24)-128;
    const wav=22*Math.sin(x*.36+y*.24)+25*Math.sin(y*.55-x*.09)+noise*.4;
    const edgeAlpha=allowed[i] ? 1 : Math.max(0,Math.min(1,(soft[i]+wav-65)/115));
    const coverage=texture[p+3]/255;
    const leaf=coverage*edgeAlpha;
    const ground=Math.min(1,edge[i]/230)*contacto;
    const shade=soft[i]/255*sombra;
    const a=leaf+(1-leaf)*Math.max(ground,shade);
    if (!a) continue;
    for(let ch=0;ch<3;ch++)color[p+ch]=Math.max(0,Math.min(255,Math.round(
      (texture[p+ch]*leaf+([31,41,13][ch]+noise*.08)*(a-leaf))/a)));
    color[p+3]=Math.round(255*a);
  }
  return sharp(color,{raw:surface}).png().toBuffer();
}
module.exports={forest,cells,plan,groupTrees};
