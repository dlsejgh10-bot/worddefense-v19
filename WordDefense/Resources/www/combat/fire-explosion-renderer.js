/* Original fire ghost visuals, batched only at rendering time. */
(()=>{'use strict';const fireBoomNative11=fireBoom11;
// GPU batching of the original procedural shapes. Native renderer remains fallback.
let FIRE_GPU_FRAME11=0;
const FireGPU11=(()=>{
 let c,gl,program,vbo,atlas,back,ring,ringCanvas,ringKey='',ready=false,failed=false,backW=0,backH=0,maxTexture=0;
 const data=new Float32Array(32768);let length=0,width=1,height=1,left=0,top=0,matrix=null;
 const stats={batches:0,effects:0,fallbacks:0,initMs:0,pixels:0};
 const vs='attribute vec2 a_pos;attribute vec2 a_uv;attribute vec4 a_color;varying vec2 v_uv;varying vec4 v_color;void main(){gl_Position=vec4(a_pos,0.,1.);v_uv=a_uv;v_color=a_color;}';
 const fs='precision mediump float;uniform sampler2D u_tex;varying vec2 v_uv;varying vec4 v_color;void main(){gl_FragColor=texture2D(u_tex,v_uv)*v_color;}';
 function texture(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
 function prepare(){if(ready||failed)return ready;const at=performance.now();try{
  c=document.createElement('canvas');gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});if(!gl){failed=true;return false;}maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE);c.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;ready=false;});
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Fire shader compile');return s;};
  program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));const high=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision>0;gl.attachShader(program,shader(gl.FRAGMENT_SHADER,high?fs.replace('mediump','highp'):fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Fire shader link');gl.useProgram(program);
  vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(const [name,size,offset]of [['a_pos',2,0],['a_uv',2,8],['a_color',4,16]]){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,32,offset);}
  gl.uniform1i(gl.getUniformLocation(program,'u_tex'),0);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  atlas=texture();const a=document.createElement('canvas');a.width=1024;a.height=512;const g=a.getContext('2d');
  const stops=[[[0,'rgba(40,18,8,1)'],[1,'rgba(40,18,8,0)']],[[0,'rgba(78,62,58,1)'],[.6,'rgba(60,48,46,.6)'],[1,'rgba(50,40,40,0)']],[[0,'rgba(255,250,220,1)'],[.25,'rgba(255,214,90,.95)'],[.55,'rgba(255,120,30,.75)'],[.85,'rgba(200,40,10,.35)'],[1,'rgba(160,20,0,0)']],[[0,'rgba(255,190,70,.6)'],[1,'rgba(255,90,20,0)']],[[0,'rgba(255,255,240,1)'],[1,'rgba(255,230,160,0)']]];
  for(let i=0;i<6;i++){g.save();g.translate((i%4)*256+128,Math.floor(i/4)*256+128);g.beginPath();if(i===5){g.fillStyle='#fff';g.arc(0,0,120,0,Math.PI*2);}else{const v=g.createRadialGradient(0,0,0,0,0,120);for(const [at,col]of stops[i])v.addColorStop(at,col);g.fillStyle=v;if(i===0)g.ellipse(0,0,120,120*.32/.75,0,0,Math.PI*2);else g.arc(0,0,120,0,Math.PI*2);}g.fill();g.restore();}
  gl.bindTexture(gl.TEXTURE_2D,atlas);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a);back=texture();ring=texture();ringCanvas=document.createElement('canvas');
  c.width=c.height=1;gl.viewport(0,0,1,1);gl.bindTexture(gl.TEXTURE_2D,atlas);data.set([-1,-1,.125,.25,1,1,1,1,1,-1,.125,.25,1,1,1,1,-1,1,.125,.25,1,1,1,1]);gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,24));gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,3);gl.finish();ready=true;stats.initMs=performance.now()-at;return true;
 }catch(e){failed=true;ready=false;return false;}}
 function vertex(x,y,u,v,alpha,color){data[length++]=x/width*2-1;data[length++]=1-y/height*2;data[length++]=u;data[length++]=v;data[length++]=(color?.[0]??1)*alpha;data[length++]=(color?.[1]??1)*alpha;data[length++]=(color?.[2]??1)*alpha;data[length++]=alpha;}
 function quad(x,y,w,h,u0,v0,u1,v1,alpha=1,color){const X=x*matrix.a+matrix.e-left,Y=y*matrix.d+matrix.f-top,W=w*matrix.a,H=h*matrix.d;vertex(X,Y,u0,v0,alpha,color);vertex(X+W,Y,u1,v0,alpha,color);vertex(X,Y+H,u0,v1,alpha,color);vertex(X,Y+H,u0,v1,alpha,color);vertex(X+W,Y,u1,v0,alpha,color);vertex(X+W,Y+H,u1,v1,alpha,color);}
 function blob(kind,x,y,r,alpha=1,color){if(!(alpha>0)||!(r>0))return;const pad=r*128/120,ox=(kind%4)*256,oy=Math.floor(kind/4)*256;quad(x-pad,y-pad,pad*2,pad*2,ox/1024,oy/512,(ox+256)/1024,(oy+256)/512,alpha,color);}
 function flush(tex,add){if(!length)return;gl.bindTexture(gl.TEXTURE_2D,tex);gl.blendFunc(gl.ONE,add?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,length));gl.drawArrays(gl.TRIANGLES,0,length/8);length=0;}
 function draw(list,start,end){if(!ready||gl.isContextLost()||ctx.canvas.width>maxTexture||ctx.canvas.height>maxTexture)return false;
  matrix=ctx.getTransform();if(Math.abs(matrix.b)>1e-7||Math.abs(matrix.c)>1e-7||matrix.a<=0||matrix.d<=0||ctx.globalAlpha!==1||ctx.globalCompositeOperation!=='source-over'||ctx.filter!=='none'||ctx.shadowBlur)return false;
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;for(let i=start;i<end;i++){const f=list[i],ex=f.r*1.6+16,ey=f.r*1.3+80;l=Math.min(l,f.x-ex);r=Math.max(r,f.x+ex);t=Math.min(t,f.y-ey);b=Math.max(b,f.y+ey);}
  left=Math.max(0,Math.floor(l*matrix.a+matrix.e));top=Math.max(0,Math.floor(t*matrix.d+matrix.f));width=Math.min(ctx.canvas.width,Math.ceil(r*matrix.a+matrix.e))-left;height=Math.min(ctx.canvas.height,Math.ceil(b*matrix.d+matrix.f))-top;
  if(width<=0||height<=0)return true;if(width*height>2000000)return false;
  if(c.width!==width||c.height!==height){c.width=width;c.height=height;}gl.viewport(0,0,width,height);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.disable(gl.BLEND);
  gl.bindTexture(gl.TEXTURE_2D,back);if(backW!==ctx.canvas.width||backH!==ctx.canvas.height){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,ctx.canvas.width,ctx.canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);backW=ctx.canvas.width;backH=ctx.canvas.height;}gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,ctx.canvas);
  length=0;const original=matrix;matrix={a:1,d:1,e:0,f:0};quad(left,top,width,height,left/ctx.canvas.width,top/ctx.canvas.height,(left+width)/ctx.canvas.width,(top+height)/ctx.canvas.height);flush(back,false);matrix=original;gl.enable(gl.BLEND);
  for(let index=start;index<end;index++){
   const f=list[index],p=f.t/f.life,x=f.x,y=f.y-14,R=f.r,sd=f.seed||1,rn=i=>{const n=Math.sin(sd*12.9898+i*78.233)*43758.5453;return n-Math.floor(n);},eo=q=>1-Math.pow(1-q,3);
   blob(0,x,f.y+4,R*.75,.32*(1-p));flush(atlas,false);
   const q=Math.min(1,Math.max(0,p/.55));if(q<1){const rx=R*(.25+.85*eo(q)),ry=rx*.42,a=Math.pow(1-q,1.4),key=[rx,ry,a,matrix.a,matrix.d].join(':');
    const pad=16,w=Math.ceil((rx+pad)*2*matrix.a),h=Math.ceil((ry+pad)*2*matrix.d);
    if(key!==ringKey){ringKey=key;if(ringCanvas.width!==w||ringCanvas.height!==h){ringCanvas.width=w;ringCanvas.height=h;}const g=ringCanvas.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.setTransform(matrix.a,0,0,matrix.d,w/2,h/2);g.globalAlpha=a;g.lineWidth=3+9*(1-q);g.strokeStyle='rgba(255,170,80,.85)';g.beginPath();g.ellipse(0,0,rx,ry,0,0,6.283);g.stroke();g.lineWidth=1.5+3*(1-q);g.strokeStyle='rgba(255,240,200,.9)';g.beginPath();g.ellipse(0,0,rx*.97,ry*.97,0,0,6.283);g.stroke();gl.bindTexture(gl.TEXTURE_2D,ring);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ringCanvas);}
    quad(x-w/(2*matrix.a),f.y+4-h/(2*matrix.d),w/matrix.a,h/matrix.d,0,0,1,1);flush(ring,false);
   }
   for(let i=0;i<8;i++){const q=Math.min(1,Math.max(0,(p-.15-rn(i)*.12)/.75));if(q<=0||q>=1)continue;const a=i/8*6.283+rn(i+9),d=R*(.18+.32*eo(q))*(.7+.5*rn(i+3)),sx=x+Math.cos(a)*d,sy=y+Math.sin(a)*d*.55-30*q,sr=R*(.16+.2*q)*(.8+.4*rn(i+5)),al=.42*Math.sin(Math.PI*q);blob(1,sx,sy,sr,al);}flush(atlas,false);
   {const q=Math.min(1,Math.max(0,p/.62)),fr=R*(.24+.52*eo(q)),a=q<1?Math.min(1,1.25*Math.pow(1-q,.6)):0;if(a>.01){blob(2,x,y,fr,a);for(let i=0;i<6;i++){const aa=i/6*6.283+rn(i+20)*.8,d=fr*.55,bx=x+Math.cos(aa)*d,by=y+Math.sin(aa)*d*.8,br=fr*(.38+.2*rn(i+30));blob(3,bx,by,br,a);}}}
   {const q=p/.14;if(q<1)blob(4,x,y,R*(.35+.25*q),.85*(1-q)*(1-q));}
   for(let i=0;i<18;i++){const q=Math.min(1,Math.max(0,(p-.03)/(.7+.25*rn(i+40))));if(q<=0||q>=1)continue;const a=rn(i)*6.283,v=R*(.55+.7*rn(i+50)),ex=x+Math.cos(a)*v*eo(q),ey=y+Math.sin(a)*v*.6*eo(q)-40*Math.sin(Math.PI*Math.min(1,q*1.2))*(.5+rn(i+60))+30*q*q,er=(2.4+2.4*rn(i+70))*(1-q*.6),al=1-q;blob(5,ex,ey,er,al,i%3?[1,179/255,71/255]:[1,241/255,176/255]);blob(5,ex,ey,er*2.4,al*.35,[1,106/255,26/255]);}flush(atlas,true);
  }
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.rect(left,top,width,height);ctx.clip();ctx.globalCompositeOperation='copy';ctx.drawImage(c,left,top);ctx.restore();stats.batches++;stats.effects+=end-start;stats.pixels=width*height;return true;
 }
 return{prepare,draw,stats,available:()=>ready&&!gl.isContextLost(),disable:()=>{failed=true;ready=false;}};
})();
FireGPU11.prepare();
fireBoom11=function(f,p){if(f._fireGPUFrame11===FIRE_GPU_FRAME11)return;const start=G.fx.indexOf(f);let end=start+1;if(start>=0)while(end<G.fx.length&&G.fx[end].k==='fireboom'&&!!G.fx[end].ui===!!f.ui&&!G.fx[end].dk)end++;if(end-start>=3){try{if(FireGPU11.draw(G.fx,start,end)){for(let i=start;i<end;i++)G.fx[i]._fireGPUFrame11=FIRE_GPU_FRAME11;return;}}catch(e){FireGPU11.disable();}}FireGPU11.stats.fallbacks++;fireBoomNative11(f,p);}

const prior=drawFx;drawFx=function(){FIRE_GPU_FRAME11++;return prior.apply(this,arguments);};window.WDFireExplosion=FireGPU11;
})();
