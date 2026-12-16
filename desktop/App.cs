using System;
using System.IO;
using System.Linq;
using System.Drawing;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

[assembly:System.Reflection.AssemblyVersion("2.0.7.0")]
partial class Duanyan : Form {
    const string home="https://duanyan.local/index.html";
    readonly string appDir=AppDomain.CurrentDomain.BaseDirectory;
    string data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"DuanyanDesktopV2","Data");
    readonly WebView2 view=new WebView2 { Dock=DockStyle.Fill };
    readonly JavaScriptSerializer json=new JavaScriptSerializer();
    Dictionary<string,string> roots=new Dictionary<string,string>();
    string lastSave="";
    string registryFile {get{return Path.Combine(data,"projects.json");}}
    [STAThread] static void Main(){
        Application.EnableVisualStyles();
        Application.Run(new Duanyan());
    }
    public Duanyan(){
        Text="端砚 · 生命科学 Desktop V2"; Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen;
        MinimumSize=new Size(840,580);
        var area=Screen.FromPoint(Cursor.Position).WorkingArea;
        Size=new Size(Math.Min(1380,area.Width),Math.Min(890,area.Height));
        Controls.Add(view);
        installFrame();
        Shown+=Init;
    }
    async void Init(object sender, EventArgs e){
        try {
#if VERIFY
            data=Path.Combine(appDir,Environment.GetCommandLineArgs().Contains("--services")?"verify-services":"verify-data");
#endif
            Directory.CreateDirectory(data);
            if(File.Exists(registryFile)) roots=json.Deserialize<Dictionary<string,string>>(File.ReadAllText(registryFile));
            storage=File.Exists(storageConfig)?File.ReadAllText(storageConfig):Path.Combine(data,"Workspace");
            try{prepareStorage(storage,false);}
            catch(IOException){if(!File.Exists(storageConfig))throw;}
            catch(UnauthorizedAccessException){if(!File.Exists(storageConfig))throw;}
            cacheAtStart=cacheDir(storage);
            var options=new CoreWebView2EnvironmentOptions();
            if(Directory.Exists(cacheAtStart))options.AdditionalBrowserArguments="--disk-cache-dir=\""+cacheAtStart+"\"";
            else cacheAtStart="";
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(data,"Profile"),options);
            await view.EnsureCoreWebView2Async(env);
            var w=view.CoreWebView2;
            w.SetVirtualHostNameToFolderMapping("duanyan.local",Path.Combine(appDir,"www"),CoreWebView2HostResourceAccessKind.Deny);
            w.Settings.AreHostObjectsAllowed=false;
            w.Settings.AreDevToolsEnabled=false;
            w.Settings.IsStatusBarEnabled=false;
            w.Settings.IsPasswordAutosaveEnabled=false;
            w.Settings.IsGeneralAutofillEnabled=false;
            await w.AddScriptToExecuteOnDocumentCreatedAsync("window.duanyanFrame=true;");
            w.NavigationStarting+=(s,a)=>{if(a.Uri.Split('#')[0]!=home)a.Cancel=true;};
            w.NewWindowRequested+=(s,a)=>{
                a.Handled=true;
                Uri u;
                if(Uri.TryCreate(a.Uri,UriKind.Absolute,out u)&&u.Scheme=="https"&&a.IsUserInitiated &&
                    MessageBox.Show(this,"在默认浏览器打开？\n"+u.AbsoluteUri,Text,MessageBoxButtons.YesNo)==DialogResult.Yes)
                    System.Diagnostics.Process.Start(u.AbsoluteUri);
            };
            w.WebMessageReceived+=Message;
            w.DownloadStarting+=(s,a)=>{
                var op=a.DownloadOperation;
                op.StateChanged+=(o,x)=>{
                    if(op.State==CoreWebView2DownloadState.Completed) {
                        lastSave=op.ResultFilePath;
                        w.PostWebMessageAsJson(json.Serialize(new {saved=Path.GetFileName(lastSave)}));
                    }
                };
            };
#if VERIFY
            w.NavigationCompleted+=Verify;
#endif
            w.Navigate(home);
        } catch(Exception ex){
#if VERIFY
            File.WriteAllText(Path.Combine(appDir,"verify-error.txt"),ex.ToString());
#else
            MessageBox.Show("启动失败。请确认已安装 Microsoft Edge WebView2 运行时。\n"+ex.Message);
#endif
            Close();
        }
    }
    const string defaultId="workspace";
    string storage,cacheAtStart;
    string storageConfig {get{return Path.Combine(data,"storage.txt");}}
    string defaultDir {get{return Path.Combine(storage,"默认项目");}}
    static string cacheDir(string path){return Path.Combine(path,".duanyan","Cache");}
    void prepareStorage(string root,bool change){
        string folder=Path.Combine(root,"默认项目");
        Directory.CreateDirectory(folder);
        if((File.GetAttributes(folder)&FileAttributes.ReparsePoint)!=0)throw new IOException();
        if(roots.Values.Any(v=>String.Equals(v,folder,StringComparison.OrdinalIgnoreCase)))
            throw new IOException("该文件夹已关联其他项目。");
        Directory.CreateDirectory(cacheDir(root));
        if(change){
            var tmp=storageConfig+".new";
            File.WriteAllText(tmp,root);
            if(File.Exists(storageConfig))File.Replace(tmp,storageConfig,null);else File.Move(tmp,storageConfig);
        }
        storage=root;
    }
    object workspaceInfo(){
        return new {id=defaultId,name="默认项目",path=defaultDir,storage,restart=cacheAtStart!=cacheDir(storage)};
    }
    object selectStorage(){
#if VERIFY
        string root=Path.Combine(data,"新空间");
#else
        string root;
        using(var f=new FolderBrowserDialog{Description="选择本地数据存储位置，将在此处创建“默认项目”和缓存目录。原文件保留在原位置。",ShowNewFolderButton=true}){
            if(f.ShowDialog(this)!=DialogResult.OK)return null;
            root=f.SelectedPath;
        }
#endif
        prepareStorage(root,true);
        return workspaceInfo();
    }
    string register(string dir){
        if(String.Equals(dir,defaultDir,StringComparison.OrdinalIgnoreCase))throw new IOException();
        var id=roots.FirstOrDefault(x=>String.Equals(x.Value,dir,StringComparison.OrdinalIgnoreCase)).Key??Guid.NewGuid().ToString("N");
        roots[id]=dir;
        persist();
        return id;
    }
    void persist(){
        File.WriteAllText(registryFile,json.Serialize(roots));
    }
    // Resolve only components below a project selected in a native dialog.
    string resolve(string id,string rel){
        string p;
        if(id==defaultId){
            p=defaultDir;
            if((File.GetAttributes(p)&FileAttributes.ReparsePoint)!=0)throw new IOException();
        }else if(!roots.TryGetValue(id,out p))throw new IOException();
        if(!Directory.Exists(p))throw new DirectoryNotFoundException();
        if(rel!="")foreach(var part in rel.Split('/')){
            if(part==""||part=="."||part==".."||part.TrimEnd(' ','.')!=part||part.IndexOfAny(Path.GetInvalidFileNameChars())>=0)throw new IOException();
            p=Path.Combine(p,part);
            if((File.GetAttributes(p)&FileAttributes.ReparsePoint)!=0)throw new IOException();
        }
        return p;
    }
    object list(string id,string rel){
        var dir=new DirectoryInfo(resolve(id,rel));
        var rows=dir.EnumerateFileSystemInfos().Where(x=>(x.Attributes&(FileAttributes.ReparsePoint|FileAttributes.System|FileAttributes.Hidden))==0)
            .Take(2001).OrderBy(x=>x is FileInfo).ThenBy(x=>x.Name).Select(x=>new {
                name=x.Name, folder=x is DirectoryInfo, size=x is FileInfo?((FileInfo)x).Length:0, date=x.LastWriteTime.ToString("yyyy-MM-dd HH:mm")
            }).ToArray();
        return new {rows=rows.Take(2000),limited=rows.Length>2000,path=dir.FullName};
    }
    object read(string id,string rel){
        var file=new FileInfo(resolve(id,rel));
        string body=null;
        if(" .md .txt .tsv .csv .fa .fasta .faa .fna .json .log .pdb .xml .bed .gtf .vcf .fastq ".Contains(" "+file.Extension.ToLowerInvariant()+" ")){
            using(var stream=file.OpenRead()){
                byte[] buf=new byte[32768];
                int n=stream.Read(buf,0,buf.Length);
                if(Array.IndexOf(buf,(byte)0,0,n)<0)body=System.Text.Encoding.UTF8.GetString(buf,0,n);
            }
        }
        return new {name=file.Name,size=file.Length,body,limited=file.Length>32768};
    }
    void reveal(string p){
        System.Diagnostics.Process.Start("explorer.exe",(File.Exists(p)?"/select,":"")+"\""+p+"\"");
    }
    // The update source is controlled by the deployment, never by page content.
    static object checkUpdate(){
        var source=Environment.GetEnvironmentVariable("DUANYAN_UPDATE_URL");
        if(String.IsNullOrWhiteSpace(source))return new {status="unconfigured"};
        Uri url;
        if(!Uri.TryCreate(source,UriKind.Absolute,out url)||url.Scheme!="https"||url.UserInfo.Length>0)
            return new {status="failed"};
        var request=(System.Net.HttpWebRequest)System.Net.WebRequest.Create(url);
        request.Timeout=6000;
        request.ReadWriteTimeout=6000;
        request.AllowAutoRedirect=false;
        request.Accept="application/json";
        using(var response=(System.Net.HttpWebResponse)request.GetResponse()){
            if(response.StatusCode!=System.Net.HttpStatusCode.OK||response.ContentLength>8192)return new {status="failed"};
            using(var reader=new StreamReader(response.GetResponseStream())){
                var buffer=new char[8193];
                int count=reader.ReadBlock(buffer,0,buffer.Length);
                if(count==buffer.Length)return new {status="failed"};
                return compareRelease(new string(buffer,0,count));
            }
        }
    }
    static object compareRelease(string manifest){
        var doc=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(manifest);
        Version latest;
        if(doc==null||!doc.ContainsKey("version")||!Version.TryParse(doc["version"] as string,out latest)||latest.Build<0)
            return new {status="failed"};
        var current=typeof(Duanyan).Assembly.GetName().Version;
        return new {status=latest>current?"available":"current",version=latest.ToString()};
    }
    async Task<object> handle(string action,string id,string rel,string text){
        switch(action){
        case "skillList":case "skillRead":case "skillOpen":case "skillInstall":case "skillRemove":
            return await skills(action,id,text);
        case "workspace":return workspaceInfo();
        case "storage":return selectStorage();
        case "checkUpdate":
            try{return await Task.Run(()=>checkUpdate());}catch{return new {status="failed"};}
        case "projects":return roots.Select(x=>new {id=x.Key,path=x.Value,name=new DirectoryInfo(x.Value).Name});
        case "choose":
#if VERIFY
            return register(Path.Combine(data,Directory.Exists(Path.Combine(data,"另一个项目"))?"另一个项目":"测试项目"));
#else
            using(var f=new FolderBrowserDialog{Description="选择作为研究项目的本地文件夹",ShowNewFolderButton=true}){
                if(f.ShowDialog(this)!=DialogResult.OK)return null;
                return register(f.SelectedPath);
            }
        #endif
        case "forget": roots.Remove(id);persist();return true;
        case "list":
            var result=await Task.Run(()=>list(id,rel));return result;
        case "uploadChunk":
            return await Task.Run<object>(()=>{
                using(var stream=File.OpenRead(resolve(id,rel))){
                    long offset=long.Parse(text);
                    if(offset<0||offset>stream.Length)throw new IOException();
                    stream.Position=offset;
                    byte[] buffer=new byte[512*1024];
                    int length=stream.Read(buffer,0,buffer.Length);
                    return Convert.ToBase64String(buffer,0,length);
                }
            });
        case "read":return await Task.Run(()=>read(id,rel));
        case "show":reveal(resolve(id,rel));return true;
        case "locate":if(!File.Exists(lastSave))throw new IOException();reveal(lastSave);return true;
        case "save":
            using(var dlg=new SaveFileDialog{FileName="科研对话-"+DateTime.Now.ToString("yyyyMMdd-HHmmss")+".txt",Filter="文本文件 (*.txt)|*.txt",OverwritePrompt=true}){
                dlg.InitialDirectory=roots.ContainsKey(id)&&Directory.Exists(roots[id])?roots[id]:defaultDir;
                #if VERIFY
                dlg.FileName=Path.Combine(data,"export.txt");
#else
                if(dlg.ShowDialog(this)!=DialogResult.OK)return null;
                #endif
                if(!dlg.FileName.EndsWith(".txt",StringComparison.OrdinalIgnoreCase))throw new IOException();
                File.WriteAllText(dlg.FileName,text,System.Text.Encoding.UTF8);
                lastSave=dlg.FileName;
                return Path.GetFileName(lastSave);
            }
        }
        throw new IOException();
    }
    async void Message(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        if(e.Source.Split('#')[0]!=home)return;
        string key="";
        try{
            var q=json.Deserialize<Dictionary<string,string>>(e.WebMessageAsJson);
            key=q["key"];
            var value=await handle(q["action"],q["id"],q["rel"],q["text"]);
            if(!view.IsDisposed && !view.Disposing && view.CoreWebView2!=null)view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {key,value}));
        }catch(Exception ex){
#if VERIFY
            if(!view.IsDisposed && !view.Disposing && !(ex is SkillIssue))Write("Bridge error "+ex.ToString());
#endif
            if(!view.IsDisposed && !view.Disposing && view.CoreWebView2!=null)view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {key,error=ex is SkillIssue?ex.Message:ex is DirectoryNotFoundException?"找不到文件夹，请重新选择或移除最近记录。":"无法访问，请检查路径、文件权限或保存格式。"}));
        }
    }
}


