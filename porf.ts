// export {};

function toJulian(date: Date) {
  var J1970 = 2440588;
  var dayMs = 1e3 * 60 * 60 * 24;
  return date.valueOf() / dayMs - 0.5 + J1970;
}
function fromJulian(j: number) {
  var J1970 = 2440588;
  var dayMs = 1e3 * 60 * 60 * 24;
  return new Date((j + 0.5 - J1970) * dayMs);
}
function toDays(date: Date) {
  var J2000 = 2451545;
  return toJulian(date) - J2000;
}
function rightAscension(l: number, b: number) {
  return Math.atan2(Math.sin(l) * Math.cos(Math.PI / 180 * 23.4397) - Math.tan(b) * Math.sin(Math.PI / 180 * 23.4397), Math.cos(l));
}
function declination(l: number, b: number) {
  return Math.asin(Math.sin(b) * Math.cos(Math.PI / 180 * 23.4397) + Math.cos(b) * Math.sin(Math.PI / 180 * 23.4397) * Math.sin(l));
}
function azimuth(H: number, phi: number, dec: number) {
  return Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
}
function altitude(H: number, phi: number, dec: number) {
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
}
function siderealTime(d: number, lw: number) {
  var rad = Math.PI / 180;
  return rad * (280.16 + 360.9856235 * d) - lw;
}
function astroRefraction(h: number) {
  if (h < 0)
    h = 0;
  return 2967e-7 / Math.tan(h + 312536e-8 / (h + 0.08901179));
}
function solarMeanAnomaly(d: number) {
  var rad = Math.PI / 180;
  return rad * (357.5291 + 0.98560028 * d);
}
function eclipticLongitude(M: number) {
  var rad = Math.PI / 180;
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 3e-4 * Math.sin(3 * M)), P = rad * 102.9372;
  return M + C + P + Math.PI;
}
function sunCoords(d) {
  const M = solarMeanAnomaly(d), L = eclipticLongitude(M);
  return {
    dec: declination(L, 0),
    ra: rightAscension(L, 0)
  };
}
function julianCycle(d: number, lw: number) {
  var J0 = 9e-4;
  return Math.round(d - J0 - lw / (2 * Math.PI));
}
function approxTransit(Ht: number, lw: number, n: number) {
  var J0 = 9e-4;
  return J0 + (Ht + lw) / (2 * Math.PI) + n;
}
function solarTransitJ(ds: number, M: number, L: number) {
  var J2000 = 2451545;
  return J2000 + ds + 53e-4 * Math.sin(M) - 69e-4 * Math.sin(2 * L);
}
function hourAngle(h: number, phi: number, d: number) {
  return Math.acos((Math.sin(h) - Math.sin(phi) * Math.sin(d)) / (Math.cos(phi) * Math.cos(d)));
}
function observerAngle(height: number) {
  return -2.076 * Math.sqrt(height) / 60;
}
function getSetJ(h, lw, phi, dec, n, M, L) {
  const w = hourAngle(h, phi, dec), a = approxTransit(w, lw, n);
  return solarTransitJ(a, M, L);
}
function getTimes(date: Date, lat: number, lng: number, height?: number): {
  solarNoon: Date,
  nadir: Date,
  sunrise: Date,
  sunset: Date,
  sunriseEnd: Date,
  sunsetStart: Date,
  dawn: Date,
  dusk: Date,
  nauticalDawn: Date,
  nauticalDusk: Date,
  nightEnd: Date,
  night: Date,
  goldenHourEnd: Date,
  goldenHour: Date,

} {
  height = height || 0;
  var rad = Math.PI / 180;
  const lw = rad * -lng, phi = rad * lat, dh = observerAngle(height), d = toDays(date), n = julianCycle(d, lw), ds = approxTransit(0, lw, n), M = solarMeanAnomaly(ds), L = eclipticLongitude(M), dec = declination(L, 0), Jnoon = solarTransitJ(ds, M, L);
  const result = {
    solarNoon: fromJulian(Jnoon),
    nadir: fromJulian(Jnoon - 0.5)
  };
  var times = [
    [-0.833, "sunrise", "sunset"],
    [-0.3, "sunriseEnd", "sunsetStart"],
    [-6, "dawn", "dusk"],
    [-12, "nauticalDawn", "nauticalDusk"],
    [-18, "nightEnd", "night"],
    [6, "goldenHourEnd", "goldenHour"]
  ];
  for (const time of times) {
    const h0 = ((time[0] as number) + dh) * rad;
    const Jset = getSetJ(h0, lw, phi, dec, n, M, L);
    const Jrise = Jnoon - (Jset - Jnoon);
    result[time[1]] = fromJulian(Jrise);
    result[time[2]] = fromJulian(Jset);
  }
  // @ts-ignore
  return result;
}
function moonCoords(d) {
  var rad = Math.PI / 180;
  const L = rad * (218.316 + 13.176396 * d)
  const M = rad * (134.963 + 13.064993 * d)
  const F = rad * (93.272 + 13.22935 * d)
  const l = L + rad * 6.289 * Math.sin(M)
  const b = rad * 5.128 * Math.sin(F)
  const dt = 385001 - 20905 * Math.cos(M);
  const ret = {
    ra: rightAscension(l, b),
    dec: declination(l, b),
    dist: dt
  };

  return ret
}
function getMoonPosition(date, lat, lng) {
  var rad = Math.PI / 180;
  const lw = rad * -lng, phi = rad * lat, d = toDays(date), c = moonCoords(d), H = siderealTime(d, lw) - c.ra, h = altitude(H, phi, c.dec), pa = Math.atan2(Math.sin(H), Math.tan(phi) * Math.cos(c.dec) - Math.sin(c.dec) * Math.cos(H));
  return {
    azimuth: azimuth(H, phi, c.dec),
    altitude: h + astroRefraction(h),
    // altitude correction for refraction,
    distance: c.dist,
    parallacticAngle: pa
  };
}
function getMoonIllumination(date) {
  const d = toDays(date || /* @__PURE__ */ new Date())
  const s = sunCoords(d)
  const m = moonCoords(d)
  const sdist = 149598e3
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra))
  const inc = Math.atan2(sdist * Math.sin(phi), m.dist - sdist * Math.cos(phi))
  const angle = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  return {
    fraction: (1 + Math.cos(inc)) / 2,
    phase: 0.5 + 0.5 * inc * (angle < 0 ? -1 : 1) / Math.PI,
    angle
  };
}
function hoursLater(date: Date, h: number) {
  var dayMs = 1e3 * 60 * 60 * 24;
  return new Date(date.valueOf() + h * dayMs / 24);
}
function getMoonTimes(date, lat, lng, inUTC?): {
  rise?: Date;
  set?: Date;
  alwaysUp?: boolean;
  alwaysDown?: boolean;
} {
  const t = new Date(date);
  if (inUTC) t.setUTCHours(0, 0, 0, 0);
  else t.setHours(0, 0, 0, 0);
  var rad = Math.PI / 180;
  const hc = 0.133 * rad;
  let h0 = getMoonPosition(t, lat, lng).altitude - hc, rise, set, ye;
  for (let i = 1; i <= 24; i += 2) {
    const h1 = getMoonPosition(hoursLater(t, i), lat, lng).altitude - hc;
    const h2 = getMoonPosition(hoursLater(t, i + 1), lat, lng).altitude - hc;
    const a = (h0 + h2) / 2 - h1;
    const b = (h2 - h0) / 2;
    const xe = -b / (2 * a);
    const d = b * b - 4 * a * h1;
    let roots = 0, x1 = 0, x2 = 0;
    ye = (a * xe + b) * xe + h1;
    if (d >= 0) {
      const dx = Math.sqrt(d) / (Math.abs(a) * 2);
      x1 = xe - dx;
      x2 = xe + dx;
      if (Math.abs(x1) <= 1) roots++;
      if (Math.abs(x2) <= 1) roots++;
      if (x1 < -1) x1 = x2;
    }
    if (roots === 1) {
      if (h0 < 0) rise = i + x1;
      else set = i + x1;
    } else if (roots === 2) {
      rise = i + (ye < 0 ? x2 : x1);
      set = i + (ye < 0 ? x1 : x2);
    }
    if (rise && set) break;
    h0 = h2;
  }
  if (!rise && !set) {
    return ye > 0 ? { alwaysUp: true } : { alwaysDown: true };
  }
  const result: {
    rise?: Date;
    set?: Date;
    alwaysUp?: boolean;
    alwaysDown?: boolean;
  } = {};
  if (rise) result.rise = hoursLater(t, rise);
  if (set) result.set = hoursLater(t, set);
  return result;
}

