for (const project of document.querySelectorAll(".project")) {
  const plant = project.id === "plant-monitoring";
  const details = project.querySelector("details");
  const button = document.createElement("button");
  button.className = project.querySelector(".project-art").className;
  button.type = "button";
  button.setAttribute("aria-label","Toggle details for "+project.querySelector("h3").textContent);
  details.id = project.id+"-notes";
  button.setAttribute("aria-controls",details.id);
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 76;
  const ctx = canvas.getContext("2d");
  if (!ctx) continue;
  button.append(canvas);
  project.querySelector(".project-art").replaceWith(button);
  const bright = plant ? "#b9fa96" : "#ffbe77";
  const mid = plant ? "#699e5f" : "#bd7849";
  const dark = plant ? "#315d3c" : "#734931";
  function rect(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  function draw(active) {
    ctx.clearRect(0,0,128,76);
    if (plant) {
      rect(48,54,32,3,mid);
      rect(51,57,26,9,dark);
      rect(54,66,20,2,mid);
      rect(63,25,2,29,bright);
      function leaf(x,y,flip) {
        for(let i=0;i<9;i++){
          const length = 6+Math.min(i,8-i)*2;
          const offset = 2*i;
          rect(flip?x-offset-length:x+offset,y+i*2,length,2,i<5?bright:mid);
        }
      }
      leaf(41,19,false);
      leaf(87,11,true);
      if(active) {
        leaf(41,35,false);
        leaf(87,29,true);
      }
      for(const x of [22,96]){
        rect(x,13,10,1,mid); rect(x,61,10,1,mid);
        rect(x===22?22:105,13,1,49,dark);
        for(let y=17;y<61;y+=4)rect(x===22?22:102,y,4,1,mid);
      }
    } else {
      for(let i=0;i<6;i++){
        const y=23+i*6;
        for(const side of [-1,1]) {
          const pin=side<0?45:79;
          const end=side<0?16+i*4:109-i*4;
          const row=y+(i<3?-9:9);
          rect(Math.min(pin,end),y,Math.abs(pin-end)+1,1,active?bright:mid);
          rect(end,Math.min(y,row),1,10,mid);
          rect(end-1,row-1,3,3,bright);
          rect(pin-2,y-1,6,3,bright);
        }
      }
      rect(48,19,32,39,mid); rect(49,20,30,37,"#241e19");
      rect(52,23,3,3,bright);
      ctx.fillStyle=active?"#fff5ca":bright;
      ctx.font="bold 13px monospace";
      ctx.fillText("HA",56,43);
    }
    button.setAttribute("aria-expanded",String(details.open));
  }
  button.addEventListener("click",()=>{details.open=!details.open;});
  button.addEventListener("pointerenter",()=>draw(true));
  button.addEventListener("pointerleave",()=>draw(details.open));
  details.addEventListener("toggle",()=>draw(details.open));
  draw(details.open);
}
