(() => {
  const walk = document.querySelector(".walk");
  const studio = walk.querySelector(".studio");
  const instrument = studio.querySelector(".instrument");
  const canvas = studio.querySelector(".trace");
  const context = canvas.getContext("2d");
  const field = document.querySelector("#command");
  const reply = document.querySelector(".reply");
  const dial = studio.querySelector(".dial");
  const channelButton = studio.querySelector(".channel");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frequency = 2;
  let channel = 1;
  let visible = true;
  let frame = 0;
  let horizontal = 0;
  let vertical = 0;

  const model = window.createScopeModel?.(studio);
  const narration = document.querySelector(".narration");
  const stage = document.querySelector(".handoff");
  const introCue = studio.querySelector(".cue");
  const display=studio.querySelector(".display");
  const work=document.querySelector("#work");
  const projects=[...work.querySelectorAll(".project")];
  const markers=[];
  function addStop(id,position) {
    const stop=document.createElement("div");
    stop.className="story-stop project-stop";
    stop.tabIndex=-1;
    stop.style.top=position+"svh";
    walk.prepend(stop);
    markers.push({stop,id});
  }
  addStop("work",271);
  const slides=projects.map((project,index)=>{
    const title=project.querySelector("h3").textContent;
    project.dataset.slug=project.id;
    addStop(project.id,271+index*108);
    const panel=document.createElement("article");
    panel.className="notes project-copy";
    const body=project.querySelector(".project-body");
    for(const source of body.querySelectorAll(".label,h3,p:not(.label)")){
      const part=source.cloneNode(true);
      if(part.classList.contains("label"))part.textContent="Projects / "+part.textContent;
      panel.append(part);
    }
    stage.append(panel);
    const preview=document.createElement("div");
    preview.className="project-preview";
    const art=document.createElement("canvas");
    art.width=128;
    art.height=76;
    const source=project.querySelector("canvas");
    if(source)art.getContext("2d").drawImage(source,0,0);
    const caption=document.createElement("strong");
    caption.textContent=title;
    preview.append(art,caption);
    display.append(preview);
    return {panel,preview};
  });
  let storyFrame = 0;
  const typed=new Set();
  let fragments = [];
  function finishStory() {
    cancelAnimationFrame(storyFrame);
    storyFrame = 0;
    for (const item of fragments) {
      item.node.data=item.text;
      item.rest?.remove();
    }
    fragments=[];
  }
  function typeStory(panel) {
    if(typed.has(panel))return;
    finishStory();
    typed.add(panel);
    for(const line of panel.querySelectorAll("h2,h3,p:not(.label)")){
      const walker=document.createTreeWalker(line,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){
        const node=walker.currentNode;
        fragments.push({node,text:node.data});
      }
    }
    const start=performance.now();
    for (const item of fragments) {
      item.rest=document.createElement("span");
      item.rest.className="pending-text";
      item.node.after(item.rest);
    }
    function tick(time) {
      let count=Math.floor((time-start)/12);
      for (const item of fragments) {
        const visible=Math.min(item.text.length,Math.max(0,count));
        if (item.node.length!==visible) {
          item.node.data=item.text.slice(0,visible);
          item.rest.textContent=item.text.slice(visible);
        }
        item.rest.classList.toggle("typing-point",count>=0 && count<item.text.length);
        count-=item.text.length;
      }
      if(count<0)storyFrame=requestAnimationFrame(tick);
      else finishStory();
    }
    tick(start);
  }
  stage.addEventListener("pointerdown",finishStory);
  stage.addEventListener("focusin",finishStory);
  let staged=false;
  const compact=matchMedia("(max-height: 620px), (max-width: 850px) and (max-height: 799px), (max-width: 365px)");
  const track=studio.parentElement;
  let shortIntro=false;
  function configureStage(){
    shortIntro=Boolean(model)&&!reduced.matches&&compact.matches;
    staged=Boolean(model)&&!reduced.matches&&!shortIntro;
    document.documentElement.classList.toggle("short-intro",shortIntro);
    document.documentElement.classList.toggle("staged",staged);
    work.id=staged?"repositories":"work";
    projects.forEach(project=>project.id=staged?"":project.dataset.slug);
    markers.forEach(({stop,id})=>stop.id=staged?id:"");
    if(!staged)finishStory();
  }
  configureStage();
  reduced.addEventListener("change",configureStage);
  const header = document.querySelector("header");
  const links = [...header.querySelectorAll("nav a")];
  const sections = links.map(link => document.querySelector(link.hash));
  compact.addEventListener("change",()=>{
    configureStage();
    sections[1]=document.getElementById("work");
    queueNavigation();
    refresh();
  });
  reduced.addEventListener("change",()=>{
    sections[1]=document.getElementById("work");
    queueNavigation();
  });
  let activeSection = -2;
  let navigationFrame;
  function trackSections() {
    navigationFrame = 0;
    const range = Math.max(1,document.documentElement.scrollHeight-innerHeight);
    const index = scrollY >= range-2 ? sections.length-1 :
      sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight*.35);
    header.style.setProperty("--read",Math.min(1,scrollY/range));
    if (index === activeSection) return;
    activeSection = index;
    links.forEach((link,i) => {
      if (i === index) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    });
  }
  function queueNavigation() {
    if (!navigationFrame) navigationFrame = requestAnimationFrame(trackSections);
  }
  new ResizeObserver(queueNavigation).observe(document.body);
  addEventListener("scroll",queueNavigation,{passive:true});
  trackSections();

  // Sample the original photo once. Keep the palette and glow on the CRT surface.
  const portrait = studio.querySelector("img.portrait");
  const portraitReady = portrait.decode().then(() => {
    const pixels = document.createElement("canvas");
    const brush = pixels.getContext("2d");
    if (!brush) return;
    pixels.width = pixels.height = 80;
    brush.imageSmoothingQuality = "high";
    const side = Math.min(portrait.naturalWidth,portrait.naturalHeight);
    brush.drawImage(portrait,side*.085,side*.085,side*.81,side*.81,0,0,80,80);
    pixels.className = "portrait";
    pixels.setAttribute("role","img");
    pixels.setAttribute("aria-label",portrait.alt);
    portrait.replaceWith(pixels);
  }).catch(()=>{});

  // Keep the layout stable, with each illuminated cell fading independently.
  function typeIntroduction() {
    if (reduced.matches || scrollY > 5 || location.hash) return;
    const lines = [...studio.querySelectorAll(".identity b")];
    const animation = new AbortController();
    const original = lines.map(line => [...line.childNodes]);
    let delay = 0;
    lines.forEach((line,index)=>{
      const interval=index===2 ? 42 : 68;
      const cells=Array.from(line.textContent,letter=>{
        const cell=document.createElement("span");
        cell.className="phosphor-cell";
        cell.textContent=letter;
        cell.style.setProperty("--onset",delay+"ms");
        cell.style.setProperty("--dwell",interval+"ms");
        delay+=interval;
        return cell;
      });
      line.replaceChildren(...cells);
      delay+=75;
    });
    function finish(){
      animation.abort();
      lines.forEach((line,i)=>line.replaceChildren(...original[i]));
    }
    const deadline=setTimeout(finish,delay+350);
    animation.signal.addEventListener("abort",()=>clearTimeout(deadline));
    for (const event of ["keydown","pointerdown","scroll","focusin"]) {
      window.addEventListener(event,finish,{once:true,signal:animation.signal});
    }
    reduced.addEventListener("change",finish,{signal:animation.signal});
  }

  // A small repeatable phosphor-grain tile keeps the noise off the render loop.
  const grain = document.createElement("canvas");
  grain.width = grain.height = 96;
  const grainContext = grain.getContext("2d");
  if (grainContext) {
    const pixels = grainContext.createImageData(96,96);
    let seed = 271;
    for (let i=0;i<pixels.data.length;i+=4) {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      pixels.data.set([188,255,175,(seed>>>24)%36],i);
    }
    grainContext.putImageData(pixels,0,0);
    studio.style.setProperty("--grain","url("+grain.toDataURL()+")");
  }
  if(document.documentElement.classList.contains("starting")){

    const startup=document.querySelector(".startup");
    const message=document.querySelector("#boot-message");
    const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    let loaded=0;
    const tasks=[document.fonts.load("24px VT323"),portraitReady,model?.ready];
    const loading=tasks.map(async task=>{
      try { await task; } catch { /* Built-in font and display fallbacks remain usable. */ }
      loaded++;
      startup.style.setProperty("--ready",loaded/4);
    });
    const boot=async()=>{
      await pause(650);
      message.textContent="Starting display…";
      await Promise.all([...loading,pause(720)]);
      startup.style.setProperty("--ready",1);
      message.textContent="Signal ready";
      await pause(510);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        typeIntroduction();
        document.documentElement.classList.remove("starting");
      }));
    };
    boot();
  }
  const clamp=value=>Math.min(1,Math.max(0,value));
  let previousSlide,previousProject,previousSecond;
  function showStory(slide,project,second) {
    if(slide===previousSlide && project===previousProject && second===previousSecond)return;
    previousSlide=slide;
    previousProject=project;
    previousSecond=second;
    const opacity=clamp((slide-.62)/.32)*clamp(1-project*3.5);
    stage.style.setProperty("--story-alpha",opacity);
    narration.classList.toggle("reading",opacity>0);
    introCue.hidden=slide>.62;
    if(opacity>0)typeStory(narration);
    display.classList.toggle("show-project",project>.51);
    if(project<=.51 && visible && !frame)frame=requestAnimationFrame(draw);
    slides.forEach(({panel,preview},index)=>{
      const fade=index ? clamp((second-.5)*2) : clamp(1-second*2);
      const alpha=clamp((project-.69)/.31)*fade;
      panel.style.opacity=alpha;
      panel.classList.toggle("reading",alpha>0);
      preview.classList.toggle("on-air",project>.51 && index===Number(second>.5));
      if(alpha>0)typeStory(panel);
    });
  }
  function updateView() {
    const travel = Math.max(1, walk.offsetHeight - stage.offsetHeight);
    if (model) {
      const position=shortIntro ? 90*clamp(scrollY/Math.max(1,track.offsetHeight-studio.offsetHeight))
        : staged ? clamp(scrollY / travel)*430 : 90;
      model.setView(position,reduced.matches,showStory);
      return;
    }
    const fraction=clamp(scrollY/(travel*.90));
    const progress = reduced.matches ? 1 : fraction * fraction * (3 - 2 * fraction);
    const width = instrument.offsetWidth;
    const zoom = Math.min(innerWidth / (width * .76), studio.offsetHeight * .85 / instrument.offsetHeight, 2.4);
    studio.style.setProperty("--zoom", (1 - progress) * zoom + progress);
    studio.style.setProperty("--shift", ((1 - progress) * zoom * 10) + "%");
    studio.style.setProperty("--yaw", (progress * -18 + horizontal * progress * 4) + "deg");
    studio.style.setProperty("--pitch", (progress * 8 + vertical * progress * 2) + "deg");
  }

  function draw(time) {
    frame = 0;
    if (!context || display.classList.contains("show-project")) return;
    // Use a fixed backing store so zooming never reallocates the waveform texture.
    const width = 768, height = 64, density = 2;
    if (canvas.width !== width*density) {
      canvas.width = width*density;
      canvas.height = height*density;
    }
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    context.strokeStyle = channel === 1 ? "#b5fb91" : "#ffc289";
    context.lineWidth = 1.5;
    context.shadowColor = context.strokeStyle;
    context.shadowBlur = 4;
    context.beginPath();
    for (let x = 0; x <= width; x+=2) {
      const phase = x / width * Math.PI * 2 * frequency + (reduced.matches ? 0 : time * .00085);
      const signal = channel === 1 ? Math.sin(phase) : Math.tanh(4 * Math.sin(phase));
      const y = height * (.5 - signal * .31);
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
    if (visible && !reduced.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    updateView();
    if (!frame) frame = requestAnimationFrame(draw);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) refresh();
  }).observe(walk);
  new ResizeObserver(refresh).observe(studio);
  document.addEventListener("visibilitychange", refresh);
  reduced.addEventListener("change", refresh);
  addEventListener("scroll", updateView, { passive: true });
  // Quantize the opening camera move only. A touchpad burst can contain
  // dozens of small events, while a mouse usually sends one per detent.
  let accumulated=0, lastWheel=0, lastStep=-Infinity;
  window.addEventListener("wheel",event=>{
    if(!staged || !event.cancelable || event.ctrlKey || event.metaKey || event.shiftKey ||
       !event.deltaY || Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
    const end=(walk.offsetHeight-stage.offsetHeight)*86/430;
    const direction=Math.sign(event.deltaY);
    if(scrollY>end+1 || (direction>0 && scrollY>=end-1) || (direction<0 && scrollY<=0))return;
    event.preventDefault();
    const now=performance.now();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
    if(now-lastWheel>150 || Math.sign(accumulated)!==direction)accumulated=0;
    lastWheel=now;
    accumulated+=delta;
    if(Math.abs(accumulated)<26 || (Math.abs(delta)<50 && now-lastStep<120))return;
    accumulated=0;
    lastStep=now;
    const step=Math.max(0,Math.min(4,Math.round(scrollY*4/end)+direction));
    window.scrollTo({top:end*step/4,behavior:"instant"});
  },{passive:false});
  studio.addEventListener("pointermove", event => {
    if (model || event.pointerType === "touch" || reduced.matches) return;
    horizontal = event.clientX / innerWidth - .5;
    vertical = event.clientY / innerHeight - .5;
    updateView();
  });
  studio.addEventListener("pointerleave", () => { horizontal = vertical = 0; updateView(); });
  function tune(value) {
    frequency = value;
    model?.setFrequency(frequency);
    if (!model) dial.style.transform = "rotate(" + frequency * 35 + "deg)";
    reply.textContent = frequency + " cycles per sweep";
    refresh();
  }
  let dialDrag, consumedClick=false;
  dial.addEventListener("pointerdown",event=>{
    if(event.button!==0)return;
    consumedClick=false;
    dialDrag={id:event.pointerId,start:event.clientX-event.clientY,frequency};
    dial.setPointerCapture(event.pointerId);
  });
  dial.addEventListener("pointermove",event=>{
    if(dialDrag?.id!==event.pointerId)return;
    const delta=event.clientX-event.clientY-dialDrag.start;
    if(Math.abs(delta)<7&&!consumedClick)return;
    consumedClick=true;
    const next=Math.max(1,Math.min(5,dialDrag.frequency+Math.round(delta/15)));
    if(next!==frequency)tune(next);
  });
  dial.addEventListener("lostpointercapture",()=>{dialDrag=null;});
  dial.addEventListener("click",event=>{
    if(!consumedClick||event.detail===0)tune(frequency%5+1);
    consumedClick=false;
  });
  channelButton.addEventListener("click", () => {
    channel = 3 - channel;
    model?.setChannel(channel);
    channelButton.textContent = "CH " + channel;
    reply.textContent = channel === 1 ? "Sine wave" : "Square wave";
    refresh();
  });
  const locations = {story:"story", work:"work", projects:"work", experience:"experience", skills:"skills", contact:"contact"};
  const history = [];
  let position = 0;
  // Paint a short-lived trail over the native input without delaying editing.
  const echo=document.createElement("span");
  const caret=studio.querySelector(".block-caret");
  function moveCaret(){
    const empty=!field.value;
    const index=empty ? 0 : field.selectionStart;
    caret.style.transform="translateX(calc("+index+"ch - "+field.scrollLeft+"px))";
    caret.hidden=field.selectionStart!==field.selectionEnd || (!empty && document.activeElement!==field);
  }
  for(const event of ["focus","blur","input","click","keyup","select","scroll"]) {
    field.addEventListener(event,moveCaret);
  }
  document.addEventListener("selectionchange",()=>{
    if(document.activeElement===field)moveCaret();
  });
  moveCaret();
  echo.className="terminal-echo";
  echo.setAttribute("aria-hidden","true");
  field.after(echo);
  let oldValue="";
  field.addEventListener("beforeinput",()=>{oldValue=field.value;});
  field.addEventListener("input",event=>{
    if(reduced.matches || event.isComposing || field.scrollLeft)return;
    const typing=event.inputType==="insertText";
    const erasing=event.inputType==="deleteContentBackward";
    if(!typing && !erasing)return;
    const index=field.selectionStart-(typing?1:0);
    const value=typing?field.value:oldValue;
    if(index<0 || !value[index])return;
    const glyph=document.createElement("span");
    glyph.textContent=value[index];
    glyph.style.left=index+"ch";
    echo.append(glyph);
    glyph.addEventListener("animationend",()=>glyph.remove(),{once:true});
    glyph.addEventListener("animationcancel",()=>glyph.remove(),{once:true});
  });
  field.addEventListener("keydown",event=>{
    if(event.key==="Tab" && field.value){
      const match=Object.keys(locations).find(name=>name.startsWith(field.value.toLowerCase()));
      if(match && match!==field.value){event.preventDefault();field.value=match;}
    }
    if(event.key!=="ArrowUp" && event.key!=="ArrowDown")return;
    event.preventDefault();
    position=Math.max(0,Math.min(history.length,position+(event.key==="ArrowUp"?-1:1)));
    field.value=history[position]||"";
  });
  const projectFiles = Object.fromEntries([...document.querySelectorAll(".project")].map(project => [
    project.dataset.slug + ".txt", project.querySelector(".project-body p:not(.label)").textContent
  ]));
  let directory = "/home/hamzeh";
  function catalog(command) {
    const [action, argument = ""] = command.split(/\s+/,2);
    const home = "/home/hamzeh";
    const projects = home + "/projects";
    if (command === "pwd") return directory;
    if (command === "ls") return directory === home ? "projects/    role.txt" : Object.keys(projectFiles).join("    ");
    if (action === "cd") {
      if (["", "~", "..", home].includes(argument)) directory = home;
      else if (argument === projects || (directory === home && argument.replace(/\/$/,"") === "projects")) directory = projects;
      else return "Directory unavailable. Type ls to see the index.";
      return directory;
    }
    if (action === "cat") {
      if (directory === home && argument === "role.txt") return "Project Engineer at Mass Smart Solutions · Amman, Jordan";
      if (directory === projects && Object.hasOwn(projectFiles,argument)) return projectFiles[argument];
      return "File unavailable. Type ls to see the index.";
    }
    return null;
  }
  document.querySelector(".shell").addEventListener("submit", event => {
    event.preventDefault();
    const command = field.value.trim().toLowerCase();
    if(command && history.at(-1)!==command)history.push(command);
    position=history.length;
    field.value = "";
    moveCaret();
    if (Object.hasOwn(locations, command)) {
      const section = document.getElementById(locations[command]);
      section.tabIndex = -1;
      location.hash = section.id;
      section.focus({preventScroll:true});
    } else if (command === "clear") reply.textContent = "";
    else reply.textContent = catalog(command) ?? (command === "help" || !command
      ? "story · work · experience · skills · contact · ls · cd · pwd · cat · clear"
      : "Unknown command. Type help for the index.");
  });
  refresh();
})();

