/* ============================================================
   Aurora X1 Pro · 3D Interactive Model
   整机视图 / 爆炸装配图 / 零件图  三模式交互
   坐标系: X=宽(76) Y=高(160) Z=厚(8.8, 屏幕朝+Z, 后盖朝-Z)
   ============================================================ */
(function () {
  'use strict';

  var ACCENT2 = 0x00d4c0;

  /* ---------- 几何工具 ---------- */
  function roundedRectShape(w, h, r) {
    var s = new THREE.Shape();
    var x = -w / 2, y = -h / 2;
    r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  // 圆角平板: 形状在XY平面, 沿Z挤出厚度t
  function plate(w, h, t, r, mat) {
    var geo = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
      depth: t, bevelEnabled: true, bevelThickness: Math.min(0.25, t * 0.3),
      bevelSize: Math.min(0.25, t * 0.3), bevelSegments: 2, curveSegments: 12
    });
    geo.translate(0, 0, -t / 2);
    return new THREE.Mesh(geo, mat);
  }
  // 圆角盒子(主盒+四角柱) 返回 Group
  function rbox(w, h, t, r, mat) {
    var grp = new THREE.Group();
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(w - r * 2, h - r * 2, t), mat));
    var halfW = (w - r * 2) / 2, halfH = (h - r * 2) / 2;
    var cylGeo = new THREE.CylinderGeometry(r, r, t, 16);
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (c) {
      var cyl = new THREE.Mesh(cylGeo, mat);
      cyl.position.set(c[0] * halfW, c[1] * halfH, 0);
      grp.add(cyl);
    });
    return grp;
  }
  function canvasTexture(w, h, draw) {
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    draw(ctx, w, h);
    var tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  /* ---------- 渲染器 / 场景 / 相机 ---------- */
  var container = document.getElementById('viewport');
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd9dde3);
  scene.fog = new THREE.Fog(0xd9dde3, 1000, 2400);

  var camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 1, 3000);
  camera.position.set(240, 150, 320);

  var controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 130;
  controls.maxDistance = 900;
  controls.target.set(0, 0, 0);
  controls.autoRotate = false;
  controls.autoRotateSpeed = 2.0;

  /* ---------- 灯光(亮色场景) ---------- */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc4cad3, 1.0));
  var key = new THREE.DirectionalLight(0xffffff, 1.9);
  key.position.set(260, 320, 380);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  var rim = new THREE.DirectionalLight(0xbfd4ff, 1.0);
  rim.position.set(-260, -120, 260);
  scene.add(rim);
  var warm = new THREE.DirectionalLight(0xfff2dc, 0.7);
  warm.position.set(80, -260, -180);
  scene.add(warm);

  /* 程序化环境反射(中性浅色) */
  (function buildEnv() {
    var envScene = new THREE.Scene();
    var pmrem = new THREE.PMREMGenerator(renderer);
    var mk = function (c, s, p) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 16),
        new THREE.MeshBasicMaterial({ color: c }));
      m.position.set(p[0], p[1], p[2]);
      envScene.add(m);
    };
    mk(0xffffff, 300, [500, 300, -200]);
    mk(0xd5dbe4, 360, [-450, -250, -180]);
    mk(0xf2f5f9, 160, [300, 480, 350]);
    mk(0xc3ccd8, 240, [-260, 320, 420]);
    var rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
    pmrem.dispose();
  })();

  var grid = new THREE.GridHelper(1000, 26, 0x9aa4b0, 0xb8c0ca);
  grid.position.y = -150;
  grid.material.opacity = 0.7;
  grid.material.transparent = true;
  scene.add(grid);

  /* ---------- 材质库 ---------- */
  function std(opt) { return new THREE.MeshStandardMaterial(opt); }
  var MAT = {
    frame: std({ color: 0x5a6472, metalness: 0.85, roughness: 0.32 }),
    frameLedge: std({ color: 0x39424f, metalness: 0.6, roughness: 0.5 }),
    glassBack: std({ color: 0x2b3a55, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.92 }),
    glassFront: std({ color: 0x0a0f18, metalness: 0.35, roughness: 0.05, transparent: true, opacity: 0.97 }),
    pcb: std({ color: 0x1d5c3f, metalness: 0.1, roughness: 0.55 }),
    chip: std({ color: 0x1c2128, metalness: 0.5, roughness: 0.4 }),
    gold: std({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 }),
    battery: std({ color: 0x252c38, metalness: 0.15, roughness: 0.6 }),
    metalRing: std({ color: 0x9aa4b2, metalness: 0.95, roughness: 0.22 }),
    lensGlass: std({ color: 0x05070c, metalness: 0.5, roughness: 0.08 }),
    speaker: std({ color: 0x14181f, metalness: 0.3, roughness: 0.5 }),
    motor: std({ color: 0x39424f, metalness: 0.7, roughness: 0.35 }),
    simTray: std({ color: 0x8a93a1, metalness: 0.85, roughness: 0.3 }),
    button: std({ color: 0x7c8694, metalness: 0.8, roughness: 0.35 }),
    coil: std({ color: 0xb98a3c, metalness: 0.75, roughness: 0.4 }),
    vc: std({ color: 0xb0b6c0, metalness: 0.9, roughness: 0.28 }),
    cameraDeco: std({ color: 0x10141c, metalness: 0.6, roughness: 0.35 }),
    black: new THREE.MeshBasicMaterial({ color: 0x000000 })
  };

  /* ---------- 屏幕壁纸纹理 ---------- */
  var wallpaperTex = canvasTexture(720, 1560, function (ctx, w, h) {
    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0b1e3f'); g.addColorStop(0.45, '#132a55'); g.addColorStop(1, '#1b3a63');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    var band = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.6);
    band.addColorStop(0, 'rgba(0,212,192,0.28)');
    band.addColorStop(0.5, 'rgba(79,143,255,0.20)');
    band.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = band;
    ctx.beginPath(); ctx.moveTo(0, h * 0.25);
    ctx.bezierCurveTo(w * 0.3, h * 0.12, w * 0.6, h * 0.45, w, h * 0.28);
    ctx.lineTo(w, h * 0.62); ctx.bezierCurveTo(w * 0.55, h * 0.75, w * 0.3, h * 0.5, 0, h * 0.62);
    ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '600 30px sans-serif'; ctx.textBaseline = 'middle';
    ctx.fillText('9:41', 48, 60);
    ctx.textAlign = 'center';
    ctx.font = '300 168px "Outfit",sans-serif';
    ctx.fillText('9:41', w / 2, h * 0.44);
    ctx.font = '400 40px sans-serif';
    ctx.fillText('8月4日 星期二', w / 2, h * 0.44 + 96);
    ctx.font = '500 30px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('Aurora · X1 Pro', w / 2, h * 0.44 + 158);
    ctx.textAlign = 'left';
  });
  var panelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: wallpaperTex,
    emissive: 0x0e2a55, emissiveIntensity: 0.9, emissiveMap: wallpaperTex,
    roughness: 0.2, metalness: 0
  });

  /* ---------- 零件元数据 ---------- */
  var PARTS = [
    { id: 'P01', name: '屏幕总成', en: 'Display Assembly', qty: 1, color: '#4f8fff',
      spec: [['尺寸', '151.2 × 70.5 × 1.8 mm'], ['类型', '6.7" LTPO OLED'], ['分辨率', '3200 × 1440 (QHD+)'], ['刷新率', '1–120 Hz 自适应']],
      desc: '包含盖板玻璃、触控层与 OLED 显示面板的<b>整屏模组</b>，出厂即整体封装。维修更换时通常整组替换，不拆解面板。' },
    { id: 'P02', name: '中框', en: 'Mid-Frame Chassis', qty: 1, color: '#8aa4d8',
      spec: [['材质', '航空铝 6063'], ['尺寸', '76 × 160 × 6.4 mm'], ['表面', 'CNC 阳极氧化']],
      desc: '手机的<b>结构骨架</b>，承载全部零件，同时兼作天线支架与散热通道。中框变形会连带损坏屏幕与后盖，属高风险部件。' },
    { id: 'P03', name: '后盖玻璃', en: 'Rear Glass', qty: 1, color: '#00d4c0',
      spec: [['材质', '康宁玻璃 + AG 磨砂'], ['厚度', '0.8 mm'], ['摄像头开孔', '3 + 1']],
      desc: '背面装饰面板，采用<b>AG 磨砂工艺</b>防指纹。更换时需加热软化背胶，避免暴力撬起导致玻璃碎裂。' },
    { id: 'P04', name: '主板', en: 'Main Board (PCB)', qty: 1, color: '#3ddc84',
      spec: [['层数', '10 层 HDI'], ['尺寸', '105 × 52 × 1.4 mm'], ['芯片', 'SoC / LPDDR5X / UFS4.0'], ['射频', '5G NR 全频段']],
      desc: '集成 SoC、内存、存储与全部射频电路的核心计算平台，表面覆<b>屏蔽罩</b>与石墨散热膜。主板损坏通常直接更换总成。' },
    { id: 'P05', name: '电池', en: 'Battery Pack', qty: 1, color: '#ffc46b',
      spec: [['容量', '5000 mAh (19.4 Wh)'], ['尺寸', '100 × 52 × 2.0 mm'], ['充电', '90W 有线 / 50W 无线'], ['接口', '双芯 + 柔性排线']],
      desc: '双芯并联<b>硅碳负极电池</b>，通过易拉胶固定在中框。拆卸时应先断开主板排线，避免带电操作。' },
    { id: 'P06', name: '主摄模组', en: 'Main Camera 50MP', qty: 1, color: '#ff5c7a',
      spec: [['传感器', '50MP 1/1.28"'], ['光圈', 'f/1.6'], ['防抖', 'OIS 传感器位移'], ['尺寸', '15.2 × 15.2 × 3.2 mm']],
      desc: '主摄采用<b>大底传感器</b>与传感器位移防抖，是后置三摄中体积最大、价值最高的模组。' },
    { id: 'P07', name: '超广角镜头', en: 'Ultra-Wide 12MP', qty: 1, color: '#a78bfa',
      spec: [['传感器', '12MP 1/2.55"'], ['光圈', 'f/2.2'], ['视角', '120°'], ['尺寸', '13 × 13 × 2.6 mm']],
      desc: '提供<b>120° 超广视野</b>，同时兼作微距镜头。模组内集成驱动马达与对焦镜组。' },
    { id: 'P08', name: '长焦镜头', en: 'Telephoto 10MP', qty: 1, color: '#fbbf24',
      spec: [['传感器', '10MP 1/2.9"'], ['光圈', 'f/2.4'], ['变焦', '3.5× 光学 / 100× 混合'], ['尺寸', '12.8 × 12.8 × 3.0 mm']],
      desc: '潜望式长焦，实现<b>3.5 倍光学变焦</b>。光线经棱镜折射后横向入射传感器，因此模组为扁平长方体。' },
    { id: 'P09', name: '前置摄像头', en: 'Front Camera 32MP', qty: 1, color: '#7dd3fc',
      spec: [['传感器', '32MP 1/3.1"'], ['光圈', 'f/2.0'], ['尺寸', '8 × 8 × 2.6 mm']],
      desc: '位于屏幕顶部居中挖孔，支持 <b>4K 视频</b>与人脸识别。' },
    { id: 'P10', name: '听筒', en: 'Earpiece', qty: 1, color: '#94a3b8',
      spec: [['类型', '微缝听筒'], ['尺寸', '24 × 5 × 3 mm']],
      desc: '同时承担<b>顶部外放</b>与通话听筒功能，出声孔与屏幕顶缘微缝共用。' },
    { id: 'P11', name: '底部扬声器', en: 'Bottom Speaker', qty: 1, color: '#cbd5e1',
      spec: [['类型', '超线性扬声器'], ['尺寸', '28 × 12 × 4 mm']],
      desc: '与听筒组成<b>对称双扬</b>，支持杜比全景声。外放失真时优先检查出声孔清洁度。' },
    { id: 'P12', name: '振动马达', en: 'Linear Motor', qty: 1, color: '#f472b6',
      spec: [['类型', 'X 轴线性马达'], ['尺寸', '12 × 5 × 4.5 mm']],
      desc: 'X 轴线性马达提供<b>清脆的触觉反馈</b>，通过弹片与主板连接，拆卸时注意防静电。' },
    { id: 'P13', name: 'SIM 卡托', en: 'SIM Tray', qty: 1, color: '#e2e8f0',
      spec: [['规格', 'Nano-SIM × 2'], ['尺寸', '26 × 3.4 × 1.2 mm'], ['材质', '不锈钢']],
      desc: '位于机身左侧，支持<b>双 Nano-SIM</b>。顶针孔附近需远离扬声器出声孔，避免误插损坏。' },
    { id: 'P14', name: 'Type-C 接口', en: 'USB-C Port', qty: 1, color: '#fde68a',
      spec: [['规格', 'USB 3.2 Gen2'], ['传输', '10 Gbps'], ['协议', 'DP 1.4 视频输出']],
      desc: '支持 90W 快充、高速数据传输与 <b>DisplayPort 视频输出</b>。接口磨损是接触不良的高发点。' },
    { id: 'P15', name: '音量键', en: 'Volume Buttons', qty: 2, color: '#9aa4b2',
      spec: [['类型', '双键一体'], ['尺寸', '24 × 3 × 1.6 mm'], ['材质', '铝合金']],
      desc: '左侧框体上的<b>音量加减键</b>，通过导柱传递到中框内侧微动开关。' },
    { id: 'P16', name: '电源键', en: 'Power Button', qty: 1, color: '#9aa4b2',
      spec: [['类型', '侧边指纹一体'], ['尺寸', '18 × 4 × 1.6 mm'], ['功能', '电源 + 指纹识别']],
      desc: '右侧<b>侧边指纹 + 电源一体键</b>，内置电容式指纹模组，开机即解锁。' },
    { id: 'P17', name: '无线充电线圈', en: 'Wireless Charging Coil', qty: 1, color: '#c9a24a',
      spec: [['功率', '50W 无线闪充'], ['兼容', 'Qi2 / 磁吸生态'], ['尺寸', 'Φ52 mm']],
      desc: '紧贴后盖内侧，支持 <b>50W 无线快充</b>与反向充电。线圈开裂会导致无线充电失效。' },
    { id: 'P18', name: '均热板 VC', en: 'Vapor Chamber', qty: 1, color: '#b0b6c0',
      spec: [['类型', '不锈钢 VC'], ['尺寸', '120 × 40 × 0.4 mm'], ['导热', '8 W/m·K']],
      desc: '覆盖 SoC 区域的<b>真空腔均热板</b>，将核心热量横向扩散至全机。散热异常时优先检查 VC 与屏蔽罩贴合。' }
  ];

  /* ---------- 零件构建 ---------- */
  var partGroups = {}, explodeVec = {}, basePos = {};

  function newPart(id) {
    var g = new THREE.Group();
    g.userData = { partId: id };
    partGroups[id] = g;
    scene.add(g);
    return g;
  }
  function addMesh(grp, obj) {
    if (obj && obj.traverse) {
      obj.traverse(function (o) {
        if (o.isMesh) {
          o.castShadow = true; o.receiveShadow = true;
          o.userData.partId = grp.userData.partId;
        }
      });
    } else if (obj) {
      obj.castShadow = true; obj.receiveShadow = true;
      obj.userData.partId = grp.userData.partId;
    }
    grp.add(obj);
    return obj;
  }
  // 摄像头模组: 镜头朝 -Z(后盖方向)
  function cameraModule(id, w, h, t, lensR, ringColor) {
    var grp = newPart(id);
    var body = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), MAT.metalRing);
    addMesh(grp, body);
    var lens = new THREE.Mesh(new THREE.CylinderGeometry(lensR, lensR, 0.5, 24), MAT.lensGlass);
    lens.position.z = -t / 2 - 0.15;
    addMesh(grp, lens);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(lensR + 0.25, 0.16, 8, 28),
      std({ color: ringColor, metalness: 0.9, roughness: 0.25 }));
    ring.position.z = -t / 2 - 0.15;
    addMesh(grp, ring);
    return grp;
  }

  /* ---- P01 屏幕总成 ---- */
  (function () {
    var grp = newPart('P01');
    var glass = plate(70.5, 151.2, 0.7, 8, MAT.glassFront);
    glass.position.z = 0.35;
    addMesh(grp, glass);
    var panel = new THREE.Mesh(new THREE.PlaneGeometry(69.2, 149.9), panelMat);
    addMesh(grp, panel);
    var iso = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 0.06), MAT.black);
    iso.position.set(0, 66, 0.72);
    addMesh(grp, iso);
    explodeVec['P01'] = { x: 0, y: 0, z: 1 };
    basePos['P01'] = { x: 0, y: 0, z: 3.7 };
  })();

  /* ---- P02 中框 (外框+屏幕台阶) ---- */
  (function () {
    var grp = newPart('P02');
    var shape = roundedRectShape(76, 160, 14);
    var hole = new THREE.Path();
    var hw = 35, hh = 78, hr = 8;
    hole.moveTo(hw - hr, hh);
    hole.lineTo(-hw + hr, hh);
    hole.quadraticCurveTo(-hw, hh, -hw, hh - hr);
    hole.lineTo(-hw, -hh + hr);
    hole.quadraticCurveTo(-hw, -hh, -hw + hr, -hh);
    hole.lineTo(hw - hr, -hh);
    hole.quadraticCurveTo(hw, -hh, hw, -hh + hr);
    hole.lineTo(hw, hh - hr);
    hole.quadraticCurveTo(hw, hh, hw - hr, hh);
    shape.holes.push(hole);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: 6.4, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4,
      bevelSegments: 2, curveSegments: 16
    });
    geo.translate(0, 0, -3.2);
    addMesh(grp, new THREE.Mesh(geo, MAT.frame));
    var ledge = plate(70.5, 151.2, 0.8, 8, MAT.frameLedge);
    ledge.position.z = 2.4;
    addMesh(grp, ledge);
    explodeVec['P02'] = { x: 0, y: 0, z: 0 };
    basePos['P02'] = { x: 0, y: 0, z: -0.4 };
  })();

  /* ---- P03 后盖玻璃 (摄像头凸台朝机身外侧/-Z) ---- */
  (function () {
    var grp = newPart('P03');
    var back = plate(76, 160, 0.8, 14, MAT.glassBack);
    back.position.z = 0.4;
    addMesh(grp, back);
    // 摄像头 Deco 凸台: 突出在玻璃外(-Z)侧
    var deco = new THREE.Mesh(new THREE.BoxGeometry(46, 36, 2.4), MAT.cameraDeco);
    deco.position.set(0, -52, -1.3);
    addMesh(grp, deco);
    var ringBig = new THREE.Mesh(new THREE.TorusGeometry(9, 0.5, 8, 32),
      std({ color: 0x9aa4b2, metalness: 0.95, roughness: 0.22 }));
    ringBig.position.set(-13, -52, -2.4);
    addMesh(grp, ringBig);
    var ringMid = new THREE.Mesh(new THREE.TorusGeometry(7, 0.4, 8, 32),
      std({ color: 0x8aa4d8, metalness: 0.9, roughness: 0.25 }));
    ringMid.position.set(6, -48, -2.4);
    addMesh(grp, ringMid);
    var ringFar = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.4, 8, 32),
      std({ color: 0x8aa4d8, metalness: 0.9, roughness: 0.25 }));
    ringFar.position.set(12, -60, -2.4);
    addMesh(grp, ringFar);
    var flash = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), MAT.lensGlass);
    flash.position.set(-20, -60, -2.4);
    addMesh(grp, flash);
    explodeVec['P03'] = { x: 0, y: 0, z: -1 };
    basePos['P03'] = { x: 0, y: 0, z: -3.95 };
  })();

  /* ---- P04 主板 (长边沿 Y: 52宽×105高×1.4厚) ---- */
  (function () {
    var grp = newPart('P04');
    addMesh(grp, rbox(52, 105, 1.4, 3, MAT.pcb));
    var chip = function (w, h, t, x, y, z) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), MAT.chip);
      m.position.set(x, y, z);
      addMesh(grp, m);
    };
    chip(14, 14, 1.6, 0, -16, 0.9);        // SoC
    chip(16, 10, 1.4, -9, -16, 0.9);       // 内存 LPDDR5X
    chip(12, 11, 1.3, 9, -16, 0.9);        // 存储 UFS4.0
    var rf = new THREE.Mesh(new THREE.BoxGeometry(26, 16, 1.0), MAT.metalRing);
    rf.position.set(0, 20, 0.8);           // 射频屏蔽罩
    addMesh(grp, rf);
    chip(10, 8, 0.9, 0, -34, 0.8);         // 电源管理
    var conn = new THREE.Mesh(new THREE.BoxGeometry(16, 3, 0.8), MAT.gold);
    conn.position.set(0, 46, 0.7);         // 主排线连接器
    addMesh(grp, conn);
    explodeVec['P04'] = { x: 0, y: 0, z: 1 };
    basePos['P04'] = { x: 0, y: 0, z: 1.1 };
  })();

  /* ---- P05 电池 (长边沿 Y: 52宽×100高×2.0厚) ---- */
  (function () {
    var grp = newPart('P05');
    addMesh(grp, rbox(52, 100, 2.0, 4, MAT.battery));
    var labelTex = canvasTexture(256, 512, function (ctx, w, h) {
      ctx.fillStyle = '#d8dce4'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1d5c3f';
      ctx.save();
      ctx.translate(128, 256);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.font = '700 30px sans-serif'; ctx.fillText('Aurora X1 Pro', 0, -180);
      ctx.font = '600 24px sans-serif'; ctx.fillStyle = '#333';
      ctx.fillText('Lithium-Ion · 5000mAh', 0, -120);
      ctx.fillText('19.4Wh · 3.88V', 0, -80);
      ctx.font = '400 18px sans-serif'; ctx.fillStyle = '#666';
      ctx.fillText('DO NOT PUNCTURE', 0, -24);
      ctx.restore();
    });
    var label = new THREE.Mesh(new THREE.PlaneGeometry(48, 96),
      new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.6 }));
    label.position.z = 1.01;
    addMesh(grp, label);
    explodeVec['P05'] = { x: 0, y: 0, z: -1 };
    basePos['P05'] = { x: 0, y: 0, z: -1.8 };
  })();

  /* ---- P06/07/08 后置三摄 (镜头朝后/-Z) ---- */
  (function () {
    var main = cameraModule('P06', 15.2, 15.2, 3.2, 4.4, 0xd8dee8);
    main.position.set(-13, -52, 0);
    basePos['P06'] = { x: -13, y: -52, z: -2.4 };
    explodeVec['P06'] = { x: 0, y: 0, z: 1 };

    var uw = cameraModule('P07', 13, 13, 2.6, 3.4, 0xd8dee8);
    uw.position.set(6, -48, 0);
    basePos['P07'] = { x: 6, y: -48, z: -2.4 };
    explodeVec['P07'] = { x: 0, y: 0, z: 1 };

    var tele = cameraModule('P08', 12.8, 12.8, 3.0, 3.2, 0x8aa4d8);
    tele.position.set(12, -60, 0);
    basePos['P08'] = { x: 12, y: -60, z: -2.4 };
    explodeVec['P08'] = { x: 0, y: 0, z: 1 };
  })();

  /* ---- P09 前置摄像头 ---- */
  (function () {
    var grp = newPart('P09');
    var body = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 2.6), MAT.metalRing);
    body.position.z = 0.6;
    addMesh(grp, body);
    var lens = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.4, 20), MAT.lensGlass);
    lens.position.z = 2.0;
    addMesh(grp, lens);
    explodeVec['P09'] = { x: 0, y: 0, z: 1 };
    basePos['P09'] = { x: 0, y: 66, z: 2.2 };
  })();

  /* ---- P10 听筒 (位于屏幕下方/玻璃内侧) ---- */
  (function () {
    var grp = newPart('P10');
    var body = new THREE.Mesh(new THREE.BoxGeometry(24, 5, 3), MAT.speaker);
    body.position.z = 0.6;
    addMesh(grp, body);
    var slot = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 0.4), MAT.black);
    slot.position.set(0, 0, 1.4);
    addMesh(grp, slot);
    explodeVec['P10'] = { x: 0, y: 0, z: 1 };
    basePos['P10'] = { x: 0, y: 70, z: 1.6 };
  })();

  /* ---- P11 底部扬声器 ---- */
  (function () {
    var grp = newPart('P11');
    var body = new THREE.Mesh(new THREE.BoxGeometry(28, 12, 4), MAT.speaker);
    body.position.z = 0.7;
    addMesh(grp, body);
    var meshGrille = new THREE.Mesh(new THREE.BoxGeometry(24, 1.6, 0.5),
      std({ color: 0x0c0f14, metalness: 0.4, roughness: 0.6 }));
    meshGrille.position.set(0, -2, 1.7);
    addMesh(grp, meshGrille);
    explodeVec['P11'] = { x: 0, y: 0, z: 1 };
    basePos['P11'] = { x: 0, y: -66, z: 1.6 };
  })();

  /* ---- P12 振动马达 ---- */
  (function () {
    var grp = newPart('P12');
    var body = rbox(12, 5, 4.5, 1.5, MAT.motor);
    body.rotation.z = Math.PI / 2;
    addMesh(grp, body);
    explodeVec['P12'] = { x: 0, y: 0, z: -1 };
    basePos['P12'] = { x: -22, y: -64, z: 0.2 };
  })();

  /* ---- P13 SIM 卡托 (从左侧/-X 插入机身, 头部露在框外) ---- */
  (function () {
    var grp = newPart('P13');
    var tray = new THREE.Mesh(new THREE.BoxGeometry(26, 3.4, 1.2), MAT.simTray);
    addMesh(grp, tray);
    var tip = new THREE.Mesh(new THREE.BoxGeometry(2, 3.4, 1.2), MAT.simTray);
    tip.position.x = -13.5;
    addMesh(grp, tip);
    explodeVec['P13'] = { x: -1, y: 0, z: 0 };
    basePos['P13'] = { x: -25, y: -20, z: 0.4 };
  })();

  /* ---- P14 Type-C (口朝机身底部/-Y) ---- */
  (function () {
    var grp = newPart('P14');
    var body = new THREE.Mesh(new THREE.BoxGeometry(9, 8, 3), MAT.metalRing);
    body.position.set(0, -35, 0.6);
    addMesh(grp, body);
    var port = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5, 1.6), MAT.lensGlass);
    port.position.set(0, -37.5, 1.6);
    addMesh(grp, port);
    explodeVec['P14'] = { x: 0, y: -1, z: 0 };
    basePos['P14'] = { x: 0, y: -34, z: 0.8 };
  })();

  /* ---- P15 音量键 (组内微偏移, 组定位在侧面) ---- */
  (function () {
    var grp = newPart('P15');
    var b1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12, 1.6), MAT.button);
    b1.position.set(-0.5, 26, 0);
    addMesh(grp, b1);
    var b2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12, 1.6), MAT.button);
    b2.position.set(-0.5, 10, 0);
    addMesh(grp, b2);
    explodeVec['P15'] = { x: -1, y: 0, z: 0 };
    basePos['P15'] = { x: -37.4, y: 18, z: 0 };
  })();

  /* ---- P16 电源键 ---- */
  (function () {
    var grp = newPart('P16');
    var b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 1.6), MAT.button);
    b.position.set(0.5, 14, 0);
    addMesh(grp, b);
    explodeVec['P16'] = { x: 1, y: 0, z: 0 };
    basePos['P16'] = { x: 37.4, y: 14, z: 0 };
  })();

  /* ---- P17 无线充电线圈 ---- */
  (function () {
    var grp = newPart('P17');
    var coil = new THREE.Mesh(new THREE.TorusGeometry(26, 1.1, 10, 48), MAT.coil);
    addMesh(grp, coil);
    var inner = new THREE.Mesh(new THREE.TorusGeometry(20, 0.9, 10, 48), MAT.coil);
    inner.position.z = -0.2;
    addMesh(grp, inner);
    var magnet = new THREE.Mesh(new THREE.RingGeometry(30, 33, 48), MAT.frame);
    magnet.position.z = -0.5;
    addMesh(grp, magnet);
    explodeVec['P17'] = { x: 0, y: 0, z: -1 };
    basePos['P17'] = { x: 0, y: 0, z: -2.9 };
  })();

  /* ---- P18 均热板 (长边沿 Y: 40宽×120高×0.4厚) ---- */
  (function () {
    var grp = newPart('P18');
    var vc = new THREE.Mesh(new THREE.BoxGeometry(40, 120, 0.4), MAT.vc);
    vc.position.set(0, 2, 0);
    addMesh(grp, vc);
    explodeVec['P18'] = { x: 0, y: 0, z: -1 };
    basePos['P18'] = { x: 0, y: 2, z: -0.4 };
  })();

  /* ---------- 状态 ---------- */
  var mode = 'assembly';
  var selectedId = null;
  var explodeT = 0.55;
  var animating = false;
  var animId = null;
  var camAnim = null;

  /* ---------- 每零件观察视角方向(世界单位方向) ---------- */
  var VIEW_DIR = {
    P01: { x: 0.30, y: 0.15, z: 1.00 },
    P02: { x: 1.00, y: 0.50, z: 0.70 },
    P03: { x: 0.40, y: 0.20, z: -1.00 },
    P04: { x: 0.45, y: 0.60, z: 1.00 },
    P05: { x: 0.35, y: 0.50, z: 1.00 },
    P06: { x: -0.60, y: 0.40, z: 1.00 },
    P07: { x: 0.30, y: 0.40, z: 1.00 },
    P08: { x: 0.80, y: 0.50, z: 1.00 },
    P09: { x: 0.00, y: 0.45, z: 1.00 },
    P10: { x: 0.10, y: 0.80, z: 1.00 },
    P11: { x: 0.00, y: -0.80, z: 1.00 },
    P12: { x: -1.00, y: 0.30, z: 0.50 },
    P13: { x: -1.00, y: 0.00, z: 0.40 },
    P14: { x: 0.00, y: -1.00, z: 0.50 },
    P15: { x: -1.00, y: 0.20, z: 0.30 },
    P16: { x: 1.00, y: 0.20, z: 0.30 },
    P17: { x: 0.00, y: 0.30, z: -1.00 },
    P18: { x: 0.00, y: 0.30, z: -1.00 }
  };

  /* ---------- 位置计算 ---------- */
  function applyExplode(t) {
    var dist = 120 * t;
    PARTS.forEach(function (p) {
      var d = explodeVec[p.id];
      var bp = basePos[p.id];
      partGroups[p.id].position.set(
        bp.x + d.x * dist,
        bp.y + d.y * dist,
        bp.z + d.z * dist
      );
    });
  }
  function setAssembled() {
    PARTS.forEach(function (p) {
      var bp = basePos[p.id];
      partGroups[p.id].position.set(bp.x, bp.y, bp.z);
    });
  }

  /* ---------- 相机聚焦动画 ---------- */
  function animateCamera(targetPos, targetLook) {
    if (camAnim) { cancelAnimationFrame(camAnim); camAnim = null; }
    var fromPos = camera.position.clone();
    var fromTarget = controls.target.clone();
    var prevAutoRotate = controls.autoRotate;
    var t0 = null, dur = 850;
    controls.enabled = false;
    controls.autoRotate = false;
    function step(now) {
      if (!t0) t0 = now;
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(fromPos, targetPos, e);
      controls.target.lerpVectors(fromTarget, targetLook, e);
      if (k < 1) {
        camAnim = requestAnimationFrame(step);
      } else {
        camAnim = null;
        controls.enabled = true;
        controls.autoRotate = prevAutoRotate;
      }
    }
    camAnim = requestAnimationFrame(step);
  }
  // 聚焦到指定零件(计算包围盒, 从设定视角方向观察)
  function focusPart(id) {
    var grp = partGroups[id];
    if (!grp) return;
    var box = new THREE.Box3().setFromObject(grp);
    var center = box.getCenter(new THREE.Vector3());
    var size = box.getSize(new THREE.Vector3());
    var dist = Math.max(size.x, size.y, size.z) * 2.4 + 45;
    var dir = VIEW_DIR[id] ? new THREE.Vector3(VIEW_DIR[id].x, VIEW_DIR[id].y, VIEW_DIR[id].z) :
      new THREE.Vector3(0.5, 0.5, 1);
    dir.normalize();
    animateCamera(center.clone().add(dir.multiplyScalar(dist)), center);
  }
  // 回到整机视角
  function focusWhole() {
    if (camAnim) { cancelAnimationFrame(camAnim); camAnim = null; }
    animateCamera(new THREE.Vector3(240, 150, 320), new THREE.Vector3(0, 0, 0));
  }

  /* ---------- 高亮(保存/恢复 emissive) ---------- */
  function setHighlight(id) {
    PARTS.forEach(function (p) {
      var grp = partGroups[p.id];
      grp.traverse(function (o) {
        if (o.isMesh && o.material && 'emissive' in o.material) {
          if (p.id === id) {
            if (!o.userData._e0) {
              o.userData._e0 = {
                c: o.material.emissive ? o.material.emissive.clone() : null,
                i: o.material.emissiveIntensity
              };
            }
            o.material.emissive = new THREE.Color(ACCENT2);
            o.material.emissiveIntensity = 0.55;
          } else {
            o.material.emissive.setHex(0x000000);
            o.material.emissiveIntensity = 0;
          }
        }
      });
    });
  }
  function restoreHighlight() {
    PARTS.forEach(function (p) {
      partGroups[p.id].traverse(function (o) {
        if (o.isMesh && o.material && 'emissive' in o.material) {
          if (o.userData._e0) {
            if (o.userData._e0.c) o.material.emissive.copy(o.userData._e0.c);
            o.material.emissiveIntensity = o.userData._e0.i;
            delete o.userData._e0;
          }
        }
      });
    });
  }

  /* ---------- 拾取 ---------- */
  var raycaster = new THREE.Raycaster();
  var mouse = new THREE.Vector2();
  function collectMeshes() {
    var out = [];
    scene.traverse(function (o) {
      if (o.isMesh && o.visible && o.userData.partId) out.push(o);
    });
    return out;
  }
  function pickPart(x, y) {
    mouse.x = (x / window.innerWidth) * 2 - 1;
    mouse.y = -(y / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    var hits = raycaster.intersectObjects(collectMeshes(), false);
    if (hits.length) {
      var top = null, bestZ = -Infinity;
      hits.forEach(function (h) {
        var pid = h.object.userData.partId;
        var pz = partGroups[pid].position.z;
        if (pz > bestZ) { bestZ = pz; top = pid; }
      });
      if (mode === 'part') enterPartMode(top);
      else selectPart(top, true);
      focusPart(top);
    } else {
      selectPart(null, false);
    }
  }
  renderer.domElement.addEventListener('click', function (e) {
    pickPart(e.clientX, e.clientY);
  });
  renderer.domElement.addEventListener('mousemove', function (e) {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    var hits = raycaster.intersectObjects(collectMeshes(), false);
    renderer.domElement.style.cursor = hits.length ? 'pointer' : 'grab';
  });

  /* ---------- UI 绑定 ---------- */
  var partListEl = document.getElementById('partList');
  var detailEl = document.getElementById('detail');
  var searchEl = document.getElementById('searchInput');
  var explodeRange = document.getElementById('explodeRange');
  var explodeGroup = document.getElementById('explodeGroup');
  var animBtn = document.getElementById('animPlay');
  var toastTimer = null;

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function renderList(filter) {
    partListEl.innerHTML = '';
    filter = (filter || '').toLowerCase();
    PARTS.forEach(function (p) {
      if (filter && p.name.toLowerCase().indexOf(filter) === -1 &&
        p.en.toLowerCase().indexOf(filter) === -1 &&
        p.id.toLowerCase().indexOf(filter) === -1) return;
      var li = document.createElement('li');
      li.dataset.id = p.id;
      li.innerHTML = '<span class="p-num">' + p.id + '</span>' +
        '<span class="p-name">' + p.name + '</span>' +
        '<span class="p-count">×' + p.qty + '</span>';
      li.addEventListener('click', function () {
        if (mode === 'part') enterPartMode(p.id);
        else selectPart(p.id, true);
        focusPart(p.id);
      });
      partListEl.appendChild(li);
    });
  }
  renderList();
  document.getElementById('partCount').textContent = PARTS.length;

  /* 快捷导航按钮栏 */
  var quickNavEl = document.getElementById('quickNav');
  var qnavBtns = {};
  PARTS.forEach(function (p) {
    var b = document.createElement('button');
    b.className = 'qnav-btn';
    b.textContent = p.id;
    b.title = p.name;
    b.addEventListener('click', function () {
      if (mode === 'part') enterPartMode(p.id);
      else selectPart(p.id, true);
      focusPart(p.id);
    });
    quickNavEl.appendChild(b);
    qnavBtns[p.id] = b;
  });
  function markQnav(id) {
    Object.keys(qnavBtns).forEach(function (k) {
      qnavBtns[k].classList.toggle('active', k === id);
    });
  }
  function setQnavEnabled(enabled) {
    Object.keys(qnavBtns).forEach(function (k) {
      qnavBtns[k].disabled = !enabled;
    });
  }

  function markList(id) {
    var items = partListEl.querySelectorAll('li');
    Array.prototype.forEach.call(items, function (li) {
      li.classList.toggle('active', li.dataset.id === id);
      li.classList.toggle('dim', !!id && li.dataset.id !== id);
    });
  }
  function showDetail(id) {
    var p = PARTS.find(function (x) { return x.id === id; });
    if (!p) return;
    document.getElementById('dBadge').textContent = p.id;
    document.getElementById('dName').textContent = p.name;
    document.getElementById('dEn').textContent = p.en;
    document.getElementById('dSpec').innerHTML = p.spec.map(function (s) {
      return '<tr><th>' + s[0] + '</th><td>' + s[1] + '</td></tr>';
    }).join('') + '<tr><th>数量</th><td>×' + p.qty + '</td></tr>';
    document.getElementById('dDesc').innerHTML = p.desc;
    document.getElementById('dLegend').innerHTML =
      '<span><i style="background:' + p.color + '"></i>' + p.id + ' · ' + p.name + '</span>';
    detailEl.classList.add('open');
  }
  function hideDetail() { detailEl.classList.remove('open'); }

  function selectPart(id, showPanel) {
    restoreHighlight();
    selectedId = id;
    if (id) {
      setHighlight(id);
      markList(id);
      markQnav(id);
      if (showPanel) showDetail(id);
    } else {
      markList(null);
      markQnav(null);
      hideDetail();
    }
  }

  /* ---------- 模式切换 ---------- */
  var modeBtns = document.querySelectorAll('#modeSwitch button');
  function setMode(m) {
    mode = m;
    Array.prototype.forEach.call(modeBtns, function (b) {
      b.classList.toggle('active', b.dataset.mode === m);
    });
    if (m === 'assembly') {
      setAssembled();
      explodeRange.value = 0; explodeT = 0;
      explodeGroup.style.opacity = 0.35;
      restoreHighlight(); selectPart(null, false);
      setQnavEnabled(true);
      toast('整机视图 · 拖动旋转查看整机外观');
    } else if (m === 'explode') {
      explodeRange.value = 0.55; explodeT = 0.55;
      applyExplode(0.55);
      explodeGroup.style.opacity = 1;
      restoreHighlight();
      setQnavEnabled(true);
      toast('爆炸装配图 · 拖动滑杆分离零件');
    } else if (m === 'part') {
      setAssembled();
      explodeRange.value = 0; explodeT = 0;
      explodeGroup.style.opacity = 0.35;
      restoreHighlight();
      setQnavEnabled(true);
      toast('零件图模式 · 点击任意零件按钮独立查看');
      if (selectedId) { enterPartMode(selectedId); focusPart(selectedId); }
    }
  }
  Array.prototype.forEach.call(modeBtns, function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.mode); });
  });

  explodeRange.addEventListener('input', function () {
    if (mode !== 'explode') return;
    explodeT = parseFloat(this.value);
    applyExplode(explodeT);
  });

  /* 零件图模式: 独立展示选中零件 */
  function enterPartMode(id) {
    selectPart(id, true);
    PARTS.forEach(function (p) {
      var grp = partGroups[p.id];
      if (p.id === id) {
        grp.visible = true;
        grp.position.set(0, 0, 0);
      } else {
        grp.visible = false;
      }
    });
  }
  function exitPartMode() {
    PARTS.forEach(function (p) { partGroups[p.id].visible = true; });
    if (mode === 'explode') applyExplode(explodeT);
    else setAssembled();
  }

  /* ---------- 装配动画 ---------- */
  function playAnim() {
    if (animating) { stopAnim(); return; }
    animating = true;
    animBtn.textContent = '⏸ 停止动画';
    animBtn.classList.add('playing');
    if (mode !== 'explode') setMode('explode');
    var start = explodeT, end = 0, dur = 2600, t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      var ease = 1 - Math.pow(1 - k, 3);
      var v = start + (end - start) * ease;
      explodeT = v;
      explodeRange.value = v;
      applyExplode(v);
      if (k < 1) {
        animId = requestAnimationFrame(step);
      } else {
        animating = false;
        animBtn.textContent = '▶ 播放装配动画';
        animBtn.classList.remove('playing');
        restoreHighlight(); selectPart(null, false);
        toast('✓ 装配完成 · 全机 18 个零件装配到位');
      }
    }
    animId = requestAnimationFrame(step);
  }
  function stopAnim() {
    animating = false;
    cancelAnimationFrame(animId);
    animBtn.textContent = '▶ 播放装配动画';
    animBtn.classList.remove('playing');
  }
  animBtn.addEventListener('click', playAnim);

  searchEl.addEventListener('input', function () { renderList(this.value); });
  document.getElementById('dClose').addEventListener('click', function () {
    hideDetail(); restoreHighlight(); selectPart(null, false); exitPartMode();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      hideDetail(); restoreHighlight(); selectPart(null, false); exitPartMode();
    }
  });

  /* 详情面板: 上一/下一零件 */
  function stepPart(delta) {
    var idx = 0;
    PARTS.forEach(function (p, i) { if (p.id === selectedId) idx = i; });
    var next = (idx + delta + PARTS.length) % PARTS.length;
    if (mode === 'part') enterPartMode(PARTS[next].id);
    else selectPart(PARTS[next].id, true);
    focusPart(PARTS[next].id);
  }
  document.getElementById('dPrev').addEventListener('click', function () { stepPart(-1); });
  document.getElementById('dNext').addEventListener('click', function () { stepPart(1); });

  /* 回到整机视角 */
  document.getElementById('focusWhole').addEventListener('click', function () {
    hideDetail(); restoreHighlight(); selectPart(null, false); exitPartMode();
    if (mode !== 'assembly') setMode('assembly');
    focusWhole();
  });

  /* ---------- 初始 ---------- */
  setAssembled();
  setMode('assembly');

  /* ---------- 渲染循环 ---------- */
  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    controls.autoRotate = (mode === 'part' && !!selectedId);
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  setTimeout(function () {
    document.getElementById('loader').classList.add('hide');
    toast('Aurora X1 Pro 模型已就绪 · 点击零件查看详情');
  }, 900);

  window.AX1P = { scene: scene, camera: camera, renderer: renderer, controls: controls, PARTS: PARTS };
})();