// script.js
function run(lat, long, now) {
  var moonPhase = getMoonIllumination(now).phase;
  var distSinceLastFull = Math.abs((moonPhase + 0.5) % 1);
  var daysInAMoonPhase = 29.53;
  var daysUntilNextFullMoon = daysInAMoonPhase - distSinceLastFull * daysInAMoonPhase;
  var withinTwelveHoursOfFullMoon = daysUntilNextFullMoon < 1 / 2;
  var times2 = getTimes(now, lat, long);
  var sunRise = times2.sunrise;
  var sunSet = times2.sunset;
  var beforeSunrise = now < sunRise;
  var beforeSunset = now > sunSet;
  var isSunDown = beforeSunrise || beforeSunset;
  var moonTimes = getMoonTimes(now, lat, long);
  var moonAlwaysUp = Boolean(moonTimes.alwaysUp);
  var moonAlwaysDown = Boolean(moonTimes.alwaysDown);
  var moonRise = moonTimes.rise;
  var moonSet = moonTimes.set;
  var afterMoonRise;
  var beforeMoonSet;
  if (moonAlwaysDown) {
    afterMoonRise = false;
    beforeMoonSet = false;
  } else if (moonAlwaysUp) {
    afterMoonRise = true;
    beforeMoonSet = true;
  } else {
    if (moonRise) {
      afterMoonRise = now > moonRise;
    } else {
      afterMoonRise = false;
    }

    if (moonSet) {
      beforeMoonSet = now < moonSet;
    } else {
      beforeMoonSet = false;
    }
  }
  var isMoonUp = afterMoonRise || beforeMoonSet;
  var bewareTheWereWare = withinTwelveHoursOfFullMoon && isSunDown && isMoonUp;
  var data = {
    __proto__: null,
    now: now.toISOString(),
    moonPhase,
    distSinceLastFull,
    daysInAMoonPhase,
    daysUntilNextFullMoon,
    withinTwelveHoursOfFullMoon,
    lat,
    long,
    sunRise: sunRise.toISOString(),
    sunSet: sunSet.toISOString(),
    beforeSunrise,
    beforeSunset,
    isSunDown,
    moonAlwaysUp,
    moonAlwaysDown,
    moonRise: moonRise ? moonRise.toISOString() : null,
    moonSet: moonSet ? moonSet.toISOString() : null,
    afterMoonRise,
    beforeMoonSet,
    isMoonUp,
    bewareTheWereWare
  };
  return data
}

