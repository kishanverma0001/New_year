const form = document.querySelector("form"), dialog = document.querySelector("dialog");
const draft = JSON.parse(document.getElementById("defaults").textContent);
const template = JSON.parse(document.getElementById("template").textContent);
const frame = document.querySelector("iframe");
const statusLine = document.getElementById("result");
const fields = ["recipient","nickname","signature","letter","sender","wish"];
for (const name of fields) {
  const input = form.elements[name];
  input.value = draft[name];
  input.oninput = () => {
    draft[name] = input.value.trim();
    document.getElementById("heading").textContent = draft.recipient;
    statusLine.textContent = "";
  };
}
document.getElementById("heading").textContent = draft.recipient;
const labels = ["Letter", "Certificate", "Scrapbook", "Close-up"];
let pending = 0;
function busy(value) {
  pending += value;
  for (const action of form.querySelectorAll("[type=submit]")) action.disabled = pending>0;
}
async function preparePhoto(file) {
  const local = URL.createObjectURL(file);
  const img = new Image();
  try {
    img.src = local;
    await img.decode();
    const scale = Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width=Math.round(img.naturalWidth*scale);
    canvas.height=Math.round(img.naturalHeight*scale);
    const ctx=canvas.getContext("2d");
    ctx.fillStyle = "#ffefe8";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return canvas.toDataURL("image/jpeg",.9);
  } finally {URL.revokeObjectURL(local);}
}
labels.forEach((label,i)=>{
  const photo = draft.photos[i];
  const container = document.createElement("div");
  const button = document.createElement("button");
  const picker = document.createElement("input");
  picker.type="file";picker.accept="image/*";picker.setAttribute("aria-label",label);
  button.type="button";
  const thumb = document.createElement("span");
  framePhoto(thumb,photo);
  button.append(thumb);
  button.appendChild(document.createElement("b")).textContent=label;
  button.setAttribute("aria-label","Replace photo "+(i+1)+" · "+label);
  button.onclick = () => picker.click();
  picker.onchange = async () => {
    const file = picker.files[0];
    if(!file) return;
    const msg = document.getElementById("photoStatus");
    busy(1);button.disabled=true;
    msg.textContent="Preparing photo…";
    try {
      photo.src=await preparePhoto(file);
      delete photo.turn;
      delete photo.wide;
      delete photo.focus;
      photo.alt="Photo "+(i+1);
      framePhoto(thumb,photo);
      msg.textContent="Photo added. It stays on your device.";
    } catch {msg.textContent="Couldn’t read this photo. Try a JPG or PNG.";}
    finally {busy(-1);button.disabled=false;picker.value="";}
  };
  const caption = document.createElement("input");
  caption.setAttribute("aria-label","Caption for photo "+(i+1));
  caption.maxLength=32;
  caption.value=photo.caption;
  caption.oninput=()=>photo.caption=caption.value;
  container.append(button,picker,caption);
  document.getElementById("prints").append(container);
});
let music;
const track = document.getElementById("track");
track.onchange = () => {
  const file = track.files[0];
  if (!file) {music = undefined;return;}
  if(file.size>24000000 || !/\.(mp3|m4a)$/i.test(file.name)) {
    track.value="";music=undefined;
    statusLine.textContent="Choose an MP3 or M4A under 24 MB.";
    return;
  }
  busy(1);track.disabled=true;
  const reader = new FileReader();
  reader.onloadend = () => {music=reader.result;busy(-1);track.disabled=false;};
  reader.readAsDataURL(file);
};
form.onsubmit = event => {
  event.preventDefault();
  if(pending) return;
  const data=JSON.stringify(draft).replaceAll("<","\\u003c");
  let html=template.replace("/*CONFIG*/",()=>data);
  if (music) html=html.replace(/(<audio id="audio" src=")[^"]+/,(_,start)=>start+music);
  if (event.submitter?.value!=="save") {
    frame.srcdoc=html;
    dialog.showModal();
  } else {
    const link=document.createElement("a");
    link.download="gift.html";
    link.href=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    statusLine.textContent="Your download is gift.html. It includes the photos, letter and music.";
  }
};
document.getElementById("close").onclick = () => dialog.close();
dialog.onclose = () => {frame.removeAttribute("srcdoc");};
