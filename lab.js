const $=id=>document.getElementById(id), I=[1,0,0,0,1,0,0,0,1], G=[.299,.587,.114], Y=[...G,-.14713,-.28886,.436,.615,-.51499,-.10001]
const groups=[
{Outline:[-1,-1,-1,-1,8,-1,-1,-1,-1],Sharpen:[0,-1,0,-1,5,-1,0,-1,0],Gaussian:[1,2,1,2,4,2,1,2,1],Average:Array(9).fill(1),'Average 5×5':Array(25).fill(1),Laplacian:[0,1,0,1,-4,1,0,1,0],'Sobel X':[-1,0,1,-2,0,2,-1,0,1],'Sobel Y':[-1,-2,-1,0,0,0,1,2,1],Emboss:[-2,-1,0,-1,1,1,0,1,2],Identity:[0,0,0,0,1,0,0,0,0],Median:null},
{Rotation:30,Translation:60,Scaling:1.4,Shear:.3,'Flip horizontal':0,'Flip vertical':0,'Custom affine':0},
{'RGB mixer':I,Grayscale:[...G,...G,...G],Red:[1,0,0,0,0,0,0,0,0],Green:[0,0,0,0,1,0,0,0,0],Blue:[0,0,0,0,0,0,0,0,1],'Swap R/B':[0,0,1,0,1,0,1,0,0],Sepia:[.393,.769,.189,.349,.686,.168,.272,.534,.131],YUV:Y,HSV:null},
{Threshold:0,Erosion:0,Dilation:0,Opening:0,Closing:0,'Region growing':0}]
let mode,op,m,w,h,A,B,x,y,locked=false,custom=false,seed,raw,inv
const src=$('src'),dst=$('dst'),preset=$('preset'),controls=$('controls'),num=id=>Number($(id)?.value||0),fmt=v=>+v.toFixed(3),clamp=(v,max=255)=>Math.min(max,Math.max(0,v)),index=(a,b)=>4*(clamp(b,h-1)*w+clamp(a,w-1))
function slider(id,label,min,max,val,step=1){return '<output id="'+id+'Out">'+val+'</output><label for="'+id+'">'+label+'</label><input id="'+id+'" type=range min="'+min+'" max="'+max+'" value="'+val+'" step="'+step+'">'}
function grid(n,label){return '<label>'+label+'</label><div class=grid style="grid-template-columns:repeat('+n+',1fr)">'+m.map((v,i)=>'<input aria-label="Row '+(1+Math.floor(i/n))+' column '+(i%n+1)+'" type=number step=any '+(mode===1&&i>5?'readonly':'')+'>').join('')+'</div>'}
let representation='basic'
function viewMatrix(){
 const [a,b,u,c,d,v]=m
 if(representation==='basic')return [a,-b,-c,d,u,-v]
 if(representation==='cv'){
  const X=(w-1)/2,Y=(h-1)/2
  return [a,b,u+(1-a)*X-b*Y,c,d,v-c*X+(1-d)*Y]
 }
 return m
}
function editGeometry(t){
 const i=+t.dataset.slot,n=+t.value
 if(representation==='basic'){
  m[[0,1,3,4,2,5][i]]=[1,2,5].includes(i)?-n:n
 }else if(representation==='cv'){
  const q=viewMatrix(),X=(w-1)/2,Y=(h-1)/2
  q[i]=n
  const [a,b,u,c,d,v]=q
  m=[a,b,u+(a-1)*X+b*Y,c,d,v+c*X+(d-1)*Y,0,0,1]
 }else if(i<6)m[i]=n
}
function geometryPanel(){
 $('representation').value=representation
 const basic=representation==='basic',cv=representation==='cv'
 const cells=(start,count,cols,title)=>'<div><label>'+title+'</label><div class="grid" style="grid-template-columns:repeat('+cols+',1fr)">'+Array.from({length:count},(_,i)=>'<input type="number" step="any" data-slot="'+(start+i)+'" aria-label="'+title+' row '+(1+Math.floor(i/cols))+' column '+(1+i%cols)+'" '+(start+i>=6?'readonly':'')+'>').join('')+'</div></div>'
 const axes=(math,label)=>'<div class="'+(math===basic?'currentAxis':'')+'"><svg aria-hidden="true" viewBox="0 0 100 76"><g stroke="currentColor" fill="none" stroke-width="2"><path d="M9 38H82l-5 -4m5 4l-5 4"/><path d="'+(math?'M40 65V10l-4 5m4 -5l4 5':'M40 10V65l-4 -5m4 5l4 -5')+'"/></g><circle cx="40" cy="38" r="3" fill="currentColor"/><g fill="currentColor" font-size="12"><text x="84" y="42">+x</text><text x="47" y="'+(math?15:68)+'">+y</text></g></svg>'+label+'</div>'
 $('matrixView').innerHTML=(basic?'<div class="pair">'+cells(0,4,2,'Matrix A')+'<b>+</b>'+cells(4,2,1,'Vector t')+'</div>':cells(0,cv?6:9,3,cv?'OpenCV · 2 × 3':'Homogeneous · 3 × 3'))+
 '<strong>'+(basic?'p′ = A p + t':cv?'[x′, y′]ᵀ = M [x, y, 1]ᵀ':'[x′, y′, 1]ᵀ = H [x, y, 1]ᵀ')+'</strong><div class="axes">'+axes(true,'Math · y up')+axes(false,'Image · y down')+'</div><p>'+
 (basic?'Origin at the image center. As in the slides, positive y points up. A downward shift has a negative y component.':cv?'Origin at the top-left pixel. The last column includes the offset for rotation or scaling about the image center. Use this forward matrix with cv2.warpAffine.':'Origin at the image center. The last column includes the shift. The fixed bottom row keeps the homogeneous coordinate equal to 1.')+'</p>'
 showMatrix()
}
function showMatrix(write=true){
 const q=mode===1?viewMatrix():m
 controls.querySelectorAll('.grid input').forEach((e,i)=>{
  if(write)e.value=mode===1?+q[i].toPrecision(10):+q[i].toFixed(6)
  e.className=q[i]>0?'pos':q[i]<0?'neg':''
  if(mode===1){
   e.title=String(q[i])
   e.style.fontSize=e.value.length>9?'10px':e.value.length>7?'11px':'13px'
  }
 })
}
function geometry(){
 let a=num('angle')*Math.PI/180,c=+Math.cos(a).toFixed(15),s=+Math.sin(a).toFixed(15)
 m=[c,s,num('dx'),-s,c,num('dy'),0,0,1]
 if(op==='Scaling')m[0]=m[4]=num('zoom')
 if(op==='Shear')m[1]=num('shear')
 if(op==='Flip horizontal')m[0]=-1
 if(op==='Flip vertical')m[4]=-1
}
function setup(){
 op=preset.value;custom=false;locked=false
 $('hint').textContent=op==='Region growing'?'Click either image to select a new seed pixel.':mode===1?'Point at either image to choose an output coordinate. The original marker follows its source. Click to lock or release.':'Move over either image to explore. Click to lock or release a pixel.'
 let v=groups[mode][op],html='',d=''
 if(mode===0){
 m=v?.slice()
 d=({Outline:'Subtract the eight neighbors from eight times the center pixel to reveal edges.',Median:'Replace each channel with the middle of nine sorted values. This nonlinear filter has no fixed weights.',Gaussian:'Give nearby pixels more weight to smooth fine detail.',Sharpen:'Enhance detail by subtracting the four nearest neighbors.'})[op]||'Slide the weights across each channel. Multiply matching values, then add the products.'
 if(m)html=grid(Math.sqrt(m.length),'Kernel weights')+slider('div','Divisor',1,100,Math.max(1,m.reduce((a,b)=>a+b)))+slider('bias','Bias',-255,255,op==='Emboss'?128:0)+'<label for=border>Border pixels</label><select id=border><option>Replicate</option><option>Zero padding</option></select><p>Weights apply as shown (cross-correlation). Results are clipped to 0–255.</p>'
 }else if(mode===1){
 d='Positive angles turn counterclockwise. Switch matrix views to describe the same transform.'
 html=({Rotation:slider('angle','Angle (°)',-180,180,30),Translation:slider('dx','Horizontal (px)',-w,w,Math.min(60,w>>2))+slider('dy','Downward (px)',-h,h,Math.min(30,h>>2)),Scaling:slider('zoom','Scale',.1,3,1.4,.05),Shear:slider('shear','Horizontal shear',-2,2,.3,.05)})[op]||''
 controls.innerHTML=html;geometry()
 html+='<label for=representation>Matrix representation</label><select id=representation><option value=basic>Basic · 2 × 2 + vector</option><option value=cv>OpenCV · 2 × 3</option><option value=hom>Homogeneous · 3 × 3</option></select><div id=matrixView></div>'+'<label for=interp>Interpolation</label><select id=interp><option>Bilinear</option><option>Nearest neighbor</option></select><p>Edit a coefficient to customize the transform. Reset restores preset controls. The frame stays fixed. Samples outside the image are black. Bilinear sampling repeats the edge within the outer half pixel.</p>'
 }else if(mode===2){
 m=v?.slice();d=op==='HSV'?'Hue is an angle in degrees. Saturation and value range from 0 to 1. The result encodes H, S and V as red, green and blue.':op==='YUV'?'Y measures brightness. U and V measure color differences. The preview shifts U and V by 128 and displays Y, U, V as RGB.':'Each row mixes the original red, green and blue values into one output channel.'
 if(m)html=grid(3,'Rows = outputs · columns = R G B')
 if(op==='RGB mixer')html+=['Red','Green','Blue'].map((l,i)=>slider('gain'+i,l+' gain',0,2,1,.05)).join('')
 }else{
 d=op==='Region growing'?'Click a seed pixel. Keep connected pixels within the tolerance of its brightness (four neighbors).':'Convert brightness to a binary mask.'+({Erosion:' Keep only fully white neighborhoods.',Dilation:' Expand white areas by one pixel.',Opening:' Erode then dilate to remove small white spots.',Closing:' Dilate then erode to fill small gaps.'}[op]||'')
 html=slider('cut',op==='Region growing'?'Tolerance':'Threshold',0,255,op==='Region growing'?24:128)
 if(!['Threshold','Region growing'].includes(op))html+='<p>Uses a 3 × 3 square neighborhood with replicated borders.</p>'
 }
 $('desc').textContent=d;controls.innerHTML=html;if(mode===1)geometryPanel();else showMatrix();render()
}
controls.oninput=e=>{
 let t=e.target
 if(t.id==='representation'){representation=t.value;geometryPanel();return}
 if(t.closest('.grid')){
 custom=true
 if(mode===0)$('desc').textContent='Multiply each pixel by its weight, sum, divide, then add the bias.'
 if(mode===2)$('desc').textContent=op==='YUV'?'Custom channel mix with a +128 display offset on rows two and three.':'Each row mixes the original red, green and blue values.'
 if(mode===1)editGeometry(t);else m=[...controls.querySelectorAll('.grid input')].map(a=>+a.value)
 showMatrix(false)
 if(mode===1)controls.querySelectorAll('input[type=range]').forEach(a=>{a.hidden=true;$(a.id+'Out').hidden=true;controls.querySelector('label[for='+a.id+']').hidden=true})
 if($('gain0'))for(let i=0;i<3;i++){let g=$('gain'+i);g.hidden=true;$(g.id+'Out').hidden=true;controls.querySelector('label[for='+g.id+']').hidden=true}
 }else if(t.type==='range'){
 $(t.id+'Out').textContent=t.value
 if(mode===1){geometry();showMatrix()}else if(mode===2){m=I.map((v,i)=>v*num('gain'+Math.floor(i/3)));showMatrix();custom=true}
 }
 render()
}
function weights(a,b,k){
 let r=(Math.sqrt(m?.length||9)-1)/2,values=[],zero=padding
 for(let j=b-r;j<=b+r;j++)for(let i=a-r;i<=a+r;i++)values.push(zero&&(i<0||j<0||i>=w||j>=h)?0:A[index(i,j)+k])
 return values
}
function segment(){
 let gray=new Uint8ClampedArray(w*h),cut=num('cut')
 for(let i=0;i<gray.length;i++)gray[i]=(A[i*4]*299+A[i*4+1]*587+A[i*4+2]*114)/1000
 let mask=gray.map(v=>v>cut?255:0)
 if(op==='Region growing'){
 mask.fill(0);let q=[seed];mask[seed]=255
 while(q.length){let i=q.pop();for(let j of [i-w,i+w,i%w?i-1:i,(i+1)%w?i+1:i])if(!mask[j]&&Math.abs(gray[j]-gray[seed])<=cut){mask[j]=255;q.push(j)}}
 }else for(let step of ({Erosion:'e',Dilation:'d',Opening:'ed',Closing:'de'}[op]||'')){
 mask=mask.map((v,i)=>{let a=i%w,b=i/w|0
 for(let j=b-1;j<=b+1;j++)for(let l=a-1;l<=a+1;l++)v=step==='e'?Math.min(v,mask[index(l,j)/4]):Math.max(v,mask[index(l,j)/4])
 return v})
 }
 raw=gray;for(let i=0;i<mask.length;i++)B.fill(mask[i],4*i,4*i+3)
}
let padding;function render(){padding=$("border")?.selectedIndex;
 if(!A)return
 let ctx=dst.getContext('2d'),out=ctx.createImageData(w,h);B=out.data;B.fill(255)
 $('effect').textContent=custom?'Custom':op
 $('component').hidden=mode>1;$('channels').innerHTML=''
 let div=num('div'),bias=num('bias'),nearest=$('interp')?.selectedIndex,det
 if(mode===1){
 det=m[0]*m[4]-m[1]*m[3]
 inv=(a,b)=>{let u=a-(w-1)/2-m[2],v=b-(h-1)/2-m[5];return [Math.round(((m[4]*u-m[1]*v)/det+(w-1)/2)*1e12)/1e12,Math.round(((m[0]*v-m[3]*u)/det+(h-1)/2)*1e12)/1e12]}
 }
 $('save').disabled=mode===1&&(!Number.isFinite(det)||det===0)
 if(mode===2)raw=new Float64Array(A.length)
 if($('save').disabled){
 B.fill(0);ctx.putImageData(out,0,0);inspect();return
 }
 if(mode===3)segment()
 else for(let b=0;b<h;b++)for(let a=0;a<w;a++){
 let i=index(a,b)
 if(mode===0){
 for(let k=0;k<3;k++){
 let values=weights(a,b,k)
 B[i+k]=m?values.reduce((s,v,j)=>s+v*m[j],0)/div+bias:values.sort((a,b)=>a-b)[4]
 }
 }else if(mode===1){
 let [u,v]=inv(a,b);let l=Math.floor(u),t=Math.floor(v),f=u-l,g=v-t
 for(let k=0;k<3;k++)B[i+k]=!(u>=-.5&&u<w-.5&&v>=-.5&&v<h-.5)?0:nearest?A[index(Math.round(u),Math.round(v))+k]:(1-g)*((1-f)*A[index(l,t)+k]+f*A[index(l+1,t)+k])+g*((1-f)*A[index(l,t+1)+k]+f*A[index(l+1,t+1)+k])
 }else{
 let r=A[i],g=A[i+1],b=A[i+2]
 if(m)for(let k=0;k<3;k++){
 raw[i+k]=(m[k*3]*r+m[k*3+1]*g+m[k*3+2]*b)
 B[i+k]=+raw[i+k].toFixed(10)+(op==='YUV'&&k?128:0)
 }else{
 let v=Math.max(r,g,b),d=v-Math.min(r,g,b)
 raw[i]=d?((v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d)+6)%6*60:0
 raw[i+1]=v?d/v:0;raw[i+2]=v/255
 B[i]=raw[i]*255/360;B[i+1]=raw[i+1]*255;B[i+2]=v
 }
 }
 }
 ctx.putImageData(out,0,0)
 if(mode===2)[...(op==='HSV'||op==='YUV'?op:'RGB')].forEach((label,k)=>{
 let div=document.createElement('div'),c=document.createElement('canvas');c.width=w;c.height=h;div.append(c,label);$('channels').append(div)
 let data=ctx.createImageData(w,h);data.data.fill(255)
 for(let i=0;i<B.length;i+=4)data.data.fill(B[i+k],i,i+3)
 c.getContext('2d').putImageData(data,0,0)
 })
 inspect()
}
function inspect(){
 if(!B)return
 let i=index(x,y),k=$('component').selectedIndex
 let [u0,v0]=mode===1?inv(x,y):[x,y]
 let outside=!(u0>=-.5&&v0>=-.5&&u0<w-.5&&v0<h-.5)
 document.querySelectorAll('.marker').forEach((e,j)=>{
 e.hidden=!j&&outside
 e.style.left=((j?x:u0)+.5)/w*100+'%';e.style.top=((j?y:v0)+.5)/h*100+'%'
 })
 $('coords').textContent=(locked?'Locked · ':'')+'x '+x+' · y '+y
 for(let [id,data] of [['before',A],['after',B]]){
 if(id==='before'&&outside||id==='after'&&$('save').disabled){$(id).textContent=$('save').disabled?'Unavailable':'Outside image';continue}
 let offset=id==='before'?index(Math.round(u0),Math.round(v0)):i
 let rgb=data.slice(offset,offset+3).join(', ');$(id).innerHTML='<span class=chip style="background:rgb('+rgb+')"></span> '+(id==='before'&&mode===1?'Nearest RGB':'RGB')+' ('+rgb+')'
 }
 let s
 if(mode===0){
 let v=weights(x,y,k)
 if(m){
 let sum=v.reduce((s,a,j)=>s+a*m[j],0)
 s=v.map((a,j)=>a+'×('+m[j]+')').join(' + ')+'<br>Sum '+fmt(sum)+' ÷ '+num('div')+' + ('+num('bias')+') = '+fmt(sum/num('div')+num('bias'))+' → <b>'+B[i+k]+'</b> after rounding and clipping'
 }else s='Sorted values · '+v.sort((a,b)=>a-b).join(', ')+' → median '+B[i+k]
 }else if(mode===1){
 let [u,v]=[u0,v0]
 s=$('save').disabled?'Singular matrix. Change a coefficient to restore an invertible transform.':'Output ('+x+', '+y+') ← source ('+fmt(u)+', '+fmt(v)+') · '+$('interp').value+' → '+B[i+k]
 }else if(mode===2)s='RGB ('+A.slice(i,i+3).join(', ')+') → '+(['HSV','YUV'].includes(op)?op:'RGB')+' ('+[...raw.slice(i,i+3)].map(fmt).join(', ')+') before display encoding and clipping'
 else s='Brightness '+raw[i/4]+(op==='Region growing'?' · seed ('+seed%w+', '+Math.floor(seed/w)+') brightness '+raw[seed]+' · tolerance ':' · threshold > ')+num('cut')+' → '+op+' mask '+B[i]
 $('math').innerHTML=s
}
for(let c of [src,dst])for(let event of ['pointermove','click'])c.addEventListener(event,e=>{
 if(!A||locked&&event!=='click')return
 let rect=c.getBoundingClientRect();x=clamp(Math.floor((e.clientX-rect.left)*w/rect.width),w-1);y=clamp(Math.floor((e.clientY-rect.top)*h/rect.height),h-1)
 if(event==='click'){locked=!locked;if(op==='Region growing'){seed=y*w+x;locked=true;render()}}
 inspect()
})
let request=0;function loadPhoto(url,button){
 let id=++request
 let img=new Image()
 img.onload=()=>{
 if(id!==request){if(!button)URL.revokeObjectURL(url);return}
 if(!img.width||!img.height){if(!button)URL.revokeObjectURL(url);return}
 let scale=Math.min(1,640/Math.max(img.width,img.height))
 src.width=dst.width=w=Math.max(1,Math.round(img.width*scale));src.height=dst.height=h=Math.max(1,Math.round(img.height*scale))
 let ctx=src.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);A=ctx.getImageData(0,0,w,h).data
 $('size').textContent=w+' × '+h;x=w>>1;y=h>>1;seed=y*w+x;locked=false
 document.querySelectorAll('.thumb').forEach(b=>b.classList.toggle('selected',button===b))
 if(mode===1)showMatrix()
 if(mode===1&&op==='Translation'&&!custom)setup()
 else {
 if(mode===1&&op==='Translation'){for(let [key,limit] of [['dx',w],['dy',h]]){$(key).min=-limit;$(key).max=limit}}
 render()
 }
 if(!button)URL.revokeObjectURL(url)
 }
 img.onerror=()=>{if(!button)URL.revokeObjectURL(url);alert('Unable to open this image. Try a PNG or JPEG.')};img.src=url
}
Object.entries(samples).forEach(([name,url])=>{
 let b=document.createElement('button');b.className='thumb';b.innerHTML='<img alt="'+name+'" src="'+url+'">';b.onclick=()=>loadPhoto(url,b);$('actions').insertBefore(b,$('save'))
})
;['Kernels','Geometry','Channels','Segmentation'].forEach((name,i)=>{
 let b=document.createElement('button');b.innerHTML='<span>'+['▦','↻','◉','◩'][i]+'</span>'+name
 b.onclick=()=>{mode=i;$('title').textContent=name;[...$('tabs').children].forEach(t=>t.classList.toggle('selected',t===b));preset.replaceChildren(...Object.keys(groups[i]).map(n=>new Option(n,n)));setup()}
 $('tabs').append(b)
})
$('component').onchange=inspect;preset.onchange=$('reset').onclick=setup
$('upload').onclick=()=>$('file').click()
$('file').onchange=e=>{if(e.target.files[0])loadPhoto(URL.createObjectURL(e.target.files[0]));e.target.value=''}
$('save').onclick=()=>{let a=document.createElement('a');a.download='pixel-lab-'+op+'.png';a.href=dst.toDataURL();a.click()}
$('tabs').firstChild.click();document.querySelector('.thumb').click()

