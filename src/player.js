(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const gift = JSON.parse($("#settings").textContent);
  const root = $("main"), audio = $("#audio"), sound = $("#sound");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const photos = gift.photos, n = photos.length;
  let page = "lock", current = 0, elapsed = 0, paused = false, lastTime = 0;
  let inkTimer, alreadyRead = false;
  let muted = false, clock = 0, countdown = 0;

  function putPhoto(node, i) {
    const record = photos[i];
    framePhoto(node,record);
    node.setAttribute("aria-label", record.alt || "Photo " + (i+1));
  }
  document.querySelectorAll("#desk .print>div").forEach((node,i) => putPhoto(node,i%n));
  $("#nickname").textContent = gift.nickname;
  $("#salute").textContent = "Dear " + gift.nickname + ",";
  $("#message").textContent = gift.letter;
  $("#sign").textContent = gift.signature + (gift.sender ? "\n" + gift.sender : "");
  $("#lastLine").textContent = gift.wish;

  function fitTitle() {
    const name = $(".name");
    name.style.fontSize = "";
    const width = name.scrollWidth;
    if (width > 0) {
      const limit = Math.min(innerWidth * (innerWidth > 760 ? .42 : .72), $("#cover h1").getBoundingClientRect().width * .86,innerWidth*.62);
      if (width > limit) name.style.fontSize = parseFloat(getComputedStyle(name).fontSize) * limit / width + "px";
    }
  }
  document.fonts.ready.then(fitTitle);
  window.addEventListener("resize",fitTitle);

  function updateSound() {
    const active = !audio.paused && !muted;
    root.classList.toggle("playing",active);
    sound.setAttribute("aria-pressed",String(active));
    sound.setAttribute("aria-label",active ? "Turn music off" : "Turn music on");
    $(".hint").lastChild.textContent = active ? "Sound on" : (muted ? "Sound off" : "Best with sound on");
  }
  function playMusic() {
    if (muted) return;
    audio.play().catch(() => { muted = true; updateSound(); });
  }
  audio.addEventListener("play",updateSound);
  audio.addEventListener("pause",updateSound);
  sound.onclick = () => {
    muted = !audio.paused;
    if (muted) audio.pause();
    else playMusic();
    updateSound();
  };

  function changePage(next) {
    clearTimeout(countdown);
    clearTimeout(inkTimer);
    cancelAnimationFrame(clock);
    stopFireworks();
    $("#" + page).hidden = true;
    root.dataset.scene = page = next;
    $("#" + next).hidden = false;
    $("#back").hidden = next === "lock" || next === "arrival";
    document.querySelector('meta[name="theme-color"]').content = next === "midnight" ? "#18111f" : "#f9dfe3";
    scrollTo(0,0);
    $("#" + next + " [tabindex]")?.focus({preventScroll:true});
    if (next === "letter") writeLetter();
    if (next === "envelope") $(".envelope").classList.remove("opening");
    if (next === "cover") fitTitle();
    if (next === "lock") audio.pause();
  }

  const bars = photos.map(() => {
    const track = document.createElement("i");
    $("#progress").appendChild(track);
    return track.appendChild(document.createElement("b"));
  });
  const duration = Math.max(3800,Math.min(5300,30500/n));
  const num = i => String(i).padStart(2,"0");
  function progress() {
    bars[current].style.transform = "scaleX(" + Math.min(1,elapsed/duration) + ")";
  }
  function frame(time) {
    if (!paused && !document.hidden) elapsed += Math.min(time-lastTime,100);
    lastTime = time;
    if (elapsed >= duration) {
      if (current + 1 >= n) return changePage("board");
      display(current+1);
    }
    progress();
    clock = requestAnimationFrame(frame);
  }
  function display(index) {
    if (index < 0) return changePage("cover");
    if (index >= n) return changePage("board");
    const direction = index >= current ? 1 : -1;
    current = index;
    elapsed = 0;
    bars.forEach((bar,i) => bar.style.transform = i < current ? "scaleX(1)" : "scaleX(0)");
    $("#track").textContent = "PHOTO " + num(index+1) + " / " + num(n);
    $("#caption").textContent = photos[index].caption;
    putPhoto($("#picture"),index);
    const print = $(".memory");
    print.style.setProperty("--tilt",index % 2 ? "2deg" : "-2deg");
    if (!reduced) print.animate([
      {transform:"translateX(" + direction*38 + "px) rotate(" + direction*6 + "deg)", opacity:0},
      {transform:"translateX(0px) rotate(" + (index % 2 ? 2 : -2) + "deg)",opacity:1}
    ],{duration:510,easing:"cubic-bezier(.16,.8,.27,1)"});
    $("#next").setAttribute("aria-label", index === n-1 ? "Back to our board" : "Next photo");
  }
  function pause(value) {
    paused = value;
    $("#toggle use").setAttribute("href",paused ? "#play" : "#pause");
    $("#toggle").setAttribute("aria-label", paused ? "Resume slideshow" : "Pause slideshow");
  }
  function begin(index=0) {
    playMusic();
    changePage("memories");
    display(index);
    pause(reduced);
    lastTime = performance.now();
    clock = requestAnimationFrame(frame);
  }
  $("#start").onclick = $("#cassette").onclick = () => begin();
  $("#previous").onclick = () => display(current-1);
  $("#next").onclick = () => display(current+1);
  $("#toggle").onclick = () => pause(!paused);
  $("#open").onclick = () => changePage("board");
  $("#back").onclick = () => {
    const previous = {envelope:"lock", hug:"envelope", letter:"hug", agreement:"letter", board:"agreement", midnight:"board", cover:"board", memories:"board"};
    if (previous[page]) changePage(previous[page]);
  };
  let swipe;
  $("#stack").onpointerdown = event => {
    swipe = event.clientX;
    $("#stack").setPointerCapture(event.pointerId);
  };
  $("#stack").onpointerup = event => {
    if (swipe === undefined) return;
    const x = event.clientX-swipe;
    if (Math.abs(x)>36) display(current+(x<0?1:-1));
    swipe = undefined;
  };
  $("#stack").onpointercancel = () => {swipe=undefined;};
  document.addEventListener("keydown",event => {
    if (event.key === "Escape" && page !== "lock") $("#back").click();
    if (page !== "memories") return;
    if (event.key === "ArrowLeft") display(current-1);
    if (event.key === "ArrowRight") display(current+1);
    if (event.key === " " && !event.target.closest("button")) {event.preventDefault();pause(!paused);}
  });

  const canvas = $("#fireworks"), ctx = canvas.getContext("2d");
  let particles = [], sparkFrame = 0, nextBurst = 0;
  function sizeCanvas() {
    const ratio = Math.min(devicePixelRatio,2);
    canvas.width = canvas.clientWidth*ratio;
    canvas.height = canvas.clientHeight*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
  }
  function burst(x,y) {
    const color = ["#ffe1a4","#ff6976","#f5ae71","#ffdfdb","#efaeca"][Math.floor(Math.random()*5)];
    const heart = Math.random() < .28;
    const speed = Math.min(innerWidth,innerHeight)*(.10+.14*Math.random());
    for (let j=0;j<82;j++) {
      const a = Math.PI*2*j/82, r = speed * (heart ? 1 : .32+Math.random()*.85);
      const vx = heart ? Math.sin(a)**3 : Math.cos(a);
      const vy = heart ? -(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16 : Math.sin(a);
      particles.push({x,y,vx:r*vx*2.4,vy:r*vy*2.4,life:1+Math.random()*.9,color});
    }
  }
  function draw(time) {
    const dt = Math.min(.044, (time-lastTime)/1000);
    lastTime = time;
    if (time>=nextBurst) {
      burst(innerWidth*(.09+Math.random()*.82),innerHeight*(.08+Math.random()*.57));
      nextBurst = time + Math.random()*530+420;
    }
    ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
    ctx.lineCap="round";
    ctx.globalCompositeOperation = "lighter";
    for (const p of particles) {
      ctx.beginPath();
      ctx.moveTo(p.x-p.vx*.04,p.y-p.vy*.04);
      p.x += p.vx*dt; p.y += p.vy*dt;
      p.vx *= Math.exp(-2.2*dt); p.vy = p.vy*Math.exp(-2.2*dt)+93*dt;
      p.life -= dt;
      ctx.globalAlpha = Math.max(0,Math.min(.86,p.life*.7))*(.6+Math.random()*.4);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(.4,1.9*p.life);
      ctx.lineTo(p.x,p.y);
      ctx.stroke();
    }
    particles = particles.filter(p=>p.life>0);
    sparkFrame = requestAnimationFrame(draw);
  }
  function stopFireworks() {
    cancelAnimationFrame(sparkFrame);
    particles = [];
    ctx.clearRect(0,0,canvas.width,canvas.height);
    window.removeEventListener("resize",sizeCanvas);

  }
  $("#finish").onclick = () => {
    changePage("midnight");
    playMusic();
    $(".finale").hidden = false;
    $(".finale h2").focus({preventScroll:true});
    startFireworks();
  };
  function startFireworks() {
    if (reduced) return;
    sizeCanvas();
    window.addEventListener("resize",sizeCanvas);
    lastTime = performance.now();
    nextBurst = 0;
    burst(innerWidth*.25,innerHeight*.25);
    burst(innerWidth*.75,innerHeight*.22);
    sparkFrame = requestAnimationFrame(draw);
  }
  $("#midnight").onpointerdown = event => {
    if (!reduced && !event.target.closest("button")) burst(event.clientX,event.clientY+scrollY);
  };
  $("#replay").onclick = () => {
    alreadyRead = false;
    audio.pause();
    audio.currentTime = 0;
    $("#agree").checked = false;
    updateAgreement();
    changePage("lock");
  };
  /*STORY*/
})();
