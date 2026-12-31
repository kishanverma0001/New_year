  document.title = "For " + gift.recipient + " ♥ Happy 2027";
  document.querySelectorAll(".her").forEach(el => el.textContent = gift.recipient);
  $(".petname").textContent = gift.nickname;
  $("#recipient").textContent = "For " + gift.recipient + " ♥";
  $("#notification-line").textContent = gift.sender ? "A surprise from " + gift.sender : gift.nickname + ", I made you something.";
  $("#hug-name").textContent = "A hug for " + gift.nickname;
  putPhoto($(".keepsake>div"),0);
  putPhoto($(".inner-photo"),Math.min(n-1,1));
  function setTime() {
    const now = new Date();
    $("#time").textContent = (now.getHours()%12||12) + ":" + num(now.getMinutes());
  }
  setTime();
  setInterval(setTime,10000);
  $("#notification").onclick = () => {
    playMusic();
    changePage("arrival");
    let value = reduced ? 0 : 3;
    function tick() {
      if (!value) {
        changePage("envelope");
        startFireworks();
        if (!reduced) countdown = setTimeout(stopFireworks,2600);
        return;
      }
      $("#tick").textContent = value--;
      $("#tick").animate([{opacity:0,transform:"scale(1.8)"},{opacity:1,offset:.32},{opacity:.95,transform:"scale(1)"}],650);
      countdown = setTimeout(tick,765);
    }
    tick();
  };
  $(".envelope").onclick = () => {
    const envelope = $(".envelope");
    if (envelope.classList.contains("opening")) return;
    envelope.classList.add("opening");
    clearTimeout(countdown);
    countdown = setTimeout(() => changePage("hug"),reduced?0:1170);
  };
  document.querySelectorAll("[data-to]").forEach(button => {
    button.onclick = () => changePage(button.dataset.to);
  });

  const message = $("#message");
  function finishLetter() {
    clearTimeout(inkTimer);
    alreadyRead = true;
    message.classList.remove("writing");
    message.textContent = gift.letter;
    $("#skip").hidden = true;
    $("#sign").hidden = $("#wish").hidden = false;
  }
  function writeLetter() {
    if (alreadyRead || reduced) return finishLetter();
    const letters = Array.from(gift.letter);
    let index = 0;
    message.classList.add("writing");
    message.textContent = "";
    $("#skip").hidden = false;
    $("#sign").hidden = $("#wish").hidden = true;
    const ink = document.createTextNode("");
    message.append(ink);
    function write() {
      const next = letters[index++];
      if (next === undefined) return finishLetter();
      ink.appendData(next);
      if (index%15===0 && message.getBoundingClientRect().bottom>innerHeight-70) {
        scrollBy({top:110,behavior:"smooth"});
      }
      inkTimer = setTimeout(write, /[.?!]/.test(next) ? 170 : (letters.length>600?12:23));
    }
    write();
  }
  $("#skip").onclick = message.onclick = finishLetter;

  function updateAgreement() {
    $("#continue").disabled = $("#certificate").disabled = !$("#agree").checked;
    $("#saved").textContent = "";
  }
  $("#agree").onchange = updateAgreement;
  updateAgreement();
  for (let i=4;i<n;i++) {
    const copy = $(".polaroid").cloneNode(true);
    copy.dataset.index = i;
    $("#extras").append(copy);
  }
  document.querySelectorAll(".polaroid").forEach(card => {
    const i = Number(card.dataset.index);
    const caption = photos[i]?.caption || "Our next chapter";
    putPhoto(card.querySelector("span"),i);
    card.querySelector("b").textContent = caption;
    card.setAttribute("aria-label","View photo · " + caption);
    card.onclick = () => {begin(i%n);pause(true);};
  });

  // One JPEG page in a PDF, with the original photo and lettering baked in for offline viewing.
  function certificatePdf(data) {
    const jpg = Uint8Array.from(atob(data.split(",")[1]), ch=>ch.charCodeAt(0));
    const chars = new TextEncoder(), parts = [], offsets = [];
    let length = 0;
    const append = chunk => {
      const bytes = typeof chunk === "string" ? chars.encode(chunk) : chunk;
      length += bytes.length;
      parts.push(bytes);
    };
    function obj(id, value) {
      offsets.push(length);
      append(id+" 0 obj\n"+value);
    }
    append("%PDF-1.4\n");
    obj(1,"<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    obj(2,"<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
    obj(3,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 576 720] /Resources << /XObject << /Photo 4 0 R >> >> /Contents 5 0 R >>\nendobj\n");
    obj(4,"<< /Type /XObject /Subtype /Image /Width 1440 /Height 1800 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpg.length+" >>\nstream\n");
    append(jpg);
    append("\nendstream\nendobj\n");
    const paint = "q 576 0 0 720 0 0 cm /Photo Do Q\n";
    obj(5,"<< /Length "+paint.length+" >>\nstream\n"+paint+"endstream\nendobj\n");
    const start = length;
    append("xref\n0 6\n0000000000 65535 f \n");
    offsets.forEach(o => append(String(o).padStart(10,"0")+" 00000 n \n"));
    append("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF");
    return new Blob(parts,{type:"application/pdf"});
  }
  async function certificate() {
    await document.fonts.ready;
    const sheet = document.createElement("canvas");
    sheet.width=1440;sheet.height=1800;
    const pen = sheet.getContext("2d"), wine="#821e40",pink="#c74465";
    function line(text, font, y, color=wine) {
      pen.font = font;
      pen.fillStyle=color;
      pen.textAlign="center";
      pen.fillText(text,720,y,1210);
    }
    pen.fillStyle="#fff9ed";pen.fillRect(0,0,1440,1800);
    pen.strokeStyle=wine;pen.lineWidth=28;pen.strokeRect(19,19,1402,1762);
    pen.lineWidth=3;pen.strokeStyle=pink;pen.strokeRect(59,59,1322,1682);
    line("♥    2 0 2 7    ♥",'600 45px "DM Sans"',179,pink);
    line("Certificate of Us",'115px "DM Serif Display"',330);
    const print = new Image();
    const selected = photos[1] || photos[0];
    print.src = selected.src;
    await print.decode();
    const side = Math.min(print.width,print.height);
    pen.save();pen.translate(720,660);pen.rotate(-.045);
    pen.shadowColor="#73213a40";pen.shadowBlur=38;pen.shadowOffsetY=16;
    pen.fillStyle="#fff";pen.fillRect(-261,-250,522,536);
    pen.shadowColor="transparent";
    const [x,y] = selected.focus || [50,50];
    pen.drawImage(print,(print.width-side)*x/100,(print.height-side)*y/100,side,side,-240,-230,480,480);
    pen.fillStyle="#f5aec2bb";pen.fillRect(-114,-276,228,53);
    pen.restore();
    line(gift.recipient + (gift.sender ? " & "+gift.sender : " & me"),'115px Satisfy',1120,pink);
    line("Here’s to one more year of long hugs,",'600 62px Caveat',1255);
    line("stolen fries and choosing each other.",'600 62px Caveat',1334);
    line("♡",'110px Georgia',1512,pink);
    line("RENEWED FOR 2027    •    SEALED WITH A KISS",'600 34px "DM Sans"',1638);
    const file = certificatePdf(sheet.toDataURL("image/jpeg",.94));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download="Our-2027-certificate.pdf";
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }
  $("#certificate").onclick = async () => {
    $("#certificate").disabled = true;
    try {
      await certificate();
      $("#saved").textContent="Your PDF is ready ♥";
    } catch {
      $("#saved").textContent="Couldn’t save. Try opening this in Safari or Chrome.";
    } finally {$("#certificate").disabled = !$("#agree").checked;}
  };
