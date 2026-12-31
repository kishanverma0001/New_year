// Each photo stays in its original orientation on disk. Only rotate the framed view.
function framePhoto(node, photo) {
  const picture = new Image();
  picture.src = photo.src;
  picture.alt = "";
  picture.draggable = false;
  picture.className = "photo-content";
  picture.style.objectPosition = (photo.focus || [50,50]).map(n=>n+"%").join(" ");
  if (photo.turn) picture.classList.add("sideways");
  node.classList.add("photo-frame");
  node.classList.toggle("panorama",!!photo.wide);
  node.replaceChildren(picture);
}