async function handler(event) {
  try {
    const lat = parseFloat(event.queryStringParameters?.lat) ?? 30.26759;
    const long = parseFloat(event.queryStringParameters?.lng) ?? -97.74299;
    const now = new Date(parseInt(event.queryStringParameters?.now, 10) ?? Date.now());

    if (isNaN(lat) || isNaN(long)) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({ error: 'Invalid latitude or longitude parameter' }),
      };
    }
    if (isNaN(now.valueOf())) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({ error: 'Invalid now parameter' }),
      };
    }

    const result = run(lat, long, now);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify(result, null, 2),
    };
  } catch (e) {
    console.error('Error processing request:', e);

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: e.message }),
    };
  }
}

console.log(await handler({
  queryStringParameters: {
    lat: "30.26759",
    lng: "-97.74299",
    now: Date.now()
  }
}));

// LICENSE INFO
//
// suncalc.js
// Copyright (c) 2025, Vladimir Agafonkin
// All rights reserved.

// Redistribution and use in source and binary forms, with or without modification, are
// permitted provided that the following conditions are met:

//    1. Redistributions of source code must retain the above copyright notice, this list of
//       conditions and the following disclaimer.

//    2. Redistributions in binary form must reproduce the above copyright notice, this list
//       of conditions and the following disclaimer in the documentation and/or other materials
//       provided with the distribution.

// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY
// EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF
// MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
// COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
// EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
// SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION)
// HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR
// TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
// SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
