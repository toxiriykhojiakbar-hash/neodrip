const DB = "cinematica";
const STORE = "videos";

let db;
let role = localStorage.getItem("role") || "guest";

// INIT DB
function initDB(){
    const req = indexedDB.open(DB,1);

    req.onupgradeneeded = e=>{
        db=e.target.result;
        db.createObjectStore(STORE,{keyPath:"id",autoIncrement:true});
    };

    req.onsuccess = e=>{
        db=e.target.result;
        start();
    };
}

// START
function start(){
    document.getElementById("userInfo").innerText =
        role==="creator" ? "Вы вошли как создатель" : "Вы вошли как гость";

    if(role==="creator"){
        document.getElementById("uploadDiv").classList.remove("hidden");
    }

    render();
}

// ADD VIDEO
function addVideo(file){
    if(role!=="creator") return;

    const reader=new FileReader();

    reader.onload=()=>{
        const tx=db.transaction(STORE,"readwrite");
        tx.objectStore(STORE).add({
            name:file.name,
            data:reader.result,
            category:"movie"
        });
        tx.oncomplete=render;
    };

    reader.readAsDataURL(file);
}

// GET
function getVideos(){
    return new Promise(res=>{
        const tx=db.transaction(STORE,"readonly");
        const req=tx.objectStore(STORE).getAll();
        req.onsuccess=()=>res(req.result);
    });
}

// RENDER
async function render(filter="all"){
    let vids=await getVideos();
    const grid=document.getElementById("grid");

    grid.innerHTML=vids.map(v=>`
        <div class="card bg-base-100 shadow">
            <figure>
                <video src="${v.data}" 
                       onclick="play('${v.data}','${v.name}')"
                       class="h-40 w-full object-cover cursor-pointer">
                </video>
            </figure>

            <div class="p-2">
                <p class="text-sm">${v.name}</p>
            </div>
        </div>
    `).join("");
}

// PLAYER
function play(src,name){
    const player=document.getElementById("player");
    const modal=document.getElementById("modal");

    player.src=src;
    player.muted=false;
    player.volume=1;

    document.getElementById("title").innerText=name;

    modal.showModal();

    player.play().catch(()=>{});

    // FULLSCREEN
    setTimeout(()=>{
        if(player.requestFullscreen){
            player.requestFullscreen();
        }
    },300);
}

// CLOSE
function closeModal(){
    const player=document.getElementById("player");
    player.pause();
    document.getElementById("modal").close();
}

// SEARCH
document.getElementById("searchInput").addEventListener("input",async e=>{
    const val=e.target.value.toLowerCase();
    const vids=await getVideos();

    const filtered=vids.filter(v=>v.name.toLowerCase().includes(val));

    document.getElementById("grid").innerHTML=filtered.map(v=>`
        <div class="card bg-base-100 p-2">
            <video src="${v.data}" onclick="play('${v.data}','${v.name}')"></video>
            <p>${v.name}</p>
        </div>
    `).join("");
});

// THEME (DaisyUI)
function toggleTheme(){
    const html=document.documentElement;
    const t = html.getAttribute("data-theme")==="dark" ? "light" : "dark";

    html.setAttribute("data-theme",t);
    localStorage.setItem("theme",t);
}

// INIT THEME
(function(){
    const t=localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme",t);
})();

// EVENTS
document.getElementById("videoInput")
    ?.addEventListener("change",e=>{
        [...e.target.files].forEach(addVideo);
    });

// START
initDB();