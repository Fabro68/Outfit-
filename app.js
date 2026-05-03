const STORAGE_KEY = "outfit-wardrobe-v1";
const MAX_IMAGE_DIM = 720;
const JPEG_QUALITY = 0.82;
const BUNDLED_PREFIX = "__b_";

/** @type {{ tops: { id: string, src: string }[], pants: { id: string, src: string }[], shoes: { id: string, src: string }[] }} */
let wardrobe = { tops: [], pants: [], shoes: [] };

function bundledWardrobe() {
  const item = (category, file) => ({
    id: `${BUNDLED_PREFIX}${category}-${file.replace(/\W/g, "")}`,
    src: `assets/${file}`,
  });
  return {
    tops: [
      item("top", "bundled-chamarra.png"),
      item("top", "bundled-sudadera.png"),
    ],
    pants: [
      item("pants", "bundled-pantalon-denim.png"),
      item("pants", "bundled-pantalon-wide.png"),
    ],
    shoes: [
      item("shoes", "bundled-tenis-samba.png"),
      item("shoes", "bundled-tenis-nocta.png"),
    ],
  };
}

function isBundled(item) {
  return item && String(item.id).startsWith(BUNDLED_PREFIX);
}

const els = {
  imgTop: document.getElementById("img-top"),
  imgPants: document.getElementById("img-pants"),
  imgShoes: document.getElementById("img-shoes"),
  phTop: document.getElementById("ph-top"),
  phPants: document.getElementById("ph-pants"),
  phShoes: document.getElementById("ph-shoes"),
  listTops: document.getElementById("list-tops"),
  listPants: document.getElementById("list-pants"),
  listShoes: document.getElementById("list-shoes"),
  fileTops: document.getElementById("file-tops"),
  filePants: document.getElementById("file-pants"),
  fileShoes: document.getElementById("file-shoes"),
  btnGenerate: document.getElementById("btn-generate"),
};

function loadWardrobe() {
  const base = bundledWardrobe();
  let user = { tops: [], pants: [], shoes: [] };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.tops) && Array.isArray(data.pants) && Array.isArray(data.shoes)) {
        const clean = (arr) => arr.filter((x) => x && x.id && x.src && !isBundled(x));
        user = {
          tops: clean(data.tops),
          pants: clean(data.pants),
          shoes: clean(data.shoes),
        };
      }
    }
  } catch {
    user = { tops: [], pants: [], shoes: [] };
  }
  wardrobe = {
    tops: [...base.tops, ...user.tops],
    pants: [...base.pants, ...user.pants],
    shoes: [...base.shoes, ...user.shoes],
  };
}

function saveWardrobe() {
  const userOnly = {
    tops: wardrobe.tops.filter((x) => !isBundled(x)),
    pants: wardrobe.pants.filter((x) => !isBundled(x)),
    shoes: wardrobe.shoes.filter((x) => !isBundled(x)),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userOnly));
  } catch {
    alert(
      "No se pudo guardar (almacenamiento lleno). Prueba borrar algunas fotos o usar imágenes más pequeñas."
    );
  }
}

function fileToResizedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > MAX_IMAGE_DIM || h > MAX_IMAGE_DIM) {
        if (w >= h) {
          h = Math.round((h * MAX_IMAGE_DIM) / w);
          w = MAX_IMAGE_DIM;
        } else {
          w = Math.round((w * MAX_IMAGE_DIM) / h);
          h = MAX_IMAGE_DIM;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("canvas"));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("load"));
    };
    img.src = url;
  });
}

function pickRandom(arr) {
  if (!arr.length) return null;
  const i = Math.floor(Math.random() * arr.length);
  return arr[i];
}

function pickRandomDifferent(arr, excludeId) {
  if (!arr.length) return null;
  if (!excludeId) return pickRandom(arr);
  const filtered = arr.filter((x) => x.id !== excludeId);
  const pool = filtered.length ? filtered : arr;
  const i = Math.floor(Math.random() * pool.length);
  return pool[i];
}

function setLayer(imgEl, phEl, item) {
  if (item && item.src) {
    imgEl.src = item.src;
    imgEl.dataset.itemId = item.id;
    imgEl.hidden = false;
    phEl.hidden = true;
  } else {
    imgEl.removeAttribute("src");
    delete imgEl.dataset.itemId;
    imgEl.hidden = true;
    phEl.hidden = false;
  }
}

function generarOutfit() {
  setLayer(els.imgTop, els.phTop, pickRandom(wardrobe.tops));
  setLayer(els.imgPants, els.phPants, pickRandom(wardrobe.pants));
  setLayer(els.imgShoes, els.phShoes, pickRandom(wardrobe.shoes));
}

function generarCapa(category) {
  const map = {
    tops: [els.imgTop, els.phTop],
    pants: [els.imgPants, els.phPants],
    shoes: [els.imgShoes, els.phShoes],
  };
  const pair = map[category];
  if (!pair) return;
  const [imgEl, phEl] = pair;
  const excludeId = imgEl.dataset.itemId || null;
  setLayer(imgEl, phEl, pickRandomDifferent(wardrobe[category], excludeId));
}

function renderThumbList(category, listEl) {
  listEl.innerHTML = "";
  wardrobe[category].forEach((item) => {
    const li = document.createElement("li");
    li.className = "thumb-item" + (isBundled(item) ? " thumb-item--bundled" : "");
    if (isBundled(item)) {
      li.title = "Prenda incluida (no se puede borrar)";
    }
    const thumb = document.createElement("img");
    thumb.src = item.src;
    thumb.alt = "";
    thumb.loading = "lazy";
    li.appendChild(thumb);
    if (!isBundled(item)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "thumb-remove";
      btn.setAttribute("aria-label", "Quitar foto");
      btn.textContent = "×";
      btn.addEventListener("click", () => {
        wardrobe[category] = wardrobe[category].filter((x) => x.id !== item.id);
        saveWardrobe();
        renderThumbList(category, listEl);
      });
      li.appendChild(btn);
    }
    listEl.appendChild(li);
  });
}

function renderAllThumbs() {
  renderThumbList("tops", els.listTops);
  renderThumbList("pants", els.listPants);
  renderThumbList("shoes", els.listShoes);
}

async function onFilesSelected(category, fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
  for (const file of files) {
    try {
      const src = await fileToResizedDataUrl(file);
      wardrobe[category].push({
        id: crypto.randomUUID(),
        src,
      });
    } catch {
      /* skip bad file */
    }
  }
  saveWardrobe();
  const listMap = { tops: els.listTops, pants: els.listPants, shoes: els.listShoes };
  renderThumbList(category, listMap[category]);
}

els.fileTops.addEventListener("change", (e) => {
  onFilesSelected("tops", e.target.files);
  e.target.value = "";
});
els.filePants.addEventListener("change", (e) => {
  onFilesSelected("pants", e.target.files);
  e.target.value = "";
});
els.fileShoes.addEventListener("change", (e) => {
  onFilesSelected("shoes", e.target.files);
  e.target.value = "";
});

els.btnGenerate.addEventListener("click", generarOutfit);

document.querySelectorAll(".doll-slot--swap").forEach((slot) => {
  slot.addEventListener("pointerenter", () => {
    const key = slot.dataset.swap;
    if (key === "tops" || key === "pants" || key === "shoes") generarCapa(key);
  });
});

loadWardrobe();
renderAllThumbs();
generarOutfit();