// Reveal each line once, preserving native link targets and the final layout.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lines = document.querySelectorAll(
    ".subheading,.repo-list a,#experience h2,.timeline h3,.timeline p,.timeline li," +
    "#skills h2,.skills dt,.skills dd,.certificate,#contact h2,#contact a"
  );
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const line = entry.target;
      observer.unobserve(line);
      if (reduced.matches || line.matches(":focus-within")) continue;
      const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      const parts = [];
      let length = 0;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const text = node.data;
        parts.push({node,text,start:length});
        length += text.length;
      }
      if (!length) continue;
      const controller = new AbortController();
      const start = performance.now();
      const duration = Math.min(1300, length * 21);
      for (const part of parts) {
        part.tail = document.createElement("span");
        part.tail.className = "pending-text";
        part.node.after(part.tail);
      }
      function finish() {
        controller.abort();
        for (const part of parts) {
          part.node.data = part.text;
          part.tail.remove();
        }
      }
      function tick(time) {
        if (controller.signal.aborted) return;
        if (time-start >= duration || reduced.matches) return finish();
        const count = Math.max(0,Math.floor(length*(time-start)/duration));
        for (const part of parts) {
          const end = Math.max(0,count-part.start);
          part.node.data = part.text.slice(0,end);
          part.tail.textContent = part.text.slice(end);
        }
        requestAnimationFrame(tick);
      }
      for (const type of ["pointerdown","focusin"]) {
        line.addEventListener(type, finish, {signal:controller.signal});
      }
      tick(start);
    }
  }, {rootMargin:"0px 0px -3%"});
  lines.forEach(line=>observer.observe(line));
})();
