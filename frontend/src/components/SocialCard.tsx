import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import html2canvas from "html2canvas";
import { Button } from "@/components/ui/button";
import { Download, Share2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import logoSrc from "@/assets/Colored_white.png";

interface Props {
  url: string;
  title: string;
  subtitle?: string;   // formatted date e.g. "30 May"
  ownerName?: string;  // first name
  eventLabel?: string; // e.g. "Birthday"
  themePrimary: string;
  themeBg: string;
}

// ─── Design configs ───────────────────────────────────────────────
const DESIGNS = [
  { id:1, label:"Floral Elegance", vibe:"Feminine",  bg:"#f9f2ec", accent:"#c4816a", ink:"#2c1f1a" },
  { id:2, label:"Ornamental",      vibe:"Feminine",  bg:"#fdf8f2", accent:"#ff2d6f", ink:"#1c1c1c" },
  { id:3, label:"Modern Blush",    vibe:"Feminine",  bg:"#fce8ee", accent:"#ff2d6f", ink:"#1c1c1c" },
  { id:4, label:"Midnight Bold",   vibe:"Masculine", bg:"#0d1117", accent:"#3b82f6", ink:"#f0f6ff" },
  { id:5, label:"Obsidian",        vibe:"Masculine", bg:"#111111", accent:"#e5a100", ink:"#f5f5f5" },
];

// ─── Helpers ──────────────────────────────────────────────────────
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

function rrPath(ctx: CanvasRenderingContext2D, x:number, y:number, w:number, h:number, r:number) {
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r);
  ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  ctx.lineTo(x+r,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-r);
  ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y);
  ctx.closePath();
}

function diamond(ctx: CanvasRenderingContext2D, x:number, y:number, s:number, color:string) {
  ctx.save(); ctx.translate(x,y); ctx.rotate(Math.PI/4);
  ctx.fillStyle=color; ctx.fillRect(-s/2,-s/2,s,s); ctx.restore();
}

// ─── SVG sub-components ───────────────────────────────────────────

/** Floral corner scrollwork */
function ScrollCorner({ deg, style }: { deg:number; style: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" style={{ position:"absolute", width:52, height:52, transform:`rotate(${deg}deg)`, ...style }}>
      <g stroke="#c4816a" strokeWidth="0.9" strokeLinecap="round">
        <line x1="10" y1="10" x2="10" y2="56" strokeWidth="1.1"/>
        <line x1="10" y1="10" x2="56" y2="10" strokeWidth="1.1"/>
        <path d="M10,10 C10,22 20,26 20,22 C20,18 14,14 10,18"/>
        <path d="M10,10 C22,10 26,20 22,20 C18,20 14,14 18,10"/>
        <rect x="7" y="7" width="6" height="6" transform="rotate(45 10 10)" fill="#c4816a" stroke="none"/>
        <circle cx="10" cy="34" r="1.5" fill="#c4816a" stroke="none"/>
        <circle cx="10" cy="46" r="1.5" fill="#c4816a" stroke="none"/>
        <circle cx="34" cy="10" r="1.5" fill="#c4816a" stroke="none"/>
        <circle cx="46" cy="10" r="1.5" fill="#c4816a" stroke="none"/>
        <path d="M10,52 C13,56 17,54 15,51" strokeWidth="0.7"/>
        <path d="M52,10 C56,13 54,17 51,15" strokeWidth="0.7"/>
      </g>
    </svg>
  );
}

/** Simplified watercolor floral side decoration */
function FloralSide({ side }: { side:"left"|"right" }) {
  const flip = side === "right" ? "scale(-1,1)" : undefined;
  return (
    <svg viewBox="0 0 80 260" fill="none" style={{ position:"absolute", [side]:0, top:"18%", height:"60%", width:52, opacity:0.65, transform:side==="right"?"scaleX(-1)":undefined }}>
      {/* stem */}
      <path d="M55,250 Q48,190 56,140 Q64,90 52,40" stroke="#b5a08a" strokeWidth="1.3" fill="none"/>
      {/* leaves */}
      <ellipse cx="42" cy="210" rx="13" ry="26" fill="#bec7a6" opacity="0.55" transform="rotate(-22 42 210)"/>
      <ellipse cx="64" cy="175" rx="11" ry="20" fill="#b5c09c" opacity="0.5" transform="rotate(28 64 175)"/>
      <ellipse cx="38" cy="135" rx="9" ry="18" fill="#bec7a6" opacity="0.5" transform="rotate(-18 38 135)"/>
      {/* large rose */}
      <ellipse cx="50" cy="88" rx="20" ry="20" fill="#f2c8c4" opacity="0.45"/>
      <ellipse cx="46" cy="84" rx="15" ry="14" fill="#edafa9" opacity="0.55"/>
      <ellipse cx="51" cy="89" rx="10" ry="10" fill="#e89e98" opacity="0.6"/>
      <ellipse cx="49" cy="87" rx="6" ry="6"   fill="#e08880" opacity="0.7"/>
      {/* small rose */}
      <ellipse cx="48" cy="185" rx="14" ry="14" fill="#f2c8c4" opacity="0.4"/>
      <ellipse cx="45" cy="182" rx="10" ry="9"  fill="#edafa9" opacity="0.5"/>
      <ellipse cx="48" cy="185" rx="6" ry="6"   fill="#e89e98" opacity="0.55"/>
      {/* berries */}
      <circle cx="62" cy="155" r="3.5" fill="#d4a090" opacity="0.55"/>
      <circle cx="66" cy="150" r="2.8" fill="#d4a090" opacity="0.5"/>
      <circle cx="69" cy="157" r="3"   fill="#d4a090" opacity="0.5"/>
    </svg>
  );
}

