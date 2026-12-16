using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Collections.Generic;

// Skills are data. The client reads instructions and never launches bundled code.
partial class Duanyan {
    sealed class SkillIssue : Exception { public SkillIssue(string text):base(text){} }
    readonly System.Threading.SemaphoreSlim skillGate=new System.Threading.SemaphoreSlim(1);
    static bool samePath(string a,string b){return String.Equals(a,b,StringComparison.OrdinalIgnoreCase);}
    static void checkSkillPath(string path){
        for(var d=new DirectoryInfo(path);d!=null;d=d.Parent)
            if(!d.Exists||(d.Attributes&FileAttributes.ReparsePoint)!=0)
                throw new SkillIssue("文件夹不存在或使用了链接，请选择本地普通文件夹。");
    }
    static string manifest(string dir){
        return Path.Combine(dir,"SKILL.md");
    }
    static string readSkill(string dir){
        checkSkillPath(dir);
        var f=new FileInfo(manifest(dir));
        if(!f.Exists||(f.Attributes&FileAttributes.ReparsePoint)!=0)
            throw new SkillIssue("请提供直接包含 SKILL.md 的技能文件夹。");
        if(f.Length>131072)throw new SkillIssue("SKILL.md 不能超过 128 KB。");
        string text;
        try{text=File.ReadAllText(f.FullName,new UTF8Encoding(false,true)).Trim();}
        catch(DecoderFallbackException){throw new SkillIssue("请将 SKILL.md 保存为 UTF-8 文本。");}
        if(text.Length==0||text.Contains("\0"))throw new SkillIssue("SKILL.md 需要包含有效的技能说明。");
        return text;
    }
    static bool validSkillId(string id){
        return !String.IsNullOrWhiteSpace(id)&&!id.StartsWith(".")&&id==id.Trim()&&!id.EndsWith(".")&&id.IndexOfAny(Path.GetInvalidFileNameChars())<0;
    }
    static string skillDir(string root,string id){
        if(!validSkillId(id))throw new SkillIssue("技能文件夹名称无效。");
        var path=Path.Combine(root,id);
        checkSkillPath(path);
        return path;
    }
    static object skillListing(string root){
        var items=new List<object>();
        foreach(var dir in Directory.EnumerateDirectories(root)){
            string id=Path.GetFileName(dir);
            if(!validSkillId(id))continue;
            try{
                checkSkillPath(dir);
                if(!File.Exists(manifest(dir)))continue;
                var text=readSkill(dir);
                items.Add(new {id,head=text.Substring(0,Math.Min(text.Length,2048)),stamp=File.GetLastWriteTimeUtc(manifest(dir)).Ticks.ToString()});
            }catch(SkillIssue){}catch(IOException){}catch(UnauthorizedAccessException){}
        }
        return new {root,items};
    }
    static void copySkill(string src,string dest,ref long bytes,ref int count){
        checkSkillPath(src);
        Directory.CreateDirectory(dest);
        foreach(string entry in Directory.EnumerateFileSystemEntries(src)){
            string name=Path.GetFileName(entry);
            if(samePath(name,".git"))continue;
            if(++count>4096)throw new SkillIssue("技能文件过多，最多支持 4096 项。");
            var attrs=File.GetAttributes(entry);
            if((attrs&FileAttributes.ReparsePoint)!=0)throw new SkillIssue("技能中包含链接，请改用普通文件。");
            string target=Path.Combine(dest,name);
            if((attrs&FileAttributes.Directory)!=0)copySkill(entry,target,ref bytes,ref count);
            else{
                bytes+=new FileInfo(entry).Length;
                if(bytes>104857600)throw new SkillIssue("技能文件总大小不能超过 100 MB。");
                File.Copy(entry,target,false);
            }
        }
    }
    static void moveSkill(string source,string target){
        // A newly written manifest can still be open briefly on Windows.
        for(int i=0;;i++){
            try{Directory.Move(source,target);return;}
            catch(IOException){if(i>=4||Directory.Exists(target))throw;}
            catch(UnauthorizedAccessException){if(i>=4||Directory.Exists(target))throw;}
            System.Threading.Thread.Sleep(80*(i+1));
        }
    }
    static string installSkill(string root,string input){
        if(input.Length<3||!Char.IsLetter(input[0])||input[1]!=':'||!"/\\".Contains(input[2])||input.Substring(2).Contains(":"))
            throw new SkillIssue("请使用本机文件夹的完整路径。");
        var src=Path.GetFullPath(input).TrimEnd('\\');
        if(new DriveInfo(Path.GetPathRoot(src)).DriveType==DriveType.Network)
            throw new SkillIssue("仅支持本地磁盘上的技能。");
        if(samePath(Path.GetFileName(src),"SKILL.md")&&File.Exists(src))src=Path.GetDirectoryName(src);
        string id=Path.GetFileName(src);
        if(!validSkillId(id)||samePath(src,root)||(root+"\\").StartsWith(src+"\\",StringComparison.OrdinalIgnoreCase))
            throw new SkillIssue("请指定单个技能的文件夹。");
        readSkill(src);
        string dest=Path.Combine(root,id);
        if(samePath(dest,src))return id;
        if((src+"\\").StartsWith(root+"\\",StringComparison.OrdinalIgnoreCase))
            throw new SkillIssue("请将技能文件夹直接放在 Skills 目录下。");
        if(Directory.Exists(dest)||File.Exists(dest))throw new SkillIssue("Skills 目录中已有同名项目，未覆盖任何文件。");
        string temp=Path.Combine(root,".adding-"+Guid.NewGuid().ToString("N"));
        long bytes=0;int count=0;
        try{
            copySkill(src,temp,ref bytes,ref count);
            readSkill(temp);
            moveSkill(temp,dest);
        }finally{
            if(Directory.Exists(temp))Directory.Delete(temp,true);
        }
        return id;
    }
    async Task<object> skills(string action,string id,string input){
        await skillGate.WaitAsync();
        try{
            var baseDir=storage;
            return await Task.Run<object>(()=>{
                checkSkillPath(baseDir);
                string root=Path.Combine(baseDir,"Skills");
                Directory.CreateDirectory(root);
                checkSkillPath(root);
                switch(action){
                    case "skillList":return skillListing(root);
                    case "skillRead":return readSkill(skillDir(root,id));
                    case "skillOpen":reveal(id==""?root:skillDir(root,id));return true;
                    case "skillInstall":return installSkill(root,input);
                    case "skillRemove":
                        if(!samePath(input,root))throw new SkillIssue("存储位置已变更，请刷新后重试。");
                        var dir=skillDir(root,id);
                        readSkill(dir);
                        var bin=Path.Combine(root,".removed");
                        Directory.CreateDirectory(bin);checkSkillPath(bin);
                        moveSkill(dir,Path.Combine(bin,id+"-"+Guid.NewGuid().ToString("N").Substring(0,8)));
                        return true;
                }
                throw new SkillIssue("不支持此技能操作。");
            });
        }finally{skillGate.Release();}
    }
}
