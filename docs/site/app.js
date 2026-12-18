const samples = {
  hello: { port:8101, tool:'add', args:{a:7,b:5}, note:'A local JavaScript calculation illustrates the add tool. Change either number and preview again.' },
  basic: { port:8102, tool:'convert_temperature', args:{value:20,unit:'C'}, note:'A local calculation illustrates the conversion tool. The unit is the input scale: C or F, as in the Python tool.' },
  auth: { port:8103, tool:'whoami', args:{}, note:'A fixed protected-response fixture. No token is requested or sent here; real requests require the configured bearer token.' },
  features: { port:8104, tool:'text_stats', args:{text:'Good tools have clear contracts.'}, note:'A local calculation illustrates a structured text result. This preview accepts the text argument; run Python for the full tool surface.' },
  tasks: { port:8105, tool:'task_stats', args:{}, note:'A fixed empty-database fixture. No task database is read or modified by this page.' },
  gateway: { port:8106, tool:'gateway_stats', args:{}, note:'An illustrative empty-cache fixture. No forecast provider, cache, or rate limiter is contacted.' },
  knowledge: { port:8107, tool:'get_document', args:{slug:'demo-guide'}, note:'A fixed example document. This is not a search or a read from the actual SQLite knowledge base.' },
  workflow: { port:8108, tool:'get_workflow', args:{workflow_id:'demo-workflow'}, note:'An illustrative checkpoint snapshot. No workflow is created, executed, retried, or persisted.' },
  inventory: { port:8109, tool:'list_inventory', args:{limit:10}, note:'A fixed inventory fixture. No stock or reservation state is changed.' },
};
const select=document.querySelector('#server-example');
const editor=document.querySelector('#tool-arguments');
const request=document.querySelector('#rpc-request');
const response=document.querySelector('#rpc-response');
function number(value,name){if(typeof value!=='number'||!Number.isFinite(value))throw new Error(`${name} must be a finite JSON number`);return value;}
function resultFor(key,args){
  if(key==='hello'){const sum=number(args.a,'a')+number(args.b,'b');if(!Number.isFinite(sum))throw new Error('Sum must be finite');return {preview:true,result:sum};}
  if(key==='basic'){
    const value=number(args.value,'value');
    if(Math.abs(value)>1e100)throw new Error('Temperature must be within +/-1e100');
    const unit=String(args.unit||'').toUpperCase().trim();
    if(!['C','F'].includes(unit))throw new Error('unit must be C or F');
    return {preview:true,result:unit==='C'?{celsius:value,fahrenheit:value*9/5+32}:{celsius:(value-32)*5/9,fahrenheit:value}};
  }
  if(key==='features'){
    if(typeof args.text!=='string'||args.text.length>100000)throw new Error('text must be a string of at most 100000 characters');
    const words=args.text.trim()?args.text.trim().split(/\s+/u):[];
    return {preview:true,characters:Array.from(args.text).length,words:words.length,lines:args.text?args.text.split('\n').length:0,average_word_length:words.length?Math.round(words.reduce((sum,w)=>sum+Array.from(w).length,0)/words.length*100)/100:0};
  }
  if(key==='auth')return {preview:true,fixture:'protected response',content:'You reached the protected server — your bearer token was accepted.',actual_authentication_performed:false};
  if(key==='tasks')return {preview:true,fixture:'example task statistics',result:{total:0,open:0,done:0,open_by_priority:{},overdue:0}};
  if(key==='gateway')return {preview:true,fixture:'illustrative empty-cache statistics',result:{cache_entries:0,cache_ttl_seconds:300,rate_limit_per_minute:120}};
  if(key==='knowledge'){
    if(args.slug!=='demo-guide')return {preview:true,fixture:'no matching sample document',hint:'The only local fixture is demo-guide; run the actual server for other documents.'};
    return {preview:true,fixture:'example document',result:{slug:'demo-guide',title:'Your first MCP tool',body:'Discover the schema, validate the arguments, inspect the result.',version:1,updated_at:'2026-01-01T00:00:00+00:00'}};
  }
  if(key==='workflow')return {preview:true,fixture:'illustrative checkpoint',result:{id:args.workflow_id||'demo-workflow',request_key:'demo-run',state:'failed',created_at:'2026-01-01T00:00:00+00:00',steps:[{name:'sum',state:'completed',attempts:1,output:12,error:null},{name:'fail_once',state:'failed',attempts:1,output:null,error:'Example first-attempt failure'}]}};
  if(key==='inventory')return {preview:true,fixture:'example inventory',result:[{sku:'BOOK',available:10},{sku:'PEN',available:5}],mutations_performed:0};
}
function preview(){
  const sample=samples[select.value];
  document.querySelector('#server-port').textContent=`LOCAL :${sample.port}`;
  document.querySelector('#preview-explanation').textContent=sample.note;
  try{
    const args=JSON.parse(editor.value);
    if(!args||typeof args!=='object'||Array.isArray(args))throw new Error('Arguments must be a JSON object');
    request.textContent=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:sample.tool,arguments:args}},null,2);
    response.textContent=JSON.stringify(resultFor(select.value,args),null,2);
  }catch(error){request.textContent='The arguments must be valid JSON before a request can be previewed.';response.textContent=JSON.stringify({preview_error:error.message},null,2);}
}
select.addEventListener('change',()=>{editor.value=JSON.stringify(samples[select.value].args,null,2);preview();});
document.querySelector('#preview-call').addEventListener('click',preview);
document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent);button.textContent='Copied ✓';}catch{button.textContent='Select code to copy';}
}));
editor.value=JSON.stringify(samples.hello.args,null,2);preview();