;(()=>{
 const lab=document.querySelector('.layout'),lesson=$('lesson'),tab=document.createElement('button')
 tab.innerHTML='<span>⊞</span>Interpolation'
 const oldTabs=[...$('tabs').children]
 const toggle=on=>{
 lab.hidden=on;lesson.hidden=!on;$('upload').hidden=on
 tab.classList.toggle('selected',on)
 if(on)oldTabs.forEach(b=>b.classList.remove('selected'))
 }
 oldTabs.forEach(b=>b.addEventListener('click',()=>toggle(false)))
 tab.onclick=()=>toggle(true);$('tabs').append(tab)
 const initial=[233,200,100,188,30,130,255,5,34]
 let selected=6
 const inputs=initial.map((v,i)=>{
  const cell=document.createElement('input')
  cell.type='number';cell.min=0;cell.max=255;cell.value=v
  cell.setAttribute('aria-label','Intensity at row '+Math.floor(i/3)+', column '+i%3)
  cell.oninput=()=>{if(cell.value!=='')cell.value=clamp(Math.round(+cell.value));draw()}
  cell.onchange=cell.onblur=()=>{if(cell.value==='')cell.value=0;draw()}
  $('originalGrid').append(cell);return cell
 })
 const output=Array.from({length:36},(_,i)=>{
  const b=document.createElement('button')
  b.onclick=()=>choose(i)

  $('expanded').append(b);return b
 })
 function choose(i){selected=i;draw()}
 const mappings=[
  ['Asymmetric','s = d / 2','Every second output position lands on an original pixel, as in slides 35–39.',d=>d/2],
  ['Half-pixel','s = (d + 0.5) / 2 − 0.5','OpenCV aligns pixel centers relative to the image edges. The first output center maps to −0.25.',d=>(d+.5)/2-.5],
  ['Align corners','s = d × (3 − 1) / (6 − 1)','The first and last output centers coincide with the first and last source centers.',d=>d*2/5]
 ]
 const clean=n=>+n.toFixed(8)
 function sample(i,method){
  const map=mappings[method][3]
  const r=map(Math.floor(i/6)),c=map(i%6)
  const y=clamp(r,2),x=clamp(c,2)
  const rows=[Math.floor(y),Math.ceil(y)],cols=[Math.floor(x),Math.ceil(x)]
  const dy=clean(y-rows[0]),dx=clean(x-cols[0])
  const at=(row,col)=>+inputs[row*3+col].value
  const mix=(a,b,f)=>a*(1-f)+b*f
  const [left,right]=cols.map(col=>mix(at(rows[0],col),at(rows[1],col),dy))
  return {r,c,y,x,rows,cols,dy,dx,at,left,right,value:clean(mix(left,right,dx))}
 }
 function draw(){
  const method=+$('mapping').value
  $('formula').textContent=mappings[method][1]
  $('rule').textContent='For each output index d, find source position s. '+mappings[method][2]
  inputs.forEach(e=>e.classList.remove('used'))
  output.forEach((b,i)=>{
   const {r,c,y,x,rows,cols,dy,dx,at,left,right,value}=sample(i,method)
   b.classList.toggle('anchor',r===y&&c===x&&!dy&&!dx)
   b.textContent=Math.round(value*100)/100
   b.style.background='rgb('+[value,value,value].join(',')+')'
   b.style.color=value>117?'black':'white'
   b.classList.toggle('picked',i===selected)
   b.setAttribute('aria-pressed',i===selected)
   const dest='('+Math.floor(i/6)+', '+i%6+')'
   b.title='Output '+dest+' ← source ('+r+', '+c+') = '+value;b.setAttribute('aria-label',b.title)
   if(i!==selected)return
   $('positionTag').textContent='Output '+dest
   const lines=['Source position · ('+r+', '+c+')']
   if(r!==y||c!==x)lines.push('Edge replication · use ('+y+', '+x+')')
   const equation=(a,b,f)=>clean(a)+' × '+clean(1-f)+' + '+clean(b)+' × '+f
   for(const col of new Set(cols)){
    for(const row of rows)inputs[row*3+col].classList.add('used')
    const [a,z]=rows.map(row=>at(row,col))
    lines.push('Column '+col+' · '+(!dy?'Use row '+rows[0]+' → '+a:equation(a,z,dy)+' = <b>'+clean(col===cols[0]?left:right)+'</b>'))
   }
   if(dx)lines.push('Across columns · '+equation(left,right,dx)+' = '+value)
   lines.push('<strong>Output '+dest+' = '+value+'</strong>')
   $('steps').innerHTML=lines.join('<br>')
   $('compare').tBodies[0].innerHTML=mappings.map(([name],j)=>{
    const q=sample(i,j)
    return '<tr class="'+(method===j?'active':'')+'"><td>'+name+'</td><td>('+q.r+', '+q.c+')</td><td>'+q.value+'</td></tr>'
   }).join('')
  })
 }
 $('mapping').onchange=draw
 $('half').onclick=()=>choose(6);$('center').onclick=()=>choose(7)
 $('restore').onclick=()=>{$('mapping').value='0';inputs.forEach((e,i)=>e.value=initial[i]);choose(6)}
 draw()
})()