/** Pink ornamental L-corner */
function LCorner({ deg, style }: { deg:number; style: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 50 50" fill="none" style={{ position:"absolute", width:42, height:42, transform:`rotate(${deg}deg)`, ...style }}>
      <g stroke="#ff2d6f" strokeWidth="1.2" strokeLinecap="round">
        <line x1="8" y1="8" x2="8" y2="38"/>
        <line x1="8" y1="8" x2="38" y2="8"/>
        <rect x="4.5" y="4.5" width="7" height="7" transform="rotate(45 8 8)" fill="#ff2d6f" stroke="none"/>
        <circle cx="8" cy="20" r="1.2" fill="#ff2d6f" stroke="none"/>
        <circle cx="8" cy="30" r="1.2" fill="#ff2d6f" stroke="none"/>
        <circle cx="20" cy="8" r="1.2" fill="#ff2d6f" stroke="none"/>
        <circle cx="30" cy="8" r="1.2" fill="#ff2d6f" stroke="none"/>
      </g>
    </svg>
  );
}

/** Geometric bracket corner */
function BracketCorner({ deg, color, style }: { deg:number; color:string; style:React.CSSProperties }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" style={{ position:"absolute", width:36, height:36, transform:`rotate(${deg}deg)`, ...style }}>
      <polyline points="4,28 4,4 28,4" stroke={color} strokeWidth="3" strokeLinecap="square" fill="none"/>
    </svg>
  );
}

// ─── Design 1: Floral Elegance ────────────────────────────────────
function DesignFloral({ d, line1, line2, subtitle, displayUrl, url, qrRef }: any) {
  const { bg, accent, ink } = d;
  return (
    <div style={{ background:bg, width:"100%", height:"100%", display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center", padding:"28px 16px 20px", boxSizing:"border-box", position:"relative", overflow:"hidden" }}>
      {/* Inner border */}
      <div style={{ position:"absolute", inset:10, border:`1px solid ${accent}`, borderRadius:4, pointerEvents:"none", opacity:0.5 }}/>
      {/* Corner scrollwork */}
      <ScrollCorner deg={0}   style={{ top:4,   left:4   }}/>
      <ScrollCorner deg={90}  style={{ top:4,   right:4  }}/>
      <ScrollCorner deg={180} style={{ bottom:4, right:4 }}/>
      <ScrollCorner deg={270} style={{ bottom:4, left:4  }}/>
      {/* Floral sides */}
      <FloralSide side="left"/>
      <FloralSide side="right"/>

      {/* Header */}
      <div style={{ fontSize:7.5, letterSpacing:"0.3em", color:ink, opacity:0.6, marginBottom:8, marginTop:4 }}>YOU'RE INVITED TO GIFT</div>
      <div style={{ width:40, height:0.5, background:accent, marginBottom:6, opacity:0.6 }}/>

      {/* Name + event — both dark */}
      <div style={{ fontFamily:"Georgia,serif", fontSize:line1.length>8?28:34, fontWeight:700, color:ink, lineHeight:1.05, marginBottom:2 }}>{line1}</div>
      <div style={{ fontFamily:"Georgia,serif", fontSize:line2.length>10?26:32, fontWeight:700, color:ink, lineHeight:1.05, marginBottom:10 }}>{line2}</div>

      {/* Date in accent */}
      {subtitle && (
        <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:8 }}>
          <svg width="12" height="8" viewBox="0 0 12 8"><path d="M0 4 L4 0 L8 4 L4 8 Z" fill={accent}/></svg>
          <span style={{ fontSize:8.5, letterSpacing:"0.22em", color:accent, fontWeight:600 }}>{subtitle.toUpperCase()}</span>
          <svg width="12" height="8" viewBox="0 0 12 8"><path d="M0 4 L4 0 L8 4 L4 8 Z" fill={accent}/></svg>
        </div>
      )}

      {/* Thin rule + diamond */}
      <div style={{ display:"flex", alignItems:"center", gap:6, width:"70%", marginBottom:8 }}>
        <div style={{ flex:1, height:0.5, background:accent, opacity:0.5 }}/>
        <div style={{ width:5, height:5, background:accent, transform:"rotate(45deg)", opacity:0.7, flexShrink:0 }}/>
        <div style={{ flex:1, height:0.5, background:accent, opacity:0.5 }}/>
      </div>

      <div style={{ fontSize:7.5, color:ink, opacity:0.55, marginBottom:8 }}>Scan below to view the wishlist</div>

      {/* QR */}
      <div ref={qrRef} style={{ border:`1.5px solid ${accent}`, borderRadius:10, padding:6, background:"#fff", marginBottom:8 }}>
        <QRCodeCanvas value={url} size={384} style={{ width:95, height:95, display:"block" }} bgColor="#ffffff" fgColor={ink}/>
      </div>

      {/* URL */}
      <div style={{ fontSize:9, color:accent, fontWeight:600, marginBottom:6 }}>{displayUrl}</div>
      <div style={{ width:"60%", borderTop:`0.7px dotted ${accent}`, opacity:0.5, margin:"4px 0 8px" }}/>
      <img src={logoSrc} alt="piickabuuu" style={{ height:22, width:"auto", objectFit:"contain" }}/>
    </div>
  );
}

