import { readAnswer } from "../src/features/assistant/server/answer";
import {test,expect} from 'bun:test'
import {ask} from '../src/features/assistant/server/ask'
test('Local Gemini request, guide selection and rejection cases',async()=>{
 const original=globalThis.fetch, key=process.env.GEMINI_API_KEY
 const request=(origin='http://localhost:3000',question='How do I use a database model?')=>new Request('http://localhost:3000/api/ask',{method:'POST',headers:{host:'localhost:3000',origin,'content-type':'application/json'},body:JSON.stringify({page:'database.html',question,code:''})})
 try{
 delete process.env.GEMINI_API_KEY
 expect((await ask(request())).status).toBe(503)
 process.env.GEMINI_API_KEY='fake-test-key'
 expect((await ask(request('http://other.test'))).status).toBe(403)
 expect((await ask(request(undefined,' '))).status).toBe(400)
 let body=''
 globalThis.fetch=(async (_url:unknown,opts:RequestInit)=>{
 body=String(opts.body)
 return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({answer:'Example',language:'python',code:'print(42)'})}]}}]})
 }) as unknown as typeof fetch
 const result=await ask(request())
 expect(body).toContain('database.html')
 expect(body).not.toContain('fake-test-key')
 expect((await result.json()).code).toBe('print(42)')
 globalThis.fetch=(async()=>new Response('private upstream error',{status:429})) as unknown as typeof fetch
 const limited=await ask(request())
 expect(limited.status).toBe(429)
 expect(await limited.text()).not.toContain('private upstream')
 }finally{globalThis.fetch=original;if(key===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=key}
})

test("Compatible endpoint uses separate credentials and parses suggested code", async()=>{
 const saved={...process.env}, original=globalThis.fetch
 try{
 Object.assign(process.env,{AI_PROVIDER:'compatible',AI_MODEL:'test',AI_ENDPOINT:'http://localhost:1234/v1/chat/completions',AI_API_KEY:'sample',GEMINI_API_KEY:'unrelated'})
 let sent=''
 globalThis.fetch=(async (url:unknown,options:RequestInit)=>{
 sent=String(url)+JSON.stringify(options)
 return Response.json({choices:[{finish_reason:'stop',message:{content:'Example\n```python\nprint(1)\n```'}}]})
 }) as unknown as typeof fetch
 const req=()=>new Request('http://localhost:3000/api/ask',{method:'POST',headers:{host:'localhost:3000',origin:'http://localhost:3000','content-type':'application/json'},body:JSON.stringify({page:'studio.html',question:'Vector Studio?',code:''})})
 const answer=await(await ask(req())).json()
 expect(answer.code.trim()).toBe("print(1)")
 expect(sent).toContain('Bearer sample')
 expect(sent).not.toContain('unrelated')
 expect(sent).toContain('studio.html')
 process.env.AI_ENDPOINT='http://example.com/v1/chat/completions'
 expect((await ask(req())).status).toBe(503)
 }finally{
 globalThis.fetch=original
 for(const name of ['AI_PROVIDER','AI_MODEL','AI_ENDPOINT','AI_API_KEY','GEMINI_API_KEY']){
 if(saved[name]===undefined)delete process.env[name];else process.env[name]=saved[name]
 }
 }
})

test("The guides of an agent are shown, and only links to our own pages", () => {
  const used = [
    { title: "Database", section: "Children", url: "database.html#children", body: "x" },
    { title: "Bad", section: "", url: "https://evil.example/a.html" },
    { title: "Bad", section: "", url: "javascript:alert(1)" },
    null,
  ];
  const answer = (guides: unknown) =>
    readAnswer({ choices: [{ message: { content: JSON.stringify({ answer: "a", language: "text", code: "", guides }) } }] }, true)?.guides;
  expect(answer(used)).toEqual([{ title: "Database", section: "Children", url: "database.html#children" }]);
  expect(answer(undefined)).toBeUndefined();
});
