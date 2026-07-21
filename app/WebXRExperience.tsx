"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createClient } from "@supabase/supabase-js";

type XRStatus = "checking" | "ready" | "unsupported" | "active";
type MatchRow = {
  provider_fixture_id: string | null;
  status: string | null;
  status_code: string | null;
  minute: number | null;
  clock: string | null;
  home_name: string | null;
  away_name: string | null;
  home_code: string | null;
  away_code: string | null;
  home_score: number;
  away_score: number;
  last_synced_at: string | null;
};

const supabase = createClient(
  "https://toactyrgynlxrbthcayy.supabase.co",
  "sb_publishable_tvmqwTEdG5Xifc4XPWZVHg_1V05AZVQ",
);

function addLine(parent: THREE.Object3D, width: number, depth: number, x: number, z: number) {
  const line = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.004, depth),
    new THREE.MeshBasicMaterial({ color: 0xd9ffef }),
  );
  line.position.set(x, 0.018, z);
  parent.add(line);
}

function createPitch() {
  const group = new THREE.Group();
  group.name = "pitch";

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.045, 0.74),
    new THREE.MeshStandardMaterial({ color: 0x063f2b, roughness: 0.72, metalness: 0.04 }),
  );
  base.receiveShadow = true;
  group.add(base);

  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.012, 0.78),
    new THREE.MeshBasicMaterial({ color: 0x21f6a3, transparent: true, opacity: 0.16 }),
  );
  glow.position.y = -0.02;
  group.add(glow);

  addLine(group, 1.08, 0.009, 0, -0.32);
  addLine(group, 1.08, 0.009, 0, 0.32);
  addLine(group, 0.009, 0.65, -0.54, 0);
  addLine(group, 0.009, 0.65, 0.54, 0);
  addLine(group, 0.009, 0.65, 0, 0);

  const center = new THREE.Mesh(
    new THREE.RingGeometry(0.105, 0.112, 48),
    new THREE.MeshBasicMaterial({ color: 0xd9ffef, side: THREE.DoubleSide }),
  );
  center.rotation.x = -Math.PI / 2;
  center.position.y = 0.025;
  group.add(center);

  [-0.43, 0.43].forEach((x) => {
    const area = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.22, 0.002, 0.36)),
      new THREE.LineBasicMaterial({ color: 0xd9ffef }),
    );
    area.position.set(x, 0.025, 0);
    group.add(area);
  });

  const playerGeometry = new THREE.CapsuleGeometry(0.025, 0.055, 4, 10);
  const formations = [
    [-0.46, 0], [-0.28, -0.2], [-0.28, 0.2], [-0.12, -0.1], [-0.12, 0.15],
    [0.46, 0], [0.28, -0.2], [0.28, 0.2], [0.12, -0.1], [0.12, 0.15],
  ];
  formations.forEach(([x, z], index) => {
    const player = new THREE.Mesh(
      playerGeometry,
      new THREE.MeshStandardMaterial({
        color: index < 5 ? 0x79c9ff : 0xffc945,
        emissive: index < 5 ? 0x0a4772 : 0x6a3b00,
        emissiveIntensity: 0.7,
      }),
    );
    player.position.set(x, 0.075, z);
    player.castShadow = true;
    group.add(player);
  });

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff }),
  );
  ball.position.set(0.04, 0.05, -0.03);
  group.add(ball);

  const goalMaterial = new THREE.MeshBasicMaterial({ color: 0xbaffdf, wireframe: true });
  [-0.61, 0.61].forEach((x) => {
    const goal = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.24), goalMaterial);
    goal.position.set(x, 0.06, 0);
    group.add(goal);
  });

  group.visible = false;
  return group;
}