// ─── Design 2: Ornamental ─────────────────────────────────────────
function DesignOrnamental({ d, line1, line2, subtitle, displayUrl, url, qrRef }: any) {
  const { bg, accent, ink } = d;
  return (
    <div style={{ background:bg, width:"100%", height:"100%", display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center", padding:"32px 18px 20px", boxSizing:"border-box", position:"relative" }}>
      <div style={{ position:"absolute", inset:10, border:`1px solid ${accent}`, borderRadius:5, pointerEvents:"none" }}/>
      <LCorner deg={0}   style={{ top:4,    left:4    }}/>
      <LCorner deg={90}  style={{ top:4,    right:4   }}/>
      <LCorner deg={180} style={{ bottom:4, right:4   }}/>
      <LCorner deg={270} style={{ bottom:4, left:4    }}/>

      <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:6 }}>
        <div style={{ width:5, height:5, background:accent, transform:"rotate(45deg)" }}/>
        <span style={{ fontSize:7.5, letterSpacing:"0.28em", color:ink, opacity:0.65 }}>YOU'RE INVITED TO GIFT</span>
        <div style={{ width:5, height:5, background:accent, transform:"rotate(45deg)" }}/>
      </div>
      <div style={{ width:48, height:0.5, background:accent, marginBottom:6 }}/>

      {line1 && <div style={{ fontFamily:"Georgia,serif", fontSize:line1.length>8?28:34, fontWeight:700, color:ink, lineHeight:1.05 }}>{line1}</div>}
      <div style={{ fontFamily:"Georgia,serif", fontSize:line2.length>10?26:32, fontWeight:700, color:accent, lineHeight:1.05, marginBottom:8 }}>{line2}</div>

      {subtitle && (
        <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:8 }}>
          <div style={{ width:4, height:4, background:accent, transform:"rotate(45deg)" }}/>
          <span style={{ fontSize:8, letterSpacing:"0.2em", color:ink, opacity:0.6 }}>{subtitle.toUpperCase()}</span>
          <div style={{ width:4, height:4, background:accent, transform:"rotate(45deg)" }}/>
        </div>
      )}

      <div style={{ display:"flex", alignItems:"center", gap:6, width:"75%", marginBottom:8 }}>
        <div style={{ flex:1, height:0.5, background:accent }}/>
        <div style={{ width:5, height:5, background:accent, transform:"rotate(45deg)", flexShrink:0 }}/>
        <div style={{ flex:1, height:0.5, background:accent }}/>
      </div>

      <div style={{ display:"flex", alignItems:"center", gap:4, marginBottom:8 }}>
        <div style={{ width:4, height:4, background:accent, transform:"rotate(45deg)" }}/>
        <span style={{ fontSize:7, letterSpacing:"0.15em", color:ink, opacity:0.6 }}>SCAN BELOW TO VIEW THE WISHLIST</span>
        <div style={{ width:4, height:4, background:accent, transform:"rotate(45deg)" }}/>
      </div>

      <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:8 }}>
        <svg width="9" height="9" viewBox="0 0 24 24" fill={accent}><path d="M12 2L13.5 10L22 12L13.5 14L12 22L10.5 14L2 12L10.5 10Z"/></svg>
        <div ref={qrRef} style={{ border:`2px solid ${accent}`, borderRadius:8, padding:5, background:"#fff" }}>
          <QRCodeCanvas value={url} size={384} style={{ width:92, height:92, display:"block" }} bgColor="#ffffff" fgColor={ink}/>
        </div>
        <svg width="9" height="9" viewBox="0 0 24 24" fill={accent}><path d="M12 2L13.5 10L22 12L13.5 14L12 22L10.5 14L2 12L10.5 10Z"/></svg>
      </div>

      <div style={{ fontSize:9, color:accent, fontWeight:600, marginBottom:6 }}>{displayUrl}</div>
      <div style={{ width:"60%", borderTop:`1px dotted ${accent}`, margin:"4px 0 8px" }}/>
      <img src={logoSrc} alt="piickabuuu" style={{ height:22, width:"auto", objectFit:"contain" }}/>
    </div>
  );
}

