# LORFEPSCI

**Local Observational Reference Frame Extrasolar Planetary System Characterization Instrument**

An extrasolar-system instrument panel powered by the NASA Exoplanet Archive TAP
service.

It renders:

- barycentric range in `m`
- electromagnetic propagation interval and earliest response-return interval
- host stellar mass, radius, thermal state, and radiative output
- planetary mass, radius, surface gravity, bulk density, and escape velocity
- orbital semimajor axis, period, eccentricity, velocity, equilibrium thermal
  state, and incident stellar flux
- photometric occultation ephemeris where archive transit parameters are present
- position relative to a model-dependent liquid DIHYDROGEN MONOXIDE
  surface-persistence annulus

Primary public telemetry surface:

- `https://exoplanetarchive.ipac.caltech.edu/TAP/sync`

The archive TAP service does not emit browser CORS headers, so `server.py`
serves the app and exposes a same-origin `/tap` proxy for local use.

No habitable-zone cheerleading.

Only retarded-light-cone instrumentation.
