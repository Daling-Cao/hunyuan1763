/* Hunyuan Wenmiao original-site integration. Other buildings are unchanged. */
(()=>{'use strict';
const base=new URL('.',document.currentScript.src),revision='047634370011';let localData;
async function resolve(id,fallback){
 if(id!=='wenmiao'||new URLSearchParams(location.search).get('noglb'))return fallback;
 if(location.protocol!=='file:')return new URL('wenmiao-site-047634370011.glb',base).href;
 if(!localData)localData=new Promise((ok,fail)=>{
  const script=document.createElement('script');script.src=new URL('wenmiao-site-047634370011.embedded.js',base).href;
  script.onload=()=>window.__HUNYUAN_WENMIAO_DATA_URL?ok(window.__HUNYUAN_WENMIAO_DATA_URL):fail(new Error('文庙精修模型数据为空'));
  script.onerror=()=>fail(new Error('文庙精修模型文件未能读取'));document.head.appendChild(script);
 });return localData;
}
window.__hunyuanLoadModel=async(id,load,fallback)=>{
 const url=await resolve(id,fallback),result=await load(url);
 if(id==='wenmiao'&&!new URLSearchParams(location.search).get('noglb')){
  if(result.source!=='glb')throw new Error('文庙精修模型加载失败，未使用旧版现场生成模型');
  window.__hunyuanWenmiaoLoaded={revision,source:'glb',mode:location.protocol==='file:'?'embedded':'http'};
 }
 return result;
};window.__hunyuanWenmiaoRevision=revision;
})();