// ─── Design 3: Modern Blush ───────────────────────────────────────
function DesignModernBlush({ d, line1, line2, subtitle, displayUrl, url, qrRef }: any) {
  const { bg, accent, ink } = d;
  return (
    <div style={{ background:bg, width:"100%", height:"100%", display:"flex", flexDirection:"column", alignItems:"flex-start", padding:"22px 20px 18px", boxSizing:"border-box", position:"relative", overflow:"hidden" }}>
      {/* Spark marks */}
      <div style={{ position:"absolute", top:52, left:14 }}>
        {[[-6,-2,48],[-1,6,28],[5,-3,62]].map(([x,y,r],i)=>(
          <div key={i} style={{ position:"absolute", left:x, top:y, width:14, height:2.5, background:accent, borderRadius:2, transform:`rotate(${r}deg)` }}/>
        ))}
      </div>
      {/* Logo top center */}
      <img src={logoSrc} alt="piickabuuu" style={{ height:24, width:"auto", objectFit:"contain", alignSelf:"center", marginBottom:14 }}/>

      <div style={{ fontFamily:"Arial Black,sans-serif", fontSize:28, fontWeight:900, color:ink, lineHeight:1.0, marginBottom:0 }}>I made a</div>
      <div style={{ fontFamily:"Arial Black,sans-serif", fontSize:34, fontWeight:900, color:accent, lineHeight:1.0, marginBottom:4 }}>wishlist</div>
      <svg width="110" height="10" viewBox="0 0 110 10" style={{ marginBottom:8 }}>
        <path d="M0 7 Q28 0 55 7 Q82 14 110 7" stroke={accent} strokeWidth="2.5" fill="none" strokeLinecap="round"/>
      </svg>

      <div style={{ fontSize:10.5, color:ink, fontWeight:500, marginBottom:14, alignSelf:"center" }}>
        For my <span style={{ color:accent, fontWeight:700 }}>{line2}</span>{subtitle && <> on <span style={{ color:accent }}>{subtitle}</span></>}
      </div>

      <div style={{ position:"relative", display:"flex", alignItems:"center", gap:8, marginBottom:8, alignSelf:"center" }}>
        <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
          {[48,-32,64].map((r,i)=><div key={i} style={{ width:11, height:2, background:accent, borderRadius:2, transform:`rotate(${r}deg)` }}/>)}
        </div>
        <div ref={qrRef} style={{ border:`2px solid ${accent}`, borderRadius:12, padding:7, background:"#fff" }}>
          <QRCodeCanvas value={url} size={384} style={{ width:96, height:96, display:"block" }} bgColor="#ffffff" fgColor={ink}/>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
          {[-48,32,-64].map((r,i)=><div key={i} style={{ width:11, height:2, background:accent, borderRadius:2, transform:`rotate(${r}deg)` }}/>)}
        </div>
      </div>

      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" style={{ alignSelf:"center", marginBottom:4 }}>
        <path d="M7 17L17 7M17 7H9M17 7V15"/>
      </svg>
      <div style={{ fontSize:10, fontWeight:700, color:ink, alignSelf:"center", marginBottom:2 }}>Scan to see</div>
      <div style={{ fontSize:9, color:ink, opacity:0.65, alignSelf:"center", marginBottom:10 }}>what I'd love to receive</div>

      <div style={{ display:"flex", alignItems:"center", gap:6, border:`1.5px solid ${accent}`, borderRadius:99, padding:"5px 14px", alignSelf:"center", marginBottom:10 }}>
        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c-4 4-4 16 0 20M12 2c4 4 4 16 0 20"/></svg>
        <span style={{ fontSize:9, color:ink, fontWeight:600 }}>{displayUrl}</span>
      </div>

      <div style={{ display:"flex", alignItems:"center", gap:4, alignSelf:"center" }}>
        <div style={{ width:40, height:0.5, background:accent, opacity:0.4 }}/>
        <svg width="9" height="9" viewBox="0 0 24 24" fill={accent}><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
        <div style={{ width:40, height:0.5, background:accent, opacity:0.4 }}/>
      </div>
      <div style={{ fontSize:7.5, color:ink, opacity:0.45, alignSelf:"center", marginTop:4 }}>No pressure, just sharing</div>
    </div>
  );
}

