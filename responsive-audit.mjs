import { chromium } from 'playwright';
import fs from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
await fs.mkdir('qa-output',{recursive:true});
const pages=['/','/services/','/projects/rafel/','/projects/hakvan/','/projects/accounting-tools/','/en/services/'];
const results=[];
for(const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:device==='mobile',hasTouch:device==='mobile',reducedMotion:'reduce'});
 for(const route of pages){
  const page=await context.newPage();const errors=[];const failures=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url())});const res=await page.goto('http://127.0.0.1:8123'+route,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);await page.evaluate(async()=>{for(const i of document.images)i.loading='eager';await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});await page.screenshot({path:'qa-output/'+device+'-'+(route.replaceAll('/','-').replace(/^-|-$/g,'')||'home')+'.png',fullPage:true,animations:'disabled'});
  const metrics=await page.evaluate(()=>{const w=document.documentElement.clientWidth;const overflow=[...document.querySelectorAll('body *')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&(b.left< -2||b.right>w+2)&&!e.closest('[data-carousel-track],.contact-rays')&&getComputedStyle(e).position!=='fixed'}).slice(0,12).map(e=>({tag:e.tagName,cls:typeof e.className==='string'?e.className:'svg',left:Math.round(e.getBoundingClientRect().left),right:Math.round(e.getBoundingClientRect().right)}));return {width:w,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,overflow,brokenImages:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.getAttribute('src')),font:getComputedStyle(document.body).fontFamily,fontLoaded:document.fonts.check('16px Yekan'),h1:getComputedStyle(document.querySelector('h1')).fontSize,grids:[...document.querySelectorAll('.web-grid,.visual-service-grid,.case-highlights,.service-feature,.visual-services-hero')].slice(0,8).map(e=>({class:e.className,columns:getComputedStyle(e).gridTemplateColumns})),smallControls:[...document.querySelectorAll('button,a.button,summary')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&(b.width<40||b.height<40)}).map(e=>({text:e.textContent.trim().slice(0,40),h:Math.round(e.getBoundingClientRect().height),w:Math.round(e.getBoundingClientRect().width)})).slice(0,12)}});
  let carousel=null;const next=page.locator('[data-carousel-next]').first();if(await next.count()&&await next.isVisible()&&await next.isEnabled()){const track=page.locator('[data-carousel-track]').first();const before=await track.evaluate(e=>e.scrollLeft);await next.click();await page.waitForTimeout(500);carousel={before,after:await track.evaluate(e=>e.scrollLeft)};}
  const entry={device,route,status:res?.status(),...metrics,errors,failures,carousel};results.push(entry);console.log(JSON.stringify(entry));await page.close();
 }
 await context.close();
}
await fs.writeFile('qa-output/results.json',JSON.stringify(results,null,2));await browser.close();
