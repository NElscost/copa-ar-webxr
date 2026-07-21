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
  provider_home_team_id: string | null;
  provider_away_team_id: string | null;
  home_score: number;
  away_score: number;
  last_synced_at: string | null;
};
type TimelineItem = {
  provider_team_id: string | null;
  provider_player_id: string | null;
  minute: number | null;
  second: number | null;
  item_type: string | null;
  title: string | null;
  detail: string | null;
  result: string | null;
  sort_order: number;
};
type LineupPlayer = {
  provider_team_id: string;
  provider_player_id: string;
  player_name: string;
  jersey_number: number | null;
  formation_position: number | null;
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
  const sideFormation = [
    [-0.48, 0], [-0.34, -0.24], [-0.36, -0.08], [-0.36, 0.09], [-0.34, 0.24],
    [-0.17, -0.19], [-0.19, 0], [-0.17, 0.19], [-0.04, -0.19], [-0.02, 0], [-0.04, 0.19],
  ];
  const formations = [
    ...sideFormation,
    ...sideFormation.map(([x, z]) => [-x, -z]),
  ];
  const playerMeshes: THREE.Mesh[] = [];
  formations.forEach(([x, z], index) => {
    const player = new THREE.Mesh(
      playerGeometry,
      new THREE.MeshStandardMaterial({
        color: index < 11 ? 0x79c9ff : 0xffc945,
        emissive: index < 11 ? 0x0a4772 : 0x6a3b00,
        emissiveIntensity: 0.7,
      }),
    );
    player.position.set(x, 0.075, z);
    player.castShadow = true;
    player.userData.basePosition = new THREE.Vector3(x, 0.075, z);
    player.userData.playerIndex = index;
    playerMeshes.push(player);
    group.add(player);
  });

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff }),
  );
  ball.position.set(0.04, 0.05, -0.03);
  group.add(ball);

  const scoreCanvas = document.createElement("canvas");
  scoreCanvas.width = 1024;
  scoreCanvas.height = 256;
  const scoreTexture = new THREE.CanvasTexture(scoreCanvas);
  scoreTexture.colorSpace = THREE.SRGBColorSpace;
  const scoreBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.18),
    new THREE.MeshBasicMaterial({ map: scoreTexture, transparent: true, side: THREE.DoubleSide }),
  );
  scoreBoard.position.set(0, 0.25, -0.44);
  scoreBoard.rotation.x = -0.12;
  group.add(scoreBoard);

  group.userData.players = playerMeshes;
  group.userData.ball = ball;
  group.userData.scoreCanvas = scoreCanvas;
  group.userData.scoreTexture = scoreTexture;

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
  const matchRef = useRef<MatchRow | null>(null);
  const timelineRef = useRef<TimelineItem[]>([]);
  const lineupRef = useRef<LineupPlayer[]>([]);

  useEffect(() => { matchRef.current = match; }, [match]);

  useEffect(() => {
    let active = true;

    const loadPlayback = async (fixtureID: string) => {
      const [{ data: timeline }, { data: lineups }] = await Promise.all([
        supabase.from("football_match_timeline_items")
          .select("provider_team_id,provider_player_id,minute,second,item_type,title,detail,result,sort_order")
          .eq("provider_fixture_id", fixtureID)
          .order("minute", { ascending: true })
          .order("sort_order", { ascending: true }),
        supabase.from("football_match_lineups")
          .select("provider_team_id,provider_player_id,player_name,jersey_number,formation_position")
          .eq("provider_fixture_id", fixtureID)
          .eq("is_starter", true)
          .order("formation_position", { ascending: true }),
      ]);
      if (!active) return;
      timelineRef.current = (timeline ?? []) as TimelineItem[];
      lineupRef.current = (lineups ?? []) as LineupPlayer[];
    };

    const fetchLatest = async () => {
      const { data, error } = await supabase
        .from("football_matches")
        .select("provider_fixture_id,status,status_code,minute,clock,home_name,away_name,home_code,away_code,provider_home_team_id,provider_away_team_id,home_score,away_score,last_synced_at")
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
        if (data.provider_fixture_id) await loadPlayback(data.provider_fixture_id);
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
            const fixtureID = (payload.new as MatchRow).provider_fixture_id;
            if (fixtureID) void loadPlayback(fixtureID);
          }
        },
      )
      .subscribe((channelStatus) => {
        if (!active) return;
        if (channelStatus === "SUBSCRIBED") setDataStatus("DADOS AO VIVO");
      });
    const timelineChannel = supabase
      .channel("copa-ar-live-timeline")
      .on("postgres_changes", { event: "*", schema: "public", table: "football_match_timeline_items" }, () => {
        const fixtureID = matchRef.current?.provider_fixture_id;
        if (fixtureID) void loadPlayback(fixtureID);
      })
      .subscribe();
    const polling = window.setInterval(fetchLatest, 15000);

    return () => {
      active = false;
      window.clearInterval(polling);
      void supabase.removeChannel(channel);
      void supabase.removeChannel(timelineChannel);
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
    const playbackStartedAt = performance.now() / 1000;
    let lastScoreSignature = "";

    const eventText = (event?: TimelineItem) =>
      [event?.item_type, event?.title, event?.detail].filter(Boolean).join(" ").toUpperCase();

    const eventPosition = (event: TimelineItem | undefined, matchData: MatchRow | null) => {
      if (!event) return new THREE.Vector3(0, 0.05, 0);
      const text = eventText(event);
      const away = event.provider_team_id === matchData?.provider_away_team_id;
      const direction = away ? -1 : 1;
      let x = direction * 0.1;
      if (/GOAL|SHOT|ATTEMPT|SAVE|CORNER/.test(text)) x = direction * 0.46;
      else if (/DEFENSIVE/.test(text)) x = -direction * 0.28;
      else if (/ATTACK|FINAL THIRD/.test(text)) x = direction * 0.28;
      const seed = `${event.minute}-${event.sort_order}-${event.provider_player_id ?? text}`
        .split("").reduce((value, char) => value + char.charCodeAt(0), 0);
      const z = ((seed % 100) / 100 - 0.5) * 0.52;
      return new THREE.Vector3(x, 0.052, z);
    };

    const drawScoreboard = (matchData: MatchRow | null, clock: string, event?: TimelineItem) => {
      const canvas = pitch.userData.scoreCanvas as HTMLCanvasElement;
      const texture = pitch.userData.scoreTexture as THREE.CanvasTexture;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const signature = `${matchData?.home_score}-${matchData?.away_score}-${clock}-${eventText(event)}`;
      if (signature === lastScoreSignature) return;
      lastScoreSignature = signature;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(3, 15, 10, 0.94)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#25f3a4";
      ctx.fillRect(0, 0, canvas.width, 8);
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ecfff7";
      ctx.font = "700 72px Arial";
      ctx.textAlign = "left";
      ctx.fillText(matchData?.home_code ?? "CAS", 58, 102);
      ctx.textAlign = "right";
      ctx.fillText(matchData?.away_code ?? "FOR", 966, 102);
      ctx.textAlign = "center";
      ctx.font = "700 92px Arial";
      ctx.fillText(`${matchData?.home_score ?? 0}  ×  ${matchData?.away_score ?? 0}`, 512, 98);
      ctx.fillStyle = "#25f3a4";
      ctx.font = "600 31px Arial";
      ctx.fillText(clock, 512, 177);
      ctx.fillStyle = "#89a79b";
      ctx.font = "500 22px Arial";
      const label = eventText(event).slice(0, 62) || matchData?.status || "PLAYBACK";
      ctx.fillText(label, 512, 224);
      texture.needsUpdate = true;
    };

    const updatePlayback = (nowSeconds: number) => {
      const matchData = matchRef.current;
      const timeline = timelineRef.current.filter((item) => item.minute != null);
      const maxMinute = Math.max(90, ...timeline.map((item) => item.minute ?? 0));
      const matchMinute = ((nowSeconds - playbackStartedAt) * 2) % (maxMinute + 4);
      let nextIndex = timeline.findIndex((item) => (item.minute ?? 0) > matchMinute);
      if (nextIndex < 0) nextIndex = timeline.length;
      const current = timeline[Math.max(0, nextIndex - 1)];
      const next = timeline[Math.min(timeline.length - 1, nextIndex)];
      const currentMinute = current?.minute ?? 0;
      const nextMinute = Math.max(currentMinute + 0.25, next?.minute ?? currentMinute + 1);
      const progress = THREE.MathUtils.clamp((matchMinute - currentMinute) / (nextMinute - currentMinute), 0, 1);
      const start = eventPosition(current, matchData);
      const end = eventPosition(next, matchData);
      const ball = pitch.userData.ball as THREE.Mesh;
      ball.position.lerpVectors(start, end, THREE.MathUtils.smoothstep(progress, 0, 1));
      const actionText = `${eventText(current)} ${eventText(next)}`;
      ball.position.y = 0.052 + (/SHOT|GOAL|CORNER|SAVE/.test(actionText) ? Math.sin(progress * Math.PI) * 0.12 : Math.abs(Math.sin(progress * Math.PI * 2)) * 0.018);
      ball.rotation.x += 0.08;
      ball.rotation.z += 0.06;

      const players = pitch.userData.players as THREE.Mesh[];
      const homePlayers = lineupRef.current
        .filter((player) => player.provider_team_id === matchData?.provider_home_team_id)
        .sort((a, b) => (a.formation_position ?? 99) - (b.formation_position ?? 99));
      const awayPlayers = lineupRef.current
        .filter((player) => player.provider_team_id === matchData?.provider_away_team_id)
        .sort((a, b) => (a.formation_position ?? 99) - (b.formation_position ?? 99));
      const orderedLineup = [...homePlayers, ...awayPlayers];
      const activePlayerID = progress < 0.55 ? current?.provider_player_id : next?.provider_player_id;
      players.forEach((player, index) => {
        const base = player.userData.basePosition as THREE.Vector3;
        const phase = nowSeconds * (1.1 + (index % 3) * 0.08) + index * 0.73;
        const tacticalX = base.x + Math.sin(phase) * 0.025 + ball.position.x * 0.045;
        const tacticalZ = base.z + Math.cos(phase * 0.81) * 0.022 + ball.position.z * 0.06;
        const isActive = orderedLineup[index]?.provider_player_id === activePlayerID;
        const targetX = isActive ? THREE.MathUtils.lerp(tacticalX, ball.position.x, 0.72) : tacticalX;
        const targetZ = isActive ? THREE.MathUtils.lerp(tacticalZ, ball.position.z, 0.72) : tacticalZ;
        player.position.x = THREE.MathUtils.lerp(player.position.x, targetX, 0.07);
        player.position.z = THREE.MathUtils.lerp(player.position.z, targetZ, 0.07);
        player.position.y = 0.075 + Math.abs(Math.sin(phase * 3.2)) * (isActive ? 0.012 : 0.004);
        player.rotation.z = Math.sin(phase * 2) * 0.08;
      });

      const seconds = Math.floor((matchMinute % 1) * 60);
      const clock = `${Math.floor(matchMinute).toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
      drawScoreboard(matchData, clock, current);
    };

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

    renderer.setAnimationLoop((time, frame: any) => {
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
      updatePlayback(time / 1000);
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
