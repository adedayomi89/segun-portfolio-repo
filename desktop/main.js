// Desktop shell: serves the bundled site from a tiny local web server (embeds such as YouTube refuse file:// pages), then opens it in a window.
const{app,BrowserWindow,shell}=require("electron"),{autoUpdater}=require("electron-updater"),http=require("http"),fs=require("fs"),path=require("path");
const ROOT=path.join(__dirname,"www"),TYPES={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json",".webmanifest":"application/manifest+json",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".gif":"image/gif",".webp":"image/webp",".svg":"image/svg+xml",".ico":"image/x-icon",".woff":"font/woff",".woff2":"font/woff2",".ttf":"font/ttf",".mp4":"video/mp4",".txt":"text/plain",".xml":"application/xml",".map":"application/json"};
const send=(res,f,spa)=>fs.readFile(f,(e,d)=>{if(e){if(spa)return send(res,path.join(ROOT,"index.html"));res.writeHead(404);return res.end()}res.writeHead(200,{"Content-Type":TYPES[path.extname(f).toLowerCase()]||"application/octet-stream"});res.end(d)});
const server=http.createServer((req,res)=>{let p;try{p=decodeURIComponent(req.url.split("?")[0])}catch{res.writeHead(400);return res.end()}
 if(p.endsWith("/"))p+="index.html";const f=path.join(ROOT,path.normalize(p));
 if(f!==ROOT&&!f.startsWith(ROOT+path.sep)){res.writeHead(403);return res.end()}
 send(res,f,!path.extname(p))}); // unknown paths without a file extension get index.html (single-page-app routing)
function open(port){const w=new BrowserWindow({width:1280,height:850,minWidth:380,backgroundColor:"#ffffff",icon:path.join(__dirname,"icon.png"),webPreferences:{contextIsolation:true,sandbox:true}});
 w.setMenuBarVisibility(false);w.loadURL(`http://127.0.0.1:${port}/`);
 w.webContents.setWindowOpenHandler(({url})=>{shell.openExternal(url);return{action:"deny"}});
 w.webContents.on("will-navigate",(e,url)=>{if(!url.startsWith(`http://127.0.0.1:${port}`)){e.preventDefault();shell.openExternal(url)}})}
app.whenReady().then(()=>server.listen(0,"127.0.0.1",()=>{open(server.address().port);autoUpdater.checkForUpdatesAndNotify().catch(()=>{})}));
app.on("window-all-closed",()=>app.quit());
