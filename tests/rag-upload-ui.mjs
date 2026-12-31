import { checkPresentation } from "./presentation-checks.mjs";
// Built application, synthetic API fixtures only. Does not run server.ts or load env files.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const artifacts = fileURLToPath(new URL("../artifacts/rag-upload/", import.meta.url));
const { chromium } = await import(process.env.BANDUP_PLAYWRIGHT_MODULE || "playwright");
let exportHandler;
const server = createServer(async (request, response) => {
  if (exportHandler && request.url.includes("/export?")) return exportHandler(request, response);
  const path = resolve(root, "." + new URL(request.url, "http://localhost").pathname);
  if (path !== root && !path.startsWith(root + "/")) return response.writeHead(403).end();
  try {
    const file = await readFile(path === root ? resolve(root, "index.html") : path);
    response.writeHead(200, { "Content-Type": ({ ".js": "text/javascript", ".css": "text/css", ".html": "text/html" })[extname(path)] || (path === root ? "text/html" : "application/octet-stream") });
    response.end(file);
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({headless:true, executablePath:process.env.BANDUP_TEST_CHROME || undefined});
const context = await browser.newContext();
let rows = [], publisher = true, failUpload = false, failRead = false, malformed = false;
let releasePreview;
const delayedPreview = new Promise(resolve => { releasePreview = resolve; });
const previews = [], mutations = [], errors = [], unexpected = [];
const uuid = n => `00000000-0000-0000-0000-${String(n).padStart(12,"0")}`;
const document = {id:uuid(1),sourceId:uuid(2),versionId:uuid(3),jobId:uuid(4),indexId:uuid(5),fileName:"support.md",sourceVersion:0,jobVersion:0,state:"PROCESSING",jobState:"QUEUED",errorCode:null,chunkCount:2,indexedChunks:0,createdAt:"2026-12-10T00:00:00Z",publicationPolicy:"ADMIN_UPLOAD"};
await context.route("**/*", async route => {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const json = (data, status = 200) => route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
  const path = url.pathname;
  if (path === "/api/v1/auth/session") return json({authenticated:true,subject:uuid(9)});
  if (path === "/api/v1/admin/me/permissions") return json({roles:[publisher ? "KNOWLEDGE_PUBLISHER" : "AI_VIEWER"],permissions:publisher ? ["admin:access","content:publish"] : ["admin:access","ai:usage:read"]});
  if (path === "/api/v1/auth/csrf") return json({token:"synthetic-csrf",headerName:"X-XSRF-TOKEN"});
  if (path === "/api/v1/admin/content/knowledge/uploads") {
    if (route.request().method() === "GET") {
      if (failRead) return json({detail:"Synthetic status unavailable"},503);
      return json(malformed ? [{...document,state:"AVAILABLE",jobState:"COMPLETED",indexedChunks:1}] : rows);
    }
    assert.equal(route.request().headers()["x-xsrf-token"],"synthetic-csrf");
    assert.match(route.request().headers()["idempotency-key"],/^[a-f0-9-]{36}$/);
    const body = route.request().postDataJSON(); mutations.push({path,body});
    assert.deepEqual(Object.keys(body).sort(),["base64","fileName","format"]);
    assert.equal(Buffer.from(body.base64,"base64").toString(),"# Supporting rule\nSynthetic learning context.");
    if (failUpload) return json({detail:"Synthetic unknown upload outcome"},503);
    rows=[{...document}]; return json(rows[0],202);
  }
  if (path.endsWith("/retry") || path.endsWith("/revoke")) {
    const body=route.request().postDataJSON(); mutations.push({path,body});
    assert.equal(route.request().headers()["x-xsrf-token"],"synthetic-csrf");
    if(path.endsWith("/retry")) rows=[{...document,jobVersion:3}];
    else rows=[{...rows[0],state:"REMOVED",sourceVersion:1}];
    return json({state:path.endsWith("/retry") ? "QUEUED" : "REVOKED"},path.endsWith("/retry") ? 202 : 200);
  }
  if (path === "/api/v1/admin/content/rag/preview") {
    const request = route.request();
    assert.equal(request.method(), "POST");
    assert.equal(request.headers()["x-xsrf-token"], "synthetic-csrf");
    const key = request.headers()["idempotency-key"];
    assert.match(key, /^[a-f0-9-]{36}$/);
    assert.ok(!previews.includes(key));
    previews.push(key);
    const body = request.postDataJSON();
    assert.deepEqual(body, {synthetic:true, queryText:"Supporting rule", skillId:"grammar.agreement",
      track:"Academic", language:"en", policy:previews.length===2?"exact-v1":"hybrid-rrf-v1", targetIndex:null});
    const hits = rows[0]?.state === "AVAILABLE" ? [{
      chunkId:uuid(6), documentVersionId:document.versionId, label:document.fileName,
      section:"Supporting rule", text:"Synthetic learning context.", attribution:"Administrator upload"
    }] : [];
    if (previews.length === 2) await delayedPreview;
    if (previews.length === 5) return json({status:"FOUND",policy:body.policy,hits:[]});
    if (previews.length === 6) return json({detail:"Preview temporarily unavailable"},503);
    return json({status:hits.length ? "FOUND" : "NO_CONTEXT", hits, policy:body.policy,
      providerMode:"SIMULATED", callId:uuid(7), retrievalMs:12, accounting:{}});
  }
  if (path === "/api/v1/admin/content/rag") return json({control:{active_policy:"exact-v1",version:0},model:"fixture",dimension:1536,indexes:[],retrieval:{requests:0,noContext:0,p95Ms:null},reviewedCases:0,productionQualityGate:"Synthetic fixture only",recentTraces:[]});
  if(path.startsWith("/api/v1/admin/content/")) return json([]);
  if(path.startsWith("/api/")) {unexpected.push(path);return route.abort();}
  return route.continue();
});
const page = await context.newPage(); page.setDefaultTimeout(12000);
page.on("pageerror",e=>errors.push(e.message));
const panel=page.getByRole("region",{name:"Documents for AI"});
const select=async(name="support.md")=>panel.getByLabel("Document",{exact:true}).setInputFiles({name,mimeType:"text/markdown",buffer:Buffer.from("# Supporting rule\nSynthetic learning context.")});
async function open(query="") {
  await page.goto(origin+"/?"+query+"#admin");
  await page.getByRole("button",{name:"Content",exact:true}).click();
  if (publisher) await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "AI documents", exact: true }).click();
}
try {
  await mkdir(artifacts,{recursive:true});
  if(process.argv.includes("--benchmark")){
    const {benchmark}=await import("./rag-benchmark.mjs");
    await benchmark(page,open,artifacts,uuid,handler=>{exportHandler=handler;});
    assert.deepEqual(errors,[]);
  }else{
  for(const width of [320,390,768,1024,1440,1680]) {
    await page.setViewportSize({width,height:1000});
    await open("width="+width); await panel.getByText("No documents uploaded yet.").waitFor();
    assert.equal(await panel.getByRole("textbox").count(),0,"No manual metadata form");
    assert.ok(await panel.getByRole("button",{name:"Upload and index",exact:true}).isDisabled());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:resolve(artifacts,`empty-${width}.png`),fullPage:true});
  }
  await page.getByText("Advanced content workflows",{exact:true}).click();
  await page.getByText("95th percentile",{exact:true}).waitFor();
  await page.getByText("Test retrieval",{exact:true}).click();
  await page.getByRole("heading",{name:"Synthetic retrieval debugger"}).waitFor();
  assert.equal(mutations.length,0);
  await page.getByText("Advanced content workflows",{exact:true}).click();
  await select(); await panel.getByRole("button",{name:"Upload and index",exact:true}).click();
  await panel.getByText("Indexing · 0/2 sections indexed",{exact:true}).waitFor();
  await checkPresentation(page);
  assert.equal(await panel.getByText("Available to AI",{exact:false}).count(),0);
  await panel.getByRole("progressbar",{name:"Indexed sections for support.md"}).waitFor();
  await panel.getByRole("button",{name:"Remove from RAG",exact:true}).click();
  await panel.getByRole("button",{name:"Confirm removal",exact:true}).waitFor();
  rows=[{...document,state:"AVAILABLE",jobState:"COMPLETED",indexedChunks:2}];
  await panel.getByText("Available to AI · 2/2 sections indexed",{exact:true}).waitFor();
  assert.equal(mutations.length,1);
  assert.equal(await panel.getByRole("button",{name:"Confirm removal",exact:true}).count(),0);
  assert.deepEqual(await panel.locator(".rag-stats strong").allTextContents(),["1","0","0"]);
  await panel.getByLabel("Document status").selectOption("FAILED");
  assert.equal(await panel.locator("li").count(),0);
  await panel.getByLabel("Document status").selectOption("AVAILABLE");
  assert.equal(await panel.locator("li").count(),1);
  await panel.getByLabel("Document status").selectOption("ALL");
  await page.screenshot({path:resolve(artifacts,"available-desktop.png"),fullPage:true});
  await checkPresentation(page);
  await page.setViewportSize({width:390,height:1000});
  await page.screenshot({path:resolve(artifacts,"available-mobile.png"),fullPage:true});
  const advanced = page.getByText("Advanced content workflows",{exact:true});
  const preview = page.getByRole("button",{name:"Preview eligible evidence"});
  const evidence = page.getByRole("region",{name:"Retrieval result"});
  await advanced.click();
  await page.getByLabel("Synthetic query").fill("Supporting rule");
  await preview.click();
  assert.equal(previews.length,0);
  await page.getByLabel(/This is synthetic/).check();
  await preview.click();
  await evidence.getByText("Synthetic learning context.").waitFor();
  assert.match(await evidence.innerText(),new RegExp(document.versionId));
  await evidence.screenshot({path:resolve(artifacts,"retrieved.png")});
  const policy = page.getByLabel("Candidate policy");
  await policy.selectOption("exact-v1");
  assert.equal(await evidence.count(),0,"Changing policy invalidates the previous result");
  const started = page.waitForRequest("**/admin/content/rag/preview");
  await preview.click();
  await started;
  await panel.getByRole("button",{name:"Refresh documents",exact:true}).click();
  releasePreview();
  await page.getByText("Documents changed. Run the preview again to check current evidence.").waitFor();
  assert.equal(await evidence.count(),0,"A late response cannot restore a stale preview");
  await policy.selectOption("hybrid-rrf-v1");
  await preview.click();
  await evidence.getByText("Synthetic learning context.").waitFor();
  await advanced.click();
  await panel.getByRole("button",{name:"Remove from RAG",exact:true}).click();
  await panel.getByRole("button",{name:"Cancel",exact:true}).click(); assert.equal(mutations.length,1);
  await panel.getByRole("button",{name:"Remove from RAG",exact:true}).click();
  await panel.getByRole("button",{name:"Confirm removal",exact:true}).click();
  await panel.getByText("Removed from RAG · 2/2 sections indexed",{exact:true}).waitFor();
  assert.equal(mutations.length,2);
  await advanced.click();
  assert.equal(await evidence.count(),0,"A removed source must not remain in the last preview");
  assert.equal(previews.length,3,"Removal must not replay a metered query");
  await preview.click();
  await evidence.getByText("No context",{exact:true}).waitFor();
  assert.equal(await evidence.locator("article").count(),0);
  assert.equal(previews.length,4);
  await evidence.screenshot({path:resolve(artifacts,"revoked.png")});
  await preview.click();
  await page.getByText("Retrieval result could not be verified.",{exact:true}).waitFor();
  assert.equal(await evidence.count(),0);
  await preview.click();
  await page.getByText("Preview temporarily unavailable",{exact:true}).waitFor();
  assert.equal(await evidence.count(),0);
  assert.equal(previews.length,6,"Failed metered queries must not be replayed");
  await advanced.click();
  await checkPresentation(page);
  failUpload=true; await select(); await panel.getByRole("button",{name:"Upload and index",exact:true}).click();
  await panel.getByRole("alert").getByText("Refresh documents before submitting again.",{exact:false}).waitFor();
  assert.equal(mutations.length,3,"Failed writes are not retried automatically");
  assert.ok(await panel.getByRole("button",{name:"Upload and index",exact:true}).isDisabled());
  failUpload=false;
  for (const [code,text] of [["AI_EMBEDDING_TIMEOUT","embedding provider timed out"],["RAG_EMBEDDING_SERVICE_TIMEOUT","internal indexing request timed out"],["AI_EMBEDDING_IO_UNKNOWN","connection was interrupted"]]) {
    rows=[{...document,state:"FAILED",jobState:"FAILED",jobVersion:2,errorCode:code}];
    await panel.getByRole("button",{name:"Refresh documents",exact:true}).click();
    await panel.getByText(text,{exact:false}).waitFor();
    await panel.getByText("The charge is unknown.",{exact:false}).waitFor();
    assert.equal(await panel.getByText(code,{exact:false}).count(),0);
    assert.equal(mutations.length,3);
  }
  rows=[{...document,state:"FAILED",jobState:"FAILED",jobVersion:2,errorCode:"RAG_INGESTION_FAILED"}];
  await panel.getByRole("button",{name:"Refresh documents",exact:true}).click();
  await checkPresentation(page);
  await panel.getByRole("button",{name:"Retry indexing",exact:true}).click();
  await panel.getByText("Indexing · 0/2 sections indexed",{exact:true}).waitFor();
  assert.equal(mutations.at(-1).body.expectedVersion,2);
  await panel.getByRole("button",{name:"Remove from RAG",exact:true}).click();
  await panel.getByRole("button",{name:"Confirm removal",exact:true}).waitFor();
  malformed=true;
  await panel.getByRole("button",{name:"Refresh documents",exact:true}).click();
  await panel.getByRole("alert").getByText("Document status could not be verified.",{exact:false}).waitFor();
  assert.equal(await panel.getByText("Available to AI",{exact:false}).count(),0);
  assert.equal(await panel.getByRole("button",{name:"Confirm removal",exact:true}).count(),0);
  malformed=false;failRead=true;
  await panel.getByRole("button",{name:"Refresh documents",exact:true}).click();
  await panel.getByRole("alert").getByText("Synthetic status unavailable",{exact:false}).waitFor();
  assert.ok(await panel.getByRole("button",{name:"Remove from RAG",exact:true}).isDisabled());
  publisher=false; await open("viewer=1");
  await page.getByText("This account has no content management permission.",{exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Upload and index",exact:true}).count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  console.log("PASS direct RAG upload UI: file-only form, six responsive widths, CSRF, polling, retrieval eligibility and version, late response, invalidation and no context after removal, explicit retry/removal/cancel, failed-write recovery, malformed status rejection and viewer denial.");
} } catch(error) {console.error("Synthetic UI:",await page.locator("body").innerText(),errors,unexpected);throw error;}
finally {await context.unrouteAll({behavior:"ignoreErrors"});await context.close();await browser.close();server.close();}