export function WebXRExperience() {
  const mountRef = useRef<HTMLDivElement>(null);
  const startARRef = useRef<() => void>(() => undefined);
  const [status, setStatus] = useState<XRStatus>("checking");
  const [message, setMessage] = useState("Verificando os recursos WebXR…");
  const [placed, setPlaced] = useState(false);
  const [match, setMatch] = useState<MatchRow | null>(null);
  const [dataStatus, setDataStatus] = useState("CONECTANDO AO SUPABASE");

  useEffect(() => {
    let active = true;

    const fetchLatest = async () => {
      const { data, error } = await supabase
        .from("football_matches")
        .select("provider_fixture_id,status,status_code,minute,clock,home_name,away_name,home_code,away_code,home_score,away_score,last_synced_at")
        .order("last_synced_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!active) return;
      if (error) {
        console.error(error);
        setDataStatus("SUPABASE INDISPONÍVEL");
      } else if (data) {
        setMatch(data as MatchRow);
        setDataStatus("DADOS AO VIVO");
      } else {
        setDataStatus("AGUARDANDO PARTIDA");
      }
    };

    const syncAndFetch = async () => {
      const { error } = await supabase.functions.invoke("sync-sportmonks-live", {
        body: { mode: "latest", includeProfile: "safe" },
      });
      if (error) console.warn("A sincronização remota não respondeu; lendo o último snapshot.", error);
      await fetchLatest();
    };

    void syncAndFetch();
    const channel = supabase
      .channel("copa-ar-live-match")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "football_matches" },
        (payload) => {
          if (active && payload.new && Object.keys(payload.new).length) {
            setMatch(payload.new as MatchRow);
            setDataStatus("ATUALIZADO AGORA");
          }
        },
      )
      .subscribe((channelStatus) => {
        if (!active) return;
        if (channelStatus === "SUBSCRIBED") setDataStatus("DADOS AO VIVO");
      });
    const polling = window.setInterval(fetchLatest, 15000);

    return () => {
      active = false;
      window.clearInterval(polling);
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;

    const mount = mountRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, mount.clientWidth / mount.clientHeight, 0.01, 50);
    camera.position.set(1.25, 1.05, 1.45);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setClearColor(0x07120e, 0);
    renderer.shadowMap.enabled = true;
    renderer.xr.enabled = true;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xcaffea, 0x092017, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(1, 2, 1);
    key.castShadow = true;
    scene.add(key);

    const pitch = createPitch();
    scene.add(pitch);

    const previewFloor = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 64),
      new THREE.MeshBasicMaterial({ color: 0x0c2d22, transparent: true, opacity: 0.58 }),
    );
    previewFloor.rotation.x = -Math.PI / 2;
    previewFloor.position.y = -0.035;
    scene.add(previewFloor);

    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.07, 0.085, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x61ffc1, transparent: true, opacity: 0.95 }),
    );
    reticle.matrixAutoUpdate = false;
    reticle.visible = false;
    scene.add(reticle);

    pitch.visible = true;
    pitch.rotation.y = -0.18;
    pitch.position.y = 0.02;

    let xrSession: any = null;
    let referenceSpace: any = null;
    let hitTestSource: any = null;
    let latestHit: any = null;
    let anchor: any = null;
    let hasPlaced = false;
    let previewAngle = 0;

    const controller = renderer.xr.getController(0);
    scene.add(controller);

    const placePitch = async () => {
      if (hasPlaced || !reticle.visible || !latestHit) return;
      hasPlaced = true;
      pitch.visible = true;
      pitch.matrix.copy(reticle.matrix);
      pitch.matrix.decompose(pitch.position, pitch.quaternion, pitch.scale);
      pitch.position.y += 0.025;
      setPlaced(true);
      setMessage("Campo posicionado. O hit-test foi encerrado para esta sessão.");

      hitTestSource?.cancel?.();
      hitTestSource = null;
      reticle.visible = false;

      if (anchor?.delete) anchor.delete();
      anchor = null;
      if (latestHit.createAnchor) {
        try {
          anchor = await latestHit.createAnchor();
          setMessage("Campo fixado com WebXR Anchor.");
        } catch {
          setMessage("Campo posicionado por hit-test; anchor não disponível nesta sessão.");
        }
      }
    };
    controller.addEventListener("select", placePitch);

    startARRef.current = async () => {
      const xr = (navigator as Navigator & { xr?: any }).xr;
      if (!xr) return;
      try {
        const overlay = document.querySelector(".xr-overlay");
        xrSession = await xr.requestSession("immersive-ar", {
          requiredFeatures: ["hit-test"],
          optionalFeatures: ["anchors", "local-floor", "hand-tracking", "dom-overlay"],
          domOverlay: overlay ? { root: overlay } : undefined,
        });
        await renderer.xr.setSession(xrSession);
        referenceSpace = await xrSession.requestReferenceSpace("local-floor");
        const viewerSpace = await xrSession.requestReferenceSpace("viewer");
        hitTestSource = await xrSession.requestHitTestSource({ space: viewerSpace, entityTypes: ["plane"] });
        pitch.visible = false;
        previewFloor.visible = false;
        hasPlaced = false;
        setPlaced(false);
        setStatus("active");
        setMessage("Mova a cabeça até o círculo aparecer sobre a mesa. Aperte o gatilho para posicionar.");
        xrSession.addEventListener("end", () => {
          hitTestSource?.cancel?.();
          xrSession = null;
          hitTestSource = null;
          anchor = null;
          hasPlaced = false;
          reticle.visible = false;
          previewFloor.visible = true;
          pitch.visible = true;
          pitch.position.set(0, 0.02, 0);
          pitch.quaternion.identity();
          setStatus("ready");
          setMessage("Sessão encerrada. Você pode entrar novamente.");
        });
      } catch (error) {
        console.error(error);
        setMessage("Não foi possível iniciar. Abra por HTTPS no Meta Quest Browser e permita o acesso XR.");
      }
    };

    const xr = (navigator as Navigator & { xr?: any }).xr;
    if (xr) {
      xr.isSessionSupported("immersive-ar").then((supported: boolean) => {
        setStatus(supported ? "ready" : "unsupported");
        setMessage(supported ? "Quest detectado. Entre no modo passthrough para posicionar o campo." : "Este navegador não oferece WebXR AR. Use o Meta Quest Browser.");
      });
    } else {
      setStatus("unsupported");
      setMessage("Prévia 3D ativa. Para AR, abra este endereço no Meta Quest Browser.");
    }

    renderer.setAnimationLoop((_time, frame: any) => {
      if (frame && xrSession && referenceSpace) {
        if (anchor) {
          const pose = frame.getPose(anchor.anchorSpace, referenceSpace);
          if (pose) {
            pitch.position.set(pose.transform.position.x, pose.transform.position.y + 0.025, pose.transform.position.z);
            pitch.quaternion.set(pose.transform.orientation.x, pose.transform.orientation.y, pose.transform.orientation.z, pose.transform.orientation.w);
          }
        }
        if (hitTestSource) {
          const hits = frame.getHitTestResults(hitTestSource);
          latestHit = hits[0] ?? null;
          if (latestHit) {
            const pose = latestHit.getPose(referenceSpace);
            if (pose) {
              reticle.visible = true;
              reticle.matrix.fromArray(pose.transform.matrix);
            }
          } else {
            reticle.visible = false;
          }
        }
      } else {
        previewAngle += 0.0025;
        pitch.rotation.y = -0.18 + Math.sin(previewAngle) * 0.05;
      }
      renderer.render(scene, camera);
    });

    const resize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      controller.removeEventListener("select", placePitch);
      renderer.setAnimationLoop(null);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <main>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Copa AR início">
          <span className="brand-mark">26</span>
          <span>COPA / AR</span>
        </a>
          <span className="live-pill"><i /> {dataStatus}</span>
      </header>

      <section id="top" className="hero">
        <div className="copy">
          <p className="eyebrow">A COPA NA SUA MESA</p>
          <h1>O estádio entra<br />na sua <em>sala.</em></h1>
          <p className="lede">Uma experiência de futebol em realidade mista feita para o Meta Quest 3. Sem instalar aplicativo: abra, posicione e acompanhe.</p>
          <div className="actions">
            <button className="primary" onClick={() => startARRef.current()} disabled={status === "checking" || status === "unsupported" || status === "active"}>
              {status === "active" ? "MODO AR ATIVO" : "ENTRAR EM PASSTHROUGH"}
              <span>↗</span>
            </button>
            <a className="secondary" href="#como-usar">COMO USAR</a>
          </div>
          <div className="status" role="status"><span className={`status-dot ${status}`} />{message}</div>
        </div>

        <div className="stage-wrap">
          <div className="score-card">
            <div><b>{match?.home_code ?? "ARG"}</b><span>{match?.home_name ?? "Argentina"}</span></div>
            <strong>{match?.home_score ?? 0} <small>{match?.clock ?? (match?.minute != null ? `${match.minute}'` : match?.status_code ?? "SYNC")}</small> {match?.away_score ?? 0}</strong>
            <div className="right"><b>{match?.away_code ?? "BRA"}</b><span>{match?.away_name ?? "Brasil"}</span></div>
          </div>
          <div className="stage" ref={mountRef} aria-label="Prévia tridimensional do campo" />
          <div className="stage-label"><span /> HIT-TEST • ANCHOR • PASSTHROUGH</div>
        </div>
      </section>

      <section id="como-usar" className="steps">
        <article><span>01</span><h2>Abra no Quest</h2><p>Acesse esta página por HTTPS usando o Meta Quest Browser.</p></article>
        <article><span>02</span><h2>Encontre a mesa</h2><p>Entre em passthrough e mova a cabeça até o retículo verde aparecer.</p></article>
        <article><span>03</span><h2>Posicione</h2><p>Aperte o gatilho. Um WebXR Anchor manterá o campo preso à superfície.</p></article>
      </section>

      <div className="xr-overlay">
        {status === "active" && (
          <div className="xr-hud">
            <div><b>{match?.home_code ?? "CASA"} {match?.home_score ?? 0} × {match?.away_score ?? 0} {match?.away_code ?? "FORA"}</b><span>{placed ? "CAMPO ANCORADO • HIT-TEST ENCERRADO" : "PROCURANDO SUPERFÍCIE"}</span></div>
          </div>
        )}
      </div>
    </main>
  );
}
