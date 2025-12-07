// frontend main.js - fetches products from backend API
(async function(){
  // try to init simple three scene
  const canvas = document.getElementById('scene');
  if (canvas && window.THREE) {
    try {
      const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
      camera.position.set(0,1.5,3);
      const light = new THREE.HemisphereLight(0xffffff, 0x444444, 1.0);
      scene.add(light);
      const geo = new THREE.ConeGeometry(0.25, 0.6, 5);
      const mat = new THREE.MeshStandardMaterial({color:0x4FA3D1,roughness:0.3,metalness:0.2});
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = 0.2;
      mesh.position.y = 0;
      scene.add(mesh);
      function animate(){ mesh.rotation.y += 0.01; renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); camera.aspect = canvas.clientWidth / canvas.clientHeight; camera.updateProjectionMatrix(); renderer.render(scene,camera); requestAnimationFrame(animate); }
      animate();
      window.addEventListener('resize', ()=>{ renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); });
    } catch(e){}
  }

  async function loadProducts(){
    try{
      const resp = await fetch('/api/products');
      if(!resp.ok) throw new Error('Failed to fetch');
      const data = await resp.json();
      return data.products || [];
    }catch(e){
      console.error(e);
      return [
        { id:1, title:'Amethyst Aura Pendant', price:'45.00', checkout_url:'#' },
        { id:2, title:'Quartz Energy Necklace', price:'50.00', checkout_url:'#' }
      ];
    }
  }

  const products = await loadProducts();
  const grid = document.getElementById('productGrid');
  grid.innerHTML='';
  products.forEach(p=>{
    const card = document.createElement('div'); card.className='card';
    const thumb = document.createElement('div'); thumb.className='thumb';
    thumb.style.backgroundImage = 'linear-gradient(135deg, #fff, #f7f7fb)';
    const meta = document.createElement('div'); meta.className='meta';
    const title = document.createElement('div'); title.className='title'; title.innerText=p.title;
    const price = document.createElement('div'); price.className='price'; price.innerText=p.price ? '$'+p.price : '';
    const btn = document.createElement('button'); btn.className='buy'; btn.innerText='Preview';
    btn.addEventListener('click', ()=>openPreview(p));
    meta.appendChild(title); meta.appendChild(price); meta.appendChild(btn);
    card.appendChild(thumb); card.appendChild(meta);
    grid.appendChild(card);
  });

  function openPreview(p){
    const modal = document.getElementById('preview');
    document.getElementById('previewTitle').innerText = p.title;
    document.getElementById('previewPrice').innerText = p.price ? '$'+p.price : '';
    const chk = document.getElementById('checkoutBtn');
    chk.href = p.checkout_url || '#';
    modal.setAttribute('aria-hidden','false');
  }

  document.getElementById('closePreview').addEventListener('click', ()=>document.getElementById('preview').setAttribute('aria-hidden','true'));
})();