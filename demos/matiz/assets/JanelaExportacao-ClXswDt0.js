import{F as e,I as t,V as n,ft as r,g as i,h,mt as o,t as s,ut as c}from"./jsx-runtime-bX-iB6lq.js";import{t as l}from"./Botao-QqmF9psx.js";import{t as u}from"./copiar-VceKG1iP.js";import{t as d}from"./Dialogo-CAZpDLy_.js";var f=o(r(),1),p={grade:`_grade_gi61t_1`,formatos:`_formatos_gi61t_6`,p3:`_p3_gi61t_19`,saida:`_saida_gi61t_28`,barra:`_barra_gi61t_33`,mono:`_mono_gi61t_39`,explica:`_explica_gi61t_42`,codigo:`_codigo_gi61t_50`},m=[`claro`,`escuro`];function a(e){let t=m.some(t=>n.some(n=>e[t][n].ref.startsWith(`secundaria.`)));return c.filter(n=>n!==`secundaria`||!e.derivadas.includes(`secundaria`)||t).map(t=>e.escalas[t])}var g=e=>{if(e===`branco`||e===`preto`)return null;let[t,n]=e.split(`.`);return[t,Number(n)]},_=e=>`${e.replace(/[\r\n]+/g,` `).replaceAll(`*/`,`* /`)||`Paleta`}. Gerado pelo Matiz.`,v=(e,t=`  `)=>e.map(e=>t+e).join(`
`);function y(e,t){let r=r=>[`color-scheme: ${r===`claro`?`light`:`dark`};`,...n.map(n=>{let i=g(e[r][n].ref);return`--${n}: ${i?`var(${t(...i)})`:e[r][n].hex};`})];return`:root {
${v(r(`claro`))}
}

/* Tema escuro: pela preferência do sistema ou com data-tema="escuro" no <html>. */
@media (prefers-color-scheme: dark) {
  :root:not([data-tema='claro']) {
${v(r(`escuro`),`    `)}
  }
}
:root[data-tema='escuro'] {
${v(r(`escuro`))}
}
`}function b(e,t){let n=a(e).flatMap(e=>e.tons.filter(e=>e.foraSrgb).map(n=>`${t(e.papel,n.tom)}: ${n.p3};`));return n.length===0?``:`
/* Tons mais saturados em telas Display P3. O contraste foi conferido na versão sRGB. */
@media (color-gamut: p3) {
  :root {
${v(n,`    `)}
  }
}
`}var x=e=>`${JSON.stringify(e,null,2)}
`,S=e=>Math.round(e*1e4)/1e4,C=[{id:`css`,nome:`Variáveis CSS`,arquivo:`tokens.css`,mime:`text/css`,explica:`Tons e tokens, com tema claro e escuro.`,gerar:function(e,t,{p3:n}){let r=(e,t)=>`--${e}-${t}`,i=a(t).flatMap(e=>e.tons.map(t=>`${r(e.papel,t.tom)}: ${t.hex};`));return`/* ${_(e)} */

:root {
${v(i)}
}

${y(t,r)}${n?b(t,r):``}`}},{id:`tailwind`,nome:`Tailwind CSS`,arquivo:`tema.tailwind.css`,mime:`text/css`,explica:`Tema do Tailwind 4, configurado em CSS.`,gerar:function(e,t,{p3:r}){let i=(e,t)=>`--color-${e}-${t}`,h=a(t).flatMap(e=>e.tons.map(t=>`${i(e.papel,t.tom)}: ${t.hex};`));return`/* ${_(e)}
   Tailwind CSS 4: importe depois de @import 'tailwindcss'.
   Uso: bg-primaria-500, text-texto-principal, border-borda. */

@theme static {
${v(h)}
}

${y(t,i)}
@theme inline {
${v(n.map(e=>`--color-${e}: var(--${e});`))}
}
${r?b(t,i):``}`}},{id:`dtcg`,nome:`W3C Design Tokens`,arquivo:`tokens.json`,mime:`application/json`,explica:`Formato do Design Tokens Community Group, versão 2025.10.`,gerar:function(e,t){let r=(e,t)=>({colorSpace:`srgb`,components:t.map(e=>S(e/255)),alpha:1,hex:e.toLowerCase()}),i=e=>Object.fromEntries(n.map(n=>{let{ref:i,hex:h,rgb:o}=t[e][n],s=g(i);return[n,{$value:s?`{cor.${s[0]}.${s[1]}}`:r(h,o)}]}));return x({$description:_(e),cor:{$type:`color`,...Object.fromEntries(a(t).map(e=>[e.papel,Object.fromEntries(e.tons.map(e=>[e.tom,{$value:r(e.hex,e.rgb)}]))]))},tema:{$type:`color`,claro:i(`claro`),escuro:i(`escuro`)}})}},{id:`figma`,nome:`Variáveis do Figma`,arquivo:`figma-variaveis.json`,mime:`application/json`,explica:`Coleções e modos no formato da API de variáveis do Figma. A importação precisa de um plugin ou da API.`,gerar:function(e,t){let r=e=>({r:S(e[0]/255),g:S(e[1]/255),b:S(e[2]/255),a:1}),i=a(t),h=(e,t,n)=>({action:`CREATE`,id:e,name:t,variableCollectionId:n,resolvedType:`COLOR`});return x({variableCollections:[{action:`CREATE`,id:`cores`,name:`Cores`,initialModeId:`cores-padrao`},{action:`CREATE`,id:`tokens`,name:`Tokens`,initialModeId:`claro`}],variableModes:[{action:`UPDATE`,id:`cores-padrao`,name:`Padrão`,variableCollectionId:`cores`},{action:`UPDATE`,id:`claro`,name:`Claro`,variableCollectionId:`tokens`},{action:`CREATE`,id:`escuro`,name:`Escuro`,variableCollectionId:`tokens`}],variables:[...i.flatMap(e=>e.tons.map(t=>h(`${e.papel}-${t.tom}`,`${e.papel}/${t.tom}`,`cores`))),...n.map(e=>h(`token-${e}`,e,`tokens`))],variableModeValues:[...i.flatMap(e=>e.tons.map(t=>({variableId:`${e.papel}-${t.tom}`,modeId:`cores-padrao`,value:r(t.rgb)}))),...m.flatMap(e=>n.map(n=>{let{ref:i,rgb:h}=t[e][n],o=g(i);return{variableId:`token-${n}`,modeId:e,value:o?{type:`VARIABLE_ALIAS`,id:o.join(`-`)}:r(h)}}))]})}},{id:`scss`,nome:`SCSS`,arquivo:`_tokens.scss`,mime:`text/x-scss`,explica:`Variáveis, mapas por tema e um mixin.`,gerar:function(e,t){let r=a(t).flatMap(e=>e.tons.map(t=>`$${e.papel}-${t.tom}: ${t.hex};`)),i=e=>`$tema-${e}: (
${v(n.map(n=>{let r=g(t[e][n].ref);return`'${n}': ${r?`$${r.join(`-`)}`:t[e][n].hex},`}))}
);`;return`// ${_(e)}
@use 'sass:map';

${r.join(`
`)}

${i(`claro`)}

${i(`escuro`)}

/// Cor de um token: color: token('texto-principal');
@function token($nome, $tema: $tema-claro) {
  @if not map.has-key($tema, $nome) {
    @error 'Token desconhecido: #{$nome}';
  }
  @return map.get($tema, $nome);
}

/// Publica os tokens como variáveis CSS: :root { @include tokens($tema-claro); }
@mixin tokens($tema) {
  @each $nome, $cor in $tema {
    --#{$nome}: #{$cor};
  }
}
`}},{id:`ts`,nome:`TypeScript`,arquivo:`tokens.ts`,mime:`text/typescript`,explica:`Objetos constantes com os nomes tipados.`,gerar:function(e,t){let r=a(t).map(e=>`  ${e.papel}: {
${v(e.tons.map(e=>`${e.tom}: '${e.hex}',`),`    `)}
  },`);return`/* ${_(e)} */

export const cores = {
${r.join(`
`)}
} as const;

export const temas = {
${m.map(e=>`  ${e}: {
${v(n.map(n=>{let r=g(t[e][n].ref);return`${n.includes(`-`)?`'${n}'`:n}: ${r?`cores.${r[0]}[${r[1]}]`:`'${t[e][n].hex}'`},`}),`    `)}
  },`).join(`
`)}
} as const;

export type Papel = keyof typeof cores;
export type Tom = keyof (typeof cores)['primaria'];
export type Tema = keyof typeof temas;
export type Token = keyof (typeof temas)['claro'];

/** Valor de um token no tema pedido. */
export const token = (nome: Token, tema: Tema = 'claro'): string => temas[tema][nome];
`}}],w=s();function T({aoFechar:n}){let r=h(e=>e.atual.nome),o=i(e=>e),[s,c]=f.useState(`css`),[m,a]=f.useState(!1),g=C.find(e=>e.id===s),_=g.gerar(r,o,{p3:m}),v=async()=>{await u(_)?e(`${g.nome}: copiado`):t(`O navegador bloqueou a cópia. Selecione o texto ou baixe o arquivo.`)};return w.jsx(d,{titulo:`Exportar`,largura:920,aoFechar:n,children:w.jsxs(`div`,{className:p.grade,children:[w.jsxs(`fieldset`,{className:p.formatos,children:[w.jsx(`legend`,{className:`so-leitor`,children:`Formato`}),C.map(e=>w.jsxs(`label`,{children:[w.jsx(`input`,{type:`radio`,name:`formato`,checked:e.id===s,onChange:()=>c(e.id)}),e.nome]},e.id))]}),w.jsxs(`div`,{className:p.saida,children:[w.jsxs(`div`,{className:p.barra,children:[w.jsx(`span`,{className:`mono`,children:g.arquivo}),w.jsx(l,{icone:`copiar`,onClick:()=>void v(),children:`Copiar`}),w.jsx(l,{variante:`principal`,icone:`baixar`,onClick:()=>function(e,t,n){let r=URL.createObjectURL(new Blob([e],{type:n})),i=document.createElement(`a`);i.href=r,i.download=t,i.click(),setTimeout(()=>URL.revokeObjectURL(r),1e3)}(_,g.arquivo,g.mime),children:`Baixar`})]}),w.jsx(`p`,{className:p.explica,children:g.explica}),(s===`css`||s===`tailwind`)&&w.jsxs(`label`,{className:p.p3,children:[w.jsx(`input`,{type:`checkbox`,checked:m,onChange:e=>a(e.target.checked)}),`Incluir a versão Display P3 dos tons que não cabem em sRGB`]}),w.jsx(`pre`,{className:`mono ${p.codigo}`,tabIndex:0,role:`region`,"aria-label":`Código gerado`,children:_})]})]})})}export{T as default};