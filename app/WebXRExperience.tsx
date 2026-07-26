"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createClient } from "@supabase/supabase-js";
import { translateEvent, ui, type CopyKey, type Locale } from "./i18n";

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
  home_logo_url: string | null;
  away_logo_url: string | null;
  provider_home_team_id: string | null;
  provider_away_team_id: string | null;
  home_score: number;
  away_score: number;
  last_synced_at: string | null;
  starts_at: string | null;
};
type TimelineItem = {
  provider_team_id: string | null;
  provider_player_id: string | null;
  provider_related_player_id: string | null;
  minute: number | null;
  second: number | null;
  item_type: string | null;
  title: string | null;
  detail: string | null;
  result: string | null;
  sort_order: number;
  raw?: {
    player_name?: string;
    related_player_name?: string;
    comment?: string;
    is_goal?: boolean;
  } | null;
};
type LineupPlayer = {
  provider_team_id: string;
  provider_player_id: string;
  player_name: string;
  player_image_url: string | null;
  jersey_number: number | null;
  formation_position: number | null;
  is_starter: boolean | null;
};
type MatchStatistic = {
  provider_team_id: string;
  team_name: string | null;
  stat_type: string;
  stat_value: string | null;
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

  const turfMaterial = new THREE.MeshStandardMaterial({ color: 0x0b7545, roughness: 0.78, metalness: 0.02 });
  new THREE.TextureLoader().load("/assets/grass-field-texture.png", (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2.4, 1.5);
    turfMaterial.map = texture;
    turfMaterial.needsUpdate = true;
  });
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.012, 0.70),
    turfMaterial,
  );
  base.receiveShadow = true;
  group.add(base);

  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.012, 0.78),
    new THREE.MeshBasicMaterial({ color: 0x21f6a3, transparent: true, opacity: 0.16 }),
  );
  glow.position.y = -0.012;
  group.add(glow);

  addLine(group, 1.18, 0.003, 0, -0.35);
  addLine(group, 1.18, 0.003, 0, 0.35);
  addLine(group, 0.003, 0.70, -0.59, 0);
  addLine(group, 0.003, 0.70, 0.59, 0);
  addLine(group, 0.003, 0.70, 0, 0);

  const center = new THREE.Mesh(
    new THREE.RingGeometry(0.105, 0.112, 48),
    new THREE.MeshBasicMaterial({ color: 0xd9ffef, side: THREE.DoubleSide }),
  );
  center.rotation.x = -Math.PI / 2;
  center.position.y = 0.025;
  group.add(center);

  [-1, 1].forEach((side) => {
    const penaltyX = side * 0.44;
    addLine(group, 0.30, 0.003, penaltyX, -0.215);
    addLine(group, 0.30, 0.003, penaltyX, 0.215);
    addLine(group, 0.003, 0.43, side * 0.29, 0);
    const goalAreaX = side * 0.52;
    addLine(group, 0.14, 0.003, goalAreaX, -0.12);
    addLine(group, 0.14, 0.003, goalAreaX, 0.12);
    addLine(group, 0.003, 0.24, side * 0.45, 0);

    const spot = new THREE.Mesh(
      new THREE.CircleGeometry(0.006, 16),
      new THREE.MeshBasicMaterial({ color: 0xf4fff9, side: THREE.DoubleSide }),
    );
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(side * 0.40, 0.026, 0);
    group.add(spot);

    const arc = new THREE.Mesh(
      new THREE.RingGeometry(0.147, 0.153, 24, 1, side < 0 ? -0.72 : Math.PI - 0.72, 1.44),
      new THREE.MeshBasicMaterial({ color: 0xd9ffef, side: THREE.DoubleSide }),
    );
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(side * 0.40, 0.026, 0);
    group.add(arc);
  });

  const railMaterial = new THREE.MeshBasicMaterial({ color: 0x19f2ff, transparent: true, opacity: 0.72 });
  const addRail = (width: number, depth: number, x: number, z: number) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.012, depth), railMaterial);
    rail.position.set(x, 0.012, z);
    group.add(rail);
  };
  addRail(1.22, 0.006, 0, -0.37);
  addRail(1.22, 0.006, 0, 0.37);
  addRail(0.006, 0.74, -0.61, 0);
  addRail(0.006, 0.74, 0.61, 0);

  const sideFormation = [
    [-0.48, 0], [-0.34, -0.24], [-0.36, -0.08], [-0.36, 0.09], [-0.34, 0.24],
    [-0.17, -0.19], [-0.19, 0], [-0.17, 0.19], [-0.04, -0.19], [-0.02, 0], [-0.04, 0.19],
  ];
  const formations = [
    ...sideFormation,
    ...sideFormation.map(([x, z]) => [-x, -z]),
  ];
  const playerMeshes: THREE.Group[] = [];
  formations.forEach(([x, z], index) => {
    const tint = index < 11 ? 0x65c9ff : 0xffc945;
    const player = new THREE.Group();
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.038, 32),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.071;
    player.add(shadow);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.023, 0.027, 40),
      new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.82, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.069;
    player.add(ring);
    const body = new THREE.Mesh(
      new THREE.ConeGeometry(0.012, 0.025, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.94 }),
    );
    body.position.y = -0.047;
    player.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.007, 16, 12),
      new THREE.MeshBasicMaterial({ color: tint }),
    );
    head.position.y = -0.028;
    player.add(head);
    const labelCanvas = document.createElement("canvas");
    labelCanvas.width = 256;
    labelCanvas.height = 64;
    const labelTexture = new THREE.CanvasTexture(labelCanvas);
    labelTexture.colorSpace = THREE.SRGBColorSpace;
    labelTexture.minFilter = THREE.LinearFilter;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({
      map: labelTexture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }));
    label.position.y = 0.025;
    label.scale.set(0.14, 0.035, 1);
    label.renderOrder = 12;
    label.visible = false;
    player.add(label);
    player.position.set(x, 0.075, z);
    player.userData.basePosition = new THREE.Vector3(x, 0.075, z);
    player.userData.playerIndex = index;
    player.userData.label = label;
    player.userData.labelCanvas = labelCanvas;
    player.userData.labelTexture = labelTexture;
    player.userData.labelPlayerID = "";
    playerMeshes.push(player);
    group.add(player);
  });

  const ball = new THREE.Group();
  ball.add(new THREE.Mesh(
    new THREE.SphereGeometry(0.0135, 28, 20),
    new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 0.42, metalness: 0 }),
  ));
  const patchDirections = [
    [0, 1, 0], [0, -1, 0], [1, 0.15, 0], [-1, -0.10, 0],
    [0.15, 0.10, 1], [-0.15, -0.08, -1], [0.62, 0.62, 0.46],
    [-0.56, 0.58, -0.52], [0.48, -0.56, -0.64], [-0.52, -0.60, 0.50],
  ];
  const patchGeometry = new THREE.SphereGeometry(0.0034, 12, 8);
  const patchMaterial = new THREE.MeshStandardMaterial({ color: 0x080a09, roughness: 0.52, metalness: 0 });
  patchDirections.forEach(([x, y, z]) => {
    const normal = new THREE.Vector3(x, y, z).normalize();
    const patch = new THREE.Mesh(patchGeometry, patchMaterial);
    patch.position.copy(normal.multiplyScalar(0.0129));
    patch.scale.set(1, 0.42, 1);
    ball.add(patch);
  });
  ball.position.set(0.04, 0.05, -0.03);
  group.add(ball);

  const scoreCanvas = document.createElement("canvas");
  scoreCanvas.width = 1536;
  scoreCanvas.height = 960;
  const scoreTexture = new THREE.CanvasTexture(scoreCanvas);
  scoreTexture.colorSpace = THREE.SRGBColorSpace;
  const scoreBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.04, 0.65),
    new THREE.MeshBasicMaterial({ map: scoreTexture, transparent: true, side: THREE.DoubleSide }),
  );
  scoreBoard.position.set(0, 0.42, -0.52);
  scoreBoard.rotation.x = -0.04;
  group.add(scoreBoard);

  const substitutionCanvas = document.createElement("canvas");
  substitutionCanvas.width = 2048;
  substitutionCanvas.height = 720;
  const substitutionTexture = new THREE.CanvasTexture(substitutionCanvas);
  substitutionTexture.colorSpace = THREE.SRGBColorSpace;
  const substitutionCard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.225),
    new THREE.MeshBasicMaterial({ map: substitutionTexture, transparent: true, side: THREE.DoubleSide }),
  );
  substitutionCard.position.set(0, 0.30, 0.48);
  substitutionCard.visible = false;
  group.add(substitutionCard);

  const goalCanvas = document.createElement("canvas");
  goalCanvas.width = 1024;
  goalCanvas.height = 256;
  const goalTexture = new THREE.CanvasTexture(goalCanvas);
  goalTexture.colorSpace = THREE.SRGBColorSpace;
  const goalHeadline = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.205),
    new THREE.MeshBasicMaterial({ map: goalTexture, transparent: true, side: THREE.DoubleSide, depthTest: false }),
  );
  goalHeadline.position.set(0, 0.48, -0.47);
  goalHeadline.renderOrder = 20;
  goalHeadline.visible = false;
  group.add(goalHeadline);

  group.userData.players = playerMeshes;
  group.userData.ball = ball;
  group.userData.scoreCanvas = scoreCanvas;
  group.userData.scoreTexture = scoreTexture;
  group.userData.substitutionCanvas = substitutionCanvas;
  group.userData.substitutionTexture = substitutionTexture;
  group.userData.substitutionCard = substitutionCard;
  group.userData.goalCanvas = goalCanvas;
  group.userData.goalTexture = goalTexture;
  group.userData.goalHeadline = goalHeadline;

  const goalMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 });
  const netMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38 });
  const addGoalPart = (goal: THREE.Group, size: [number, number, number], position: [number, number, number], material = goalMaterial) => {
    const part = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    part.position.set(...position);
    goal.add(part);
  };
  [-1, 1].forEach((side) => {
    const goal = new THREE.Group();
    const width = 0.084;
    const height = 0.036;
    const depth = 0.032;
    const post = 0.004;
    // Os postes ficam sobre a linha de fundo; somente a rede avança para fora.
    goal.position.set(side * 0.59, 0.018, 0);
    addGoalPart(goal, [post, height, post], [0, height / 2, -width / 2]);
    addGoalPart(goal, [post, height, post], [0, height / 2, width / 2]);
    addGoalPart(goal, [post, post, width + post], [0, height, 0]);
    for (let index = 0; index <= 5; index++) {
      const z = -width / 2 + index * width / 5;
      addGoalPart(goal, [0.0014, height, 0.0014], [side * depth, height / 2, z], netMaterial);
      addGoalPart(goal, [depth, 0.0014, 0.0014], [side * depth / 2, height, z], netMaterial);
    }
    for (let index = 0; index <= 4; index++) {
      const y = index * height / 4;
      addGoalPart(goal, [0.0014, 0.0014, width], [side * depth, y, 0], netMaterial);
    }
    [-width / 2, width / 2].forEach((z) => {
      for (let index = 0; index <= 3; index++) {
        const y = index * height / 3;
        addGoalPart(goal, [depth, 0.0014, 0.0014], [side * depth / 2, y, z], netMaterial);
      }
    });
    group.add(goal);
  });

  group.visible = false;
  return group;
}

