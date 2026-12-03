/**
 * Runs synchronously in <head> before first paint: applies the persisted appearance so the page never flashes the
 * wrong colour scheme / accent / type scale while React hydrates. Mirrors AppearanceApplier (which keeps it in sync after).
 * Must stay dependency-free and wrapped in try/catch: a bad localStorage value can never block rendering.
 */
export const BOOT_SCRIPT = `(function(){try{
var r=document.documentElement,s=r.style,d=r.dataset,p={};
try{p=(JSON.parse(localStorage.getItem("devbot-prefs")||"{}").state)||{}}catch(e){}
var tg=window.Telegram&&window.Telegram.WebApp,inTg=!!(tg&&tg.initData);
var os=matchMedia("(prefers-color-scheme: dark)").matches,t=p.theme||"system";
var dark=t==="dark"||(t==="light"?false:(t==="telegram"&&inTg)?tg.colorScheme==="dark":os);
r.classList.toggle("dark",dark);
var old=!(p.design>=2);if(old&&(!p.accent||p.accent==="telegram"))p.accent="iris";
d.accent=p.accent||"iris";d.sidebar=p.sidebar||"auto";d.contrast=p.contrast||"normal";d.focus=p.focusRing||"keyboard";d.density=p.density||"comfortable";d.radius=p.radius||"rounded";if(typeof p.radiusPx==="number")s.setProperty("--radius",(p.radiusPx/16)+"rem");d.layout=p.layout||"standard";d.bg=p.background||"contrast";d.motion=p.motion||"full";d.beam=p.borderBeam===false?"off":"on";
d.meta=p.showMeta===false?"off":"on";d.avatars=p.showAvatars===false?"off":"on";
var y=p.type;if(y){if(y.baseSize)s.setProperty("--fs-scale",String(y.baseSize/16));if(y.headingScale)s.setProperty("--hs",String(y.headingScale));if(y.lineHeight)s.setProperty("--lh",String(y.lineHeight));}
var A={blue:"#3b82f6",violet:"#8b5cf6",emerald:"#10b981",amber:"#f59e0b",rose:"#f43f5e"},a=p.accent==="custom"?p.customAccent:A[p.accent];
if(a&&/^#[0-9a-f]{6}$/i.test(a)){var n=parseInt(a.slice(1),16),c=[n>>16&255,n>>8&255,n&255].map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});
s.setProperty("--primary",a);s.setProperty("--primary-foreground",.2126*c[0]+.7152*c[1]+.0722*c[2]>.42?"#09090b":"#fafafa")}
else if(p.accent==="neutral"){s.setProperty("--primary","var(--foreground)");s.setProperty("--primary-foreground","var(--background)")}
}catch(e){}})();`;