// ─── Design 4: Midnight Bold ──────────────────────────────────────
function DesignMidnight({ d, line1, line2, subtitle, displayUrl, url, qrRef }: any) {
  const { bg, accent, ink } = d;
  return (
    <div style={{ background:bg, width:"100%", height:"100%", display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center", padding:"0 20px 20px", boxSizing:"border-box", position:"relative" }}>
      {/* Top stripe */}
      <div style={{ width:"100%", height:4, background:accent, marginBottom:18 }}/>
      {/* Bracket corners */}
      <BracketCorner deg={0}   color={accent} style={{ top:4,    left:4    }}/>
      <BracketCorner deg={90}  color={accent} style={{ top:4,    right:4   }}/>
      <BracketCorner deg={180} color={accent} style={{ bottom:4, right:4   }}/>
      <BracketCorner deg={270} color={accent} style={{ bottom:4, left:4    }}/>

      <img src={logoSrc} alt="piickabuuu" style={{ height:22, width:"auto", objectFit:"contain", filter:"brightness(0) invert(1)", marginBottom:12 }}/>

      <div style={{ fontSize:8, letterSpacing:"0.38em", color:accent, textTransform:"uppercase", fontWeight:700, marginBottom:8 }}>Wishlist · {line2}</div>

      {line1 && <div style={{ fontFamily:"Arial Black,sans-serif", fontSize:line1.length>8?24:30, fontWeight:900, color:ink, lineHeight:1 }}>{line1}</div>}
      <div style={{ fontFamily:"Arial Black,sans-serif", fontSize:line2.length>10?22:28, fontWeight:900, color:accent, lineHeight:1, marginBottom:10 }}>{line2}</div>

      {subtitle && (
        <div style={{ display:"flex", alignItems:"center", gap:6, width:"80%", marginBottom:14 }}>
          <div style={{ flex:1, height:1, background:accent, opacity:0.35 }}/>
          <span style={{ fontSize:8.5, color:ink, opacity:0.6, letterSpacing:"0.15em" }}>{subtitle}</span>
          <div style={{ flex:1, height:1, background:accent, opacity:0.35 }}/>
        </div>
      )}

      <div ref={qrRef} style={{ border:`2px solid ${accent}`, borderRadius:8, padding:7, background:"#fff", marginBottom:10 }}>
        <QRCodeCanvas value={url} size={384} style={{ width:98, height:98, display:"block" }} bgColor="#ffffff" fgColor="#0d1117"/>
      </div>

      <div style={{ fontSize:8.5, color:accent, fontWeight:700, letterSpacing:"0.18em", textTransform:"uppercase", marginBottom:6 }}>Scan to View</div>
      <div style={{ background:"#1e3a5f", borderRadius:6, padding:"5px 14px", marginBottom:"auto" }}>
        <span style={{ fontSize:9, color:ink, fontWeight:600 }}>{displayUrl}</span>
      </div>

      {/* Bottom stripe */}
      <div style={{ width:"100%", height:4, background:accent, marginTop:16 }}/>
    </div>
  );
}

// ─── Design 5: Obsidian ───────────────────────────────────────────
function DesignObsidian({ d, line1, line2, subtitle, displayUrl, url, qrRef }: any) {
  const { bg, accent, ink } = d;
  return (
    <div style={{ background:bg, width:"100%", height:"100%", display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center", padding:"22px 18px 18px", boxSizing:"border-box", position:"relative" }}>
      {/* Gold corner brackets */}
      <BracketCorner deg={0}   color={accent} style={{ top:8,    left:8    }}/>
      <BracketCorner deg={90}  color={accent} style={{ top:8,    right:8   }}/>
      <BracketCorner deg={180} color={accent} style={{ bottom:8, right:8   }}/>
      <BracketCorner deg={270} color={accent} style={{ bottom:8, left:8    }}/>
      {/* Gold outer line */}
      <div style={{ position:"absolute", inset:16, border:`1px solid ${accent}`, opacity:0.25, pointerEvents:"none" }}/>

      <img src={logoSrc} alt="piickabuuu" style={{ height:22, width:"auto", objectFit:"contain", filter:"brightness(0) invert(1)", marginBottom:10 }}/>

      {/* Gold mono label */}
      <div style={{ fontSize:7.5, letterSpacing:"0.4em", color:accent, textTransform:"uppercase", fontWeight:600, marginBottom:6 }}>Gift Wishlist</div>

      {/* Thin gold rule */}
      <div style={{ width:60, height:0.5, background:accent, marginBottom:10, opacity:0.6 }}/>

      {line1 && <div style={{ fontFamily:"Georgia,serif", fontSize:line1.length>8?24:30, fontWeight:700, color:ink, lineHeight:1.05 }}>{line1}</div>}
      <div style={{ fontFamily:"Georgia,serif", fontSize:line2.length>10?22:28, fontWeight:700, color:accent, lineHeight:1.05, marginBottom:8 }}>{line2}</div>

      {subtitle && (
        <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:12 }}>
          <div style={{ width:18, height:0.5, background:accent, opacity:0.6 }}/>
          <span style={{ fontSize:8, color:ink, opacity:0.5, letterSpacing:"0.22em" }}>{subtitle.toUpperCase()}</span>
          <div style={{ width:18, height:0.5, background:accent, opacity:0.6 }}/>
        </div>
      )}

      <div ref={qrRef} style={{ border:`2px solid ${accent}`, borderRadius:4, padding:7, background:"#fff", marginBottom:8 }}>
        <QRCodeCanvas value={url} size={384} style={{ width:98, height:98, display:"block" }} bgColor="#ffffff" fgColor="#111111"/>
      </div>

      <div style={{ fontSize:8, color:accent, fontWeight:600, letterSpacing:"0.2em", textTransform:"uppercase", marginBottom:6 }}>Scan to Gift</div>
      <div style={{ fontSize:8.5, color:ink, opacity:0.45, marginBottom:12 }}>{displayUrl}</div>

      {/* Gold pill tag */}
      <div style={{ background:accent, borderRadius:99, padding:"4px 18px" }}>
        <span style={{ fontSize:8, color:bg, fontWeight:700, letterSpacing:"0.18em" }}>WISH OUT LOUD</span>
      </div>
    </div>
  );
}

// ─── Renderers map ────────────────────────────────────────────────
const RENDERERS = [DesignFloral, DesignOrnamental, DesignModernBlush, DesignMidnight, DesignObsidian];

// ─── Main component ───────────────────────────────────────────────
export function SocialCard({ url, title, subtitle, ownerName, eventLabel }: Props) {
  const qrRef      = useRef<HTMLDivElement>(null);
  const hiddenQrRef = useRef<HTMLDivElement>(null);
  const cardRef    = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const [busy, setBusy] = useState<"download"|"share"|null>(null);

  const d = DESIGNS[idx];
  const line1      = ownerName ? `${ownerName}'s` : "";
  const line2      = eventLabel || title;
  const displayUrl = url.replace(/^https?:\/\//, "");

  const prev = () => setIdx(i => (i - 1 + DESIGNS.length) % DESIGNS.length);
  const next = () => setIdx(i => (i + 1) % DESIGNS.length);

  const rendererProps = { d, line1, line2, subtitle, displayUrl, url, qrRef };

  // Build canvas at full download resolution
  const buildCanvas = async (): Promise<HTMLCanvasElement> => {
    const W = 900, H = 1350;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d")!;
    const { accent, ink, bg } = d;
    const cx = W / 2;

    // Background
    if (idx === 2) {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#fff0f4"); g.addColorStop(1, "#fcd8e4");
      ctx.fillStyle = g;
    } else { ctx.fillStyle = bg; }
    ctx.fillRect(0, 0, W, H);

    // Get high-res QR from hidden canvas
    const hqCanvas = hiddenQrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    const logo = await loadImage(logoSrc).catch(() => null);

    // ── per-design canvas drawing ──
    ctx.textAlign = "center";

    if (idx === 0) { // Floral
      ctx.strokeStyle = accent; ctx.lineWidth = 1.8;
      rrPath(ctx, 32, 32, W-64, H-64, 8); ctx.stroke();
      ctx.lineWidth = 0.8; rrPath(ctx, 44, 44, W-88, H-88, 5); ctx.stroke();
      let y = 140;
      ctx.fillStyle = ink; ctx.globalAlpha = 0.6; ctx.font = "500 24px Georgia,serif";
      ctx.fillText("YOU'RE INVITED TO GIFT", cx, y); ctx.globalAlpha = 1; y += 42;
      ctx.strokeStyle = accent; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(cx-50,y); ctx.lineTo(cx+50,y); ctx.stroke(); y += 30;
      if (line1) { ctx.fillStyle = ink; ctx.font = `700 ${line1.length>10?90:108}px Georgia,serif`; ctx.fillText(line1, cx, y+80); y += 100; }
      ctx.fillStyle = ink; ctx.font = `700 ${line2.length>10?88:106}px Georgia,serif`; ctx.fillText(line2, cx, y+86); y += 138;
      if (subtitle) {
        ctx.fillStyle = accent; ctx.font = "600 28px Georgia,serif";
        ctx.fillText(`❖  ${subtitle.toUpperCase()}  ❖`, cx, y); y += 48;
      }
      ctx.strokeStyle = accent; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(cx-200,y); ctx.lineTo(cx-14,y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx+14,y); ctx.lineTo(cx+200,y); ctx.stroke();
      diamond(ctx, cx, y, 12, accent); y += 48;
      ctx.fillStyle = ink; ctx.globalAlpha = 0.55; ctx.font = "400 28px Georgia,serif";
      ctx.fillText("Scan below to view the wishlist", cx, y); ctx.globalAlpha = 1; y += 54;
      if (hqCanvas) {
        const qs = 392, qx = cx-qs/2;
        ctx.strokeStyle = accent; ctx.lineWidth = 2.5; rrPath(ctx, qx-22, y-12, qs+44, qs+44, 16); ctx.stroke();
        ctx.fillStyle = "#fff"; rrPath(ctx, qx-20, y-10, qs+40, qs+40, 14); ctx.fill();
        ctx.drawImage(hqCanvas, qx, y, qs, qs); y += qs + 50;
      }
      ctx.fillStyle = accent; ctx.font = "600 30px Georgia,serif"; ctx.fillText(displayUrl, cx, y); y += 40;
      ctx.strokeStyle = accent; ctx.lineWidth = 1; ctx.setLineDash([4,8]);
      ctx.beginPath(); ctx.moveTo(cx-200,y); ctx.lineTo(cx+200,y); ctx.stroke(); ctx.setLineDash([]); y += 36;
      if (logo) { const lw=280,lh=Math.round(280*(logo.height/logo.width)); ctx.drawImage(logo,cx-lw/2,y,lw,lh); }

    } else if (idx === 1) { // Ornamental
      ctx.strokeStyle = accent; ctx.lineWidth = 2; rrPath(ctx, 28, 28, W-56, H-56, 12); ctx.stroke();
      ctx.lineWidth = 0.8; rrPath(ctx, 40, 40, W-80, H-80, 8); ctx.stroke();
      let y = 175;
      ctx.fillStyle = ink; ctx.font = "500 22px Georgia,serif";
      ctx.fillText("YOU'RE INVITED TO GIFT", cx, y); y += 46;
      ctx.strokeStyle=accent; ctx.lineWidth=0.8; ctx.beginPath(); ctx.moveTo(cx-55,y); ctx.lineTo(cx+55,y); ctx.stroke(); y += 44;
      if (line1) { ctx.fillStyle=ink; ctx.font=`700 ${line1.length>10?74:88}px Georgia,serif`; ctx.fillText(line1,cx,y+66); y+=84; }
      ctx.fillStyle=accent; ctx.font=`700 ${line2.length>10?72:88}px Georgia,serif`; ctx.fillText(line2,cx,y+70); y+=122;
      if (subtitle) { ctx.fillStyle=ink; ctx.font="600 26px Georgia,serif"; ctx.fillText(subtitle.toUpperCase(),cx,y); y+=54; }
      ctx.strokeStyle=accent; ctx.lineWidth=0.8;
      ctx.beginPath(); ctx.moveTo(cx-200,y); ctx.lineTo(cx-14,y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx+14,y); ctx.lineTo(cx+200,y); ctx.stroke();
      diamond(ctx,cx,y,11,accent); y+=52;
      ctx.fillStyle=ink; ctx.font="500 20px Georgia,serif"; ctx.fillText("SCAN BELOW TO VIEW THE WISHLIST",cx,y); y+=50;
      if (hqCanvas) {
        const qs=320,qx=cx-qs/2;
        ctx.strokeStyle=accent; ctx.lineWidth=3; rrPath(ctx,qx-22,y-12,qs+44,qs+44,16); ctx.stroke();
        ctx.fillStyle="#fff"; rrPath(ctx,qx-20,y-10,qs+40,qs+40,14); ctx.fill();
        ctx.drawImage(hqCanvas,qx,y,qs,qs); y+=qs+54;
      }
      ctx.fillStyle=accent; ctx.font="600 26px Georgia,serif"; ctx.fillText(displayUrl,cx,y); y+=44;
      ctx.strokeStyle=accent; ctx.lineWidth=1; ctx.setLineDash([4,8]);
      ctx.beginPath(); ctx.moveTo(cx-200,y); ctx.lineTo(cx+200,y); ctx.stroke(); ctx.setLineDash([]); y+=46;
      if (logo) { const lw=200,lh=Math.round(200*(logo.height/logo.width)); ctx.drawImage(logo,cx-lw/2,y,lw,lh); }

    } else if (idx === 2) { // Modern Blush
      if (logo) { const lw=280,lh=Math.round(280*(logo.height/logo.width)); ctx.drawImage(logo,cx-lw/2,60,lw,lh); }
      let y = 60 + Math.round(280*(logo?.height||60)/( logo?.width||280)) + 30;
      ctx.fillStyle=ink; ctx.font="900 130px Arial Black,sans-serif"; ctx.textAlign="left";
      ctx.fillText("I made a",80,y+100); y+=120;
      ctx.fillStyle=accent; ctx.font="900 148px Arial Black,sans-serif"; ctx.fillText("wishlist",80,y+120); y+=155;
      ctx.textAlign="center";
      if (subtitle) { ctx.fillStyle=ink; ctx.font="500 36px Arial,sans-serif"; ctx.fillText(`For my ${line2} on ${subtitle}`,cx,y); y+=60; }
      if (hqCanvas) {
        const qs=420,qx=cx-qs/2;
        ctx.strokeStyle=accent; ctx.lineWidth=3; rrPath(ctx,qx-24,y,qs+48,qs+48,24); ctx.stroke();
        ctx.fillStyle="#fff"; rrPath(ctx,qx-22,y+2,qs+44,qs+44,22); ctx.fill();
        ctx.drawImage(hqCanvas,qx,y+24,qs,qs); y+=qs+80;
      }
      ctx.fillStyle=ink; ctx.font="700 36px Arial,sans-serif"; ctx.fillText("Scan to see what I'd love to receive",cx,y); y+=54;
      ctx.strokeStyle=accent; ctx.lineWidth=1.5; rrPath(ctx,cx-230,y,460,58,29); ctx.stroke();
      ctx.fillStyle=accent; ctx.font="600 28px Arial,sans-serif"; ctx.fillText(displayUrl,cx,y+38); y+=80;
      ctx.fillStyle=ink; ctx.globalAlpha=0.45; ctx.font="400 26px Arial,sans-serif"; ctx.fillText("No pressure, just sharing",cx,y); ctx.globalAlpha=1;

    } else if (idx === 3) { // Midnight Bold
      ctx.fillStyle=accent; ctx.fillRect(0,0,W,16); ctx.fillRect(0,H-16,W,16);
      // bracket corners
      [[60,20],[W-60,20],[W-60,H-20],[60,H-20]].forEach(([x,y]:any,i)=>{
        ctx.save(); ctx.translate(x,y); ctx.rotate(i*Math.PI/2);
        ctx.strokeStyle=accent; ctx.lineWidth=5; ctx.lineCap="square";
        ctx.beginPath(); ctx.moveTo(0,60); ctx.lineTo(0,0); ctx.lineTo(60,0); ctx.stroke();
        ctx.restore();
      });
      if (logo) { const lw=260,lh=Math.round(260*(logo.height/logo.width)); ctx.filter="brightness(0) invert(1)"; ctx.drawImage(logo,cx-lw/2,60,lw,lh); ctx.filter="none"; }
      let y = 60 + Math.round(260*(logo?.height||60)/(logo?.width||260)) + 36;
      ctx.fillStyle=accent; ctx.font="700 22px Arial,sans-serif"; ctx.letterSpacing="6px";
      ctx.fillText(`WISHLIST · ${line2.toUpperCase()}`,cx,y); y+=50;
      if (line1) { ctx.fillStyle=ink; ctx.font=`900 ${line1.length>10?90:108}px Arial Black,sans-serif`; ctx.fillText(line1,cx,y+84); y+=104; }
      ctx.fillStyle=accent; ctx.font=`900 ${line2.length>10?88:108}px Arial Black,sans-serif`; ctx.fillText(line2,cx,y+84); y+=136;
      if (subtitle) { ctx.fillStyle=ink; ctx.globalAlpha=0.6; ctx.font="600 28px Arial,sans-serif"; ctx.fillText(subtitle,cx,y); ctx.globalAlpha=1; y+=50; }
      if (hqCanvas) {
        const qs=372,qx=cx-qs/2;
        ctx.strokeStyle=accent; ctx.lineWidth=2; rrPath(ctx,qx-22,y,qs+44,qs+44,12); ctx.stroke();
        ctx.fillStyle="#fff"; rrPath(ctx,qx-20,y+2,qs+40,qs+40,10); ctx.fill();
        ctx.drawImage(hqCanvas,qx,y+22,qs,qs); y+=qs+56;
      }
      ctx.fillStyle=accent; ctx.font="700 26px Arial,sans-serif"; ctx.fillText("SCAN TO VIEW",cx,y); y+=44;
      ctx.fillStyle="#1e3a5f"; rrPath(ctx,cx-230,y,460,58,10); ctx.fill();
      ctx.fillStyle=ink; ctx.font="600 28px Arial,sans-serif"; ctx.fillText(displayUrl,cx,y+38);

    } else { // Obsidian
      [[70,22],[W-70,22],[W-70,H-22],[70,H-22]].forEach(([x,y]:any,i)=>{
        ctx.save(); ctx.translate(x,y); ctx.rotate(i*Math.PI/2);
        ctx.strokeStyle=accent; ctx.lineWidth=4.5; ctx.lineCap="square";
        ctx.beginPath(); ctx.moveTo(0,56); ctx.lineTo(0,0); ctx.lineTo(56,0); ctx.stroke();
        ctx.restore();
      });
      ctx.strokeStyle=accent; ctx.globalAlpha=0.2; ctx.lineWidth=1;
      rrPath(ctx,50,50,W-100,H-100,4); ctx.stroke(); ctx.globalAlpha=1;
      if (logo) { const lw=260,lh=Math.round(260*(logo.height/logo.width)); ctx.filter="brightness(0) invert(1)"; ctx.drawImage(logo,cx-lw/2,60,lw,lh); ctx.filter="none"; }
      let y = 60 + Math.round(260*(logo?.height||60)/(logo?.width||260)) + 30;
      ctx.fillStyle=accent; ctx.font="700 22px Georgia,serif"; ctx.fillText("GIFT WISHLIST",cx,y); y+=36;
      ctx.strokeStyle=accent; ctx.lineWidth=0.8; ctx.globalAlpha=0.55;
      ctx.beginPath(); ctx.moveTo(cx-80,y); ctx.lineTo(cx+80,y); ctx.stroke(); ctx.globalAlpha=1; y+=36;
      if (line1) { ctx.fillStyle=ink; ctx.font=`700 ${line1.length>10?90:108}px Georgia,serif`; ctx.fillText(line1,cx,y+84); y+=104; }
      ctx.fillStyle=accent; ctx.font=`700 ${line2.length>10?88:108}px Georgia,serif`; ctx.fillText(line2,cx,y+84); y+=136;
      if (subtitle) { ctx.fillStyle=ink; ctx.globalAlpha=0.5; ctx.font="600 28px Georgia,serif"; ctx.fillText(subtitle.toUpperCase(),cx,y); ctx.globalAlpha=1; y+=50; }
      if (hqCanvas) {
        const qs=372,qx=cx-qs/2;
        ctx.strokeStyle=accent; ctx.lineWidth=2.5; rrPath(ctx,qx-22,y,qs+44,qs+44,6); ctx.stroke();
        ctx.fillStyle="#fff"; rrPath(ctx,qx-20,y+2,qs+40,qs+40,4); ctx.fill();
        ctx.drawImage(hqCanvas,qx,y+22,qs,qs); y+=qs+56;
      }
      ctx.fillStyle=accent; ctx.font="700 26px Georgia,serif"; ctx.fillText("SCAN TO GIFT",cx,y); y+=44;
      ctx.fillStyle=ink; ctx.globalAlpha=0.45; ctx.font="500 26px Georgia,serif"; ctx.fillText(displayUrl,cx,y); ctx.globalAlpha=1;
      ctx.fillStyle=accent; rrPath(ctx,cx-160,H-90,320,50,25); ctx.fill();
      ctx.fillStyle=bg; ctx.font="700 24px Georgia,serif"; ctx.fillText("WISH OUT LOUD",cx,H-58);
    }

    return c;
  };

  // Capture the actual preview card to PNG, so the download matches it exactly.
  const captureCard = async (): Promise<HTMLCanvasElement> => {
    const el = cardRef.current!;
    const scale = Math.max(3, Math.ceil(1080 / (el.offsetWidth || 270)));
    return html2canvas(el, { scale, backgroundColor: null, useCORS: true, logging: false });
  };

  const handleDownload = async () => {
    setBusy("download");
    try {
      const c = await captureCard();
      const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `pickabuuu-${DESIGNS[idx].label.toLowerCase().replace(/\s+/g,"-")}.png`;
      link.click();
      toast.success("Card downloaded!");
    } catch (e: any) { toast.error(e.message ?? "Download failed"); }
    finally { setBusy(null); }
  };

  const handleShare = async () => {
    setBusy("share");
    try {
      const c = await captureCard();
      const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
      const file = new File([blob], "pickabuuu-card.png", { type: "image/png" });

      if (!navigator.share) {
        toast.error("Direct sharing is only available on mobile browsers (Chrome/Safari). Use Download instead.");
        return;
      }
      if (!navigator.canShare?.({ files: [file] })) {
        toast.error("Your browser doesn't support image sharing. Use Download to save and share manually.");
        return;
      }

      // Opens native OS share sheet — Instagram Stories, WhatsApp, etc.
      await navigator.share({ files: [file] });

    } catch (e: any) {
      if ((e as Error).name !== "AbortError") toast.error("Could not open share sheet.");
    } finally { setBusy(null); }
  };

  const Renderer = RENDERERS[idx];

  return (
    <div className="space-y-4">
      {/* Design label */}
      <div className="flex items-center justify-between text-xs px-1">
        <span className="font-semibold text-foreground">{DESIGNS[idx].label}</span>
        <span className="text-muted-foreground text-[10px]">{DESIGNS[idx].vibe}</span>
      </div>

      {/* Card + arrows */}
      <div style={{ position:"relative", maxWidth:270, margin:"0 auto" }}>
        <div ref={cardRef} style={{ width:"100%", aspectRatio:"2/3", borderRadius:12, overflow:"hidden", boxShadow:"0 8px 32px rgba(0,0,0,0.18)" }}>
          <Renderer {...rendererProps}/>
        </div>
        <button onClick={prev} style={{ position:"absolute", left:-18, top:"50%", transform:"translateY(-50%)", background:"white", border:"1px solid #e5e7eb", borderRadius:"50%", width:32, height:32, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", boxShadow:"0 2px 8px rgba(0,0,0,0.1)", zIndex:10 }}>
          <ChevronLeft size={16}/>
        </button>
        <button onClick={next} style={{ position:"absolute", right:-18, top:"50%", transform:"translateY(-50%)", background:"white", border:"1px solid #e5e7eb", borderRadius:"50%", width:32, height:32, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", boxShadow:"0 2px 8px rgba(0,0,0,0.1)", zIndex:10 }}>
          <ChevronRight size={16}/>
        </button>
      </div>

      {/* Dot indicators */}
      <div style={{ display:"flex", justifyContent:"center", gap:6 }}>
        {DESIGNS.map((_,i)=>(
          <button key={i} onClick={()=>setIdx(i)} style={{ width:i===idx?18:7, height:7, borderRadius:99, background:i===idx?d.accent:"#d1d5db", border:"none", cursor:"pointer", transition:"all 0.2s", padding:0 }}/>
        ))}
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={handleShare} disabled={!!busy} variant="outline" className="rounded-full">
          <Share2 className="mr-1 h-4 w-4" /> {busy==="share" ? "Generating…" : "Share Image"}
        </Button>
        <Button onClick={handleDownload} disabled={!!busy} className="rounded-full bg-foreground text-background hover:bg-foreground/90">
          <Download className="mr-1 h-4 w-4" /> {busy==="download" ? "Saving…" : "Download"}
        </Button>
      </div>
      <p className="text-[10px] text-muted-foreground text-center -mt-1">
        Share Image opens Instagram, WhatsApp &amp; more on mobile
      </p>

      {/* Hidden high-res QR for canvas download */}
      <div ref={hiddenQrRef} style={{ position:"absolute", opacity:0, pointerEvents:"none", left:-9999, top:-9999 }}>
        <QRCodeCanvas value={url} size={420} bgColor="#ffffff" fgColor={d.ink}/>
      </div>
    </div>
  );
}