export function WebXRExperience() {
  const mountRef = useRef<HTMLDivElement>(null);
  const startARRef = useRef<() => void>(() => undefined);
  const [locale, setLocale] = useState<Locale>("en");
  const localeRef = useRef<Locale>("en");
  const [status, setStatus] = useState<XRStatus>("checking");
  const [messageKey, setMessageKey] = useState<CopyKey>("checking");
  const [placed, setPlaced] = useState(false);
  const [match, setMatch] = useState<MatchRow | null>(null);
  const [fixtures, setFixtures] = useState<MatchRow[]>([]);
  const [dataStatusKey, setDataStatusKey] = useState<CopyKey>("connecting");
  const matchRef = useRef<MatchRow | null>(null);
  const timelineRef = useRef<TimelineItem[]>([]);
  const lineupRef = useRef<LineupPlayer[]>([]);
  const statisticsRef = useRef<MatchStatistic[]>([]);
  const playbackResetRef = useRef(0);
  const loadedFixtureRef = useRef<string | null>(null);
  const selectedFixtureRef = useRef<string | null>(null);
  const selectMatchRef = useRef<(fixtureID: string) => Promise<void>>(async () => undefined);

  useEffect(() => { matchRef.current = match; }, [match]);
  useEffect(() => {
    localeRef.current = locale;
    document.documentElement.lang = locale === "pt" ? "pt-BR" : locale;
  }, [locale]);

  useEffect(() => {
    let active = true;

    const loadPlayback = async (fixtureID: string) => {
      const [{ data: timeline }, { data: lineups }, { data: statistics }] = await Promise.all([
        supabase.from("football_match_timeline_items")
          .select("provider_team_id,provider_player_id,provider_related_player_id,minute,second,item_type,title,detail,result,sort_order,raw")
          .eq("provider_fixture_id", fixtureID)
          .order("minute", { ascending: true })
          .order("sort_order", { ascending: true }),
        supabase.from("football_match_lineups")
          .select("provider_team_id,provider_player_id,player_name,player_image_url,jersey_number,formation_position,is_starter")
          .eq("provider_fixture_id", fixtureID)
          .order("formation_position", { ascending: true }),
        supabase.from("football_match_statistics")
          .select("provider_team_id,team_name,stat_type,stat_value")
          .eq("provider_fixture_id", fixtureID),
      ]);
      if (!active) return;
      if (selectedFixtureRef.current && selectedFixtureRef.current !== fixtureID) return;
      timelineRef.current = (timeline ?? []) as TimelineItem[];
      lineupRef.current = (lineups ?? []) as LineupPlayer[];
      statisticsRef.current = (statistics ?? []) as MatchStatistic[];
      if (loadedFixtureRef.current !== fixtureID) {
        loadedFixtureRef.current = fixtureID;
        playbackResetRef.current += 1;
      }
    };

    const selectMatch = async (fixtureID: string) => {
      selectedFixtureRef.current = fixtureID;
      setDataStatusKey("syncing");
      const { error: syncError } = await supabase.functions.invoke("sync-sportmonks-live", {
        body: { mode: "fixture", fixtureId: fixtureID, includeProfile: "dashboard" },
      });
      if (!active || selectedFixtureRef.current !== fixtureID) return;
      if (syncError) console.warn("Não foi possível atualizar a partida selecionada", syncError);
      const { data, error } = await supabase
        .from("football_matches")
        .select("provider_fixture_id,status,status_code,minute,clock,home_name,away_name,home_code,away_code,home_logo_url,away_logo_url,provider_home_team_id,provider_away_team_id,home_score,away_score,last_synced_at,starts_at")
        .eq("provider_fixture_id", fixtureID)
        .maybeSingle();
      if (!active || error || !data) return;
      setDataStatusKey("loading");
      await loadPlayback(fixtureID);
      if (active && selectedFixtureRef.current === fixtureID) {
        matchRef.current = data as MatchRow;
        setMatch(data as MatchRow);
        setDataStatusKey(timelineRef.current.length ? "ready" : "noPlayback");
      }
    };
    selectMatchRef.current = selectMatch;

    const fetchFixtures = async () => {
      const { data } = await supabase
        .from("football_matches")
        .select("provider_fixture_id,status,status_code,minute,clock,home_name,away_name,home_code,away_code,home_logo_url,away_logo_url,provider_home_team_id,provider_away_team_id,home_score,away_score,last_synced_at,starts_at")
        .order("starts_at", { ascending: false })
        .limit(104);
      if (active && data) setFixtures(data as MatchRow[]);
    };

    const fetchLatest = async () => {
      const { data, error } = await supabase
        .from("football_matches")
        .select("provider_fixture_id,status,status_code,minute,clock,home_name,away_name,home_code,away_code,home_logo_url,away_logo_url,provider_home_team_id,provider_away_team_id,home_score,away_score,last_synced_at,starts_at")
        .order(selectedFixtureRef.current ? "starts_at" : "last_synced_at", { ascending: false })
        .match(selectedFixtureRef.current ? { provider_fixture_id: selectedFixtureRef.current } : {})
        .limit(1)
        .maybeSingle();
      if (!active) return;
      if (error) {
        console.error(error);
        setDataStatusKey("unavailable");
      } else if (data) {
        if (data.provider_fixture_id) await loadPlayback(data.provider_fixture_id);
        matchRef.current = data as MatchRow;
        setMatch(data as MatchRow);
        setDataStatusKey("liveData");
      } else {
        setDataStatusKey("waiting");
      }
    };

    const syncAndFetch = async () => {
      const { error } = await supabase.functions.invoke("sync-sportmonks-live", {
        body: { mode: "latest", includeProfile: "safe" },
      });
      if (error) console.warn("A sincronização remota não respondeu; lendo o último snapshot.", error);
      await fetchLatest();
      await fetchFixtures();
    };

    void syncAndFetch();
    const channel = supabase
      .channel("copa-ar-live-match")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "football_matches" },
        (payload) => {
          const changed = payload.new as MatchRow;
          if (active && payload.new && Object.keys(payload.new).length && (!selectedFixtureRef.current || changed.provider_fixture_id === selectedFixtureRef.current)) {
            setMatch(payload.new as MatchRow);
            setDataStatusKey("updated");
            const fixtureID = (payload.new as MatchRow).provider_fixture_id;
            if (fixtureID) void loadPlayback(fixtureID);
          }
        },
      )
      .subscribe((channelStatus) => {
        if (!active) return;
        if (channelStatus === "SUBSCRIBED") setDataStatusKey("liveData");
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
      selectMatchRef.current = async () => undefined;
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
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    [
      pitch.userData.scoreTexture,
      pitch.userData.substitutionTexture,
      pitch.userData.goalTexture,
    ].forEach((texture: THREE.CanvasTexture | undefined) => {
      if (!texture) return;
      texture.anisotropy = maxAnisotropy;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
    });

    const handGeometry = new THREE.SphereGeometry(1, 10, 8);
    const handColors = [0xd9f3ff, 0xdfffee];
    const virtualHands = handColors.map((color) => {
      const hand = new THREE.InstancedMesh(
        handGeometry,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthTest: false, depthWrite: false }),
        25,
      );
      hand.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      hand.userData.capacity = 25;
      hand.frustumCulled = false;
      hand.visible = false;
      scene.add(hand);
      return hand;
    });
    const handBoneGeometry = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
    const virtualHandBones = handColors.map((color) => {
      const bones = new THREE.InstancedMesh(
        handBoneGeometry,
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.25,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
        24,
      );
      bones.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      bones.frustumCulled = false;
      bones.renderOrder = 31;
      bones.visible = false;
      scene.add(bones);
      return bones;
    });
    const virtualHandBoneOutlines = handColors.map(() => {
      const outline = new THREE.InstancedMesh(
        handBoneGeometry,
        new THREE.MeshBasicMaterial({
          color: 0x45dfff,
          transparent: true,
          opacity: 0.32,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
        24,
      );
      outline.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      outline.frustumCulled = false;
      outline.renderOrder = 30;
      outline.visible = false;
      scene.add(outline);
      return outline;
    });
    const palmGeometry = new THREE.SphereGeometry(1, 16, 10);
    const virtualPalms = handColors.map((color) => {
      const palm = new THREE.Mesh(
        palmGeometry,
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.22,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      palm.renderOrder = 31;
      palm.visible = false;
      scene.add(palm);
      return palm;
    });
    const virtualPalmOutlines = handColors.map(() => {
      const outline = new THREE.Mesh(
        palmGeometry,
        new THREE.MeshBasicMaterial({
          color: 0x45dfff,
          transparent: true,
          opacity: 0.42,
          depthTest: false,
          depthWrite: false,
          side: THREE.BackSide,
        }),
      );
      outline.renderOrder = 30;
      outline.visible = false;
      scene.add(outline);
      return outline;
    });
    const handConnections: Array<[string, string]> = [
      ["wrist", "thumb-metacarpal"], ["thumb-metacarpal", "thumb-phalanx-proximal"],
      ["thumb-phalanx-proximal", "thumb-phalanx-distal"], ["thumb-phalanx-distal", "thumb-tip"],
      ["wrist", "index-finger-metacarpal"], ["index-finger-metacarpal", "index-finger-phalanx-proximal"],
      ["index-finger-phalanx-proximal", "index-finger-phalanx-intermediate"],
      ["index-finger-phalanx-intermediate", "index-finger-phalanx-distal"], ["index-finger-phalanx-distal", "index-finger-tip"],
      ["wrist", "middle-finger-metacarpal"], ["middle-finger-metacarpal", "middle-finger-phalanx-proximal"],
      ["middle-finger-phalanx-proximal", "middle-finger-phalanx-intermediate"],
      ["middle-finger-phalanx-intermediate", "middle-finger-phalanx-distal"], ["middle-finger-phalanx-distal", "middle-finger-tip"],
      ["wrist", "ring-finger-metacarpal"], ["ring-finger-metacarpal", "ring-finger-phalanx-proximal"],
      ["ring-finger-phalanx-proximal", "ring-finger-phalanx-intermediate"],
      ["ring-finger-phalanx-intermediate", "ring-finger-phalanx-distal"], ["ring-finger-phalanx-distal", "ring-finger-tip"],
      ["wrist", "pinky-finger-metacarpal"], ["pinky-finger-metacarpal", "pinky-finger-phalanx-proximal"],
      ["pinky-finger-phalanx-proximal", "pinky-finger-phalanx-intermediate"],
      ["pinky-finger-phalanx-intermediate", "pinky-finger-phalanx-distal"], ["pinky-finger-phalanx-distal", "pinky-finger-tip"],
    ];
    const handMatrix = new THREE.Matrix4();
    const handPosition = new THREE.Vector3();
    const handRotation = new THREE.Quaternion();
    const handScale = new THREE.Vector3();
    const boneDirection = new THREE.Vector3();
    const boneMidpoint = new THREE.Vector3();
    const boneRotation = new THREE.Quaternion();
    const upAxis = new THREE.Vector3(0, 1, 0);
    const playerWorldPosition = new THREE.Vector3();

    const updateVirtualHands = (frame: any) => {
      virtualHands.forEach((hand) => { hand.visible = false; });
      virtualHandBones.forEach((bones) => { bones.visible = false; });
      virtualHandBoneOutlines.forEach((outline) => { outline.visible = false; });
      virtualPalms.forEach((palm) => { palm.visible = false; });
      virtualPalmOutlines.forEach((outline) => { outline.visible = false; });
      if (!xrSession || !referenceSpace || !frame) return;
      const fingertipPositions: THREE.Vector3[] = [];
      for (const inputSource of Array.from(xrSession.inputSources ?? []) as any[]) {
        if (!inputSource.hand) continue;
        const handIndex = inputSource.handedness === "right" ? 1 : 0;
        const handMesh = virtualHands[handIndex];
        const boneMesh = virtualHandBones[handIndex];
        const boneOutlineMesh = virtualHandBoneOutlines[handIndex];
        const palmMesh = virtualPalms[handIndex];
        const palmOutlineMesh = virtualPalmOutlines[handIndex];
        const jointPositions = new Map<string, THREE.Vector3>();
        let wristRotation: THREE.Quaternion | null = null;
        let jointIndex = 0;
        for (const jointSpace of Array.from(inputSource.hand.values()) as any[]) {
          if (jointIndex >= handMesh.userData.capacity) break;
          const pose = frame.getJointPose(jointSpace, referenceSpace);
          if (!pose) continue;
          handPosition.set(pose.transform.position.x, pose.transform.position.y, pose.transform.position.z);
          handRotation.set(
            pose.transform.orientation.x,
            pose.transform.orientation.y,
            pose.transform.orientation.z,
            pose.transform.orientation.w,
          );
          const radius = Math.max(0.005, pose.radius ?? 0.008);
          handScale.setScalar(radius);
          handMatrix.compose(handPosition, handRotation, handScale);
          handMesh.setMatrixAt(jointIndex, handMatrix);
          if (jointSpace.jointName) jointPositions.set(jointSpace.jointName, handPosition.clone());
          if (jointSpace.jointName === "wrist") wristRotation = handRotation.clone();
          if (jointSpace.jointName === "index-finger-tip") fingertipPositions.push(handPosition.clone());
          jointIndex += 1;
        }
        handMesh.count = Math.max(1, jointIndex);
        handMesh.instanceMatrix.needsUpdate = true;
        handMesh.visible = false;
        let boneIndex = 0;
        handConnections.forEach(([fromName, toName]) => {
          const from = jointPositions.get(fromName);
          const to = jointPositions.get(toName);
          if (!from || !to) return;
          boneDirection.subVectors(to, from);
          const length = boneDirection.length();
          if (length <= 0.001) return;
          boneMidpoint.addVectors(from, to).multiplyScalar(0.5);
          boneRotation.setFromUnitVectors(upAxis, boneDirection.normalize());
          handScale.set(0.0065, length, 0.0065);
          handMatrix.compose(boneMidpoint, boneRotation, handScale);
          boneMesh.setMatrixAt(boneIndex, handMatrix);
          handScale.set(0.0084, length * 1.02, 0.0084);
          handMatrix.compose(boneMidpoint, boneRotation, handScale);
          boneOutlineMesh.setMatrixAt(boneIndex, handMatrix);
          boneIndex += 1;
        });
        boneMesh.count = Math.max(1, boneIndex);
        boneMesh.instanceMatrix.needsUpdate = true;
        boneMesh.visible = boneIndex > 0;
        boneOutlineMesh.count = Math.max(1, boneIndex);
        boneOutlineMesh.instanceMatrix.needsUpdate = true;
        boneOutlineMesh.visible = boneIndex > 0;
        const palmPoints = ["wrist", "index-finger-metacarpal", "middle-finger-metacarpal", "ring-finger-metacarpal", "pinky-finger-metacarpal"]
          .map((name) => jointPositions.get(name))
          .filter((point): point is THREE.Vector3 => !!point);
        if (palmPoints.length >= 4) {
          palmMesh.position.set(0, 0, 0);
          palmPoints.forEach((point) => palmMesh.position.add(point));
          palmMesh.position.multiplyScalar(1 / palmPoints.length);
          palmMesh.quaternion.copy(wristRotation ?? new THREE.Quaternion());
          palmMesh.scale.set(0.043, 0.013, 0.052);
          palmMesh.visible = true;
          palmOutlineMesh.position.copy(palmMesh.position);
          palmOutlineMesh.quaternion.copy(palmMesh.quaternion);
          palmOutlineMesh.scale.set(0.048, 0.016, 0.058);
          palmOutlineMesh.visible = true;
        }
      }
      const players = pitch.userData.players as THREE.Group[];
      players.forEach((player) => {
        const label = player.userData.label as THREE.Sprite;
        if (!label) return;
        player.getWorldPosition(playerWorldPosition);
        const hovered = fingertipPositions.some((tip) => tip.distanceTo(playerWorldPosition) < 0.075);
        label.scale.set(hovered ? 0.17 : 0.14, hovered ? 0.043 : 0.035, 1);
        (label.material as THREE.SpriteMaterial).opacity = hovered ? 1 : 0.88;
      });
    };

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
    let playbackStartedAt = performance.now() / 1000;
    let observedPlaybackReset = playbackResetRef.current;
    let lastScoreSignature = "";
    let lastPlaybackEventSignature = "";
    let substitutionVisibleUntil = 0;
    let goalHeadlineVisibleUntil = 0;
    const triggeredGoalKeys = new Set<string>();
    const triggeredSubstitutionKeys = new Set<string>();
    const teamLogoCache = new Map<string, HTMLImageElement>();
    const playerImageCache = new Map<string, HTMLImageElement>();
    const previousBallPosition = new THREE.Vector3();
    let previousReplayMinute = 0;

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

    const isGoalEvent = (event?: TimelineItem) => {
      if (!event) return false;
      const type = event.item_type?.trim().toUpperCase() ?? "";
      const title = event.title?.trim().toUpperCase() ?? "";
      const detail = event.detail?.trim().toUpperCase() ?? "";
      const text = `${type} ${title} ${detail}`;
      if (/GOAL KICK|DISALLOW|CANCEL|RESCIND/.test(text)) return false;
      return event.raw?.is_goal === true
        || type === "GOAL"
        || title === "GOAL"
        || /^GOAL(?:!|\b)/.test(detail);
    };

    const isCanonicalGoalEvent = (event?: TimelineItem) => {
      if (!event || !isGoalEvent(event)) return false;
      if (event.provider_team_id || event.result) return true;
      return !timelineRef.current.some((candidate) =>
        candidate !== event
        && candidate.minute === event.minute
        && isGoalEvent(candidate)
        && !!(candidate.provider_team_id || candidate.result)
      );
    };

    const isCanonicalSubstitutionEvent = (event?: TimelineItem) => {
      if (!event || !/SUBSTIT/.test(eventText(event))) return false;
      if (event.provider_player_id || event.provider_related_player_id) return true;
      return !timelineRef.current.some((candidate) =>
        candidate !== event
        && candidate.minute === event.minute
        && /SUBSTIT/.test(eventText(candidate))
        && !!(candidate.provider_player_id || candidate.provider_related_player_id)
      );
    };

    const playbackScore = (matchData: MatchRow | null, matchMinute: number) => {
      let home = 0;
      let away = 0;
      for (const item of timelineRef.current) {
        if ((item.minute ?? 999) > matchMinute || !isCanonicalGoalEvent(item)) continue;
        const parsed = item.result?.match(/(\d+)\s*[-:]\s*(\d+)/);
        if (parsed) {
          home = Number(parsed[1]);
          away = Number(parsed[2]);
        } else if (item.provider_team_id === matchData?.provider_home_team_id) home += 1;
        else if (item.provider_team_id === matchData?.provider_away_team_id) away += 1;
        else if (matchData?.home_name && eventText(item).includes(matchData.home_name.toUpperCase())) home += 1;
        else if (matchData?.away_name && eventText(item).includes(matchData.away_name.toUpperCase())) away += 1;
      }
      return { home, away };
    };

    const drawScoreboard = (matchData: MatchRow | null, clock: string, event: TimelineItem | undefined, matchMinute: number, score: { home: number; away: number }) => {
      const canvas = pitch.userData.scoreCanvas as HTMLCanvasElement;
      const texture = pitch.userData.scoreTexture as THREE.CanvasTexture;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(1.5, 0, 0, 1.5, 0, 0);
      const wrappedText = (text: string, x: number, y: number, maxWidth: number, maxLines = 2) => {
        let fontSize = 25;
        const words = text.split(/\s+/);
        let lines: string[] = [];
        while (fontSize >= 17) {
          ctx.font = `800 ${fontSize}px Arial`;
          lines = [];
          let line = "";
          for (const word of words) {
            const candidate = line ? `${line} ${word}` : word;
            if (ctx.measureText(candidate).width <= maxWidth) line = candidate;
            else { if (line) lines.push(line); line = word; }
          }
          if (line) lines.push(line);
          if (lines.length <= maxLines) break;
          fontSize -= 2;
        }
        if (lines.length > maxLines) {
          lines = lines.slice(0, maxLines);
          let last = lines[maxLines - 1];
          while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) last = last.slice(0, -1);
          lines[maxLines - 1] = `${last}…`;
        }
        lines.forEach((line, index) => ctx.fillText(line, x, y + index * (fontSize + 6)));
      };
      const signature = `${score.home}-${score.away}-${clock}-${eventText(event)}-${matchData?.home_logo_url}-${matchData?.away_logo_url}`;
      if (signature === lastScoreSignature) return;
      lastScoreSignature = signature;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(3, 15, 10, 0.94)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#00dcff";
      ctx.fillRect(0, 0, canvas.width, 8);
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ecfff7";
      ctx.font = "800 30px Arial";
      ctx.textAlign = "left";
      const activeLocale = localeRef.current;
      ctx.fillText(ui(activeLocale, "matchControl"), 54, 54);
      ctx.fillStyle = "#7f9c91";
      ctx.font = "600 18px Arial";
      ctx.fillText(translateEvent(matchData?.status, activeLocale).toUpperCase() || "REPLAY", 54, 88);

      ctx.fillStyle = "#0d082a";
      ctx.fillRect(728, 22, 244, 86);
      ctx.fillStyle = "#f2fff9";
      ctx.textAlign = "center";
      ctx.font = "800 42px monospace";
      ctx.fillText(clock, 850, 65);

      const teamCard = (x: number, code: string, name: string, score: number, accent: string, logoURL?: string | null) => {
        ctx.fillStyle = "rgba(11, 32, 37, .92)";
        ctx.fillRect(x, 145, 430, 112);
        ctx.fillStyle = accent;
        ctx.fillRect(x, 145, 430, 5);
        ctx.save();
        ctx.beginPath();
        ctx.arc(x + 57, 201, 35, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = "rgba(255,255,255,.10)";
        ctx.fillRect(x + 22, 166, 70, 70);
        const cachedLogo = logoURL ? teamLogoCache.get(logoURL) : undefined;
        if (cachedLogo?.complete && cachedLogo.naturalWidth) {
          ctx.drawImage(cachedLogo, x + 25, 169, 64, 64);
        } else if (logoURL && !cachedLogo) {
          const image = new Image();
          image.crossOrigin = "anonymous";
          image.onload = () => { lastScoreSignature = ""; };
          image.onerror = () => { lastScoreSignature = ""; };
          image.src = logoURL;
          teamLogoCache.set(logoURL, image);
        }
        ctx.restore();
        ctx.textAlign = "left";
        ctx.font = "800 34px Arial";
        ctx.fillStyle = "#ecfff7";
        ctx.fillText(code, x + 110, 190);
        ctx.fillStyle = "#8ba69c";
        ctx.font = "600 17px Arial";
        ctx.fillText(translateEvent(name, activeLocale).toUpperCase().slice(0, 19), x + 110, 227);
        ctx.fillStyle = accent;
        ctx.textAlign = "right";
        ctx.font = "900 68px Arial";
        ctx.fillText(String(score), x + 396, 203);
      };
      teamCard(54, matchData?.home_code ?? "CAS", matchData?.home_name ?? "Casa", score.home, "#65c9ff", matchData?.home_logo_url);
      teamCard(540, matchData?.away_code ?? "FOR", matchData?.away_name ?? "Fora", score.away, "#ffc945", matchData?.away_logo_url);

      const visible = timelineRef.current.filter((item) => (item.minute ?? 999) <= matchMinute);
      const homeEvents = visible.filter((item) => item.provider_team_id === matchData?.provider_home_team_id).length;
      const awayEvents = visible.filter((item) => item.provider_team_id === matchData?.provider_away_team_id).length;
      const isShot = (item: TimelineItem) => isGoalEvent(item) || /\b(SHOT|CHUTE)\b/.test(eventText(item));
      const shotHome = visible.filter((item) =>
        item.provider_team_id === matchData?.provider_home_team_id && isShot(item)
      ).length;
      const shotAway = visible.filter((item) =>
        item.provider_team_id === matchData?.provider_away_team_id && isShot(item)
      ).length;
      const eventTotal = homeEvents + awayEvents;
      const possessionHome = eventTotal ? Math.round(homeEvents / eventTotal * 100) : 50;
      const possessionAway = 100 - possessionHome;
      const substitutions = visible.filter((item) => /SUBSTIT/.test(eventText(item)));
      const fouls = visible.filter((item) => /FOUL/.test(eventText(item))).length;
      const yellow = visible.filter((item) => /YELLOW/.test(eventText(item))).length;
      const red = visible.filter((item) => /RED CARD/.test(eventText(item))).length;
      const homeID = matchData?.provider_home_team_id;
      const awayID = matchData?.provider_away_team_id;
      const recentBuckets = Array.from({ length: 9 }, (_, index) => {
        const end = matchMinute - (8 - index) * 3;
        return visible.filter((item) => (item.minute ?? -1) > end - 3 && (item.minute ?? -1) <= end).length;
      });
      const statPanel = (x: number, title: string, value: string, accent: string, showValue = true) => {
        ctx.fillStyle = "rgba(9, 27, 31, .88)";
        ctx.fillRect(x, 286, 286, 116);
        ctx.fillStyle = accent;
        ctx.fillRect(x, 286, 286, 4);
        ctx.textAlign = "left";
        ctx.fillStyle = "#89a79b";
        ctx.font = "700 15px Arial";
        ctx.fillText(title, x + 20, 325);
        if (showValue) {
          ctx.fillStyle = "#ecfff7";
          ctx.font = "800 20px monospace";
          ctx.fillText(value, x + 20, 369);
        }
      };
      statPanel(54, ui(activeLocale, "liveTempo"), "", "#25f3a4", false);
      statPanel(369, ui(activeLocale, "teamStats"), `POS ${possessionHome}%:${possessionAway}%  SH ${shotHome}:${shotAway}`, "#65c9ff");
      statPanel(684, ui(activeLocale, "heatmap"), "", "#ffc945", false);
      const maxTempo = Math.max(1, ...recentBuckets);
      recentBuckets.forEach((value, index) => {
        const height = 8 + value / maxTempo * 54;
        ctx.fillStyle = index % 2 ? "#65c9ff" : "#25f3a4";
        ctx.fillRect(72 + index * 27, 394 - height, 19, height);
      });
      const heatX = 704;
      const heatY = 340;
      const heatWidth = 238;
      const heatHeight = 54;
      ctx.fillStyle = "rgba(18, 79, 52, .72)";
      ctx.fillRect(heatX, heatY, heatWidth, heatHeight);
      ctx.strokeStyle = "rgba(220,255,239,.46)";
      ctx.lineWidth = 1;
      ctx.strokeRect(heatX + 0.5, heatY + 0.5, heatWidth - 1, heatHeight - 1);
      ctx.beginPath();
      ctx.moveTo(heatX + heatWidth / 2, heatY);
      ctx.lineTo(heatX + heatWidth / 2, heatY + heatHeight);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(heatX + heatWidth / 2, heatY + heatHeight / 2, 11, 0, Math.PI * 2);
      ctx.stroke();
      visible.slice(-80).forEach((item) => {
        if (!item.provider_team_id) return;
        const point = eventPosition(item, matchData);
        const x = heatX + THREE.MathUtils.clamp((point.x + 0.56) / 1.12, 0, 1) * heatWidth;
        const y = heatY + THREE.MathUtils.clamp((point.z + 0.32) / 0.64, 0, 1) * heatHeight;
        const isHome = item.provider_team_id === homeID;
        const gradient = ctx.createRadialGradient(x, y, 1, x, y, isGoalEvent(item) ? 19 : 13);
        gradient.addColorStop(0, isHome ? "rgba(37,243,164,.48)" : "rgba(255,201,69,.48)");
        gradient.addColorStop(1, isHome ? "rgba(37,243,164,0)" : "rgba(255,201,69,0)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, isGoalEvent(item) ? 19 : 13, 0, Math.PI * 2);
        ctx.fill();
      });

      const dashboardPanel = (x: number, title: string, accent: string) => {
        ctx.fillStyle = "rgba(9, 27, 31, .94)";
        ctx.fillRect(x, 430, 286, 168);
        ctx.fillStyle = accent;
        ctx.fillRect(x, 430, 286, 4);
        ctx.textAlign = "left";
        ctx.fillStyle = "#89a79b";
        ctx.font = "700 15px Arial";
        ctx.fillText(title, x + 18, 464);
      };
      dashboardPanel(54, ui(activeLocale, "eventFlow"), "#00dcff");
      dashboardPanel(369, ui(activeLocale, "impactPlayer"), "#25f3a4");
      dashboardPanel(684, ui(activeLocale, "discipline"), "#ff6d72");

      const label = translateEvent(eventText(event), activeLocale).slice(0, 72) || translateEvent(matchData?.status, activeLocale) || "REPLAY";
      ctx.fillStyle = "#ecfff7";
      wrappedText(label, 72, 500, 248, 3);
      ctx.fillStyle = "#25f3a4";
      ctx.font = "600 16px Arial";
      ctx.fillText(`${event?.minute ?? 0}' • ${substitutions.length} ${ui(activeLocale, "substitutions")}`, 72, 578);

      const impactScores = new Map<string, number>();
      visible.forEach((item) => {
        if (!item.provider_player_id) return;
        const text = eventText(item);
        let points = 1;
        if (isGoalEvent(item)) points = 14;
        else if (/ASSIST/.test(text)) points = 9;
        else if (/SHOT|CHUTE/.test(text)) points = 5;
        else if (/SAVE|DEFESA/.test(text)) points = 6;
        else if (/INTERCEPTION|TACKLE|BLOCK/.test(text)) points = 4;
        else if (/YELLOW|RED CARD|FOUL/.test(text)) points = -2;
        impactScores.set(item.provider_player_id, (impactScores.get(item.provider_player_id) ?? 0) + points);
      });
      const rankedImpact = [...impactScores.entries()].sort((a, b) => b[1] - a[1]);
      const impactPlayerID = rankedImpact[0]?.[0] ?? event?.provider_player_id;
      const impactPlayer = lineupRef.current.find((player) => player.provider_player_id === impactPlayerID)
        ?? lineupRef.current.find((player) => player.is_starter);
      const leaderPoints = Math.max(1, rankedImpact[0]?.[1] ?? 1);
      const totalPositivePoints = Math.max(leaderPoints, rankedImpact.reduce((sum, [, value]) => sum + Math.max(0, value), 0));
      const impact = THREE.MathUtils.clamp(leaderPoints / totalPositivePoints * 100, 18, 100);
      const impactTeam = impactPlayer?.provider_team_id === homeID
        ? matchData?.home_code ?? "CAS"
        : impactPlayer?.provider_team_id === awayID
          ? matchData?.away_code ?? "FOR"
          : "";
      ctx.fillStyle = "#ecfff7";
      ctx.font = "800 19px Arial";
      ctx.textAlign = "left";
      ctx.fillText((impactPlayer?.player_name ?? ui(activeLocale, "waitingEvents")).toUpperCase().slice(0, 22), 387, 494);
      ctx.fillStyle = "#89a79b";
      ctx.font = "700 13px Arial";
      ctx.textAlign = "right";
      ctx.fillText(impactTeam, 633, 494);
      ctx.fillStyle = "rgba(255,255,255,.10)";
      ctx.fillRect(387, 515, 246, 44);
      ctx.fillStyle = "#25f3a4";
      ctx.fillRect(387, 515, 246 * impact / 100, 44);
      const disciplineMax = Math.max(1, fouls, yellow, red);
      [[fouls, 492, "#ecfff7"], [yellow, 528, "#ffd447"], [red, 564, "#ff5b62"]].forEach(([value, y, color]) => {
        ctx.fillStyle = color as string;
        ctx.fillRect(702, y as number, Math.max(8, Number(value) / disciplineMax * 244), 22);
      });
      texture.needsUpdate = true;
    };

    const spawnConfetti = (origin: THREE.Vector3, nowSeconds: number) => {
      const count = 84;
      const starts: THREE.Vector3[] = [];
      const ends: THREE.Vector3[] = [];
      const delays: number[] = [];
      const durations: number[] = [];
      const palette = [new THREE.Color(0x65c9ff), new THREE.Color(0xffffff), new THREE.Color(0xffc945), new THREE.Color(0x25f3a4)];
      const geometry = new THREE.BoxGeometry(0.012, 0.0014, 0.004);
      const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
      const confetti = new THREE.InstancedMesh(geometry, material, count);
      confetti.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const matrix = new THREE.Matrix4();
      for (let index = 0; index < count; index++) {
        const lane = ((index * 37) % 100) / 100;
        const depth = ((index * 53) % 100) / 100;
        const x = THREE.MathUtils.clamp(origin.x - 0.34 + lane * 0.68, -0.56, 0.56);
        const z = THREE.MathUtils.clamp(origin.z - 0.24 + depth * 0.48, -0.32, 0.32);
        const startY = 0.22 + 0.11 * (((index * 11) % 9) / 8);
        const driftX = (((index * 19) % 17) - 8) * 0.004;
        const driftZ = (((index * 23) % 15) - 7) * 0.004;
        starts.push(new THREE.Vector3(x, startY, z));
        ends.push(new THREE.Vector3(x + driftX, 0.03, z + driftZ));
        delays.push((index % 18) * 0.025);
        durations.push(1.05 + (index % 6) * 0.05);
        matrix.makeScale(0, 0, 0);
        confetti.setMatrixAt(index, matrix);
        confetti.setColorAt(index, palette[index % palette.length]);
      }
      confetti.instanceMatrix.needsUpdate = true;
      if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true;
      confetti.userData.birth = nowSeconds;
      confetti.userData.starts = starts;
      confetti.userData.ends = ends;
      confetti.userData.delays = delays;
      confetti.userData.durations = durations;
      pitch.add(confetti);
      (pitch.userData.confettiSystems ??= []).push(confetti);
    };

    const updateConfetti = (nowSeconds: number) => {
      const systems = (pitch.userData.confettiSystems ?? []) as THREE.InstancedMesh[];
      const position = new THREE.Vector3();
      const scale = new THREE.Vector3();
      const rotation = new THREE.Quaternion();
      const axis = new THREE.Vector3(1, 1, 0).normalize();
      const matrix = new THREE.Matrix4();
      pitch.userData.confettiSystems = systems.filter((confetti) => {
        const age = nowSeconds - confetti.userData.birth;
        if (age > 2.05) {
          pitch.remove(confetti);
          confetti.geometry.dispose();
          (confetti.material as THREE.Material).dispose();
          return false;
        }
        const starts = confetti.userData.starts as THREE.Vector3[];
        const ends = confetti.userData.ends as THREE.Vector3[];
        const delays = confetti.userData.delays as number[];
        const durations = confetti.userData.durations as number[];
        for (let index = 0; index < confetti.count; index++) {
          const particleAge = age - delays[index];
          if (particleAge < 0) {
            matrix.makeScale(0, 0, 0);
            confetti.setMatrixAt(index, matrix);
            continue;
          }
          const linearProgress = THREE.MathUtils.clamp(particleAge / durations[index], 0, 1);
          const fallProgress = linearProgress * linearProgress;
          position.lerpVectors(starts[index], ends[index], fallProgress);
          scale.setScalar(THREE.MathUtils.lerp(1, 0.72, fallProgress));
          const startAngle = (index % 8) * Math.PI / 8;
          const endAngle = (index % 12) * Math.PI / 6;
          rotation.setFromAxisAngle(axis, THREE.MathUtils.lerp(startAngle, endAngle, fallProgress));
          matrix.compose(position, rotation, scale);
          confetti.setMatrixAt(index, matrix);
        }
        confetti.instanceMatrix.needsUpdate = true;
        (confetti.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp((2.05 - age) * 1.8, 0, 0.9);
        return true;
      });
    };

    const spawnGoalCelebration = (event: TimelineItem, matchData: MatchRow | null, nowSeconds: number) => {
      spawnConfetti(eventPosition(event, matchData), nowSeconds);
      const text = eventText(event);
      const homeGoal = event.provider_team_id
        ? event.provider_team_id === matchData?.provider_home_team_id
        : !!matchData?.home_name && text.includes(matchData.home_name.toUpperCase());
      const teamName = homeGoal ? matchData?.home_name : matchData?.away_name;
      const teamCode = homeGoal ? matchData?.home_code : matchData?.away_code;
      const headline = pitch.userData.goalHeadline as THREE.Mesh;
      const canvas = pitch.userData.goalCanvas as HTMLCanvasElement;
      const texture = pitch.userData.goalTexture as THREE.CanvasTexture;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        gradient.addColorStop(0, "rgba(0,220,255,0)");
        gradient.addColorStop(0.25, "rgba(3,15,18,.92)");
        gradient.addColorStop(0.75, "rgba(3,15,18,.92)");
        gradient.addColorStop(1, "rgba(0,220,255,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 126px Arial";
        ctx.fillText(ui(localeRef.current, "goal"), 512, 112);
        ctx.fillStyle = "#25f3a4";
        ctx.font = "800 42px Arial";
        ctx.fillText((teamName ?? teamCode ?? ui(localeRef.current, "team")).toUpperCase(), 512, 207);
        texture.needsUpdate = true;
      }
      headline.visible = true;
      headline.scale.setScalar(0.15);
      goalHeadlineVisibleUntil = nowSeconds + 4;

      const colors = [0x65c9ff, 0x25f3a4, 0xffc945];
      colors.forEach((color, index) => {
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.002, 0.72),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28 }),
        );
        band.position.set(-0.62, 0.024 + index * 0.002, 0);
        band.userData.birth = nowSeconds;
        band.userData.delay = index * 0.14;
        pitch.add(band);
        (pitch.userData.goalSweeps ??= []).push(band);
      });
    };

    const updateGoalCelebration = (nowSeconds: number) => {
      const headline = pitch.userData.goalHeadline as THREE.Mesh;
      if (headline.visible) {
        headline.scale.lerp(new THREE.Vector3(1, 1, 1), 0.16);
        if (nowSeconds > goalHeadlineVisibleUntil) headline.visible = false;
      }
      const sweeps = (pitch.userData.goalSweeps ?? []) as THREE.Mesh[];
      pitch.userData.goalSweeps = sweeps.filter((band) => {
        const elapsed = nowSeconds - band.userData.birth - band.userData.delay;
        if (elapsed < 0) return true;
        if (elapsed > 0.66) {
          pitch.remove(band);
          band.geometry.dispose();
          (band.material as THREE.Material).dispose();
          return false;
        }
        const progress = THREE.MathUtils.smootherstep(elapsed / 0.58, 0, 1);
        band.position.x = THREE.MathUtils.lerp(-0.62, 0.62, progress);
        return true;
      });
    };

    const showSubstitution = (event: TimelineItem, nowSeconds: number) => {
      const card = pitch.userData.substitutionCard as THREE.Mesh;
      const canvas = pitch.userData.substitutionCanvas as HTMLCanvasElement;
      const texture = pitch.userData.substitutionTexture as THREE.CanvasTexture;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      const byID = (id: string | null) => lineupRef.current.find((player) => player.provider_player_id === id);
      const incoming = byID(event.provider_player_id);
      const outgoing = byID(event.provider_related_player_id);
      const detail = `${event.detail ?? ""} ${event.raw?.comment ?? ""}`;
      const parsed = detail.match(/:\s*(.+?)\s+comes on for\s+(.+?)(?:\s+due|\.|$)/i);
      const incomingName = incoming?.player_name ?? event.raw?.player_name ?? parsed?.[1] ?? ui(localeRef.current, "playerIn");
      const outgoingName = outgoing?.player_name ?? event.raw?.related_player_name ?? parsed?.[2] ?? ui(localeRef.current, "playerOut");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(3, 14, 17, .96)";
      ctx.fillRect(0, 0, 1024, 360);
      ctx.fillStyle = "#25f3a4";
      ctx.fillRect(0, 0, 1024, 9);
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#fff";
      ctx.font = "800 38px Arial";
      ctx.fillText(`${ui(localeRef.current, "substitution")}  ${event.minute ?? 0}'`, 48, 55);
      ctx.fillStyle = "#ff554f";
      ctx.font = "900 30px Arial";
      ctx.fillText(ui(localeRef.current, "out"), 58, 122);
      ctx.fillStyle = "#43ff88";
      ctx.fillText(ui(localeRef.current, "in"), 590, 122);
      ctx.fillStyle = "rgba(255,255,255,.06)";
      ctx.fillRect(48, 150, 410, 145);
      ctx.fillRect(566, 150, 410, 145);
      const drawPortrait = (player: LineupPlayer | undefined, x: number, tint: string) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x + 48, 222, 45, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = tint;
        ctx.fillRect(x + 3, 177, 90, 90);
        const url = player?.player_image_url;
        const cached = url ? playerImageCache.get(url) : undefined;
        if (cached?.complete && cached.naturalWidth) {
          ctx.drawImage(cached, x + 3, 177, 90, 90);
        } else if (url && !cached) {
          const image = new Image();
          image.crossOrigin = "anonymous";
          image.onload = () => {
            if (card.visible) showSubstitution(event, nowSeconds);
          };
          image.src = url;
          playerImageCache.set(url, image);
        }
        ctx.restore();
      };
      drawPortrait(outgoing, 62, "rgba(255,85,79,.32)");
      drawPortrait(incoming, 580, "rgba(67,255,136,.28)");
      ctx.fillStyle = "#ff554f";
      ctx.font = "900 30px Arial";
      ctx.fillText(`#${outgoing?.jersey_number ?? "–"}`, 170, 193);
      ctx.fillStyle = "#fff";
      ctx.font = "800 22px Arial";
      ctx.fillText(outgoingName.toUpperCase().slice(0, 18), 170, 241);
      ctx.fillStyle = "#43ff88";
      ctx.font = "900 30px Arial";
      ctx.fillText(`#${incoming?.jersey_number ?? "–"}`, 688, 193);
      ctx.fillStyle = "#fff";
      ctx.font = "800 22px Arial";
      ctx.fillText(incomingName.toUpperCase().slice(0, 18), 688, 241);
      ctx.fillStyle = "#ffc945";
      ctx.font = "900 72px Arial";
      ctx.textAlign = "center";
      ctx.fillText("→", 512, 225);
      texture.needsUpdate = true;
      card.visible = true;
      card.scale.setScalar(0.2);
      substitutionVisibleUntil = nowSeconds + 3.2;
    };

    const updatePlayback = (nowSeconds: number) => {
      if (observedPlaybackReset !== playbackResetRef.current) {
        observedPlaybackReset = playbackResetRef.current;
        playbackStartedAt = nowSeconds;
        lastPlaybackEventSignature = "";
        lastScoreSignature = "";
        (pitch.userData.substitutionCard as THREE.Mesh).visible = false;
        (pitch.userData.goalHeadline as THREE.Mesh).visible = false;
        const oldConfetti = (pitch.userData.confettiSystems ?? []) as THREE.Points[];
        oldConfetti.forEach((points) => {
          pitch.remove(points);
          points.geometry.dispose();
          (points.material as THREE.Material).dispose();
        });
        pitch.userData.confettiSystems = [];
        const oldSweeps = (pitch.userData.goalSweeps ?? []) as THREE.Mesh[];
        oldSweeps.forEach((band) => {
          pitch.remove(band);
          band.geometry.dispose();
          (band.material as THREE.Material).dispose();
        });
        pitch.userData.goalSweeps = [];
        triggeredGoalKeys.clear();
        triggeredSubstitutionKeys.clear();
        previousBallPosition.set(0, 0, 0);
      }
      const matchData = matchRef.current;
      const timeline = timelineRef.current.filter((item) => item.minute != null);
      const maxMinute = Math.max(90, ...timeline.map((item) => item.minute ?? 0));
      const matchMinute = ((nowSeconds - playbackStartedAt) * 2) % (maxMinute + 4);
      const replayWrapped = matchMinute < previousReplayMinute;
      const frameStartMinute = replayWrapped ? -1 : previousReplayMinute;
      if (replayWrapped) {
        triggeredGoalKeys.clear();
        triggeredSubstitutionKeys.clear();
      }
      let nextIndex = timeline.findIndex((item) => (item.minute ?? 0) > matchMinute);
      if (nextIndex < 0) nextIndex = timeline.length;
      const current = timeline[Math.max(0, nextIndex - 1)];
      const next = timeline[Math.min(timeline.length - 1, nextIndex)];
      const currentMinute = current?.minute ?? 0;
      const nextMinute = Math.max(currentMinute + 0.25, next?.minute ?? currentMinute + 1);
      const progress = THREE.MathUtils.clamp((matchMinute - currentMinute) / (nextMinute - currentMinute), 0, 1);
      const start = eventPosition(current, matchData);
      const end = eventPosition(next, matchData);
      const ball = pitch.userData.ball as THREE.Group;
      const travelProgress = THREE.MathUtils.smootherstep(
        THREE.MathUtils.clamp((progress - 0.12) / 0.76, 0, 1),
        0,
        1,
      );
      ball.position.lerpVectors(start, end, travelProgress);
      const actionText = `${eventText(current)} ${eventText(next)}`;
      const aerial = /SHOT|GOAL|CORNER|SAVE/.test(actionText);
      ball.position.y = 0.025 + (aerial ? Math.sin(travelProgress * Math.PI) * 0.085 : Math.sin(travelProgress * Math.PI) * 0.004);
      if (previousBallPosition.lengthSq() > 0) {
        const distance = previousBallPosition.distanceTo(ball.position);
        ball.rotation.x += distance / 0.0135;
        ball.rotation.z += (ball.position.x - previousBallPosition.x) / 0.0135;
      }
      previousBallPosition.copy(ball.position);

      const players = pitch.userData.players as THREE.Mesh[];
      const homePlayers = lineupRef.current
        .filter((player) => player.provider_team_id === matchData?.provider_home_team_id)
        .filter((player) => player.is_starter)
        .sort((a, b) => (a.formation_position ?? 99) - (b.formation_position ?? 99));
      const awayPlayers = lineupRef.current
        .filter((player) => player.provider_team_id === matchData?.provider_away_team_id)
        .filter((player) => player.is_starter)
        .sort((a, b) => (a.formation_position ?? 99) - (b.formation_position ?? 99));
      const orderedLineup = [...homePlayers, ...awayPlayers];
      const activePlayerID = progress < 0.55 ? current?.provider_player_id : next?.provider_player_id;
      const actionTeamID = current?.provider_team_id ?? next?.provider_team_id;
      const highPressureAction = /SHOT|GOAL|ATTEMPT|SAVE|CORNER/.test(eventText(current));
      const sentOffPlayerIDs = new Set<string>();
      timeline
        .filter((item) => (item.minute ?? 999) <= matchMinute)
        .filter((item) => /RED[\s_-]?CARD|YELLOW.*RED|SECOND YELLOW|2ND YELLOW/.test(eventText(item)))
        .forEach((item) => {
          if (item.provider_player_id) {
            sentOffPlayerIDs.add(item.provider_player_id);
            return;
          }
          const eventPlayerName = item.raw?.player_name?.trim().toLocaleLowerCase();
          if (!eventPlayerName) return;
          const matchedPlayer = lineupRef.current.find((candidate) => {
            const lineupName = candidate.player_name.trim().toLocaleLowerCase();
            return lineupName === eventPlayerName
              || lineupName.includes(eventPlayerName)
              || eventPlayerName.includes(lineupName);
          });
          if (matchedPlayer) sentOffPlayerIDs.add(matchedPlayer.provider_player_id);
        });
      players.forEach((player, index) => {
        const base = player.userData.basePosition as THREE.Vector3;
        const phase = nowSeconds * (1.1 + (index % 3) * 0.08) + index * 0.73;
        const lineupPlayer = orderedLineup[index];
        const label = player.userData.label as THREE.Sprite;
        if (lineupPlayer && player.userData.labelPlayerID !== lineupPlayer.provider_player_id) {
          const labelCanvas = player.userData.labelCanvas as HTMLCanvasElement;
          const labelTexture = player.userData.labelTexture as THREE.CanvasTexture;
          const labelContext = labelCanvas.getContext("2d");
          if (labelContext) {
            const nameParts = lineupPlayer.player_name.trim().split(/\s+/);
            const shortName = (nameParts.at(-1) ?? lineupPlayer.player_name).toLocaleUpperCase();
            const isHomeLabel = lineupPlayer.provider_team_id === matchData?.provider_home_team_id;
            labelContext.clearRect(0, 0, labelCanvas.width, labelCanvas.height);
            labelContext.fillStyle = "rgba(2, 12, 15, .88)";
            labelContext.beginPath();
            labelContext.roundRect(2, 5, 252, 54, 16);
            labelContext.fill();
            labelContext.strokeStyle = isHomeLabel ? "#65c9ff" : "#ffc945";
            labelContext.lineWidth = 4;
            labelContext.stroke();
            labelContext.textBaseline = "middle";
            labelContext.textAlign = "center";
            labelContext.fillStyle = "#ffffff";
            labelContext.font = "800 27px Arial";
            labelContext.fillText(
              `${lineupPlayer.jersey_number ?? "–"}  ${shortName}`.slice(0, 20),
              128,
              33,
              232,
            );
            labelTexture.needsUpdate = true;
          }
          player.userData.labelPlayerID = lineupPlayer.provider_player_id;
          label.visible = true;
        } else if (!lineupPlayer) {
          label.visible = false;
        }
        const wasSentOff = !!lineupPlayer && sentOffPlayerIDs.has(lineupPlayer.provider_player_id);
        player.visible = !wasSentOff;
        if (wasSentOff) return;
        const isHomePlayer = lineupPlayer?.provider_team_id === matchData?.provider_home_team_id;
        const teamHasAction = lineupPlayer?.provider_team_id === actionTeamID;
        const teamDirection = isHomePlayer ? 1 : -1;
        const ballSideAdvance = THREE.MathUtils.clamp(ball.position.x * teamDirection, -0.45, 0.45);
        const blockShift = teamHasAction
          ? ball.position.x * 0.24 + teamDirection * Math.max(0, ballSideAdvance) * 0.06
          : ball.position.x * 0.13;
        const compactX = teamHasAction ? 0.04 : 0.09;
        const compactZ = teamHasAction ? 0.10 : 0.18;
        let tacticalX = base.x + blockShift + (ball.position.x - base.x) * compactX + Math.sin(phase) * 0.014;
        let tacticalZ = base.z + (ball.position.z - base.z) * compactZ + Math.cos(phase * 0.81) * 0.012;
        if (highPressureAction) {
          const teamIndex = isHomePlayer ? index : index - homePlayers.length;
          const ownGoalSide = -teamDirection;
          const attackingRoleX = teamIndex === 0
            ? ownGoalSide * 0.38
            : teamIndex <= 4
              ? teamDirection * 0.08
              : teamIndex <= 7
                ? teamDirection * 0.28
                : teamDirection * 0.43;
          const defendingRoleX = teamIndex === 0
            ? ownGoalSide * 0.50
            : teamIndex <= 4
              ? ownGoalSide * 0.39
              : teamIndex <= 7
                ? ownGoalSide * 0.25
                : ownGoalSide * 0.08;
          const pressureTargetX = teamHasAction ? attackingRoleX : defendingRoleX;
          const pressureTargetZ = teamHasAction
            ? THREE.MathUtils.lerp(base.z, ball.position.z, teamIndex >= 5 ? 0.58 : 0.30)
            : THREE.MathUtils.lerp(base.z, ball.position.z, teamIndex === 0 ? 0.18 : 0.48);
          tacticalX = THREE.MathUtils.lerp(tacticalX, pressureTargetX, 0.88);
          tacticalZ = THREE.MathUtils.lerp(tacticalZ, pressureTargetZ, 0.76);
        }
        const isActive = orderedLineup[index]?.provider_player_id === activePlayerID;
        const targetX = THREE.MathUtils.clamp(isActive ? THREE.MathUtils.lerp(tacticalX, ball.position.x, 0.76) : tacticalX, -0.54, 0.54);
        const targetZ = THREE.MathUtils.clamp(isActive ? THREE.MathUtils.lerp(tacticalZ, ball.position.z, 0.76) : tacticalZ, -0.30, 0.30);
        player.position.x = THREE.MathUtils.lerp(player.position.x, targetX, 0.07);
        player.position.z = THREE.MathUtils.lerp(player.position.z, targetZ, 0.07);
        player.position.y = 0.075 + Math.abs(Math.sin(phase * 3.2)) * (isActive ? 0.012 : 0.004);
        player.rotation.y = THREE.MathUtils.lerp(
          player.rotation.y,
          Math.atan2(ball.position.x - player.position.x, ball.position.z - player.position.z),
          0.08,
        );
        player.rotation.z = Math.sin(phase * 2) * 0.08;
      });

      const totalPlaybackSeconds = Math.floor(matchMinute * 60 / 5) * 5;
      const clock = `${Math.floor(totalPlaybackSeconds / 60).toString().padStart(2, "0")}:${(totalPlaybackSeconds % 60).toString().padStart(2, "0")}`;
      const score = playbackScore(matchData, matchMinute);
      drawScoreboard(matchData, clock, current, matchMinute, score);

      const currentSignature = current ? `${current.minute}-${current.sort_order}-${current.provider_player_id}-${eventText(current)}` : "";
      if (currentSignature) lastPlaybackEventSignature = currentSignature;
      timeline
        .filter((item) => isCanonicalSubstitutionEvent(item))
        .filter((item) => (item.minute ?? -1) > frameStartMinute && (item.minute ?? 999) <= matchMinute)
        .forEach((substitution) => {
          const substitutionKey = `${substitution.minute}-${substitution.provider_player_id ?? ""}-${substitution.provider_related_player_id ?? ""}-${eventText(substitution)}`;
          if (!triggeredSubstitutionKeys.has(substitutionKey)) {
            triggeredSubstitutionKeys.add(substitutionKey);
            showSubstitution(substitution, nowSeconds);
          }
        });
      timeline
        .filter((item) => isCanonicalGoalEvent(item))
        .filter((item) => (item.minute ?? -1) > frameStartMinute && (item.minute ?? 999) <= matchMinute)
        .forEach((goal) => {
          const goalKey = `${goal.minute}-${goal.result ?? ""}-${goal.provider_team_id ?? eventText(goal)}`;
          if (!triggeredGoalKeys.has(goalKey)) {
            triggeredGoalKeys.add(goalKey);
            spawnGoalCelebration(goal, matchData, nowSeconds);
          }
        });
      previousReplayMinute = matchMinute;
      const substitutionCard = pitch.userData.substitutionCard as THREE.Mesh;
      if (substitutionCard.visible) {
        substitutionCard.scale.lerp(new THREE.Vector3(1, 1, 1), 0.12);
        if (nowSeconds > substitutionVisibleUntil) substitutionCard.visible = false;
      }
      updateConfetti(nowSeconds);
      updateGoalCelebration(nowSeconds);
    };

    const controller = renderer.xr.getController(0);
    scene.add(controller);

    const placePitch = async () => {
      if (hasPlaced || !reticle.visible || !latestHit) return;
      hasPlaced = true;
      pitch.visible = true;
      pitch.matrix.copy(reticle.matrix);
      pitch.matrix.decompose(pitch.position, pitch.quaternion, pitch.scale);
      pitch.scale.setScalar(0.48);
      pitch.position.y += 0.025;
      setPlaced(true);
      setMessageKey("placed");

      hitTestSource?.cancel?.();
      hitTestSource = null;
      reticle.visible = false;

      if (anchor?.delete) anchor.delete();
      anchor = null;
      if (latestHit.createAnchor) {
        try {
          anchor = await latestHit.createAnchor();
          setMessageKey("anchor");
        } catch {
          setMessageKey("noAnchor");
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
        setMessageKey("placementHelp");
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
          pitch.scale.setScalar(1);
          setStatus("ready");
          setMessageKey("sessionEnded");
        });
      } catch (error) {
        console.error(error);
        setMessageKey("startError");
      }
    };

    const xr = (navigator as Navigator & { xr?: any }).xr;
    if (xr) {
      xr.isSessionSupported("immersive-ar").then((supported: boolean) => {
        setStatus(supported ? "ready" : "unsupported");
        setMessageKey(supported ? "questReady" : "unsupported");
      });
    } else {
      setStatus("unsupported");
      setMessageKey("preview");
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
        virtualHands.forEach((hand) => { hand.visible = false; });
        previewAngle += 0.0025;
        pitch.rotation.y = -0.18 + Math.sin(previewAngle) * 0.05;
      }
      updateVirtualHands(frame);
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
      handGeometry.dispose();
      virtualHands.forEach((hand) => (hand.material as THREE.Material).dispose());
      handBoneGeometry.dispose();
      virtualHandBones.forEach((bones) => (bones.material as THREE.Material).dispose());
      virtualHandBoneOutlines.forEach((outline) => (outline.material as THREE.Material).dispose());
      palmGeometry.dispose();
      virtualPalms.forEach((palm) => (palm.material as THREE.Material).dispose());
      virtualPalmOutlines.forEach((outline) => (outline.material as THREE.Material).dispose());
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <main>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#top" aria-label={ui(locale, "brandAria")}>
          <span className="brand-mark">26</span>
          <span>COPA / AR</span>
        </a>
        <div className="topbar-tools">
          <label className="language-picker">
            <span>LANGUAGE</span>
            <select value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
              <option value="en">English</option>
              <option value="pt">Português</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
            </select>
          </label>
          <span className="live-pill"><i /> {ui(locale, dataStatusKey)}</span>
        </div>
      </header>

      <section id="top" className="hero">
        <div className="copy">
          <p className="eyebrow">{ui(locale, "eyebrow")}</p>
          <h1>{ui(locale, "headlineA")}<br /><em>{ui(locale, "headlineB")}</em></h1>
          <p className="lede">{ui(locale, "lede")}</p>
          <div className="actions">
            <button className="primary" onClick={() => startARRef.current()} disabled={status === "checking" || status === "unsupported" || status === "active"}>
              {status === "active" ? ui(locale, "arActive") : ui(locale, "enterAr")}
              <span>↗</span>
            </button>
            <a className="secondary" href="#how-to">{ui(locale, "howTo")}</a>
          </div>
          <label className="match-picker">
            <span>{ui(locale, "matchPicker")}</span>
            <select
              value={match?.provider_fixture_id ?? ""}
              onChange={(event) => void selectMatchRef.current(event.target.value)}
              disabled={status === "active"}
            >
              {fixtures.map((fixture) => (
                <option key={fixture.provider_fixture_id ?? `${fixture.home_code}-${fixture.away_code}`} value={fixture.provider_fixture_id ?? ""}>
                  {fixture.home_code ?? fixture.home_name} × {fixture.away_code ?? fixture.away_name} — {fixture.status_code ?? fixture.status}
                </option>
              ))}
            </select>
          </label>
          <div className="status" role="status"><span className={`status-dot ${status}`} />{ui(locale, messageKey)}</div>
        </div>

        <div className="stage-wrap">
          <div className="score-card">
            <div><b>{match?.home_code ?? "ARG"}</b><span>{match?.home_name ?? "Argentina"}</span></div>
            <strong>{match?.home_score ?? 0} <small>{match?.clock ?? (match?.minute != null ? `${match.minute}'` : match?.status_code ?? "SYNC")}</small> {match?.away_score ?? 0}</strong>
            <div className="right"><b>{match?.away_code ?? "BRA"}</b><span>{match?.away_name ?? "Brasil"}</span></div>
          </div>
          <div className="stage" ref={mountRef} aria-label={ui(locale, "previewAria")} />
          <div className="stage-label"><span /> HIT-TEST • ANCHOR • PASSTHROUGH</div>
        </div>
      </section>

      <section id="how-to" className="steps">
        <article><span>01</span><h2>{ui(locale, "step1")}</h2><p>{ui(locale, "step1p")}</p></article>
        <article><span>02</span><h2>{ui(locale, "step2")}</h2><p>{ui(locale, "step2p")}</p></article>
        <article><span>03</span><h2>{ui(locale, "step3")}</h2><p>{ui(locale, "step3p")}</p></article>
      </section>

      <aside className="open-source-credit">
        <div>
          <p className="eyebrow">OPEN SOURCE</p>
          <h2>{ui(locale, "creditTitle")}</h2>
          <p>{ui(locale, "credit")}</p>
        </div>
        <a href="https://github.com/dshukertjr/ar-world-cup" target="_blank" rel="noreferrer">
          {ui(locale, "originalProject")} <span>↗</span>
        </a>
      </aside>

      <div className="xr-overlay">
        {status === "active" && (
          <div className="xr-hud">
            <div><b>{match?.home_code ?? ui(locale, "home")} × {match?.away_code ?? ui(locale, "away")} • PLAYBACK</b><span>{placed ? ui(locale, "anchored") : ui(locale, "searching")}</span></div>
          </div>
        )}
      </div>
    </main>
  );
}
