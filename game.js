// === Scene Setup ===
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// === Ground ===
const groundGeo = new THREE.PlaneGeometry(100, 100);
const groundMat = new THREE.MeshBasicMaterial({ color: 0x228B22 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// === Safe Zone ===
let safeZoneRadius = 40;
const safeZoneGeo = new THREE.CircleGeometry(safeZoneRadius, 64);
const safeZoneMat = new THREE.MeshBasicMaterial({ color: 0x0000ff, opacity: 0.2, transparent:true });
const safeZone = new THREE.Mesh(safeZoneGeo, safeZoneMat);
safeZone.rotation.x = -Math.PI/2;
scene.add(safeZone);

// === Player ===
const playerGeo = new THREE.BoxGeometry(1, 2, 1);
const playerMat = new THREE.MeshBasicMaterial({ color: 0x0000ff });
const player = new THREE.Mesh(playerGeo, playerMat);
player.position.y = 1;
scene.add(player);

// === Enemy system ===
const enemies = [];
const enemyCount = 5;
for (let i=0;i<enemyCount;i++){ spawnEnemy(); }

function spawnEnemy(){
  const enemyGeo = new THREE.BoxGeometry(1.5,2,1.5);
  const enemyMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const enemy = new THREE.Mesh(enemyGeo, enemyMat);
  enemy.position.set(Math.random()*40-20,1,Math.random()*40-20);
  scene.add(enemy);
  enemies.push(enemy);
}

// === Medkit ===
const medkitGeo = new THREE.BoxGeometry(1,1,1);
const medkitMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
const medkit = new THREE.Mesh(medkitGeo, medkitMat);
medkit.position.set(-4,0.5,3);
scene.add(medkit);

// === Camera ===
camera.position.set(0,5,10);
camera.lookAt(player.position);

// === Controls ===
let moveX = 0, moveZ = 0, velocityY = 0;
const speed = 0.1;
const gravity = -0.01;

// Joystick
const joystick = document.getElementById("joystick");
let joystickActive=false,startX,startY;
joystick.addEventListener("touchstart",e=>{ joystickActive=true; startX=e.touches[0].clientX; startY=e.touches[0].clientY; });
joystick.addEventListener("touchmove",e=>{ if(!joystickActive)return; let dx=e.touches[0].clientX-startX; let dy=e.touches[0].clientY-startY; moveX=dx/50; moveZ=dy/50; });
joystick.addEventListener("touchend",()=>{ joystickActive=false; moveX=0; moveZ=0; });

// Jump
document.getElementById("jumpBtn").addEventListener("touchstart",()=>{ if(player.position.y<=1.01) velocityY=0.2; });

// === Health System ===
let health=100;
const healthBar = document.getElementById("healthBar");
function updateHealth(amount){
  health+=amount;
  if(health>100) health=100;
  if(health<0) health=0;
  healthBar.style.width = health+"%";
  if(health<=0){ document.body.insertAdjacentHTML("beforeend",`<div id="gameOver">GAME OVER</div>`); cancelAnimationFrame(animationId); }
}

// === Ammo System ===
let ammo=10;
const ammoCounter = document.getElementById("ammoCounter");
function updateAmmo(){ ammoCounter.innerText="Ammo: "+ammo; }
updateAmmo();
function shoot(){ if(ammo<=0) return; ammo--; updateAmmo(); const bulletGeo=new THREE.BoxGeometry(0.2,0.2,0.2); const bulletMat=new THREE.MeshBasicMaterial({color:0xffffff}); const bullet=new THREE.Mesh(bulletGeo,bulletMat); bullet.position.set(player.position.x,player.position.y+1,player.position.z); scene.add(bullet); const dir=new THREE.Vector3(0,0,-1); bullets.push({mesh:bullet,dir:dir}); }
document.getElementById("fireBtn").addEventListener("touchstart",shoot);
document.getElementById("reloadBtn").addEventListener("touchstart",()=>{ ammo=10; updateAmmo(); });

// === Bullets ===
let bullets=[];

// === Survival Timer ===
let time=0;
const timerDisplay=document.getElementById("timer");
setInterval(()=>{ time++; timerDisplay.innerText="Time: "+time+"s"; },1000);

// === Game Loop ===
let animationId;
function animate(){
  animationId=requestAnimationFrame(animate);

  // Player movement
  player.position.x+=moveX*speed;
  player.position.z+=moveZ*speed;

  // Jump + Gravity
  player.position.y+=velocityY; velocityY+=gravity;
  if(player.position.y<1){ player.position.y=1; velocityY=0; }

  // Enemy AI
  enemies.forEach((enemy,i)=>{
    const dx=player.position.x-enemy.position.x;
    const dz=player.position.z-enemy.position.z;
    const dist=Math.sqrt(dx*dx+dz*dz);
    if(dist>0.1){ enemy.position.x+=(dx/dist)*0.02; enemy.position.z+=(dz/dist)*0.02; }
    if(dist<1.5) updateHealth(-0.2);

    // Bullet collision
    bullets.forEach((b,j)=>{
      const bdx=b.mesh.position.x-enemy.position.x;
      const bdz=b.mesh.position.z-enemy.position.z;
      const bDist=Math.sqrt(bdx*bdx+bdz*bdz);
      if(bDist<1){ scene.remove(enemy); enemies.splice(i,1); scene.remove(b.mesh); bullets.splice(j,1); setTimeout(spawnEnemy,2000); }
    });
  });

  // Bullet update
  bullets.forEach((b,i)=>{ b.mesh.position.add(b.dir.clone().multiplyScalar(0.3)); });

  // Medkit pickup
const mdx = player.position.x - medkit.position.x;
const mdz = player.position.z - medkit.position.z;
const mDist = Math.sqrt(mdx*mdx + mdz*mdz);
if (mDist < 1.5 && medkit.visible) { updateHealth(+30); medkit.visible = false; }

// Safe Zone damage
const distanceFromCenter = Math.sqrt(player.position.x*player.position.x + player.position.z*player.position.z);
if (distanceFromCenter > safeZoneRadius) { updateHealth(-0.2); }

// Shrink Safe Zone slowly
safeZoneRadius -= 0.001; // adjust speed
safeZone.scale.set(safeZoneRadius/40, 1, safeZoneRadius/40);

// Camera follow
camera.position.set(player.position.x, player.position.y + 5, player.position.z + 10);
camera.lookAt(player.position);

// Render
renderer.render(scene, camera);
}

animate();

// Armor
let armor = 50; // reduce damage
const armorBar = document.getElementById("armorBar");

function updateArmor(amount){
  armor += amount;
  if(armor > 50) armor = 50;
  if(armor < 0) armor = 0;
  armorBar.style.width = (armor/50*100)+"%";
}

// Adjust damage function
function takeDamage(dmg){
  if(armor>0){
    let reduce = Math.min(armor, dmg);
    armor -= reduce;
    dmg -= reduce;
    updateArmor(0);
  }
  updateHealth(-dmg);
}

// Grenade logic
document.getElementById("grenadeBtn").addEventListener("touchstart",()=>{
  if(grenades <= 0) return;
  grenades--;
  updateGrenadeUI();
  const grenadeGeo = new THREE.SphereGeometry(0.3,8,8);
  const grenadeMat = new THREE.MeshBasicMaterial({color:0xffa500});
  const grenadeMesh = new THREE.Mesh(grenadeGeo, grenadeMat);
  grenadeMesh.position.set(player.position.x,player.position.y+1,player.position.z);
  scene.add(grenadeMesh);
  let t = 0;
  const interval = setInterval(()=>{
    t += 0.1;
    grenadeMesh.position.y += 0.1 - 0.005*t; // arc
    grenadeMesh.position.z -= 0.2; // forward
    if(t>=3){
      scene.remove(grenadeMesh);
      enemies.forEach(e=>{
        const d = Math.sqrt((e.position.x-player.position.x)**2 + (e.position.z-player.position.z)**2);
        if(d<3) takeDamage(30); // explosion dmg
      });
      clearInterval(interval);
    }
  },50);
});

// Loot Boxes
function spawnLootBox(x,z){
  const geo = new THREE.BoxGeometry(1,1,1);
  const mat = new THREE.MeshBasicMaterial({color:0xff00ff});
  const box = new THREE.Mesh(geo,mat);
  box.position.set(x,0.5,z);
  scene.add(box);
  lootBoxes.push(box);
}

// Pickup loot
lootBoxes.forEach((box,i)=>{
  const d = Math.sqrt((player.position.x-box.position.x)**2 + (player.position.z-box.position.z)**2);
  if(d<1){
    ammo+=5; grenades+=1; updateAmmo(); updateGrenadeUI();
    scene.remove(box); lootBoxes.splice(i,1);
  }
});