using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;

// Keep the resizable system frame, but reserve the caption for workspace controls.
partial class Duanyan {
    [DllImport("user32.dll")] static extern bool ReleaseCapture();
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr hwnd,int msg,IntPtr w,IntPtr l);
    [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr hwnd);
    protected override void WndProc(ref Message m){
        if(m.Msg==0x83 && m.LParam!=IntPtr.Zero){
            int left=Marshal.ReadInt32(m.LParam),top=Marshal.ReadInt32(m.LParam,4);
            base.WndProc(ref m);
            Marshal.WriteInt32(m.LParam,4,top+(IsZoomed(m.HWnd)?Math.Max(0,Marshal.ReadInt32(m.LParam)-left):0));
            m.Result=IntPtr.Zero;
            return;
        }
        base.WndProc(ref m);
    }
    // The top grip shares the caption paint instead of reserving a second strip.
    static int topGrip(Control sender,MouseEventArgs e){
        var form=sender.FindForm();
        if(form.WindowState!=FormWindowState.Normal||e.Y>=SystemInformation.FrameBorderSize.Height)return 0;
        int x=sender.Left+e.X;
        return x<8?13:x>=form.ClientSize.Width-8?14:12;
    }
    void wireGrip(Control control){
        control.MouseMove+=(s,e)=>{
            int hit=topGrip(control,e);
            control.Cursor=hit==13?Cursors.SizeNWSE:hit==14?Cursors.SizeNESW:hit==12?Cursors.SizeNS:Cursors.Default;
        };
        control.MouseDown+=(s,e)=>{
            int hit=topGrip(control,e);
            if(hit==0||e.Button!=MouseButtons.Left)return;
            ReleaseCapture();SendMessage(Handle,0xA1,(IntPtr)hit,IntPtr.Zero);
        };
    }
    readonly ToolTip frameTips=new ToolTip();
    // A caption control must never become the form's default action.
    sealed partial class CaptionButton : Button {
        public CaptionButton(bool keyboard){
            SetStyle(ControlStyles.Selectable,keyboard);
            TabStop=keyboard;
        }
        public override void NotifyDefault(bool value){base.NotifyDefault(false);}
        protected override bool ShowFocusCues {get{return TabStop && base.ShowFocusCues;}}
    }
    Button sidebarButton;
    async void toggleMax(){
        // WebView2 may re-enter at the first tab stop during a window state change.
        if(view.CoreWebView2!=null){
            try{await view.CoreWebView2.ExecuteScriptAsync("window.preserveCaptionFocus?.()");}
            catch(InvalidOperationException){/* Window is closing or the renderer has exited. */}
        }
        if(IsDisposed||Disposing)return;
        WindowState=WindowState==FormWindowState.Maximized?FormWindowState.Normal:FormWindowState.Maximized;
    }
    void installFrame(){
        float scale;
        using(var g=CreateGraphics())scale=g.DpiX/96f;
        var bar=new Panel{Dock=DockStyle.Top,Height=(int)(34*scale),BackColor=Color.FromArgb(245,247,249)};
        Controls.Add(bar);wireGrip(bar);
        bar.MouseDown+=(s,e)=>{
            if(e.Button==MouseButtons.Left){
                if(topGrip(bar,e)!=0)return;
                if(e.Clicks==2){toggleMax();return;}
                ReleaseCapture();SendMessage(Handle,0xA1,(IntPtr)2,IntPtr.Zero);
            }
            if(e.Button==MouseButtons.Right){
                Point p=bar.PointToScreen(e.Location);
                SendMessage(Handle,0x313,IntPtr.Zero,(IntPtr)((p.Y<<16)|(p.X&65535)));
            }
        };
        foreach(string name in new[]{"切换侧边栏","最小化","最大化","关闭"}){
            bool side=name=="切换侧边栏",close=name=="关闭";
            var btn=new CaptionButton(side){Dock=side?DockStyle.Left:DockStyle.Right,Width=(int)((side?60:46)*scale),
                FlatStyle=FlatStyle.Flat,AccessibleName=name,BackColor=bar.BackColor};
            btn.FlatAppearance.BorderSize=0;
            btn.FlatAppearance.MouseOverBackColor=close?Color.FromArgb(196,43,28):Color.FromArgb(229,233,238);
            btn.FlatAppearance.MouseDownBackColor=close?Color.Firebrick:Color.FromArgb(214,220,228);
            frameTips.SetToolTip(btn,name);
            btn.Paint+=(s,e)=>{
                var g=e.Graphics;
                g.TranslateTransform((float)Math.Floor(btn.Width/2f),(float)Math.Floor(btn.Height/2f));
                g.ScaleTransform(scale,scale);
                using(var pen=new Pen(close&&btn.ClientRectangle.Contains(btn.PointToClient(Cursor.Position))?Color.White:Color.FromArgb(43,57,74),1)){
                    if(side){g.DrawRectangle(pen,-7,-6,14,12);g.DrawLine(pen,-2,-6,-2,6);}
                    else if(close){g.DrawLine(pen,-5,-5,5,5);g.DrawLine(pen,-5,5,5,-5);}
                    else if(name=="最小化")g.DrawLine(pen,-5,0,5,0);
                    else if(WindowState==FormWindowState.Maximized){
                        g.DrawRectangle(pen,-5,-3,8,8);
                        g.DrawLines(pen,new[]{new Point(-3,-4),new Point(-3,-5),new Point(5,-5),new Point(5,3),new Point(4,3)});
                    }else g.DrawRectangle(pen,-5,-5,10,10);
                }
            };
            if(side)sidebarButton=btn;
            if(name=="最大化")Resize+=(s,e)=>{
                btn.AccessibleName=WindowState==FormWindowState.Maximized?"还原":"最大化";
                frameTips.SetToolTip(btn,btn.AccessibleName);btn.Invalidate();
            };
            btn.Click+=(s,e)=>{
                if(side){
                    if(view.CoreWebView2!=null){view.Focus();view.CoreWebView2.ExecuteScriptAsync("window.toggleDesktopSidebar?.()");}
                }else if(close)Close();
                else if(name=="最小化")WindowState=FormWindowState.Minimized;
                else toggleMax();
            };
            bar.Controls.Add(btn);wireGrip(btn);
        }
        FormClosed+=(s,e)=>frameTips.Dispose();
    }
}
