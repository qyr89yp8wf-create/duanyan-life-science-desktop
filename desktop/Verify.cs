using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

partial class Duanyan {
    void captureWindow(){
        // WinForms paints the caption, WebView2 owns the content surface.
        var bar=sidebarButton.Parent;
        if(bar.Width!=view.Width||bar.Bottom!=view.Top||bar.Controls.Count!=4)throw new Exception("caption bounds");
        using(var bmp=new Bitmap(ClientSize.Width,ClientSize.Height)){
            bar.DrawToBitmap(bmp,bar.Bounds);
            using(var g=Graphics.FromImage(bmp))
            using(var page=Image.FromFile(Path.Combine(appDir,"nav-chat.png")))
                g.DrawImageUnscaled(page,view.Location);
            bmp.Save(Path.Combine(appDir,"window.png"),System.Drawing.Imaging.ImageFormat.Png);
        }
    }
    sealed partial class CaptionButton {
        public void VerifyActivation(){OnClick(EventArgs.Empty);}
    }
    async Task verifyCaption(){
        var button=sidebarButton.Parent.Controls.OfType<CaptionButton>()
            .First(b=>b.AccessibleName=="最大化"||b.AccessibleName=="还原");
        var start=WindowState;
        int inset=PointToScreen(Point.Empty).Y-Top;
        Write("caption top inset "+inset);
        if(start==System.Windows.Forms.FormWindowState.Normal && inset>1)throw new Exception("extra caption strip");
        view.Focus();
        await Task.Delay(250);
        await js("document.querySelector('#ask').focus()");
        await Task.Delay(180);
        await check("document.activeElement.id==='ask'");
        foreach(string state in new[]{"toggle","return"}){
            if(button.CanSelect)throw new Exception("caption steals keyboard focus");
            button.VerifyActivation();
            await Task.Delay(300);
            Write("caption active "+await js("[document.activeElement.tagName,document.activeElement.id,document.activeElement.className,document.hasFocus()]"));
            await check("document.activeElement.id==='ask'");
            if(button.Focused || ((WindowState==start)!=(state=="return")))throw new Exception("caption activation "+state);
            using(var bmp=new Bitmap(button.Width,button.Height)){
                button.DrawToBitmap(bmp,button.ClientRectangle);
                bmp.Save(Path.Combine(appDir,"caption-"+state+".png"),System.Drawing.Imaging.ImageFormat.Png);
                for(int x=1;x<bmp.Width-1;x++){
                    if(bmp.GetPixel(x,0).GetBrightness()<0.6 || bmp.GetPixel(x,bmp.Height-1).GetBrightness()<0.6)
                        throw new Exception("caption outline "+state);
                }
            }
            Write("PASS caption "+state+" "+WindowState+" focus and outline");
        }
    }
    async Task skillChat(string text){
        await js("(function(){const t=document.querySelector('#ask');t.value="+json.Serialize(text)+";t.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('.desk-send').click()})()");
    }
    async Task verifyScanpy(string sample){
        var skill=Path.Combine(storage,"Skills","scanpy");
        Directory.CreateDirectory(skill);
        File.Copy(sample,Path.Combine(skill,"SKILL.md"),false);
        await js("go('shelf');document.querySelector('[data-key=skills]').click();document.querySelector('[data-sk=refresh]').click()");
        await check("document.querySelector('[data-kind=local] strong')?.innerText==='Scanpy'");
        await check("!document.querySelector('[data-sk=example]')&&document.querySelector('.skill-note')&&document.querySelector('[data-kind=local] [role=switch]').getAttribute('aria-checked')==='true'");
        await Task.Delay(3400);
        await snap("my-scanpy");
        await js("document.querySelector('[data-kind=local] [data-sk=detail]').click()");
        await check("document.querySelector('.skill-markdown h1')?.textContent.includes('Scanpy') && document.querySelector('.skill-markdown pre code') && document.querySelector('.skill-markdown strong')");
        await Task.Delay(220);await snap("scanpy-instructions");
        await js("document.querySelector('.skill-dialog [data-close]').click();document.querySelector('[data-key=plugins]').click()");
        await check("document.querySelectorAll('.plugin-entry').length===9");
        await Task.Delay(250);await snap("plugins");
        await js("newChat();document.querySelector('.rw-picker-toggle').click()");
        await check("document.querySelector('.skill-options')?.textContent.includes('Scanpy')");
        await js("document.querySelector('.skill-options [data-sk=pick]').click()");
        await check("document.querySelector('.rw-tool-name')?.textContent==='Scanpy'");
        await js("document.querySelector('[data-history-open=example-scanpy-pbmc]').click()");
        await check("document.querySelectorAll('.scanpy-body circle').length===700");
        await Task.Delay(400);await snap("scanpy-sample");
        await js("document.querySelector('[data-cloud-key=\"1\"]').click()");
        await check("document.querySelector('[data-cloud-key=\"1\"]').getAttribute('aria-pressed')==='true'");
        Write("PASS Scanpy");
    }
    async Task verifySkills(){
        await check("!document.body.innerText.includes('is not defined')");
        var src=Path.Combine(data,"Paper Notes");
        Directory.CreateDirectory(Path.Combine(src,"assets"));
        File.WriteAllText(Path.Combine(src,"SKILL.md"),"---\nname: 文献笔记\ndescription: 按标题、作者和关键词整理读书笔记。\n---\n整理为三列，保留原始标题。");
        File.WriteAllText(Path.Combine(src,"assets","sample.txt"),"sample");
        await js("newChat()");
        await skillChat("请帮我安装 "+src+" 这个 skill。");
        await check("document.querySelector('#view').innerText.includes('已成功安装「文献笔记」')");
        var root=Path.Combine(storage,"Skills");
        var dest=Path.Combine(root,"Paper Notes");
        if(!File.Exists(Path.Combine(dest,"assets","sample.txt")))throw new Exception("missing asset");
        await Task.Delay(200);await snap("installed");
        await skillChat("安装技能 "+src);
        await check("document.querySelector('#view').innerText.includes('未覆盖')");
        await js("go('shelf');document.querySelector('[data-key=skills]').click()");
        await check("document.querySelector('[data-kind=local] [data-sk=open]')");
        var auto=Directory.CreateDirectory(Path.Combine(root,"Review")).FullName;
        File.WriteAllText(Path.Combine(auto,"SKILL.md"),"# 审阅记录\n列出修改日期与修改原因。");
        await check("document.querySelectorAll('[data-kind=local]').length===2");
        await Task.Delay(240);await snap("skills");
        await js("document.querySelector('[data-kind=local] [data-sk=detail]').click()");
        await check("document.querySelector('.skill-dialog')?.innerText.includes('保留原始标题')");
        await snap("skill-detail");
        await js("document.querySelector('.skill-dialog [data-close]').click();newChat();document.querySelector('.rw-picker-toggle').click()");
        await check("document.querySelector('.skill-options')?.innerText.includes('文献笔记')");
        await Task.Delay(200);await snap("skill-menu");
        await check("document.querySelector('#rw-tool-choices').getBoundingClientRect().bottom<=document.querySelector('.rw-picker-toggle').getBoundingClientRect().top || document.querySelector('#rw-tool-choices').getBoundingClientRect().top>=document.querySelector('.rw-picker-toggle').getBoundingClientRect().bottom");
        await js("document.querySelector('.skill-options [data-sk=pick]').click()");
        await check("document.querySelector('.rw-tool-name')?.innerText==='文献笔记'");
        await js("window.origSkillChat=MC.chat;MC.chat=async m=>({text:m.at(-1).content.includes('保留原始标题')?'已收到指令':'未收到指令'})");
        await skillChat("检查文献");
        await check("document.querySelector('#view').innerText.includes('已收到指令')");
        await js("MC.chat=window.origSkillChat");
        await skillChat("请注册技能「"+dest+"」");
        await check("document.querySelector('#view').innerText.includes('已成功注册')");
        await skillChat("请卸载技能 文献笔记");
        await check("document.querySelector('.skill-dialog [data-confirm]')");
        await js("document.querySelector('.skill-dialog [data-confirm]').click()");
        await check("document.querySelector('#view').innerText.includes('已卸载')");
        if(Directory.Exists(dest)||!File.Exists(Path.Combine(src,"SKILL.md")))throw new Exception("uninstall affected source");
        await js("go('shelf');document.querySelector('[data-kind=local] [role=switch]').click()");
        await check("document.querySelector('[data-kind=local] [role=switch]')?.getAttribute('aria-checked')==='false'");
        await js("document.querySelector('[data-key=plugins]').click()");
        for(int i=0;i<4;i++){
            var id=(string)await skills("skillInstall","",src);
            await skills("skillRemove",id,root);
        }
        if(Directory.Exists(dest)||!File.Exists(Path.Combine(src,"SKILL.md")))throw new Exception("repeat install/remove");
        Write("PASS skills");
    }
    bool running;
    async Task<string> js(string script){
        return await view.CoreWebView2.ExecuteScriptAsync(script);
    }
    async Task check(string condition){
        for(int i=0;i<40;i++){
            if(await js("Boolean("+condition+")")=="true"){
                Write("PASS "+condition);return;
            }
            await Task.Delay(100);
        }
        throw new Exception("Check failed "+condition+" "+await js("document.body.innerText.slice(-480)"));
    }
    void Write(string line){
        File.AppendAllText(Path.Combine(appDir,"native-test.txt"),line+Environment.NewLine);
    }
    async Task snap(string name){
        using(var stream=File.Create(Path.Combine(appDir,name+".png")))
            await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
    }
    async void Verify(object s,CoreWebView2NavigationCompletedEventArgs e){
        if(running)return;
        running=true;
        try{
            Write("navigation "+e.WebErrorStatus);
            await check("document.querySelector('.desk-strip')");
            if(await js("!!document.querySelector('#desktop-login[open]')")=="true"){
                await Task.Delay(300);await snap("native-login");
                await js("document.querySelector('#desktop-login button').click();document.querySelector('#desktop-login .primary').click()");
                await check("!document.querySelector('#desktop-login')");
            }
            if(Environment.GetCommandLineArgs().Contains("--services")){
                File.WriteAllText(Path.Combine(defaultDir,"services.csv"),"id,value\nA,17");
                await js("window.localProjects()");
                await check("document.querySelector('[title=\"services.csv\"]')");
                await js("document.querySelector('[title=\"services.csv\"]').click()");
                await check("document.querySelector('.desk-preview').textContent.includes('A,17')");
                await js("document.querySelector('[data-desk=toggle]').click();document.querySelector('[data-desk=attach]').click()");
                await check("!document.querySelector('#desk[open]')");
                await js("go('data');document.querySelector('[data-rw=dbPick][data-id=mine]').click();document.querySelector('[data-rw=dbKind][data-id=upload]').click()");
                await check("document.querySelector('[data-dataset-body]').innerText.includes('services.csv')");
                await Task.Delay(300);await snap("native-upload");
                await js("document.querySelector('[data-rw=previewMyFile]').click()");
                await check("document.querySelector('#file-preview')?.innerText.includes('17')");
                await js("document.querySelector('#file-preview button').click();openSession(SESSIONS.find(x=>x.id==='example-nexominer-mine'))");
                await check("document.querySelectorAll('.dock-tabs [role=tab]').length===4");
                await js("openDockFiles(document.querySelector('.step-file').dataset.stepFile);document.querySelector('.is-target .dock-file-row').click()");
                await check("document.querySelector('.execution-log')");
                await Task.Delay(300);await snap("native-trace");
                Write("PASS services");return;
            }
            var sample=Path.Combine(appDir,"scanpy-test.md");
            if(File.Exists(sample)){await verifyScanpy(sample);return;}
            Write("viewport "+await js("[innerWidth,innerHeight,devicePixelRatio]"));
            await Task.Delay(220);await snap("initial");
            if(File.Exists(Path.Combine(data,"export.txt"))){
                await check("document.querySelector('[data-desk=project]')&&document.querySelector('.v2-context')?.textContent.includes('测试项目')");
                await check("document.querySelector('[data-thread-ui=share]')&&document.querySelector('#view').innerText.includes('sample.csv')");
                await js("window.localProjects()");
                await check("document.querySelector('.desk-current [data-history-open]')&&document.querySelector('[title=\"sample.csv\"]')");
                if(!File.Exists(Path.Combine(defaultDir,"default.csv")))throw new IOException("Storage did not persist");
                await check("[...document.querySelectorAll('#chatGroups section')].some(g=>g.textContent.includes('另一个项目')&&g.querySelector('.project-empty')&&!g.querySelector('[data-history-open]'))");
                await js("document.querySelector('[data-desk=close]').click();go('shelf');document.querySelector('[data-key=skills]').click()");
                await check("document.querySelector('[data-kind=local] [role=switch]')?.getAttribute('aria-checked')==='false'");
                Write("PASS restart");return;
            }
            await js("window.sidebarSize=()=>[...document.querySelectorAll('#side .brand-wordmark,#side .gs-ph,#side .gs-kbd,#side .nav .nav-tx')].map(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return [c.fontSize,c.fontWeight,c.lineHeight,r.x,r.y,r.width,r.height]});window.sidebarInitial=JSON.stringify(sidebarSize())");
            Write("sidebar "+await js("sidebarInitial"));
            await snap("nav-chat");captureWindow();await verifyCaption();
            await js("document.querySelector('[data-navid=researchdesk]').click()");
            await check("S.route==='researchdesk'");await Task.Delay(220);
            await check("JSON.stringify(sidebarSize())===sidebarInitial");
            await snap("nav-work");
            await js("document.querySelector('[data-rw=deskAttention] b').click()");
            await check("S.route==='researchdesk'&&document.activeElement.id==='desk-exception-title'&&document.querySelector('#desk-exceptions').getBoundingClientRect().top<innerHeight");
            await check("document.querySelectorAll('#desk-exceptions tbody tr').length===Number(document.querySelector('[data-rw=deskAttention] b').textContent)");
            await Task.Delay(180);await snap("exceptions");
            await js("document.querySelector('[data-rw=batch]').click()");
            await check("document.querySelector('.detail-progress')");
            await Task.Delay(250);await snap("task-detail");
            await js("go('shelf');document.querySelector('[data-rw=toolDetail]').click()");
            await check("document.querySelector('.td-overview')");
            await Task.Delay(250);await snap("tool-detail");
            await js("go('data');document.querySelector('[data-rw=dbPick][data-id=pub]').click();document.querySelector('[data-rw=ccOpen]').click()");
            await check("document.querySelector('.detail-samples')");
            await Task.Delay(250);await snap("dataset-detail");
            await js("go('data');document.querySelector('[data-rw=dbPick][data-id=mine]').click();document.querySelector('[data-rw=dbKind][data-id=output]').click()");
            await check("document.querySelector('[data-rw=dbKind][data-id=output][aria-pressed=true]')&&!document.querySelector('[data-personal-import],[data-id=imports]')");
            await Task.Delay(250);await snap("file-filter");
            await js("document.querySelector('[data-navid=chat]').click()");
            await check("S.route==='chat'&&JSON.stringify(sidebarSize())===sidebarInitial");
            sidebarButton.PerformClick();
            await check("document.querySelector('#side').dataset.collapsed==='1'");
            await snap("rail");
            sidebarButton.PerformClick();
            await check("document.querySelector('#side').dataset.collapsed==='0'");
            await js("go('settings')");
            await check("document.querySelector('[data-storage-path]')?.textContent.includes('Workspace')");
            await js("document.querySelector('[data-version]').scrollIntoView()");await Task.Delay(350);await snap("about");
            Environment.SetEnvironmentVariable("DUANYAN_UPDATE_URL",null);
            if(!json.Serialize(compareRelease("{\"version\":\"2.0.8\"}")).Contains("available")||
               !json.Serialize(compareRelease("{\"version\":\"2.0.7\"}")).Contains("current")||
               !json.Serialize(compareRelease("{}")).Contains("failed"))throw new Exception("release comparison");
            await js("document.querySelector('[data-desk=update]').click()");
            await check("document.querySelector('[data-update-status]').textContent==='尚未配置更新源'");
            await js("document.querySelector('[data-desk=storage]').click()");
            await check("document.querySelector('[data-storage-path]').textContent.includes('新空间')");
            await js("document.querySelector('[data-version]').scrollIntoView()");
            await Task.Delay(300);await snap("settings");
            await verifySkills();
            await js("newChat()");
            File.WriteAllText(Path.Combine(defaultDir,"default.csv"),"A,1");
            await js("window.localProjects()");
            await check("document.querySelector('[title=\"default.csv\"]')");
            await js("document.querySelector('[data-desk=close]').click()");
            await Task.Delay(200);
            var dir=Path.Combine(data,"测试项目");
            Directory.CreateDirectory(Path.Combine(dir,"原始数据"));
            File.WriteAllText(Path.Combine(dir,"sample.csv"),"编号,数值\nA,42\nB,17");
            File.WriteAllBytes(Path.Combine(dir,"binary.h5ad"),new byte[70000]);
            File.WriteAllText(Path.Combine(dir,"long.txt"),new string('x',1000000));
            var id=register(dir);
            try{resolve(id,"../test");throw new Exception("invalid path");}catch(IOException){Write("PASS traversal denied");}
            if(!json.Serialize(read(id,"long.txt")).Contains("\"limited\":true")||!json.Serialize(read(id,"binary.h5ad")).Contains("\"body\":null"))throw new Exception("limit");
            Write("PASS bounded read");
            await check("!document.querySelector('[data-navid=local]')&&document.querySelector('#chatGroups .lbl').textContent==='本地项目'");
            await js("document.querySelector('[data-add-group]').click();document.querySelector('[data-folder-pick]').click()");
            await check("document.querySelector('#groupName').value.length>0");
            await js("document.querySelector('#project-editor [value=ok]').click()");
            await check("document.querySelector('[title=\"sample.csv\"]')");
            await js("document.querySelector('[title=\"原始数据\"]').click()");
            await check("document.querySelector('.desk-list').textContent.includes('文件夹为空')");
            await js("document.querySelector('[data-desk=up]').click()");
            await check("document.querySelector('[title=\"sample.csv\"]')");
            await js("document.querySelector('[title=\"sample.csv\"]').click()");
            await check("document.querySelector('#desk pre')?.textContent.includes('A,42')");
            await js("document.querySelector('[data-desk=toggle]').click()");
            await snap("folder");
            await js("document.querySelector('[data-desk=attach]').click()");
            await check("document.querySelector('.rw-ref')?.textContent.includes('sample.csv')&&!document.querySelector('.desk-current [data-history-open],.v2-home-top')");
            await js("let a=document.querySelector('#ask');a.value='检查文件质量';a.dispatchEvent(new Event('input',{bubbles:true}));agentSend()");
            await check("document.querySelector('[data-thread-ui=share]')");
            await snap("after");
            await js("document.querySelector('[data-thread-ui=share]').click()");
            await check("document.querySelector('#share-dialog[open] [data-message]:checked')&&!document.querySelector('.ask-bar [data-desk=save]')");
            await snap("share");
            await js("document.querySelector('#share-dialog').close();window.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true}))");
            await check("!document.getElementById('desk-note').hidden");
            if(!File.ReadAllText(lastSave).Contains("sample.csv"))throw new Exception("export");
            Write("PASS export to disk");
            await js("keepNow()");
            view.CoreWebView2.Reload();
            await Task.Delay(1000);
            await check("document.querySelector('[data-desk=project]')&&document.querySelector('.v2-context')?.textContent.includes('测试项目')");
            await js("window.localProjects()");
            await check("document.querySelector('.desk-current [data-history-open]')");
            await check("document.querySelector('[title=\"sample.csv\"]')");
            await snap("restored");
            var other=Path.Combine(data,"另一个项目");
            Directory.CreateDirectory(other);register(other);
            await js("document.querySelector('[data-desk=close]').click()");
            await Task.Delay(200);
            await js("document.querySelector('[data-add-group]').click();document.querySelector('[data-folder-pick]').click()");
            await check("document.querySelector('#groupName').value.length>0");
            await js("document.querySelector('#project-editor [value=ok]').click()");
            await check("document.querySelector('#desk header strong').textContent==='另一个项目'");
            await js("document.querySelector('[data-desk=close]').click()");
            await check("document.querySelector('.desk-current .group-name').textContent.includes('测试项目')");
            await js("document.querySelector('#chatGroups section [data-group-menu]').click()");
            await check("document.querySelector('[data-pick=files]')");
            await js("document.querySelector('[data-pick=files]').click()");
            await check("document.querySelector('#desk[open] [data-desk=skip]')");
            await js("document.querySelector('#desk [data-desk=skip]').click()");
            await check("!document.querySelector('#desk[open],.rw-ref,.desk-files')&&document.activeElement.id==='ask'");
            await check("document.querySelector('.desk-current .project-empty')?.textContent==='暂无对话'&&!document.querySelector('.desk-current [data-history-open],.v2-home-top,.rw-chat-title')");
            await js("let draft=document.querySelector('#ask');draft.value='不发送的测试输入';draft.dispatchEvent(new Event('input',{bubbles:true}));keepNow()");
            await check("!document.querySelector('.desk-current [data-history-open]')&&!localStorage.getItem('dy_keep').includes('不发送的测试输入')");
            await snap("skip");
            await check("document.querySelector('.desk-current .group-name').textContent.includes('另一个项目')&&!document.querySelector('[data-thread-ui=share]')");
            await js("document.querySelector('[data-navid=chat]').click()");
            await check("!document.querySelector('.desk-current')&&document.querySelector('[data-desk=project]')");
            await js("[...document.querySelectorAll('#chatGroups [data-history-open]')].find(x=>x.textContent.includes('检查文件质量')).click()");
            await check("document.querySelector('[data-thread-ui=share]')&&document.querySelector('#view').innerText.includes('sample.csv')");
            await Task.Delay(500);
            await snap("projects");
            Write("DONE");
        }catch(Exception err){Write(err.ToString());}
        finally{Close();}
    }
}
