import { memo, useState } from "react";
import type { ChapterMeta, Paragraph } from "./types";
import "./dante.css";

const realms = ["Inferno", "Purgatorio", "Paradiso"];
// First canto at each stop, in continuous reading order.
const stops: [number,string][][] = [
  [[1,"Dark wood"],[3,"Vestibule"],[4,"I · Limbo"],[5,"II · Lust"],[6,"III · Gluttony"],[7,"IV · Avarice"],[8,"V · Wrath"],[10,"VI · Heresy"],[12,"VII · Violence"],[18,"VIII · Fraud"],[32,"IX · Treachery"]],
  [[35,"Shore"],[37,"Ante-Purgatory"],[43,"Gate"],[44,"I · Pride"],[47,"II · Envy"],[49,"III · Wrath"],[52,"IV · Sloth"],[53,"V · Avarice"],[56,"VI · Gluttony"],[59,"VII · Lust"],[62,"Eden"]],
  [[68,"Sphere of fire"],[69,"I · Moon"],[73,"II · Mercury"],[75,"III · Venus"],[77,"IV · Sun"],[81,"V · Mars"],[85,"VI · Jupiter"],[88,"VII · Saturn"],[90,"VIII · Fixed stars"],[95,"IX · First Moved"],[97,"Empyrean"]],
];
const passages: Record<number,string> = {
  7:"Styx", 8:"Gates of Dis",9:"City of Dis",17:"Descent to Malebolge",
  18:"Trenches 1–2",19:"Trench 3",20:"Trench 4",21:"Trench 5",22:"Trench 5",
  23:"Trench 6",24:"Trench 7",25:"Trench 7",26:"Trench 8",27:"Trench 8",
  28:"Trench 9",29:"Trench 10",30:"Trench 10",31:"Well of giants",
  32:"Caina and Antenora",33:"Antenora and Ptolomaea",34:"Judecca",
  49:"Stair from envy",51:"Stair to sloth",53:"Ascent from sloth",56:"Ascent from avarice",
  59:"Ascent from gluttony",61:"Stair to Eden",72:"Ascent to Mercury",89:"Ascent to the fixed stars",94:"Ascent to the First Moved",
};
function locate(order:number) {
  const realm = order<=34 ? 0 : order<=67 ? 1 : 2;
  const level = stops[realm].filter(([start])=>start<=order).length-1;
  return {realm, level, name: stops[realm][level][1]};
}
function guide(n:number) {
  if(n===1)return "Virgil joins the path";
  if(n<55)return "Virgil";
  if(n<64)return "Virgil and Statius";
  if(n<98)return "Beatrice";
  return "Bernard of Clairvaux";
}
export function DanteMap({flat,order=1,cover=false}:{flat:ChapterMeta[];order?:number;cover?:boolean}) {
  const here=locate(order);
  const [selected,setSelected]=useState(order);
  const {realm,level,name}=locate(selected);
  const levels=stops[realm];
  const start=levels[level][0];
  const end=levels[level+1]?.[0] ?? stops[realm+1]?.[0]?.[0] ?? 101;
  const map=<div className="dm">
    <div className="dm-tabs">{realms.map((r,i)=>
      <button key={r} aria-pressed={realm===i} onClick={()=>setSelected(i===here.realm?order:stops[i][0][0])}>{r}</button>)}</div>
    <div className="dm-chart">
      <svg viewBox="0 0 180 330" aria-hidden="true">
        {levels.map(([n,label],i)=>{
          const y=i*29+6, w=84-i*6.4;
          return <g key={n} className={i===level?"chosen":""} onClick={()=>setSelected(n)}>
            {realm===2 ? <circle cx="90" cy="165" r={7+i*7.9} fill="none" strokeWidth="7"/> :
              <g transform={realm===1?"translate(0 330) scale(1 -1)":undefined}>
                <path d={`M${90-w} ${y}h${w*2}l-6 26H${96-w}Z`}/>
                <ellipse cx="90" cy={y+2} rx={w} ry="4"/>
              </g>}
            <title>{label}</title>
          </g>
        })}
        {realm===2 && <text x="90" y="50" textAnchor="middle">✧</text>}
      </svg>
      <div className="dm-key" style={{flexDirection:realm===1?"column-reverse":"column"}}>
        {levels.map(([n,label],i)=><button key={n} aria-pressed={level===i} onClick={()=>setSelected(n)}>
          {here.realm===realm && i===here.level && <span aria-label="Reading position">◆ </span>}{label}
        </button>)}
      </div>
    </div>
    <div className="dm-list" aria-live="polite">
      <strong>{name}</strong>
      {flat.slice(start-1,end-1).map(c=><a key={c.file} href={`#/b/dante/c/${c.file}`} aria-current={order===c.order?"location":undefined}>
        {c.roman} · {c.title}{c.order===order?" ◆":""}
      </a>)}
    </div>
  </div>;
  if(cover)return <section className="dm-cover"><div className="overline">Explore the three realms</div>{map}</section>;
  const previous=locate(Math.max(1,order-1));
  return <div className="dm-location">
    <div>{here.name}{passages[order] && " · "+passages[order]}</div>
    <small>Guide · {guide(order)}{order>1 && <>　 From {previous.name}{previous.name===here.name?" · "+flat[order-2].roman:""}</>}</small>
    <details><summary>Journey map</summary>{map}</details>
  </div>;
}

export const DanteVerse=memo(function DanteVerse({lines}:{lines:Paragraph[]}) {
  return <div className="d-verse">{lines.map((p,i)=>
    <p key={p.id} data-pid={p.id} data-line={i+1} dangerouslySetInnerHTML={{__html:p.html}}/>
  )}</div>;
});
