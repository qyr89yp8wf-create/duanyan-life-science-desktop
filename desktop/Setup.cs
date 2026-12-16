using System;
using System.Windows.Forms;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Diagnostics;

static class Setup {
    [STAThread]
    static int Main(string[] args){
        Application.EnableVisualStyles();
        bool test=args.Length==1&&args[0]=="--verify";
        string target=test?Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"qa","desktop","package-"+Guid.NewGuid().ToString("N")):
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","DuanyanDesktopV2");
        const string caption="端砚 · 生命科学 Desktop v2";
        try{
            if(!test&&MessageBox.Show("安装到当前用户目录并创建桌面和开始菜单快捷方式？\n\n"+target+"\n\n如已安装，请先退出客户端。更新保留本地数据。",caption,MessageBoxButtons.OKCancel)!=DialogResult.OK)return 0;
            Directory.CreateDirectory(target);
            using(var source=Assembly.GetExecutingAssembly().GetManifestResourceStream("app.zip"))
            using(var zip=new ZipArchive(source,ZipArchiveMode.Read)){
                foreach(var entry in zip.Entries){
                    string path=Path.GetFullPath(Path.Combine(target,entry.FullName));
                    if(!path.StartsWith(target+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
                    Directory.CreateDirectory(Path.GetDirectoryName(path));
                    if(entry.Name!="")entry.ExtractToFile(path,true);
                }
            }
            var exe=Path.Combine(target,"Duanyan.exe");
            dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
            foreach(var folder in new[]{Environment.SpecialFolder.DesktopDirectory,Environment.SpecialFolder.Programs}){
                string place=test?target:Environment.GetFolderPath(folder);
                dynamic link=shell.CreateShortcut(Path.Combine(place,"端砚生命科学 Desktop V2.lnk"));
                link.TargetPath=exe;link.WorkingDirectory=target;link.IconLocation=exe+",0";link.Save();
            }
            if(!test)Process.Start(exe);
            return 0;
        }catch(Exception ex){
            if(!test)MessageBox.Show("安装未完成，请关闭正在运行的客户端后重试。\n"+ex.Message,caption);
            return 1;
        }
    }
}
