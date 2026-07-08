(() => {
  "use strict";

  const TAP_SYNC = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";
  const LOCAL_TAP_PROXY = "https://lorfepsci-tap-bus.contact-bbc.workers.dev/";
  const C = 299792458;
  const PC_M = 3.085677581491367e16;
  const AU_M = 149597870700;
  const DAY_S = 86400;
  const SOLAR_MASS_KG = 1.98847e30;
  const SOLAR_RADIUS_M = 695700000;
  const SOLAR_LUMINOSITY_W = 3.828e26;
  const EARTH_MASS_KG = 5.9722e24;
  const EARTH_RADIUS_M = 6371008.8;
  const G = 6.6743e-11;
  const SOLAR_FLUX_EARTH = 1361;
  const JD_UNIX_EPOCH = 2440587.5;

  const DEFAULT_QUERY = `
    select top 80
      pl_name, hostname, sy_dist, sy_snum, sy_pnum, discoverymethod,
      st_mass, st_rad, st_teff, st_lum,
      pl_bmasse, pl_rade, pl_orbsmax, pl_orbper, pl_orbeccen,
      pl_eqt, pl_insol, pl_trandep, pl_trandur, pl_tranmid,
      pl_tranmid_systemref, tran_flag
    from pscomppars
    where sy_dist is not null
      and pl_orbper is not null
      and pl_orbsmax is not null
      and st_teff is not null
    order by sy_dist asc
  `;

  const SAMPLE_ROWS = [
    {
      pl_name: "Kepler-452 b",
      hostname: "Kepler-452",
      sy_dist: 548.5,
      sy_snum: 1,
      sy_pnum: 1,
      discoverymethod: "Transit",
      st_mass: 1.037,
      st_rad: 1.11,
      st_teff: 5757,
      st_lum: 0.091,
      pl_bmasse: 5,
      pl_rade: 1.63,
      pl_orbsmax: 1.046,
      pl_orbper: 384.843,
      pl_orbeccen: 0,
      pl_eqt: 265,
      pl_insol: 1.1,
      pl_trandep: 0.019,
      pl_trandur: 10.5,
      pl_tranmid: 2455000.0,
      pl_tranmid_systemref: "BJD_TDB",
      tran_flag: 1,
    },
    {
      pl_name: "TRAPPIST-1 e",
      hostname: "TRAPPIST-1",
      sy_dist: 12.43,
      sy_snum: 1,
      sy_pnum: 7,
      discoverymethod: "Transit",
      st_mass: 0.0898,
      st_rad: 0.1192,
      st_teff: 2566,
      st_lum: -3.216,
      pl_bmasse: 0.692,
      pl_rade: 0.92,
      pl_orbsmax: 0.02925,
      pl_orbper: 6.101,
      pl_orbeccen: 0.005,
      pl_eqt: 251,
      pl_insol: 0.66,
      pl_trandep: 0.671,
      pl_trandur: 0.953,
      pl_tranmid: 2457671.528,
      pl_tranmid_systemref: "BJD_TDB",
      tran_flag: 1,
    },
    {
      pl_name: "Proxima Cen b",
      hostname: "Proxima Cen",
      sy_dist: 1.301,
      sy_snum: 3,
      sy_pnum: 1,
      discoverymethod: "Radial Velocity",
      st_mass: 0.1221,
      st_rad: 0.1542,
      st_teff: 2992,
      st_lum: -2.928,
      pl_bmasse: 1.27,
      pl_rade: null,
      pl_orbsmax: 0.04856,
      pl_orbper: 11.186,
      pl_orbeccen: 0.02,
      pl_eqt: 234,
      pl_insol: 0.65,
      pl_trandep: null,
      pl_trandur: null,
      pl_tranmid: null,
      pl_tranmid_systemref: null,
      tran_flag: 0,
    },
  ];

  const el = {
    acquisitionOverlay: document.getElementById("acquisitionOverlay"),
    overlayStatus: document.getElementById("overlayStatus"),
    refreshButton: document.getElementById("refreshButton"),
    targetInput: document.getElementById("targetInput"),
    targetButton: document.getElementById("targetButton"),
    archiveStatus: document.getElementById("archiveStatus"),
    targetStatus: document.getElementById("targetStatus"),
    ephemerisStatus: document.getElementById("ephemerisStatus"),
    sourceMode: document.getElementById("sourceMode"),
    barycentricRange: document.getElementById("barycentricRange"),
    planetName: document.getElementById("planetName"),
    hostName: document.getElementById("hostName"),
    planetCount: document.getElementById("planetCount"),
    stellarStatus: document.getElementById("stellarStatus"),
    stellarMass: document.getElementById("stellarMass"),
    stellarRadius: document.getElementById("stellarRadius"),
    stellarTemperature: document.getElementById("stellarTemperature"),
    stellarLuminosity: document.getElementById("stellarLuminosity"),
    planetStatus: document.getElementById("planetStatus"),
    planetMass: document.getElementById("planetMass"),
    planetRadius: document.getElementById("planetRadius"),
    surfaceGravity: document.getElementById("surfaceGravity"),
    bulkDensity: document.getElementById("bulkDensity"),
    escapeVelocity: document.getElementById("escapeVelocity"),
    orbitStatus: document.getElementById("orbitStatus"),
    semimajorAxis: document.getElementById("semimajorAxis"),
    orbitalPeriod: document.getElementById("orbitalPeriod"),
    eccentricity: document.getElementById("eccentricity"),
    orbitalVelocity: document.getElementById("orbitalVelocity"),
    equilibriumTemperature: document.getElementById("equilibriumTemperature"),
    incidentFlux: document.getElementById("incidentFlux"),
    transitDataStatus: document.getElementById("transitDataStatus"),
    nextTransit: document.getElementById("nextTransit"),
    transitDepth: document.getElementById("transitDepth"),
    transitDuration: document.getElementById("transitDuration"),
    transitBasis: document.getElementById("transitBasis"),
    propagationInterval: document.getElementById("propagationInterval"),
    responseInterval: document.getElementById("responseInterval"),
    observedDate: document.getElementById("observedDate"),
    annulusStatus: document.getElementById("annulusStatus"),
    systemCanvas: document.getElementById("systemCanvas"),
    annulusPosition: document.getElementById("annulusPosition"),
    fluxCompatibility: document.getElementById("fluxCompatibility"),
    systemComponents: document.getElementById("systemComponents"),
    tableStatus: document.getElementById("tableStatus"),
    targetBody: document.getElementById("targetBody"),
  };

  const state = {
    rows: [],
    target: null,
    source: "PENDING",
    animationHandle: 0,
  };

  function setText(node, value) {
    node.textContent = value;
  }

  function finite(value) {
    return Number.isFinite(value);
  }

  function numberFrom(value) {
    const parsed = Number(value);
    return finite(parsed) ? parsed : NaN;
  }

  function signMinus(value) {
    return Object.is(value, -0) || value < 0 ? "−" : "";
  }

  function formatNumber(value, decimals = 2) {
    if (!finite(value)) return "--";
    return `${signMinus(value)}${Math.abs(value).toFixed(decimals)}`;
  }

  function superscript(value) {
    const map = {
      "-": "⁻",
      0: "⁰",
      1: "¹",
      2: "²",
      3: "³",
      4: "⁴",
      5: "⁵",
      6: "⁶",
      7: "⁷",
      8: "⁸",
      9: "⁹",
    };
    return String(value)
      .split("")
      .map((char) => map[char] || char)
      .join("");
  }

  function formatScientific(value, decimals = 3, unit = "") {
    if (!finite(value)) return unit ? `-- ${unit}` : "--";
    if (value === 0) return unit ? `0 ${unit}` : "0";
    const exponent = Math.floor(Math.log10(Math.abs(value)));
    const coefficient = value / 10 ** exponent;
    const text = `${formatNumber(coefficient, decimals)} × 10${superscript(exponent)}`;
    return unit ? `${text} ${unit}` : text;
  }

  function formatAdaptive(value, decimals = 3, unit = "") {
    if (!finite(value)) return unit ? `-- ${unit}` : "--";
    const abs = Math.abs(value);
    if (abs !== 0 && (abs >= 100000 || abs < 0.001))
      return formatScientific(value, decimals, unit);
    const text =
      abs >= 1000 ? formatNumber(value, 1) : formatNumber(value, decimals);
    return unit ? `${text} ${unit}` : text;
  }

  function formatSeconds(seconds) {
    if (!finite(seconds)) return "-- s";
    const abs = Math.abs(seconds);
    if (abs >= 1e15) return formatAdaptive(seconds / 1e15, 3, "Ps");
    if (abs >= 1e6) return formatAdaptive(seconds / 1e6, 3, "Ms");
    if (abs >= 1000) return formatAdaptive(seconds / 1000, 3, "ks");
    return formatAdaptive(seconds, 3, "s");
  }

  function tapUrl(query) {
    const params = new URLSearchParams({
      request: "doQuery",
      lang: "ADQL",
      query: query.replace(/\s+/g, " ").trim(),
      format: "json",
    });
    const servedOverHttp =
      window.location.protocol === "http:" ||
      window.location.protocol === "https:";
    const base = servedOverHttp ? LOCAL_TAP_PROXY : TAP_SYNC;
    return `${base}?${params.toString()}`;
  }

  async function fetchTap(query) {
    const response = await fetch(tapUrl(query), {
      headers: { accept: "application/json" },
    });
    if (!response.ok) throw new Error(`TAP BUS ${response.status}`);
    return response.json();
  }

  async function loadArchiveRows() {
    setText(el.overlayStatus, "PSCOMPPARS TABLE QUERY IN PROGRESS");
    const rows = await fetchTap(DEFAULT_QUERY);
    if (!Array.isArray(rows) || rows.length === 0)
      throw new Error("ARCHIVE TARGET REGISTER EMPTY");
    return {
      rows: rows.map(normalizeRow),
      source: "NASA EXOPLANET ARCHIVE TAP",
    };
  }

  async function searchTarget(term) {
    const escaped = term.replace(/'/g, "''").toLowerCase();
    const query = `
      select top 30
        pl_name, hostname, sy_dist, sy_snum, sy_pnum, discoverymethod,
        st_mass, st_rad, st_teff, st_lum,
        pl_bmasse, pl_rade, pl_orbsmax, pl_orbper, pl_orbeccen,
        pl_eqt, pl_insol, pl_trandep, pl_trandur, pl_tranmid,
        pl_tranmid_systemref, tran_flag
      from pscomppars
      where lower(pl_name) like '%${escaped}%'
         or lower(hostname) like '%${escaped}%'
      order by sy_dist asc
    `;
    const rows = await fetchTap(query);
    return rows.map(normalizeRow);
  }

  function normalizeRow(row) {
    return {
      planet: row.pl_name || "--",
      host: row.hostname || "--",
      distancePc: numberFrom(row.sy_dist),
      starCount: numberFrom(row.sy_snum),
      planetCount: numberFrom(row.sy_pnum),
      discoveryMethod: row.discoverymethod || "--",
      stellarMassSolar: numberFrom(row.st_mass),
      stellarRadiusSolar: numberFrom(row.st_rad),
      stellarTeffK: numberFrom(row.st_teff),
      stellarLumLogSolar: numberFrom(row.st_lum),
      planetMassEarth: numberFrom(row.pl_bmasse),
      planetRadiusEarth: numberFrom(row.pl_rade),
      semimajorAu: numberFrom(row.pl_orbsmax),
      orbitalPeriodDays: numberFrom(row.pl_orbper),
      eccentricity: numberFrom(row.pl_orbeccen),
      equilibriumK: numberFrom(row.pl_eqt),
      insolEarth: numberFrom(row.pl_insol),
      transitDepthPercent: numberFrom(row.pl_trandep),
      transitDurationHours: numberFrom(row.pl_trandur),
      transitMidpointJd: numberFrom(row.pl_tranmid),
      transitSystemRef: row.pl_tranmid_systemref || "",
      transitFlag: numberFrom(row.tran_flag),
    };
  }

  function sampleDataset() {
    return {
      rows: SAMPLE_ROWS.map(normalizeRow),
      source: "SYNTHETIC FALLBACK",
    };
  }

  function selectTarget(rows, preferred = "") {
    if (!rows.length) return null;
    const needle = preferred.trim().toLowerCase();
    if (needle) {
      return (
        rows.find(
          (row) =>
            row.planet.toLowerCase().includes(needle) ||
            row.host.toLowerCase().includes(needle),
        ) || rows[0]
      );
    }
    return (
      rows.find(
        (row) => row.transitFlag === 1 && finite(row.transitMidpointJd),
      ) || rows[0]
    );
  }

  function paintDataset(dataset, preferred = "") {
    state.rows = dataset.rows;
    state.source = dataset.source;
    state.target = selectTarget(dataset.rows, preferred);
    paintTarget(state.target);
    paintTable(dataset.rows);
  }

  function paintTarget(target) {
    if (!target) return;
    const metrics = deriveMetrics(target);

    setText(
      el.archiveStatus,
      state.source.includes("SYNTHETIC")
        ? "ARCHIVE BUS: SYNTHETIC"
        : "ARCHIVE BUS: HOT",
    );
    setText(el.sourceMode, `SOURCE: ${state.source}`);
    setText(el.targetStatus, `TARGET SYSTEM: ${target.host.toUpperCase()}`);
    setText(el.planetName, target.planet);
    setText(el.hostName, target.host);
    setText(
      el.planetCount,
      finite(target.planetCount) ? String(target.planetCount) : "--",
    );
    setText(el.barycentricRange, formatScientific(metrics.distanceM, 3, "m"));
    setText(el.stellarMass, formatScientific(metrics.stellarMassKg, 3, "kg"));
    setText(el.stellarRadius, formatScientific(metrics.stellarRadiusM, 3, "m"));
    setText(el.stellarTemperature, formatAdaptive(target.stellarTeffK, 2, "K"));
    setText(
      el.stellarLuminosity,
      formatScientific(metrics.stellarLuminosityW, 3, "W"),
    );
    setText(el.stellarStatus, "STELLAR PARAMETERS: RESOLVED");

    setText(el.planetMass, formatScientific(metrics.planetMassKg, 3, "kg"));
    setText(el.planetRadius, formatScientific(metrics.planetRadiusM, 3, "m"));
    setText(
      el.surfaceGravity,
      formatAdaptive(metrics.surfaceGravity, 3, "m·s⁻²"),
    );
    setText(el.bulkDensity, formatAdaptive(metrics.bulkDensity, 3, "kg·m⁻³"));
    setText(
      el.escapeVelocity,
      formatAdaptive(metrics.escapeVelocity, 3, "m·s⁻¹"),
    );
    setText(
      el.planetStatus,
      "PLANETARY PARAMETERS: " +
        (finite(metrics.planetMassKg) && finite(metrics.planetRadiusM)
          ? "RESOLVED"
          : "SPARSE"),
    );

    setText(el.semimajorAxis, formatScientific(metrics.semimajorM, 3, "m"));
    setText(el.orbitalPeriod, formatSeconds(metrics.orbitalPeriodS));
    setText(
      el.eccentricity,
      finite(target.eccentricity) ? formatNumber(target.eccentricity, 4) : "--",
    );
    setText(
      el.orbitalVelocity,
      formatAdaptive(metrics.orbitalVelocity, 3, "m·s⁻¹"),
    );
    setText(
      el.equilibriumTemperature,
      formatAdaptive(target.equilibriumK, 2, "K"),
    );
    setText(el.incidentFlux, formatAdaptive(metrics.incidentFlux, 3, "W·m⁻²"));
    setText(el.orbitStatus, "ORBITAL PARAMETERS: RESOLVED");

    setText(el.propagationInterval, formatSeconds(metrics.lightSeconds));
    setText(el.responseInterval, formatSeconds(metrics.lightSeconds * 2));
    setText(el.observedDate, metrics.observedDate);

    paintTransit(target, metrics);
    paintAnnulus(target, metrics);
    drawSystem(performance.now());
  }

  function deriveMetrics(target) {
    const distanceM = target.distancePc * PC_M;
    const stellarMassKg = target.stellarMassSolar * SOLAR_MASS_KG;
    const stellarRadiusM = target.stellarRadiusSolar * SOLAR_RADIUS_M;
    const stellarLuminosityW =
      10 ** target.stellarLumLogSolar * SOLAR_LUMINOSITY_W;
    const planetMassKg = target.planetMassEarth * EARTH_MASS_KG;
    const planetRadiusM = target.planetRadiusEarth * EARTH_RADIUS_M;
    const semimajorM = target.semimajorAu * AU_M;
    const orbitalPeriodS = target.orbitalPeriodDays * DAY_S;
    const surfaceGravity =
      finite(planetMassKg) && finite(planetRadiusM)
        ? (G * planetMassKg) / planetRadiusM ** 2
        : NaN;
    const bulkDensity =
      finite(planetMassKg) && finite(planetRadiusM)
        ? planetMassKg / ((4 / 3) * Math.PI * planetRadiusM ** 3)
        : NaN;
    const escapeVelocity =
      finite(planetMassKg) && finite(planetRadiusM)
        ? Math.sqrt((2 * G * planetMassKg) / planetRadiusM)
        : NaN;
    const orbitalVelocity =
      finite(semimajorM) && finite(orbitalPeriodS)
        ? (2 * Math.PI * semimajorM) / orbitalPeriodS
        : NaN;
    const incidentFlux = finite(target.insolEarth)
      ? target.insolEarth * SOLAR_FLUX_EARTH
      : finite(stellarLuminosityW) && finite(semimajorM)
        ? stellarLuminosityW / (4 * Math.PI * semimajorM ** 2)
        : NaN;
    const lightSeconds = distanceM / C;
    const observedDate = finite(lightSeconds)
      ? new Date(Date.now() - lightSeconds * 1000).toISOString().slice(0, 10)
      : "--";
    return {
      distanceM,
      stellarMassKg,
      stellarRadiusM,
      stellarLuminosityW,
      planetMassKg,
      planetRadiusM,
      semimajorM,
      orbitalPeriodS,
      surfaceGravity,
      bulkDensity,
      escapeVelocity,
      orbitalVelocity,
      incidentFlux,
      lightSeconds,
      observedDate,
    };
  }

  function paintTransit(target, metrics) {
    const transit = nextTransit(target);
    const depthFraction = target.transitDepthPercent / 100;
    if (!transit || !finite(target.orbitalPeriodDays)) {
      setText(el.nextTransit, "NO ARCHIVE EPHEMERIS");
      setText(
        el.transitDepth,
        finite(depthFraction) ? formatNumber(depthFraction, 6) : "--",
      );
      setText(
        el.transitDuration,
        finite(target.transitDurationHours)
          ? formatSeconds(target.transitDurationHours * 3600)
          : "-- ks",
      );
      setText(el.transitBasis, "NON-TRANSITING OR INSUFFICIENTLY CONSTRAINED");
      setText(el.ephemerisStatus, "OCCULTATION REGISTER: SPARSE");
      setText(el.transitDataStatus, "TRANSIT EPHEMERIS: ABSENT");
      return;
    }
    setText(
      el.nextTransit,
      formatSeconds((transit.date.getTime() - Date.now()) / 1000),
    );
    setText(
      el.transitDepth,
      finite(depthFraction) ? formatNumber(depthFraction, 6) : "--",
    );
    setText(
      el.transitDuration,
      finite(target.transitDurationHours)
        ? formatSeconds(target.transitDurationHours * 3600)
        : "-- ks",
    );
    setText(el.transitBasis, target.transitSystemRef || "ARCHIVE TIME BASIS");
    setText(el.ephemerisStatus, "OCCULTATION REGISTER: RESOLVED");
    setText(el.transitDataStatus, `TRANSIT EPHEMERIS: CYCLE ${transit.cycle}`);
  }

  function nextTransit(target) {
    if (
      !finite(target.transitMidpointJd) ||
      !finite(target.orbitalPeriodDays) ||
      target.orbitalPeriodDays <= 0
    )
      return null;
    const nowJd = Date.now() / 86400000 + JD_UNIX_EPOCH;
    const cycle = Math.max(
      0,
      Math.ceil((nowJd - target.transitMidpointJd) / target.orbitalPeriodDays),
    );
    const nextJd = target.transitMidpointJd + cycle * target.orbitalPeriodDays;
    const date = new Date((nextJd - JD_UNIX_EPOCH) * 86400000);
    return { cycle, date };
  }

  function paintAnnulus(target, metrics) {
    let stateText = "UNRESOLVED";
    let fluxText = "INSUFFICIENT DATA";
    if (finite(target.insolEarth)) {
      if (target.insolEarth >= 0.35 && target.insolEarth <= 1.8) {
        stateText = "WITHIN BROAD THEORETICAL ANNULUS";
        fluxText = "CONDITIONAL";
      } else if (target.insolEarth < 0.35) {
        stateText = "EXTERIOR COLDWARD OF ANNULUS";
        fluxText = "INSUFFICIENT";
      } else {
        stateText = "INTERIOR HOTWARD OF ANNULUS";
        fluxText = "EXCESSIVE";
      }
    }
    setText(el.annulusPosition, stateText);
    setText(el.fluxCompatibility, fluxText);
    setText(
      el.systemComponents,
      `${finite(target.starCount) ? target.starCount : "--"} STELLAR / ${finite(target.planetCount) ? target.planetCount : "--"} PLANETARY`,
    );
    setText(el.annulusStatus, "ANNULUS SOLUTION: MODEL-DEPENDENT");
  }

  function paintTable(rows) {
    el.targetBody.replaceChildren();
    for (const row of rows.slice(0, 24)) {
      const tr = document.createElement("tr");
      [
        row.planet,
        row.host,
        formatAdaptive(row.distancePc * PC_M, 3, "m"),
        formatSeconds(row.orbitalPeriodDays * DAY_S),
        formatAdaptive(row.planetRadiusEarth * EARTH_RADIUS_M, 3, "m"),
        row.discoveryMethod,
      ].forEach((value) => {
        const td = document.createElement("td");
        td.textContent = value;
        tr.appendChild(td);
      });
      el.targetBody.appendChild(tr);
    }
    setText(el.tableStatus, `REGISTER: ${rows.length} TARGETS`);
  }

  function drawSystem(timestamp) {
    const canvas = el.systemCanvas;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.floor(rect.width * dpr));
    const height = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const starX = w * 0.17;
    const starY = h * 0.5;
    const target = state.target;
    const maxOrbit = Math.max(0.05, target?.semimajorAu || 1);
    const orbitRadius = Math.min(
      w * 0.7,
      Math.max(90, Math.log10(maxOrbit + 1.12) * w * 0.95),
    );
    const phase = timestamp / 1800;
    const planetX = starX + orbitRadius;
    const planetY = starY + Math.sin(phase) * 28;

    ctx.strokeStyle = "rgba(114, 247, 242, 0.18)";
    ctx.lineWidth = 1;
    for (let radius = 80; radius <= w * 0.72; radius += 48) {
      ctx.beginPath();
      ctx.ellipse(starX, starY, radius, radius * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const inner = Math.min(
      w * 0.72,
      Math.log10(0.35 ** -0.5 + 1.12) * w * 0.36,
    );
    const outer = Math.min(
      w * 0.78,
      Math.log10(1.8 ** -0.5 + 1.12) * w * 0.68 + 120,
    );
    ctx.beginPath();
    ctx.ellipse(starX, starY, outer, outer * 0.28, 0, 0, Math.PI * 2);
    ctx.ellipse(starX, starY, inner, inner * 0.28, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(141, 255, 122, 0.08)";
    ctx.fill("evenodd");

    ctx.beginPath();
    ctx.ellipse(
      starX,
      starY,
      orbitRadius,
      orbitRadius * 0.28,
      0,
      0,
      Math.PI * 2,
    );
    ctx.strokeStyle = "rgba(255, 204, 98, 0.72)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(planetX, planetY, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(114, 247, 242, 0.9)";
    ctx.shadowColor = "rgba(114, 247, 242, 0.45)";
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;

    for (let index = 0; index < 44; index += 1) {
      const x = (index * 73 + timestamp / (14 + (index % 5))) % w;
      const y = (index * 41 + Math.sin(timestamp / 1000 + index) * 18) % h;
      ctx.fillStyle =
        index % 7 === 0
          ? "rgba(255, 204, 98, 0.76)"
          : "rgba(238, 244, 223, 0.38)";
      ctx.fillRect(x, y, 1.4, 1.4);
    }

    ctx.fillStyle = "rgba(255, 204, 98, 0.86)";
    ctx.font = "11px IBM Plex Mono, Consolas, monospace";
    ctx.fillText("HOST RADIATIVE SOURCE", 18, 24);
    ctx.fillText("SURFACE-PHASE-STABILITY ANNULUS", starX + 110, starY - 84);
    ctx.restore();
  }

  async function initialize(preferred = "") {
    el.acquisitionOverlay.classList.add("active");
    setText(el.overlayStatus, "NASA EXOPLANET ARCHIVE TAP BUS PENDING");
    setText(el.archiveStatus, "ARCHIVE BUS: COLD");
    setText(el.targetStatus, "TARGET SYSTEM: UNRESOLVED");
    try {
      const dataset = await loadArchiveRows();
      paintDataset(dataset, preferred);
    } catch (error) {
      console.warn(error);
      paintDataset(sampleDataset(), preferred);
    }
    window.setTimeout(() => {
      el.acquisitionOverlay.classList.remove("active");
    }, 450);
  }

  async function assignTarget() {
    const term = el.targetInput.value.trim();
    if (!term) {
      paintTarget(selectTarget(state.rows));
      return;
    }
    el.acquisitionOverlay.classList.add("active");
    setText(el.overlayStatus, `TARGET QUERY: ${term.toUpperCase()}`);
    try {
      const rows = await searchTarget(term);
      if (rows.length) {
        paintDataset({ rows, source: "NASA EXOPLANET ARCHIVE TAP" }, term);
      } else {
        paintDataset(sampleDataset(), term);
      }
    } catch (error) {
      console.warn(error);
      paintDataset(sampleDataset(), term);
    }
    window.setTimeout(() => {
      el.acquisitionOverlay.classList.remove("active");
    }, 450);
  }

  function animate(timestamp) {
    drawSystem(timestamp);
    state.animationHandle = requestAnimationFrame(animate);
  }

  el.refreshButton.addEventListener("click", () =>
    initialize(el.targetInput.value.trim()),
  );
  el.targetButton.addEventListener("click", assignTarget);
  el.targetInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") assignTarget();
  });
  window.addEventListener("resize", () => drawSystem(performance.now()));
  state.animationHandle = requestAnimationFrame(animate);
  initialize();
})();
